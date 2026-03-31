import React, { useEffect, useRef } from 'react';

const VideoPlayer = ({ stream, isLocal, playerName }) => {
    const videoRef = useRef(null);

    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    return (
        <div className="relative group aspect-video">
            <video
                ref={videoRef}
                autoPlay
                muted={isLocal} // Mute local to avoid feedback
                playsInline
                className={`
                    w-full h-full object-cover rounded-xl 
                    border-2 ${isLocal ? 'border-blue-500' : 'border-white/10'} 
                    shadow-lg bg-black/50 transition-all group-hover:border-white/30
                `}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent rounded-xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="absolute bottom-2 left-2 text-[10px] md:text-xs font-black text-white shadow-black drop-shadow-md truncate max-w-[90%] uppercase tracking-widest px-2 py-0.5 bg-black/40 backdrop-blur-md rounded-lg">
                {isLocal ? "Me" : playerName}
            </div>

            {/* Status Indicator */}
            <div className={`absolute top-2 right-2 w-2 h-2 rounded-full border border-white/20 ${isLocal ? 'bg-blue-500' : 'bg-green-500'} shadow-lg`}></div>
        </div>
    );
};

const VideoGrid = ({ localStream, peers, players }) => {
    const totalVideos = (localStream ? 1 : 0) + Object.keys(peers).length;

    // Determine grid columns based on number of participants
    const gridCols = totalVideos <= 2 ? 'grid-cols-1 md:grid-cols-2' :
        totalVideos <= 4 ? 'grid-cols-2' :
            'grid-cols-2 md:grid-cols-3 lg:grid-cols-4';

    return (
        <div className="fixed top-24 left-6 z-30 pointer-events-none">
            <div className={`grid ${gridCols} gap-4 w-[280px] md:w-[450px] lg:w-[600px] pointer-events-auto`}>
                {/* Local Video */}
                {localStream && (
                    <VideoPlayer stream={localStream} isLocal={true} playerName="Me" />
                )}

                {/* Remote Peers */}
                {Object.entries(peers).map(([pid, { stream }]) => (
                    <VideoPlayer
                        key={pid}
                        stream={stream}
                        isLocal={false}
                        playerName={players[pid] || pid}
                    />
                ))}
            </div>
        </div>
    );
};

export default VideoGrid;
