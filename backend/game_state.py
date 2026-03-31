from typing import Dict, List, Optional
from models import Card
import random

class GameSession:
    def __init__(self, session_id: str):
        self.id = session_id
        self.players: List[str] = [] # List of Player IDs
        self.player_names: Dict[str, str] = {} # ID -> Name
        self.player_hands: Dict[str, List[Card]] = {}
        self.team_scores: Dict[str, int] = {"A": 0, "B": 0}
        self.player_teams: Dict[str, str] = {}
        self.current_turn_index: int = 0
        self.started = False
        self.host_id: Optional[str] = None  # Track the host player
        self.finished = False  # Track if game has ended
        self.winning_team: Optional[str] = None  # Track winning team
        self.max_players: int = 6 # Default
        self.session_pin: str = "8888" # Default
        self.spectators: List[str] = [] # List of Spectator IDs
        self.spectator_names: Dict[str, str] = {} # ID -> Name

    def add_player(self, player_id: str, name: str, team: Optional[str] = None):
        if player_id in self.spectators:
            self.spectators.remove(player_id)
            self.spectator_names.pop(player_id, None)

        if player_id not in self.players:
            # Auto-assign team based on search order (alternating seats: A, B, A, B, A, B)
            # This ensures 3 per team and balanced seating for round-robin.
            index = len(self.players)
            assigned_team = "A" if index % 2 == 0 else "B"
            
            self.players.append(player_id)
            self.player_names[player_id] = name
            self.player_teams[player_id] = assigned_team
            self.player_hands[player_id] = []
            print(f"[DEBUG] add_player: Added {player_id} to Team {assigned_team}")
        else:
             print(f"[DEBUG] add_player: {player_id} already exists. Skipping hand reset.")

    def add_spectator(self, player_id: str, name: str):
        if player_id in self.players:
            self.players.remove(player_id)
            self.player_names.pop(player_id, None)
            self.player_teams.pop(player_id, None)
            self.player_hands.pop(player_id, None)
        
        if player_id not in self.spectators:
            self.spectators.append(player_id)
            self.spectator_names[player_id] = name

    def change_role(self, target_id: str, role: str):
        """role can be 'player' or 'spectator'"""
        name = self.player_names.get(target_id) or self.spectator_names.get(target_id, "Unknown")
        if role == 'player':
            if len(self.players) < self.max_players:
                self.add_player(target_id, name)
                return True
        elif role == 'spectator':
            self.add_spectator(target_id, name)
            return True
        return False

    def set_host(self, player_id: str):
        """Explicitly set the host for this session"""
        self.host_id = player_id

    def deal_cards(self, deck: List[Card]):
        if not self.players:
            return
        
        # Verify even teams or just deal? For now, just deal.
        hand_size = len(deck) // len(self.players)
        for i, player in enumerate(self.players):
            start = i * hand_size
            end = start + hand_size
            self.player_hands[player] = deck[start:end]
        self.started = True

    def get_current_player(self) -> str:
        if not self.players:
             return ""
        return self.players[self.current_turn_index]
        
    def get_current_player_name(self) -> str:
        pid = self.get_current_player()
        return self.player_names.get(pid, pid)

    def has_card(self, player: str, card: Card) -> bool:
        hand = self.player_hands.get(player, [])
        return any(c.rank == card.rank and c.suit == card.suit for c in hand)

    def transfer_card(self, from_player: str, to_player: str, card: Card):
        from_hand = self.player_hands[from_player]
        to_hand = self.player_hands[to_player]
        
        idx = -1
        for i, c in enumerate(from_hand):
            if c.rank == card.rank and c.suit == card.suit:
                idx = i
                break
        
        if idx != -1:
            card_obj = from_hand.pop(idx)
            to_hand.append(card_obj)
            return True
        return False

    def advance_turn_to(self, player_id: str):
        # If player_id has cards, they get the turn.
        # If not, it passes to their teammate (clockwise).
        if len(self.player_hands.get(player_id, [])) > 0:
            try:
                self.current_turn_index = self.players.index(player_id)
            except ValueError:
                pass
        else:
            # Pass to teammate
            self._pass_turn_to_teammate(player_id)
            
    def advance_turn_rotate(self):
        # Move to next player in list (clockwise)
        # Check if they have cards. If not, keep rotating.
        start_index = self.current_turn_index
        for i in range(1, len(self.players) + 1):
             idx = (start_index + i) % len(self.players)
             pid = self.players[idx]
             if len(self.player_hands.get(pid, [])) > 0:
                 self.current_turn_index = idx
                 return
                 
    def _pass_turn_to_teammate(self, player_id: str):
        # Find teammates, pick next one clockwise who has cards
        my_team = self.player_teams.get(player_id)
        start_index = self.players.index(player_id)
        
        for i in range(1, len(self.players)):
            idx = (start_index + i) % len(self.players)
            pid = self.players[idx]
            if self.player_teams.get(pid) == my_team and len(self.player_hands.get(pid, [])) > 0:
                self.current_turn_index = idx
                return

    def increment_score(self, team: str):
        self.team_scores[team] += 1

    def remove_cards_of_half_suit(self, half_suit_id: str):
         # We need to know which cards belong to the half_suit
         # But GameSession shouldn't depend on GameEngine theoretically?
         # Or we can just iterate and check.
         # Let's import GameEngine here or duplicate logic? 
         # Better to import GameEngine or just inject the list of cards to remove.
         pass # Will implement with arguments

    def process_claim(self, success: bool, claimer_team: str, half_suit_id: str, game_engine_class):
        # Determine scoring team
        scoring_team = claimer_team if success else ("A" if claimer_team == "B" else "B")
        
        # Weighted scoring: 2 for HIGH, 1 for LOW
        points = 2 if "_HIGH" in half_suit_id else 1
        self.team_scores[scoring_team] += points
        
        # Remove cards
        target_cards = game_engine_class.get_half_suit_cards(half_suit_id)
        target_card_strs = {str(c) for c in target_cards}
        
        for pid in self.players:
            hand = self.player_hands[pid]
            # remove cards that match
            self.player_hands[pid] = [c for c in hand if str(c) not in target_card_strs]
            
        return scoring_team

    def check_win_condition(self) -> Optional[str]:
        """
        Check if any team has won.
        Total points available = 4 suits * (1 LOW + 2 HIGH) = 12 points.
        Winning team needs > 6 points (i.e., 7+).
        """
        for team, score in self.team_scores.items():
            if score >= 7:
                self.finished = True
                self.winning_team = team
                return team
        
        # Also check if all cards are gone (total score = 12)
        if sum(self.team_scores.values()) >= 12:
            self.finished = True
            # Determine winner by highest score
            if self.team_scores["A"] > self.team_scores["B"]:
                self.winning_team = "A"
            elif self.team_scores["B"] > self.team_scores["A"]:
                self.winning_team = "B"
            else:
                self.winning_team = "DRAW"
            return self.winning_team

        return None

    def reset(self):
        """Reset game-specific state but keep players"""
        self.team_scores = {"A": 0, "B": 0}
        self.player_hands = {pid: [] for pid in self.players}
        self.current_turn_index = 0
        self.started = False
        self.finished = False
        self.winning_team = None
