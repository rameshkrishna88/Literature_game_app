import React, { useState, useRef, useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

const Chat = ({ onSendMessage }) => {
    const { chatMessages, playerName } = useGameStore();
    const [message, setMessage] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (isOpen) {
            scrollToBottom();
        }
    }, [chatMessages, isOpen]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (message.trim()) {
            onSendMessage(message);
            setMessage('');
        }
    };

    return (
        <div className={`fixed bottom-24 right-4 z-50 flex flex-col transition-all duration-300 ${isOpen ? 'w-80 h-96' : 'w-12 h-12'}`}>
            {isOpen ? (
                <div className="flex flex-col h-full bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
                    {/* Header */}
                    <div className="p-3 border-b border-white/5 bg-white/5 flex justify-between items-center">
                        <span className="text-xs font-black uppercase tracking-widest text-blue-400">Game Chat</span>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="text-gray-400 hover:text-white transition-colors"
                        >
                            ✕
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin scrollbar-thumb-white/10">
                        {chatMessages.length === 0 && (
                            <div className="h-full flex items-center justify-center text-gray-600 italic text-xs">
                                No messages yet...
                            </div>
                        )}
                        {chatMessages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex flex-col ${msg.senderName === playerName ? 'items-end' : 'items-start'}`}
                            >
                                <span className="text-[9px] font-bold text-gray-500 mb-0.5 uppercase tracking-tighter">
                                    {msg.senderName}
                                </span>
                                <div className={`px-3 py-1.5 rounded-2xl max-w-[85%] text-xs shadow-sm ${msg.senderName === playerName
                                        ? 'bg-blue-600 text-white rounded-tr-none'
                                        : 'bg-white/10 text-gray-200 rounded-tl-none'
                                    }`}>
                                    {msg.text}
                                </div>
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <form onSubmit={handleSubmit} className="p-3 border-t border-white/5 bg-black/20">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Type a message..."
                                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                            <button
                                type="submit"
                                className="bg-blue-600 hover:bg-blue-500 text-white p-1.5 rounded-xl transition-all active:scale-95"
                            >
                                ➔
                            </button>
                        </div>
                    </form>
                </div>
            ) : (
                <button
                    onClick={() => setIsOpen(true)}
                    className="w-12 h-12 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl shadow-xl flex items-center justify-center text-xl transition-all hover:scale-110 active:scale-90 border border-white/20"
                >
                    💬
                </button>
            )}
        </div>
    );
};

export default Chat;
