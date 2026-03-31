from enum import Enum
from typing import List, Dict, Optional
from pydantic import BaseModel

class Suit(str, Enum):
    HEARTS = "HEARTS"
    DIAMONDS = "DIAMONDS"
    CLUBS = "CLUBS"
    SPADES = "SPADES"

class Rank(str, Enum):
    TWO = "2"
    THREE = "3"
    FOUR = "4"
    FIVE = "5"
    SIX = "6"
    SEVEN = "7"
    NINE = "9"
    TEN = "10"
    JACK = "J"
    QUEEN = "Q"
    KING = "K"
    ACE = "A"

    def is_low(self) -> bool:
        low_ranks = {
            self.TWO, self.THREE, self.FOUR, self.FIVE, self.SIX, self.SEVEN
        }
        return self in low_ranks

class Card(BaseModel):
    rank: Rank
    suit: Suit

    def __str__(self):
        return f"{self.rank.value} of {self.suit.value}"
    
    class Config:
        frozen = True

class JoinRequest(BaseModel):
    name: str
    team: Optional[str] = None  # No longer required from frontend

class InquiryRequest(BaseModel):
    asker: str
    target: str
    card: Card

class ClaimRequest(BaseModel):
    claimer: str
    half_suit: str
    card_locations: Dict[str, str]

class GameState(BaseModel):
    id: str
    players: List[str] # IDs
    player_names: Dict[str, str] # ID -> Name
    team_scores: Dict[str, int]
    current_player_index: int
    player_teams: Dict[str, str]
