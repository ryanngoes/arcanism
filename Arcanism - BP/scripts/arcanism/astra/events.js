import * as mc from "@minecraft/server";


import { openGoblinWorkerUI, goblinWorkerTimer } from "./components/goblinSystem/goblinWorker/goblinManager";

/** @param {mc.PlayerInteractWithEntityAfterEvent} data */
export function entityInteract({ player, target: entity, itemStack, beforeItemStack }) {
    console.warn(entity.typeId)
    if (entity.typeId === 'arcanism:goblin_worker' && !itemStack) openGoblinWorkerUI(player, entity)
};

/** @param {mc.DataDrivenEntityTriggerAfterEvent} */
export function entityJsonEvent({ entity, eventId, getModifiers }) {
    if (eventId.includes('goblin_timer')) goblinWorkerTimer(entity, eventId)
};