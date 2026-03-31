import React from 'react';

const Card = ({ card, onClick, index }) => {
    const isRed = ['HEARTS', 'DIAMONDS'].includes(card.suit);

    const getSuitIcon = (suit) => {
        switch (suit) {
            case 'HEARTS': return '♥';
            case 'DIAMONDS': return '♦';
            case 'CLUBS': return '♣';
            case 'SPADES': return '♠';
            default: return '?';
        }
    };

    const getRankDisplay = (rank) => {
        const map = {
            'TWO': '2', 'THREE': '3', 'FOUR': '4', 'FIVE': '5', 'SIX': '6', 'SEVEN': '7',
            'NINE': '9', 'TEN': '10', 'JACK': 'J', 'QUEEN': 'Q', 'KING': 'K', 'ACE': 'A'
        };
        return map[rank] || rank;
    };

    const rankDisplay = getRankDisplay(card.rank);

    return (
        <div
            onClick={() => onClick(card)}
            className={`
        relative w-20 h-28 md:w-24 md:h-36 
        bg-gradient-to-br from-white to-gray-200 
        rounded-xl shadow-2xl border border-white/40 
        flex flex-col items-center justify-between p-2 
        cursor-pointer transition-all duration-300 transform 
        hover:-translate-y-6 hover:shadow-brand-accent/50 hover:scale-105
        select-none active:scale-95
      `}
            style={{
                zIndex: index,
                marginLeft: index === 0 ? 0 : '-2rem' // Adjusted overlap for smaller cards
            }}
        >
            {/* Top Corner */}
            <div className={`self-start text-sm md:text-base font-bold ${isRed ? 'text-red-500' : 'text-gray-900'}`}>
                {rankDisplay}
                <div className="text-sm -mt-1">{getSuitIcon(card.suit)}</div>
            </div>

            {/* Center Suit */}
            <div className={`text-3xl md:text-4xl ${isRed ? 'text-red-500' : 'text-gray-900'} opacity-80`}>
                {getSuitIcon(card.suit)}
            </div>

            {/* Bottom Corner (Rotated) */}
            <div className={`self-end transform rotate-180 text-lg md:text-xl font-bold ${isRed ? 'text-red-500' : 'text-gray-900'}`}>
                {rankDisplay}
                <div className="text-sm -mt-1">{getSuitIcon(card.suit)}</div>
            </div>
        </div>
    );
};

export default Card;
