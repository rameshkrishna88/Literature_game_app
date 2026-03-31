import React, { useState } from 'react';

const TutorialOverlay = ({ onClose }) => {
    const [step, setStep] = useState(0);

    const steps = [
        {
            title: "Welcome to Literature!",
            content: "A strategic card game where teams compete to claim half-suits by knowing card locations.",
            icon: "🎴"
        },
        {
            title: "Game Setup",
            content: "6 players, 2 teams (A & B). Each player gets 8 cards. Teams sit alternating around the table.",
            icon: "👥"
        },
        {
            title: "Half-Suits",
            content: "The deck has 8 half-suits: Low (2-7) and High (9-A) for each suit. Each half-suit has 6 cards.",
            icon: "🃏"
        },
        {
            title: "Asking for Cards",
            content: "On your turn, ask an opponent for a specific card. You can only ask for cards from half-suits you already have cards in!",
            icon: "❓"
        },
        {
            title: "Successful Ask",
            content: "If they have it, you get the card and keep your turn. If not, they get the turn.",
            icon: "✅"
        },
        {
            title: "Claiming Sets",
            content: "When you know where all 6 cards of a half-suit are among your teammates, you can claim it!",
            icon: "🏆"
        },
        {
            title: "Winning",
            content: "First team to claim 5 half-suits wins the game. Good luck!",
            icon: "🎉"
        }
    ];

    const currentStep = steps[step];
    const isLastStep = step === steps.length - 1;

    const handleNext = () => {
        if (isLastStep) {
            onClose();
        } else {
            setStep(step + 1);
        }
    };

    const handlePrevious = () => {
        if (step > 0) {
            setStep(step - 1);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[300] p-4 animate-fade-in">
            <div className="glass bg-gray-900 p-8 md:p-12 rounded-3xl max-w-2xl w-full border border-white/20 shadow-2xl relative overflow-hidden">

                {/* Progress Dots */}
                <div className="flex justify-center space-x-2 mb-8">
                    {steps.map((_, idx) => (
                        <div
                            key={idx}
                            className={`w-2 h-2 rounded-full transition-all ${idx === step
                                    ? 'bg-blue-500 w-8'
                                    : idx < step
                                        ? 'bg-blue-500/50'
                                        : 'bg-gray-600'
                                }`}
                        />
                    ))}
                </div>

                {/* Content */}
                <div className="text-center mb-8">
                    <div className="text-6xl mb-4 animate-bounce">{currentStep.icon}</div>
                    <h2 className="text-3xl font-bold text-white mb-4">{currentStep.title}</h2>
                    <p className="text-lg text-gray-300 leading-relaxed">{currentStep.content}</p>
                </div>

                {/* Navigation */}
                <div className="flex justify-between items-center">
                    <button
                        onClick={handlePrevious}
                        disabled={step === 0}
                        className={`px-6 py-3 rounded-lg font-medium transition-all ${step === 0
                                ? 'text-gray-600 cursor-not-allowed'
                                : 'text-white hover:bg-white/10'
                            }`}
                    >
                        ← Previous
                    </button>

                    <div className="text-sm text-gray-500">
                        {step + 1} / {steps.length}
                    </div>

                    <button
                        onClick={handleNext}
                        className="px-8 py-3 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold shadow-lg shadow-blue-500/20 transform hover:-translate-y-1 transition-all"
                    >
                        {isLastStep ? "Let's Play!" : 'Next →'}
                    </button>
                </div>

                {/* Skip Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
        </div>
    );
};

export default TutorialOverlay;
