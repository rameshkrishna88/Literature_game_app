from typing import Dict, Any
from .base_handler import BaseHandler, logger

class KillSessionHandler(BaseHandler):
    @staticmethod
    async def handle(message: Dict[str, Any], session: Any, player_id: str, manager: Any):
        if player_id != session.host_id:
            logger.warning(f"Player {player_id} tried to kill session {session.id} but is not host")
            return

        logger.info(f"Host {player_id} is KILLING session {session.id}")
        
        await manager.connection_manager.broadcast(session.id, {
            "type": "SESSION_ENDED",
            "payload": {}
        })
        
        # Cleanup
        manager.remove_session(session.id)
        # Active connections cleanup is handled by ConnectionManager mechanics or lazily?
        # SessionManager.remove_session removes from `sessions` dict.
        # ConnectionManager `active_connections` should also be cleaned?
        if session.id in manager.connection_manager.active_connections:
            del manager.connection_manager.active_connections[session.id]
