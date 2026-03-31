package com.literature.game.model;

public enum Rank {
    TWO, THREE, FOUR, FIVE, SIX, SEVEN, // Low set
    NINE, TEN, JACK, QUEEN, KING, ACE; // High set (8 is excluded)

    public boolean isLow() {
        return this.ordinal() <= SEVEN.ordinal(); // 2,3,4,5,6,7 are low
    }
}
