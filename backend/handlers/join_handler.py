from typing import Dict, Any
from .base_handler import BaseHandler, logger
from ..models import JoinRequest

class JoinHandler(BaseHandler):
    @staticmethod
    async def handle(message: Dict[str, Any], session: Any, player_id: str, manager: Any): 
        # manager here is expected to be SessionManager, but base_handler definition says ConnectionManager?
        # We should update base_handler to take SessionManager instead.
        # But for now, let's assume `manager` passed in main.py will be SessionManager.
        
        payload = message.get("payload", {})
        player_name = payload.get("name", "").strip()
        pin = payload.get("pin", "")

        if not player_name:
            await manager.connection_manager.send_personal_message({
                "type": "ERROR",
                "payload": {"message": "Name is required to join"}
            }, player_id)
            return

        # 1. Validate PIN
        if pin != session.session_pin:
            await manager.connection_manager.send_personal_message({
                "type": "ERROR",
                "payload": {"message": "Incorrect PIN for this session."}
            }, player_id)
            return

        # 2. Check Player Limit
        is_returning_player = player_id in session.players
        if len(session.players) >= session.max_players and not is_returning_player:
            logger.info(f"Session {session.id} is full. Adding {player_name} ({player_id}) as spectator.")
            session.add_spectator(player_id, player_name)
            await manager.broadcast_state(session.id)
            return

        if is_returning_player:
             # Just update the name in case it changed
             session.player_names[player_id] = player_name
             logger.info(f"Existing player {player_name} ({player_id}) rejoined session {session.id}")
        else:
             session.add_player(player_id, player_name)
        await manager.broadcast_state(session.id)
