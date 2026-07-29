import * as mc from "@minecraft/server";
import * as mcUI from "@minecraft/server-ui";
import {
    JOBS,
    PROP,
    findJobTarget,
    claimJob,
    getJobBlock,
    releaseJob,
} from "./JobManager";

export function goblinWorkerTimer(entity, id) {
    const profession = entity.getProperty('arcanism:profession')
    const state = entity.getProperty('arcanism:state')

    const job = JOBS[profession];
    if (!job) return; // 'none', 'hauler', etc: nada configurado ainda

    // procurando o que fazer. A logica e a mesma pra toda profissao; o que
    // muda vive na tabela JOBS.
    if (id === 'goblin_timer_1') {
        if (state !== 'searching') return;

        // solta a reserva velha antes de procurar, senao o proprio marker
        // antigo aparece como "ocupado" na varredura.
        releaseJob(entity);

        const block = findJobTarget(entity, job);
        if (!block) return; // nada por perto: tenta de novo no proximo timer

        claimJob(entity, job, block);
        return;
    }

    // sistema de trabalho
    if (id === 'goblin_timer_2') {
        if (state !== 'working') return;

        const block = getJobBlock(entity);

        // o bloco pode ter sido quebrado/colhido por outro entre a reserva e
        // agora, entao revalida todo tick antes de contar progresso.
        if (!block || !job.blocks.includes(block.typeId) ||
            (job.isValid && !job.isValid(block))) {
            releaseJob(entity);
            entity.triggerEvent('search_again');
            return;
        }

        const tick = (entity.getDynamicProperty(PROP.tick) ?? 0) + 1;

        if (tick < job.workTicks) {
            entity.setDynamicProperty(PROP.tick, tick);
            return;
        }

        job.onFinish(entity, block);
        releaseJob(entity);
        entity.triggerEvent('search_again');
    }
}

export function openGoblinWorkerUI(player, entity) {
    entity.triggerEvent('stop_work')
    const form = new mcUI.ModalFormData()
        .title("Goblin Worker Config")
        .textField(
            "Name:",
            "Example: Grub",
            {
                defaultValue: entity.nameTag,
                tooltip: "arcanism:ui.goblin_name_tooltip.text"
            }
        )
        .toggle(
            "Show Name:",
            {
                defaultValue: true,
                tooltip: "arcanism:ui.goblin_show_name_tooltip.text"
            }
        )
        .dropdown(
            "Action:",
            [
                "Salvar configuração",
                "Salvar e fechar tarefa"
            ],
            {
                defaultValueIndex: 0
            }
        )
        .submitButton("Confirmar");

    // stop_work zera minecraft:movement. Se continue_work nao rodar, o goblin
    // fica travado com movement 0 PERSISTIDO no mundo: nenhum goal consegue
    // move-lo depois. Por isso a restauracao tem que cobrir o caminho de erro.
    let restored = false;
    const restore = () => {
        if (restored) return;
        restored = true;
        try { entity.triggerEvent('continue_work') } catch (e) { }
    };

    form.show(player)
        .then(response => {
            restore()
            if (response.canceled) return;

            const [
                name,
                showName,
                selectedAction
            ] = response.formValues;

            entity.nameTag = String(name ?? "");

            switch (selectedAction) {
                case 0:
                    player.sendMessage("§aConfiguração salva!");
                    break;

                case 1:
                    entity.setDynamicProperty("rc_bdw:working", false);
                    player.sendMessage(
                        "§aConfiguração salva e tarefa encerrada!"
                    );
                    break;
            }
        })
        .catch(error => {
            restore()
            console.error(`Erro ao abrir formulário: ${error}`);
        });
}