from typing import Dict, Any
from .base_handler import BaseHandler, logger
from ..game_engine import GameEngine

class StartGameHandler(BaseHandler):
    @staticmethod
    async def handle(message: Dict[str, Any], session: Any, player_id: str, manager: Any):
        logger.info(f"START_GAME request from {player_id}")
        
        if player_id != session.host_id:
            await manager.connection_manager.send_personal_message({
                "type": "ERROR",
                "payload": {
                    "message": "Only the host can start the game"
                }
            }, player_id)
            return

        try:
            if not session.started and len(session.players) >= session.max_players:
                logger.info("Initializing Deck...")
                deck = GameEngine.create_deck()
                logger.info("Shuffling...")
                deck = GameEngine.shuffle(deck)
                logger.info("Dealing...")
                session.deal_cards(deck)
                logger.info("Deal Complete. Broadcasting...")
                await manager.broadcast_state(session.id)
            else:
                 logger.warning(f"START_GAME ignored. Started={session.started}, Players={len(session.players)}")
        except Exception as e:
            logger.error(f"CRITICAL ERROR handling START_GAME: {e}")
            import traceback
            traceback.print_exc()
