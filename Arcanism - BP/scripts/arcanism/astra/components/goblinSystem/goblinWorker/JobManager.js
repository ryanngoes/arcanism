import * as mc from "@minecraft/server";

/** Dynamic properties usadas pelo ciclo de trabalho. */
export const PROP = {
    tick: "arcanism:tick",
    workPos: "arcanism:work_pos",
    markerId: "arcanism:marker_id",
};

function clampY(y) {
    return Math.max(-64, Math.min(320, y));
}

/** Chave de bloco. Aceita location de bloco ou de entidade (marker fica no
 * centro, entao o floor normaliza os dois pro mesmo bucket). */
function keyOf(v) {
    return `${Math.floor(v.x)},${Math.floor(v.y)},${Math.floor(v.z)}`;
}

function distSq(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
    return dx * dx + dy * dy + dz * dz;
}

function giveItem(entity, itemId, amount = 1) {
    const container = entity.getComponent("minecraft:inventory")?.container;
    if (!container) return;
    const leftover = container.addItem(new mc.ItemStack(itemId, amount));
    // inventario cheio: dropa no chao em vez de sumir com o item
    if (leftover) entity.dimension.spawnItem(leftover, entity.location);
}

// ---------------------------------------------------------------------------
// Tabela de profissoes. Adicionar uma profissao nova = adicionar uma entrada
// aqui; nada de logica nova em goblinManager.
//
// blocks     tipos aceitos (vira includeTypes do getBlocks)
// range      meio-tamanho da caixa de busca. y curto e o que mais barateia a
//            varredura: o volume cresce linear em y.
// isValid    filtro que o getBlocks nao consegue fazer (block state etc)
// target     onde o marker nasce (o goblin anda ate ele)
// workTicks  quantos disparos do goblin_timer_2 ate concluir
// onFinish   efeito do trabalho
// ---------------------------------------------------------------------------
export const JOBS = {
    harvester: {
        blocks: [
            "minecraft:wheat",
            "minecraft:beetroot",
            "minecraft:carrots",
            "minecraft:potatoes",
        ],
        range: { x: 15, y: 3, z: 15 },
        isValid: (block) => block.permutation.getState("growth") === 7,
        target: (block) => block.bottomCenter(),
        workTicks: 100,
        onFinish: (entity, block) => {
            const drops = {
                "minecraft:wheat": "minecraft:wheat",
                "minecraft:beetroot": "minecraft:beetroot",
                "minecraft:carrots": "minecraft:carrot",
                "minecraft:potatoes": "minecraft:potato",
            };
            giveItem(entity, drops[block.typeId] ?? "minecraft:wheat_seeds");
            // replanta em vez de quebrar: mantem o farm vivo pro proximo ciclo
            block.setPermutation(block.permutation.withState("growth", 0));
        },
    },

    miner: {
        blocks: ["minecraft:diamond_ore", "minecraft:deepslate_diamond_ore"],
        range: { x: 15, y: 15, z: 15 },
        target: (block) => block.center(),
        workTicks: 100,
        onFinish: (entity, block) => {
            giveItem(entity, "minecraft:diamond");
            block.setType("minecraft:air");
        },
    },
};

// ---------------------------------------------------------------------------
// Busca
// ---------------------------------------------------------------------------

/**
 * Bloco valido mais proximo, ignorando o que ja esta reservado por outro
 * goblin. Retorna undefined se nao achar nada.
 * @returns {mc.Block | undefined}
 */
export function findJobTarget(entity, job) {
    const dim = entity.dimension;
    const loc = entity.location;
    const r = job.range;

    const from = {
        x: Math.floor(loc.x - r.x),
        y: clampY(Math.floor(loc.y - r.y)),
        z: Math.floor(loc.z - r.z),
    };
    const to = {
        x: Math.floor(loc.x + r.x),
        y: clampY(Math.floor(loc.y + r.y)),
        z: Math.floor(loc.z + r.z),
    };

    let volume;
    try {
        volume = dim.getBlocks(
            new mc.BlockVolume(from, to),
            { includeTypes: job.blocks },
            false
        );
    } catch {
        return undefined; // chunk descarregado
    }
    if (!volume) return undefined;

    // UMA query de entidades pra busca inteira, nao uma por bloco candidato.
    const claimed = new Set();
    for (const marker of dim.getEntities({
        type: "arcanism:work_marker",
        location: loc,
        maxDistance: Math.max(r.x, r.y, r.z) * 2,
    })) {
        claimed.add(keyOf(marker.location));
    }

    let best;
    let bestDist = Infinity;

    for (const blockLoc of volume.getBlockLocationIterator()) {
        // ordem importa: os testes baratos vem antes do getBlock, que e a
        // parte cara do loop.
        const d = distSq(loc, blockLoc);
        if (d >= bestDist) continue;
        if (claimed.has(keyOf(blockLoc))) continue;

        const block = dim.getBlock(blockLoc);
        if (!block) continue;
        if (job.isValid && !job.isValid(block)) continue;

        best = block;
        bestDist = d;
    }

    return best;
}

// ---------------------------------------------------------------------------
// Reserva
// ---------------------------------------------------------------------------

/** Spawna o marker e grava a reserva nas dynamic properties do goblin. */
export function claimJob(entity, job, block) {
    const marker = entity.dimension.spawnEntity("arcanism:work_marker", job.target(block));

    entity.setDynamicProperty(PROP.markerId, marker.id);
    entity.setDynamicProperty(PROP.workPos, { x: block.x, y: block.y, z: block.z });
    entity.setDynamicProperty(PROP.tick, 0);
}

/** Bloco reservado por este goblin, ou undefined se a reserva morreu. */
export function getJobBlock(entity) {
    const pos = entity.getDynamicProperty(PROP.workPos);
    if (!pos || typeof pos !== "object") return undefined;
    try {
        return entity.dimension.getBlock(pos);
    } catch {
        return undefined; // chunk descarregado
    }
}

/** Solta a reserva: mata o marker e limpa as properties. */
export function releaseJob(entity) {
    const id = entity.getDynamicProperty(PROP.markerId);
    if (typeof id === "string") {
        const marker = mc.world.getEntity(id);
        try {
            marker?.remove();
        } catch { }
    }
    entity.setDynamicProperty(PROP.markerId, undefined);
    entity.setDynamicProperty(PROP.workPos, undefined);
    entity.setDynamicProperty(PROP.tick, 0);
}
