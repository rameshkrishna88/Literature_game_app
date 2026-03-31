from typing import Dict, Any
from .base_handler import BaseHandler, logger
from ..game_engine import GameEngine

class RestartGameHandler(BaseHandler):
    @staticmethod
    async def handle(message: Dict[str, Any], session: Any, player_id: str, manager: Any):
        logger.info(f"RESTART_GAME request from {player_id}")
        
        if player_id != session.host_id:
            await manager.connection_manager.send_personal_message({
                "type": "ERROR",
                "payload": {
                    "message": "Only the host can restart the game"
                }
            }, player_id)
            return

        try:
            logger.info(f"Resetting session {session.id}...")
            session.reset()
            
            # Deal new cards
            logger.info("Initializing Deck...")
            deck = GameEngine.create_deck()
            logger.info("Shuffling...")
            deck = GameEngine.shuffle(deck)
            logger.info("Dealing...")
            session.deal_cards(deck)
            
            logger.info("Restart complete. Broadcasting...")
            await manager.broadcast_state(session.id)
            
        except Exception as e:
            logger.error(f"CRITICAL ERROR handling RESTART_GAME: {e}")
            import traceback
            traceback.print_exc()
