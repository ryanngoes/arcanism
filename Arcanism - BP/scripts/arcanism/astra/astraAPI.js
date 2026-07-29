import * as mc from "@minecraft/server";

/**
 * Classe utilitária de vetor 3D.
 * - Representa um ponto/direção no espaço com x, y, z.
 */
export class Vector {
    /**
     * @param {number} [x=0] Coordenada X
     * @param {number} [y=0] Coordenada Y
     * @param {number} [z=0] Coordenada Z
     */
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    /**
     * Soma dois vetores (x+y+z).
     * @param {{x:number,y:number,z:number}} vetorA
     * @param {{x:number,y:number,z:number}} vetorB
     * @returns {Vector} Novo Vector com a soma
     */
    static sum(vetorA, vetorB) {
        return new Vector(
            (vetorA?.x || 0) + (vetorB?.x || 0),
            (vetorA?.y || 0) + (vetorB?.y || 0),
            (vetorA?.z || 0) + (vetorB?.z || 0)
        );
    }

    /**
     * Multiplica um vetor por um escalar.
     * @param {{x:number,y:number,z:number}} vetor
     * @param {number} num
     * @returns {Vector}
     */
    static multiply(vetor, num) {
        return new Vector((vetor?.x || 0) * num, (vetor?.y || 0) * num, (vetor?.z || 0) * num);
    }

