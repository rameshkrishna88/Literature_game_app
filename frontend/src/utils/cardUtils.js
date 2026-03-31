export const sortCards = (cards) => {
    if (!cards || !Array.isArray(cards)) return [];

    const suitOrder = {
        'HEARTS': 0,
        'DIAMONDS': 1,
        'CLUBS': 2,
        'SPADES': 3
    };

    const rankOrder = {
        '2': 0,
        '3': 1,
        '4': 2,
        '5': 3,
        '6': 4,
        '7': 5,
        '9': 6,
        '10': 7,
        'J': 8,
        'Q': 9,
        'K': 10,
        'A': 11
    };

    return [...cards].sort((a, b) => {
        // First sort by suit
        if (suitOrder[a.suit] !== suitOrder[b.suit]) {
            return suitOrder[a.suit] - suitOrder[b.suit];
        }
        // Then sort by rank
        return rankOrder[a.rank] - rankOrder[b.rank];
    });
};
