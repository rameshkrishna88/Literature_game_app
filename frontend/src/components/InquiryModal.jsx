import React, { useState, useMemo } from 'react';
import { useGameStore } from '../store/gameStore';

const SUITS = ["HEARTS", "DIAMONDS", "CLUBS", "SPADES"];
const RANKS_LOW = ["2", "3", "4", "5", "6", "7"];
const RANKS_HIGH = ["9", "10", "J", "Q", "K", "A"];

// Suit symbols
const SUIT_SYMBOLS = {
    HEARTS: "♥",
    DIAMONDS: "♦",
    CLUBS: "♣",
    SPADES: "♠"
};

// Suit colors
const SUIT_COLORS = {
    HEARTS: "text-red-500",
    DIAMONDS: "text-red-500",
    CLUBS: "text-gray-100",
    SPADES: "text-gray-100"
};


const InquiryModal = ({ isOpen, onClose, onInquiry }) => {
    const { gameState, playerId, hand } = useGameStore();
    const [step, setStep] = useState(1); // 1: Select Card, 2: Select Opponent
    const [selectedCard, setSelectedCard] = useState(null);

    // Derived: Available cards to ask for
    const availableCards = useMemo(() => {
        const cards = [];

        // Get half-suits player has cards in
        const myHalfSuits = new Set();
        hand.forEach(card => {
            const isLow = RANKS_LOW.includes(card.rank);
            myHalfSuits.add(`${card.suit}_${isLow ? 'LOW' : 'HIGH'}`);
        });

        // For each half-suit, show cards player doesn't have
        myHalfSuits.forEach(halfSuit => {
            const [suit, level] = halfSuit.split('_');
            const ranks = level === 'LOW' ? RANKS_LOW : RANKS_HIGH;

            ranks.forEach(rank => {
                // Only include if player doesn't have this card
                const hasCard = hand.some(c => c.rank === rank && c.suit === suit);
                if (!hasCard) {
                    cards.push({ rank, suit });
                }
            });
        });

        return cards;
    }, [hand]);

    // Derived: Opponents (not me, not my team)
    const opponents = useMemo(() => {
        if (!gameState) return [];
        const myTeam = gameState.playerTeams[playerId];
        return Object.keys(gameState.playerTeams).filter(pid =>
            pid !== playerId &&
            gameState.playerTeams[pid] !== myTeam &&
            gameState.handSizes[pid] > 0 // Only show opponents with cards
        );
    }, [gameState, playerId]);

    const handleCardSelect = (card) => {
        setSelectedCard(card);
        setStep(2);
    };

    const handleOpponentSelect = (opponentId) => {
        onInquiry({
            target: opponentId,
            card: selectedCard
        });
        handleClose();
    };

    const handleClose = () => {
        setStep(1);
        setSelectedCard(null);
        onClose();
    };

    const handleBack = () => {
        setStep(1);
        setSelectedCard(null);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-fade-in">
            <div className="glass bg-gray-900 p-6 md:p-8 rounded-2xl max-w-3xl w-full border border-white/20 shadow-2xl relative overflow-hidden max-h-[90vh] flex flex-col">

                {/* Close Button */}
                <button
                    onClick={handleClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                {/* Header */}
                <div className="mb-6">
                    <h2 className="text-2xl md:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
                        {step === 1 ? 'Select Card to Ask For' : 'Select Opponent'}
                    </h2>
                    <p className="text-sm text-gray-400 mt-2">
                        {step === 1
                            ? '💡 Choose a card from a set you already have cards in'
                            : `Ask for ${selectedCard?.rank} of ${selectedCard?.suit}`}
                    </p>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                    {step === 1 && (
                        <div className="space-y-8 pb-4">
                            {/* Group by half-suit */}
                            {Array.from(new Set(availableCards.map(c => `${c.suit}_${RANKS_LOW.includes(c.rank) ? 'LOW' : 'HIGH'}`))).map(halfSuitKey => {
                                const [suit, level] = halfSuitKey.split('_');
                                const cardsInSuit = availableCards.filter(c =>
                                    c.suit === suit &&
                                    (level === 'LOW' ? RANKS_LOW.includes(c.rank) : RANKS_HIGH.includes(c.rank))
                                );

                                if (cardsInSuit.length === 0) return null;

                                return (
                                    <div key={halfSuitKey} className="space-y-3">
                                        <div className="flex items-center space-x-2 border-b border-white/10 pb-1">
                                            <span className={`text-xl ${SUIT_COLORS[suit]}`}>{SUIT_SYMBOLS[suit]}</span>
                                            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400">
                                                {suit} {level}
                                            </h3>
                                            <span className="text-[10px] text-gray-600 font-mono">({cardsInSuit.length} Missing)</span>
                                        </div>
                                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                                            {cardsInSuit.map((card, idx) => (
                                                <button
                                                    key={`${card.rank}_${card.suit}`}
                                                    onClick={() => handleCardSelect(card)}
                                                    className="aspect-[2/3] bg-gradient-to-br from-white to-gray-100 rounded-lg border-2 border-gray-300 hover:border-blue-500 hover:shadow-lg hover:shadow-blue-500/20 hover:scale-105 transition-all p-2 flex flex-col items-center justify-between group shadow-md"
                                                >
                                                    <div className="text-[10px] font-black text-gray-400 self-start group-hover:text-blue-600">{card.rank}</div>
                                                    <div className={`text-3xl ${SUIT_COLORS[card.suit]} drop-shadow-sm`}>
                                                        {SUIT_SYMBOLS[card.suit]}
                                                    </div>
                                                    <div className="text-[10px] font-black text-gray-400 self-end rotate-180 group-hover:text-blue-600">{card.rank}</div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {step === 2 && (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            {opponents.map(opponentId => {
                                const name = gameState.playerNames[opponentId];
                                const team = gameState.playerTeams[opponentId];
                                const cardCount = gameState.handSizes[opponentId];

                                return (
                                    <button
                                        key={opponentId}
                                        onClick={() => handleOpponentSelect(opponentId)}
                                        className={`p-6 rounded-xl border-2 transition-all hover:scale-105 ${team === 'A'
                                            ? 'border-blue-500 bg-blue-500/10 hover:bg-blue-500/20'
                                            : 'border-green-500 bg-green-500/10 hover:bg-green-500/20'
                                            }`}
                                    >
                                        <div className="text-center">
                                            <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center text-2xl font-bold mb-3 ${team === 'A' ? 'bg-blue-600' : 'bg-green-600'
                                                }`}>
                                                {name.substring(0, 1)}
                                            </div>
                                            <div className="font-bold text-white mb-1">{name}</div>
                                            <div className="text-xs text-gray-400">{cardCount} cards</div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {availableCards.length === 0 && step === 1 && (
                        <div className="text-center py-12 text-gray-400">
                            <div className="text-4xl mb-4">🎴</div>
                            <p>No cards available to ask for!</p>
                            <p className="text-sm mt-2">You have all cards in your half-suits.</p>
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-white/10">
                    {step === 2 && (
                        <button
                            onClick={handleBack}
                            className="px-5 py-2.5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors text-sm font-medium"
                        >
                            ← Back
                        </button>
                    )}
                    <button
                        onClick={handleClose}
                        className="px-5 py-2.5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors text-sm font-medium"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
};

export default InquiryModal;
