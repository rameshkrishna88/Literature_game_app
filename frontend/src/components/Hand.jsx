import React from 'react';
import { useGameStore } from '../store/gameStore';
import Card from './Card';

const Hand = ({ onCardClick }) => {
    const { hand } = useGameStore();
    const [isCollapsed, setIsCollapsed] = React.useState(false);

    if (isCollapsed) {
        return (
            <div className="fixed bottom-4 right-4 z-50">
                <button
                    onClick={() => setIsCollapsed(false)}
                    className="bg-brand-accent text-white px-4 py-2 rounded-full shadow-2xl font-bold flex items-center space-x-2 animate-pulse hover:scale-110 active:scale-95 transition-all"
                >
                    <span>🎴 VIEW HAND</span>
                    <span className="bg-black/20 px-2 py-0.5 rounded-full text-xs">{hand.length}</span>
                </button>
            </div>
        );
    }

    return (
        <div className="relative w-full flex flex-col items-center">
            {/* Collapse Toggle */}
            <button
                onClick={() => setIsCollapsed(true)}
                className="mb-2 bg-white/10 hover:bg-white/20 text-white/40 hover:text-white/80 py-1 px-3 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all"
            >
                ↓ Collapse Hand
            </button>

            <div className="w-full flex justify-center items-end pb-4 pl-12 overflow-x-visible">
                <div className="flex -space-x-8 md:-space-x-12 hover:space-x-2 transition-all duration-500 py-4 px-4">
                    {hand.map((card, index) => (
                        <Card
                            key={`${card.rank}-${card.suit}`}
                            card={card}
                            index={index}
                            onClick={onCardClick}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Hand;
