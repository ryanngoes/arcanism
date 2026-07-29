import * as mc from "@minecraft/server";
import * as st from "./astra/events";

mc.world.afterEvents.playerInteractWithEntity.subscribe(data => {
    st.entityInteract(data);
});

mc.world.afterEvents.dataDrivenEntityTrigger.subscribe(data => {
    st.entityJsonEvent(data);
});