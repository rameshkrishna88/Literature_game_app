import React, { useState, useMemo, useEffect } from 'react';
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

const ClaimModal = ({ isOpen, onClose, onClaim }) => {
    const { gameState, playerId, hand } = useGameStore();
    const [step, setStep] = useState(1); // 1: Select Half-Suit, 2: Assign Cards
    const [selectedHalfSuit, setSelectedHalfSuit] = useState('');
    const [cardMapping, setCardMapping] = useState({});

    // All half-suits
    const allHalfSuits = useMemo(() => {
        const suits = [];
        SUITS.forEach(s => {
            suits.push({ id: `${s}_LOW`, suit: s, level: 'LOW' });
            suits.push({ id: `${s}_HIGH`, suit: s, level: 'HIGH' });
        });
        return suits;
    }, []);

    // My teammates (and me)
    const myTeamPlayers = useMemo(() => {
        if (!gameState) return [];
        const myTeam = gameState.playerTeams[playerId];
        return Object.keys(gameState.playerTeams).filter(pid =>
            gameState.playerTeams[pid] === myTeam
        );
    }, [gameState, playerId]);

    // Cards in selected half-suit
    const cardsInSuit = useMemo(() => {
        if (!selectedHalfSuit) return [];
        const [suit, level] = selectedHalfSuit.split('_');
        const ranks = level === 'LOW' ? RANKS_LOW : RANKS_HIGH;
        return ranks.map(rank => ({ rank, suit, id: `${rank} of ${suit}` }));
    }, [selectedHalfSuit]);

    // Count how many cards I have in each half-suit
    const halfSuitProgress = useMemo(() => {
        const progress = {};
        allHalfSuits.forEach(hs => {
            const [suit, level] = hs.id.split('_');
            const ranks = level === 'LOW' ? RANKS_LOW : RANKS_HIGH;
            const count = hand.filter(c =>
                c.suit === suit && ranks.includes(c.rank)
            ).length;
            progress[hs.id] = count;
        });
        return progress;
    }, [hand, allHalfSuits]);

    // Initialize mapping when half-suit selected
    useEffect(() => {
        if (!selectedHalfSuit) {
            setCardMapping({});
            return;
        }

        const initialMapping = {};
        const [suit, level] = selectedHalfSuit.split('_');
        hand.forEach(card => {
            const isLow = RANKS_LOW.includes(card.rank);
            if (card.suit === suit && ((level === 'LOW' && isLow) || (level === 'HIGH' && !isLow))) {
                const key = `${card.rank} of ${card.suit}`;
                initialMapping[key] = playerId;
            }
        });
        setCardMapping(initialMapping);
    }, [selectedHalfSuit, hand, playerId]);

    const handleHalfSuitSelect = (halfSuitId) => {
        setSelectedHalfSuit(halfSuitId);
        setStep(2);
    };

    const handleCardAssign = (cardId, teammateId) => {
        setCardMapping(prev => ({ ...prev, [cardId]: teammateId }));
    };

    const handleSubmit = () => {
        if (Object.keys(cardMapping).length < 6) return;
        onClaim(cardMapping, selectedHalfSuit);
        handleClose();
    };

    const handleClose = () => {
        setStep(1);
        setSelectedHalfSuit('');
        setCardMapping({});
        onClose();
    };

    const handleBack = () => {
        setStep(1);
        setSelectedHalfSuit('');
        setCardMapping({});
    };

    const assignedCount = Object.keys(cardMapping).length;
    const canSubmit = assignedCount === 6;

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-fade-in">
            <div className="glass bg-gray-900 p-6 md:p-8 rounded-2xl max-w-4xl w-full border border-white/20 shadow-2xl relative overflow-hidden max-h-[90vh] flex flex-col">

                {/* Close Button */}
                <button
                    onClick={handleClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors z-10"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                {/* Header */}
                <div className="mb-6">
                    <h2 className="text-2xl md:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-amber-600">
                        {step === 1 ? 'Select Half-Suit to Claim' : 'Assign Cards to Teammates'}
                    </h2>
                    <p className="text-sm text-gray-400 mt-2">
                        {step === 1
                            ? '💡 Choose a set where you know all 6 card locations'
                            : `Claiming ${selectedHalfSuit?.replace('_', ' ')} - Assign all 6 cards (${assignedCount}/6)`}
                    </p>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto">
                    {step === 1 && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {allHalfSuits.map(hs => {
                                const myCards = halfSuitProgress[hs.id];
                                const hasCards = myCards > 0;

                                return (
                                    <button
                                        key={hs.id}
                                        onClick={() => handleHalfSuitSelect(hs.id)}
                                        className={`p-4 rounded-xl border-2 transition-all hover:scale-105 ${hasCards
                                            ? 'border-yellow-500 bg-yellow-500/10 hover:bg-yellow-500/20'
                                            : 'border-gray-600 bg-gray-800/50 hover:bg-gray-700/50'
                                            }`}
                                    >
                                        <div className="text-center">
                                            <div className={`text-5xl mb-2 ${SUIT_COLORS[hs.suit]}`}>
                                                {SUIT_SYMBOLS[hs.suit]}
                                            </div>
                                            <div className="text-xs font-bold text-white mb-1">
                                                {hs.level}
                                            </div>
                                            <div className={`text-sm ${hasCards ? 'text-yellow-400' : 'text-gray-500'}`}>
                                                {myCards}/6 cards
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4">
                            {/* Progress Bar */}
                            <div className="bg-gray-800 rounded-full h-3 overflow-hidden mb-6">
                                <div
                                    className="bg-gradient-to-r from-yellow-500 to-amber-600 h-full transition-all duration-300"
                                    style={{ width: `${(assignedCount / 6) * 100}%` }}
                                />
                            </div>

                            {/* Card Assignment Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {cardsInSuit.map(card => {
                                    const isMyCard = hand.some(h => `${h.rank} of ${h.suit}` === card.id);
                                    const assignedTo = cardMapping[card.id];

                                    return (
                                        <div
                                            key={card.id}
                                            className={`flex items-center space-x-3 p-3 rounded-lg border ${isMyCard
                                                ? 'border-green-500 bg-green-500/10'
                                                : 'border-white/10 bg-black/20'
                                                }`}
                                        >
                                            {/* Card Display */}
                                            <div className="flex-shrink-0 w-12 h-16 bg-gradient-to-br from-white to-gray-100 rounded border-2 border-gray-300 flex flex-col items-center justify-between p-1">
                                                <div className="text-[8px] font-bold text-gray-700">{card.rank}</div>
                                                <div className={`text-2xl ${SUIT_COLORS[card.suit]}`}>
                                                    {SUIT_SYMBOLS[card.suit]}
                                                </div>
                                            </div>

                                            {/* Card Info */}
                                            <div className="flex-1">
                                                <div className="text-xs font-bold text-gray-300">{card.rank}</div>
                                                {isMyCard && (
                                                    <div className="text-[10px] text-green-400">✓ You have this</div>
                                                )}
                                            </div>

                                            {/* Teammate Selector */}
                                            <div className="flex space-x-2">
                                                {myTeamPlayers.map(pid => {
                                                    const name = gameState.playerNames[pid];
                                                    const isSelected = assignedTo === pid;
                                                    const isMe = pid === playerId;
                                                    const isLocked = isMyCard && isMe;

                                                    return (
                                                        <button
                                                            key={pid}
                                                            onClick={() => !isLocked && handleCardAssign(card.id, pid)}
                                                            disabled={isLocked}
                                                            className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold transition-all ${isSelected
                                                                ? 'bg-yellow-500 text-black ring-2 ring-yellow-400 scale-110'
                                                                : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                                                                } ${isLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                                            title={isMe ? 'ME' : name}
                                                        >
                                                            {name.substring(0, 1)}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="flex justify-between items-center mt-6 pt-4 border-t border-white/10">
                    <div>
                        {step === 2 && (
                            <button
                                onClick={handleBack}
                                className="px-5 py-2.5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors text-sm font-medium"
                            >
                                ← Back
                            </button>
                        )}
                    </div>
                    <div className="flex space-x-3">
                        <button
                            onClick={handleClose}
                            className="px-5 py-2.5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors text-sm font-medium"
                        >
                            Cancel
                        </button>
                        {step === 2 && (
                            <button
                                onClick={handleSubmit}
                                disabled={!canSubmit}
                                className={`px-6 py-2.5 rounded-lg font-bold shadow-lg transition-all ${canSubmit
                                    ? 'bg-gradient-to-r from-yellow-600 to-amber-600 hover:from-yellow-500 hover:to-amber-500 text-white shadow-yellow-500/25 transform active:scale-95'
                                    : 'bg-gray-700 text-gray-500 cursor-not-allowed opacity-50'
                                    }`}
                            >
                                Declare Claim
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ClaimModal;