    /**
     * Distância Euclidiana 3D entre dois vetores (com Y).
     * @param {{x:number,y:number,z:number}} vetorA
     * @param {{x:number,y:number,z:number}} vetorB
     * @returns {number|undefined} Distância, ou undefined se faltar parâmetro
     */
    static distance(vetorA, vetorB) {
        if (!vetorA || !vetorB) return undefined;
        const dx = (vetorA.x || 0) - (vetorB.x || 0);
        const dy = (vetorA.y || 0) - (vetorB.y || 0);
        const dz = (vetorA.z || 0) - (vetorB.z || 0);
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    /**
     * Distância no plano XZ (ignora Y).
     * @param {{x:number,y?:number,z:number}} vetorA
     * @param {{x:number,y?:number,z:number}} vetorB
     * @returns {number|undefined}
     */
    static distanceXZ(vetorA, vetorB) {
        if (!vetorA || !vetorB) return undefined;
        const dx = (vetorA.x || 0) - (vetorB.x || 0);
        const dz = (vetorA.z || 0) - (vetorB.z || 0);
        return Math.sqrt(dx * dx + dz * dz);
    }

    /**
     * Subtrai vetorB de vetorA (A - B).
     * @param {{x:number,y:number,z:number}} vetorA
     * @param {{x:number,y:number,z:number}} vetorB
     * @returns {Vector|undefined}
     */
    static subtract(vetorA, vetorB) {
        if (!vetorA || !vetorB) return undefined;
        return new Vector((vetorA.x || 0) - (vetorB.x || 0), (vetorA.y || 0) - (vetorB.y || 0), (vetorA.z || 0) - (vetorB.z || 0));
    }

    /**
     * Compara igualdade estrita de coordenadas.
     * @param {{x:number,y:number,z:number}} a
     * @param {{x:number,y:number,z:number}} b
     * @returns {boolean}
     */
    static compare(a, b) {
        return a?.x === b?.x && a?.y === b?.y && a?.z === b?.z;
    }

    /**
     * Normaliza (transforma em vetor unitário).
     * @param {{x:number,y:number,z:number}} vetor
     * @returns {{x:number,y:number,z:number}} Objeto normalizado
     */
    static normalize(vetor) {
        const m = Math.hypot(vetor?.x || 0, vetor?.y || 0, vetor?.z || 0) || 1;
        return { x: (vetor?.x || 0) / m, y: (vetor?.y || 0) / m, z: (vetor?.z || 0) / m };
    }

    /**
     * Cria uma lista de posições formando um círculo no plano XZ, no Y do bloco.
     * @param {mc.Block} startblock Bloco de referência (usa center())
     * @param {number} radius Raio do círculo
     * @param {number} numBlocks Quantidade de pontos no círculo
     * @returns {Vector[]} Lista de vetores (posições)
     */
    static createCircle(startblock, radius, numBlocks) {
        if (!startblock || !radius || !numBlocks) return [];
        const softness = (2 * Math.PI) / numBlocks;
        const blockLocations = [];
        const startBlockCenter = startblock.center();

        for (let i = 0; i < numBlocks; i++) {
            const x = startBlockCenter.x + radius * Math.cos(i * softness);
            const z = startBlockCenter.z + radius * Math.sin(i * softness);
            const y = startBlockCenter.y;
            blockLocations.push(new Vector(x, y, z));
        }
        return blockLocations;
    }

    /**
     * Converte um vetor relativo (offset) para absoluto somando no "base".
     * @param {{x:number,y:number,z:number}} base
     * @param {{x:number,y:number,z:number}} relative
     * @returns {{x:number,y:number,z:number}}
     */
    static relativeToAbsolute(base, relative) {
        return { x: base.x + relative.x, y: base.y + relative.y, z: base.z + relative.z };
    }
}

/**
 * Capitaliza palavras e troca "_" por espaço.
 * @param {string} str
 * @returns {string}
 */
export function capitalize(str) {
    return str.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Rotaciona um vetor para "alinhar como se fosse north".
 * - Se o bloco está east/south/west, ele rotaciona o vetor no sentido inverso para “voltar” ao norte.
 * @param {{x:number,y:number,z:number}} vector Vetor a ajustar
 * @param {"north"|"south"|"east"|"west"} currentDirection Direção atual
 * @returns {{x:number,y:number,z:number}|undefined}
 */
export function fixToNorth(vector, currentDirection) {
    if (currentDirection == "north") return vector;
    if (currentDirection == "east") return rotateVector3(vector, "west");
    if (currentDirection == "south") return rotateVector3(vector, "south");
    if (currentDirection == "west") return rotateVector3(vector, "east");
}

/**
 * Rotaciona um vetor 90°/180° conforme a direção cardinal alvo.
 * - north: mantém
 * - south: 180°
 * - west/east: 90° (troca e inverte eixos)
 * @param {{x:number,y:number,z:number}} vector
 * @param {"north"|"south"|"east"|"west"} direction
 * @returns {{x:number,y:number,z:number}}
 */
export function rotateVector3(vector, direction) {
    if (!vector || typeof vector.x !== "number" || typeof vector.y !== "number" || typeof vector.z !== "number") {
        throw new Error('O primeiro parâmetro deve ser um objeto Vector3 com propriedades x, y e z');
    }
    if (!["north", "south", "east", "west"].includes(direction)) {
        throw new Error('O segundo parâmetro deve ser uma direção cardinal: "north", "south", "east" ou "west"');
    }

    const { x, y, z } = vector;
    switch (direction) {
        case "north":
            return { x, y, z };
        case "south":
            return { x: -x, y, z: -z };
        case "west":
            return { x: z, y, z: -x };
        case "east":
            return { x: -z, y, z: x };
        default:
            throw new Error("Direção desconhecida");
    }
}

/**
 * Corrige faceLocation/faceLocation do MCBE que pode vir “espelhado” dependendo da face.
 *
 * ⚠️ Depende de `racoAPI` existir no escopo (não está importado aqui).
 *
 * @param {mc.Block} block Bloco clicado
 * @param {"Up"|"Down"|"North"|"South"|"East"|"West"} face Face clicada
 * @param {{faceLocation?:{x:number,y:number,z:number}}|{x:number,y:number,z:number}} blockFace Objeto do evento ou o próprio faceLocation
 * @returns {{x:number,y:number,z:number}} Localização absoluta corrigida
 */
export function getFixedLoc(block, face, blockFace) {
    const faceLocation = blockFace?.faceLocation ?? blockFace;
    if (!block || !faceLocation) return { x: 0, y: 0, z: 0 };

    const invX = face === "Up" || face === "Down" || face === "North" || face === "South";
    const invZ = face === "Up" || face === "Down" || face === "West" || face === "East";
    const fixedY = block.location.y < 0 ? 1 - faceLocation.y : faceLocation.y;

    const adjustRelative = {
        x: (invX ? 1 - faceLocation.x : faceLocation.x) + (face === "East" ? 1 : 0),
        y: fixedY + (face === "Up" ? 1 : 0),
        z: (invZ ? 1 - faceLocation.z : faceLocation.z) + (face === "South" ? 1 : 0),
    };

    const abs = Vector.relativeToAbsolute(block.location, adjustRelative);
    let rel = Vector.subtract(abs, block.location);

    // Inverte apenas a parte fracionária (ex: 2.2 -> 2.8) para corrigir flip.
    const flipFrac = (v) => {
        const i = Math.floor(v);
        const f = v - i;
        if (f === 0) return v;
        return i + (1 - f);
    };

    if (face === "North" || face === "South") {
        if (block.location.x >= 0 && rel.x > 0) rel = { ...rel, x: flipFrac(rel.x) };
    } else if (face === "East" || face === "West") {
        if (block.location.z >= 0 && rel.z > 0) rel = { ...rel, z: flipFrac(rel.z) };
    }

    // “Snap” em valores quase-inteiros para evitar erro float
    const EPS = 1e-4;
    const snap = (v) => (Math.abs(v - Math.round(v)) < EPS ? Math.round(v) : v);
    rel = { x: snap(rel.x), y: snap(rel.y), z: snap(rel.z) };

    return Vector.sum(block.location, rel);
}

/**
 * Converte um faceLocation (0..1) em UV (u,v) (0..1) por face.
 * - v é invertido (1 - y) para ficar no padrão de textura.
 * @param {{x:number,y:number,z:number}} faceLocation
 * @param {"north"|"south"|"east"|"west"|string} face
 * @returns {{u:number,v:number}}
 */
export function faceToUv(faceLocation, face) {
    const { x, y, z } = faceLocation;

    if (face === "north") return { u: 1 - x, v: 1 - y };
    if (face === "south") return { u: x, v: 1 - y };
    if (face === "east") return { u: z, v: 1 - y };
    if (face === "west") return { u: 1 - z, v: 1 - y };

    return { u: x, v: 1 - y };
}

/**
 * Calcula X% de um total.
 * @param {number} percentage Percentual (0-100)
 * @param {number} totalValue Valor total
 * @returns {number}
 */
export function percentage(percentage, totalValue) {
    return (percentage / 100) * totalValue;
}

/**
 * Se receber string, faz split e retorna array.
 * Se receber array, faz join e retorna string.
 * @param {string|string[]} value
 * @param {string} [separator=',']
 * @returns {string[]|string|undefined}
 */
export function parseOrStringify(value, separator = ",") {
    if (typeof value === "string") {
        return value.split(separator).map((item) => item.trim());
    } else if (Array.isArray(value)) {
        return value.join(separator);
    }
}

/**
 * Limita “steps” para não passar do build limit (Y -64..319).
 * Retorna quantos steps dá pra ir acima e abaixo.
 * @param {mc.Block} block
 * @param {number} steps
 * @returns {{above:number, below:number}}
 */
export function stepsLimit(block, steps) {
    const loc = block.location;
    const maxY = 319;
    const minY = -64;

    const availableAbove = Math.min(steps, maxY - loc.y);
    const availableBelow = Math.min(steps, loc.y - minY);

    return { above: availableAbove, below: availableBelow };
}

/**
 * Retorna direção cardinal dominante baseada no vetor.
 * - Se Y domina, retorna "above"/"below"
 * - Caso contrário, usa atan2(z, x) pra mapear em north/east/south/west
 * @param {{x:number,y:number,z:number}} vector
 * @returns {"above"|"below"|"north"|"south"|"east"|"west"|undefined}
 */
export function getCardinalDirection(vector) {
    if (Math.abs(vector.y) > Math.abs(vector.x) && Math.abs(vector.y) > Math.abs(vector.z)) {
        return vector.y > 0 ? "above" : "below";
    }
    const angle = Math.atan2(vector.z, vector.x) * (180 / Math.PI);
    if (angle >= -45 && angle < 45) return "east";
    if (angle >= 45 && angle < 135) return "north";
    if (angle >= 135 || angle < -135) return "west";
    if (angle >= -135 && angle < -45) return "south";
}

/**
 * Atualiza o item no slot selecionado do player.
 * @param {mc.Player} player
 * @param {mc.ItemStack} item
 */
export function updateItem(player, item) {
    const inv = player.getComponent("inventory").container;
    inv.setItem(player.selectedSlotIndex, item);
}

/**
 * Regra de três: (number * maxNumber) / symbolicNumber
 * @param {number} maxNumber
 * @param {number} symbolicNumber
 * @param {number} number
 * @returns {number}
 */
export function ruleOfThree(maxNumber, symbolicNumber, number) {
    if (symbolicNumber === 0) return 0;
    return (number * maxNumber) / symbolicNumber;
}

/**
 * Retorna um item aleatório de uma array.
 * @param {any[]} array
 * @returns {any}
 */
export function getRandomItem(array) {
    if (!Array.isArray(array) || array.length === 0) {
        throw new Error("O argumento deve ser uma array não vazia.");
    }
    const randomIndex = Math.floor(Math.random() * array.length);
    return array[randomIndex];
}

/**
 * “Deleta” quantidade de um entity item:
 * - Se sobrar, respawna o restante e remove o entity original
 * - Se for igual, remove o entity
 * @param {mc.Entity} entityItem
 * @param {number} amount
 */
export function deleteItemEntity(entityItem, amount) {
    const itemStack = entityItem?.getComponent("minecraft:item")?.itemStack;
    const loc = entityItem.location;
    loc.y += 0.1;

    if (itemStack) {
        if (itemStack.amount > amount) {
            itemStack.amount -= amount;
            entityItem.dimension.spawnItem(itemStack, loc).teleport(loc);
            entityItem.remove();
        }
        if (itemStack.amount == amount) {
            try {
                entityItem.remove();
            } catch (e) { }
        }
    }
}

/**
 * Converte número (1..3999) para romano.
 * @param {number} num
 * @returns {string}
 */
export function toRoman(num) {
    if (num <= 0 || num > 3999) return "Número fora do intervalo";

    const romanNumerals = [
        { value: 1000, numeral: "M" },
        { value: 900, numeral: "CM" },
        { value: 500, numeral: "D" },
        { value: 400, numeral: "CD" },
        { value: 100, numeral: "C" },
        { value: 90, numeral: "XC" },
        { value: 50, numeral: "L" },
        { value: 40, numeral: "XL" },
        { value: 10, numeral: "X" },
        { value: 9, numeral: "IX" },
        { value: 5, numeral: "V" },
        { value: 4, numeral: "IV" },
        { value: 1, numeral: "I" },
    ];

    let result = "";
    for (const { value, numeral } of romanNumerals) {
        while (num >= value) {
            result += numeral;
            num -= value;
        }
    }
    return result;
}

/**
 * Retorna delta/movimento de start -> end.
 * @param {{x:number,y:number,z:number}} start
 * @param {{x:number,y:number,z:number}} end
 * @returns {{x:number,y:number,z:number}}
 */
export function calculateMovement(start, end) {
    return { x: end.x - start.x, y: end.y - start.y, z: end.z - start.z };
}

/**
 * Define/atualiza um state na permutation do bloco.
 * @param {mc.Block} block
 * @param {string} stateAdd Nome do state
 * @param {any} stateValue Valor do state
 */
export function setPermutation(block, stateAdd, stateValue) {
    const result = block.permutation.getAllStates();
    result[stateAdd] = stateValue;
    block.setPermutation(mc.BlockPermutation.resolve(block?.typeId, result));
}

/**
 * Aplica dano de durabilidade no item. Se quebrar, retorna air.
 * @param {mc.ItemStack} item
 * @param {number} amount
 * @param {mc.Player} [player] Se existir, toca som ao quebrar
 * @returns {mc.ItemStack|undefined}
 */
export function applyDurability(item, amount, player) {
    if (item && amount) {
        const durability = item.getComponent("minecraft:durability");
        if (durability.damage + amount >= durability.maxDurability) {
            if (player) player.playSound("random.break");
            return new mc.ItemStack("minecraft:air");
        } else {
            item.getComponent("minecraft:durability").damage = durability.damage + amount;
            return item;
        }
    }
}

/**
 * Remove uma string específica de uma array.
 * @param {string[]} arr
 * @param {string} str
 * @returns {string[]}
 */
export function removeStringFromArray(arr, str) {
    return arr.filter((item) => item !== str);
}

/**
 * Converte face do BlockFace/enum para uma string padrão.
 * @param {string} face
 * @returns {string}
 */
export function blockFaceToDirection(face) {
    if (face == "Up") return "above";
    if (face == "Down") return "below";
    if (face?.includes("up")) return "above";
    if (face?.includes("down")) return "below";
    if (face == "North") return "north";
    if (face == "South") return "south";
    if (face == "West") return "west";
    if (face == "East") return "east";
    return face;
}

/**
 * Compara ItemStacks “profundamente”:
 * - id/data/nameTag
 * - lore
 * - dynamicProperties
 * - enchantments
 * - tags
 * - durability damage
 *
 * @param {mc.ItemStack} a
 * @param {mc.ItemStack} b
 * @param {boolean} [amountPriority=false] Se true, falha se a.amount > b.amount
 * @returns {boolean}
 */
export function compareItemStacks(a, b, amountPriority = false) {
    if (!a || !b) return false;
    if (a.id !== b.id || a.data !== b.data || a.nameTag !== b.nameTag) return false;

    const loreA = a.getLore?.() || [],
        loreB = b.getLore?.() || [];
    if (loreA.length !== loreB.length || !loreA.every((v, i) => v === loreB[i])) return false;

    const dynA = a.getAllDynamicProperties?.() || {},
        dynB = b.getAllDynamicProperties?.() || {};
    const keysA = Object.keys(dynA),
        keysB = Object.keys(dynB);
    if (keysA.length !== keysB.length || !keysA.every((k) => dynB[k] === dynA[k])) return false;

    const enchA = a.getEnchantments?.() || [],
        enchB = b.getEnchantments?.() || [];
    if (enchA.length !== enchB.length || !enchA.every((e) => enchB.some((f) => f.type.id === e.type.id && f.level === e.level))) return false;

    const tagsA = a.getTags?.() || [],
        tagsB = b.getTags?.() || [];
    if (tagsA.length !== tagsB.length || !tagsA.every((t) => tagsB.includes(t))) return false;

    const durA = a.getComponent("durability")?.damage,
        durB = b.getComponent("durability")?.damage;
    if (durA !== durB) return false;

    if (amountPriority && a.amount > b.amount) return false;

    return true;
}

/**
 * Retorna a face oposta (invertida).
 * @param {"above"|"below"|"north"|"south"|"west"|"east"} face
 * @returns {string|undefined}
 */
export function invertFace(face) {
    if (face == "above") return "below";
    if (face == "below") return "above";
    if (face == "north") return "south";
    if (face == "south") return "north";
    if (face == "west") return "east";
    if (face == "east") return "west";
}

/**
 * Gera um ID aleatório com letras e números.
 * @param {number} length
 * @returns {string}
 */
export function generateRandomID(length) {
    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let randomID = "";
    for (let i = 0; i < length; i++) randomID += characters.charAt(Math.floor(Math.random() * characters.length));
    return randomID;
}

/**
 * Converte número (0..5) para direção.
 * @param {number} number
 * @returns {"up"|"down"|"north"|"south"|"west"|"east"|undefined}
 */
export function numToDirection(number) {
    if (number == 0) return "up";
    if (number == 1) return "down";
    if (number == 2) return "north";
    if (number == 3) return "south";
    if (number == 4) return "west";
    if (number == 5) return "east";
}

/**
 * Converte direção para número.
 * @param {string} direction
 * @returns {number|undefined}
 */
export function directionToNum(direction) {
    if (direction === "up" || direction === "above") return 0;
    if (direction === "down" || direction === "below") return 1;
    if (direction === "north") return 2;
    if (direction === "south") return 3;
    if (direction === "west") return 4;
    if (direction === "east") return 5;
}

/**
 * Cria um ItemStack a partir de um objeto serializado.
 * @param {{typeId:string, amount:number, nameTag?:string, lore?:string[], canDestroy?:string[], canPlaceOn?:string[], damage?:number, enchantments?:any[], dynamicProperties?:[string, any][]}} itemData
 * @returns {mc.ItemStack|null}
 */
export function loadInv(itemData) {
    if (!itemData?.typeId) return null;

    const item = new mc.ItemStack(itemData.typeId, itemData.amount);
    item.nameTag = itemData?.nameTag;
    item.setLore(itemData?.lore);
    item.setCanDestroy(itemData?.canDestroy);
    item.setCanPlaceOn(itemData?.canPlaceOn);

    if (itemData?.damage) item.getComponent("durability").damage = itemData.damage;

    itemData?.enchantments?.forEach(({ type, level }) => {
        const ench = new mc.EnchantmentType(type.id);
        item.getComponent("enchantable")?.addEnchantment({ type: ench, level });
    });

    itemData?.dynamicProperties?.forEach(([id, value]) => item.setDynamicProperty(id, value));
    return item;
}

/**
 * Serializa um ItemStack para um objeto simples.
 * @param {mc.ItemStack} item
 * @returns {{typeId:any, amount:any, lore:any, nameTag:any, lockMode:any, keepOnDeath:any, canDestroy:any, canPlaceOn:any, damage:any, enchantments:any, dynamicProperties:any}}
 */
export function serializeItem(item) {
    return {
        typeId: item?.typeId,
        amount: item?.amount,
        lore: item?.getLore(),
        nameTag: item?.nameTag,
        lockMode: item?.lockMode,
        keepOnDeath: item?.keepOnDeath,
        canDestroy: item?.getCanDestroy(),
        canPlaceOn: item?.getCanDestroy(), // (parece erro no original: deveria ser getCanPlaceOn?)
        damage: item?.getComponent("durability")?.damage,
        enchantments: item?.getComponent("enchantable")?.getEnchantments(),
        dynamicProperties: item?.getDynamicPropertyIds().map((id) => [id, item.getDynamicProperty(id)]),
    };
}

/**
 * Converte direção cardinal em rotação (graus).
 * @param {"north"|"south"|"west"|"east"} direction
 * @returns {0|90|180|270|undefined}
 */
export function directionToRotation(direction) {
    if (direction === "north") return 180;
    if (direction === "south") return 0;
    if (direction === "west") return 270;
    if (direction === "east") return 90;
}

/**
 * Inverte up/down e above/below.
 * @param {string} face
 * @returns {string}
 */
export function invertUpDown(face) {
    if (face == "below") return "above";
    if (face == "above") return "below";
    if (face == "up") return "down";
    if (face == "down") return "up";
    return face;
}

/**
 * Retorna true se str contém qualquer substring do array.
 * @param {string} str
 * @param {string[]} arr
 * @returns {boolean}
 */
export function includesAny(str, arr) {
    return arr.some((subStr) => str.includes(subStr));
}

/**
 * Cria pontos (posições) em linha tracejada, seguindo viewDirection.
 * @param {{x:number,y:number,z:number}} viewDirection Direção do olhar
 * @param {{x:number,y:number,z:number}} playerPosition Posição do player
 * @param {number} numSegments Quantos pontos gerar
 * @param {number} segmentLength Distância entre pontos
 * @param {number} segmentStart Índice inicial (pular os primeiros)
 * @returns {{x:number,y:number,z:number}[]}
 */
export function createDashedLine(viewDirection, playerPosition, numSegments, segmentLength, segmentStart) {
    const directionMagnitude = Math.sqrt(viewDirection.x * viewDirection.x + viewDirection.y * viewDirection.y + viewDirection.z * viewDirection.z);
    viewDirection.x /= directionMagnitude;
    viewDirection.y /= directionMagnitude;
    viewDirection.z /= directionMagnitude;

    const points = [];
    for (let i = segmentStart; i < numSegments; i++) {
        const distance = i * segmentLength;
        points.push({
            x: playerPosition.x + viewDirection.x * distance,
            y: playerPosition.y + viewDirection.y * distance,
            z: playerPosition.z + viewDirection.z * distance,
        });
    }
    return points;
}

/**
 * Rotaciona um vetor no plano XZ em incrementos de 90°.
 * @param {{x:number,y:number,z:number}} vector
 * @param {number} times Quantas rotações (1=90°,2=180°,3=270°)
 * @returns {{x:number,y:number,z:number}}
 */
export function rotateVector(vector, times) {
    const rotations = times % 4;
    let { x, y, z } = vector;
    for (let i = 0; i < rotations; i++) [x, z] = [z, -x];
    return { x, y, z };
}

/**
 * Retorna vetor direção normalizado de A -> B.
 * @param {{x:number,y:number,z:number}} vectorA
 * @param {{x:number,y:number,z:number}} vectorB
 * @returns {{x:number,y:number,z:number}}
 */
export function getDirection(vectorA, vectorB) {
    const direction = { x: vectorB.x - vectorA.x, y: vectorB.y - vectorA.y, z: vectorB.z - vectorA.z };
    const magnitude = Math.sqrt(direction.x ** 2 + direction.y ** 2 + direction.z ** 2);
    return { x: direction.x / magnitude, y: direction.y / magnitude, z: direction.z / magnitude };
}

/**
 * Centro “no chão” do bloco (x/z no center(), y no location.y).
 * @param {mc.Block} block
 * @returns {{x:number,y:number,z:number}}
 */
export function blockFloorCenter(block) {
    return { x: block.center().x, y: block.location.y, z: block.center().z };
}

/**
 * Converte uma face “local” (relativa) para a face “real” no mundo, baseado no state de rotação do bloco.
 * @param {mc.Block} block
 * @param {"north"|"south"|"west"|"east"} face Face relativa
 * @param {string} [stateName="minecraft:cardinal_direction"] Nome do state
 * @returns {string}
 */
export function trueFace(block, face, stateName) {
    const rotation = block?.permutation?.getState(stateName || "minecraft:cardinal_direction");
    if (!rotation) return face;

    const faceMap = {
        north: { north: "north", south: "south", west: "west", east: "east" },
        east: { north: "west", south: "east", west: "south", east: "north" },
        south: { north: "south", south: "north", west: "east", east: "west" },
        west: { north: "east", south: "west", west: "north", east: "south" },
    };

    return faceMap[rotation]?.[face] || face;
}

/**
 * Transfere item de containerA para containerB (por índice i).
 * ⚠️ No seu original tem 2 problemas:
 * - usa `playerItem` (variável não definida)
 * - tem `containerA.setItem(i,)` (inválido)
 *
 * @param {mc.Container} containerA
 * @param {mc.Container} containerB
 * @param {number} i Slot de origem
 * @param {number} amountRequested Quantidade a transferir
 */
export function transferItem(containerA, containerB, i, amountRequested) {
    const itemA = containerA?.getItem(i);
    if (itemA && itemA?.amount >= amountRequested) {
        let hasSpace = false;

        if (containerB.emptySlotsCount > 0) hasSpace = true;
        else {
            for (let o = 0; o < containerB.size; o++) {
                const containerItem = containerB.getItem(o);
                // ⚠️ Aqui estava playerItem no original; mantive a estrutura, mas isso precisa ser corrigido no seu código.
                if (containerItem?.isStackableWith(playerItem) && containerItem.amount + amountRequested <= containerItem.maxAmount) {
                    hasSpace = true;
                }
            }
        }

        if (hasSpace) {
            if (itemA.amount > amountRequested) {
                itemA.amount -= amountRequested;
                containerA.setItem(i, itemA);
                itemA.amount = amountRequested;
                containerB.addItem(itemA);
            } else if (itemA.amount == amountRequested) {
                // ⚠️ Original tinha containerA.setItem(i,) inválido
                containerA.setItem(i, undefined);
                itemA.amount = amountRequested;
                containerB.addItem(itemA);
            }
        }
    }
}

/**
 * Transfere um item de uma entidade (item drop) para um container.
 * - Se a entidade tiver mais do que o pedido, respawna o restante como item drop.
 * @param {mc.Entity} entityItem
 * @param {mc.Container} containerB
 * @param {number} amountRequested
 */
export function transferEntityItem(entityItem, containerB, amountRequested) {
    const itemA = entityItem.getComponent("minecraft:item").itemStack;
    if (itemA && itemA?.amount >= amountRequested) {
        let hasSpace = false;

        if (containerB?.emptySlotsCount > 0) hasSpace = true;
        else {
            for (let o = 0; o < containerB?.size; o++) {
                const containerItem = containerB.getItem(o);
                if (containerItem?.isStackableWith(itemA) && containerItem.amount + amountRequested <= containerItem.maxAmount) {
                    hasSpace = true;
                }
            }
        }

        if (hasSpace) {
            if (itemA.amount > amountRequested) {
                const resto = itemA.amount - amountRequested;
                const itemfudido = entityItem.dimension.spawnItem(new mc.ItemStack(itemA?.typeId, resto), entityItem.location);
                itemfudido.teleport(itemfudido.location);

                itemA.amount = amountRequested;
                entityItem?.remove();
                containerB.addItem(itemA);
            } else if (itemA.amount == amountRequested) {
                entityItem.remove();
                itemA.amount = amountRequested;
                containerB.addItem(itemA);
            }
        }
    }
}


/**
 * Remove itens de um slot do inventário de uma entidade.
 * - Se amount >= quantidade do slot: limpa o slot
 * - Se amount < quantidade: decrementa
 *
 * @param {mc.Entity} entity Entidade que tem componente "inventory"
 * @param {number} slot Índice do slot
 * @param {number} [amount=1] Quantidade a remover
 * @returns {boolean} true se removeu algo, false se não deu (slot vazio, inválido, etc.)
 */
export function removeItemFromSlot(entity, slot, amount = 1) {
  if (!entity.isValid) return false;

  const invComp = entity.getComponent("inventory");
  const container = invComp?.container;
  if (!container) return false;

  if (!Number.isInteger(slot) || slot < 0 || slot >= container.size) return false;

  amount = Math.max(1, Math.floor(amount));

  const item = container.getItem(slot);
  if (!item) return false;

  if (item.amount > amount) {
    item.amount -= amount;
    container.setItem(slot, item);
    return true;
  }

  // remove tudo
  container.setItem(slot, undefined);
  return true;
}