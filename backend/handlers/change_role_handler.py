from typing import Dict, Any
from .base_handler import BaseHandler, logger

class ChangeRoleHandler(BaseHandler):
    @staticmethod
    async def handle(message: Dict[str, Any], session: Any, player_id: str, manager: Any):
        if player_id != session.host_id:
            await manager.connection_manager.send_personal_message({
                "type": "ERROR",
                "payload": {"message": "Only the host can change roles."}
            }, player_id)
            return

        payload = message.get("payload", {})
        target_id = payload.get("targetId")
        new_role = payload.get("role") # 'player' or 'spectator'

        if not target_id or not new_role:
            return

        if session.started:
            await manager.connection_manager.send_personal_message({
                "type": "ERROR",
                "payload": {"message": "Cannot change roles once the game has started."}
            }, player_id)
            return

        success = session.change_role(target_id, new_role)
        
        if success:
            logger.info(f"Role changed for {target_id} to {new_role}")
            await manager.broadcast_state(session.id)
        else:
            await manager.connection_manager.send_personal_message({
                "type": "ERROR",
                "payload": {"message": "Failed to change role. (Check player limit)"}
            }, player_id)
