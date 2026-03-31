from typing import Dict, List, Optional
from fastapi import WebSocket
import logging
import json
from .game_state import GameSession

logger = logging.getLogger(__name__)

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {} 
        self.player_sockets: Dict[str, WebSocket] = {} 

    async def connect(self, websocket: WebSocket, session_id: str, player_id: str):
        if session_id not in self.active_connections:
            self.active_connections[session_id] = []
        self.active_connections[session_id].append(websocket)
        self.player_sockets[player_id] = websocket

    def disconnect(self, websocket: WebSocket, session_id: str, player_id: str):
        if session_id in self.active_connections:
            try:
                self.active_connections[session_id].remove(websocket)
            except ValueError:
                pass
        # Only delete if it's the SAME websocket instance
        if self.player_sockets.get(player_id) == websocket:
            del self.player_sockets[player_id]

    async def broadcast(self, session_id: str, message: dict):
        if session_id in self.active_connections:
            # Iterate over copy to avoid modification issues if disconnect happens
            for connection in list(self.active_connections[session_id]):
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.warning(f"Failed to send to socket: {e}")

    async def send_personal_message(self, message: dict, player_id: str):
        if player_id in self.player_sockets:
            try:
                await self.player_sockets[player_id].send_json(message)
            except Exception as e:
                logger.error(f"Error sending message to {player_id}: {e}")

class SessionManager:
    def __init__(self):
        self.sessions: Dict[str, GameSession] = {}
        self.connection_manager = ConnectionManager()
        self.persistence_file = "sessions_data.json"
        self._load_from_disk()
        
    def _save_to_disk(self):
        try:
             # Basic serialization - in production use a better DB
             data = {}
             for sid, session in self.sessions.items():
                 # We can't easily serialize everything, but we can serialize the core state
                 data[sid] = {
                     "players": session.players,
                     "playerNames": session.player_names,
                     "teamScores": session.team_scores,
                     "playerTeams": session.player_teams,
                     "playerHands": {pid: [vars(c) for c in hand] for pid, hand in session.player_hands.items()},
                     "started": session.started,
                     "hostId": session.host_id,
                     "max_players": session.max_players,
                     "session_pin": session.session_pin,
                     "spectators": session.spectators,
                     "spectatorNames": session.spectator_names,
                     "current_turn_index": session.current_turn_index
                 }
             with open(self.persistence_file, "w") as f:
                 json.dump(data, f)
        except Exception as e:
             logger.error(f"Failed to save sessions: {e}")

    def _load_from_disk(self):
        from .models import Card, Rank, Suit
        import os
        if not os.path.exists(self.persistence_file):
            return
        try:
            with open(self.persistence_file, "r") as f:
                data = json.load(f)
            for sid, sdata in data.items():
                session = GameSession(sid)
                session.players = sdata.get("players", [])
                session.player_names = sdata.get("playerNames", {})
                session.team_scores = sdata.get("teamScores", {"A": 0, "B": 0})
                session.player_teams = sdata.get("playerTeams", {})
                session.started = sdata.get("started", False)
                session.host_id = sdata.get("hostId")
                session.max_players = sdata.get("max_players", 6)
                session.session_pin = sdata.get("session_pin", "8888")
                session.spectators = sdata.get("spectators", [])
                session.spectator_names = sdata.get("spectatorNames", {})
                session.current_turn_index = sdata.get("current_turn_index", 0)
                
                # Load hands
                for pid, hand_data in sdata.get("playerHands", {}).items():
                    session.player_hands[pid] = [Card(rank=Rank(c['rank']), suit=Suit(c['suit'])) for c in hand_data]
                
                self.sessions[sid] = session
            logger.info(f"Loaded {len(self.sessions)} sessions from disk.")
        except Exception as e:
            logger.error(f"Failed to load sessions: {e}")

    def get_session(self, session_id: str) -> Optional[GameSession]:
        return self.sessions.get(session_id)
        
    def create_session(self, session_id: str) -> Optional[GameSession]:
        if session_id not in self.sessions:
            if len(self.sessions) >= 5:
                logger.warning(f"Session creation denied for {session_id}: Max sessions reached (5)")
                return None
            self.sessions[session_id] = GameSession(session_id)
            self._save_to_disk()
        return self.sessions[session_id]
        
    def remove_session(self, session_id: str):
        if session_id in self.sessions:
            del self.sessions[session_id]
            self._save_to_disk()
            
    async def broadcast_state(self, session_id: str):
        session = self.get_session(session_id)
        if not session:
            return
            
        # Save state to disk before broadcasting
        self._save_to_disk()

        # Public State
        public_state = {
            "type": "GAME_STATE",
            "payload": {
                "id": session.id,
                "players": session.players,
                "playerNames": session.player_names,
                "teamScores": session.team_scores,
                "currentPlayer": session.get_current_player(),
                "currentPlayerName": session.get_current_player_name(),
                "playerTeams": session.player_teams,
                "started": session.started,
                "hostId": session.host_id,
                "handSizes": {pid: len(h) for pid, h in session.player_hands.items()},
                "spectatorNames": session.spectator_names
            }
        }
        await self.connection_manager.broadcast(session_id, public_state)
        
        # Private Hands - Only for ACTIVE PLAYERS
        for pid in session.players:
            hand_state = {
                "type": "HAND_UPDATE",
                "payload": {
                    "hand": [
                        {"rank": c.rank.value, "suit": c.suit.value} 
                        for c in session.player_hands.get(pid, [])
                    ]
                }
            }
            await self.connection_manager.send_personal_message(hand_state, pid)
            
session_manager = SessionManager()
