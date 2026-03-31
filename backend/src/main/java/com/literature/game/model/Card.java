package com.literature.game.model;

public record Card(Rank rank, Suit suit) {
    @Override
    public String toString() {
        return rank + " of " + suit;
    }
}
