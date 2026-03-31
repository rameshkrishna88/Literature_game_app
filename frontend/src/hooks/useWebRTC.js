import { useEffect, useRef, useState, useCallback } from 'react';

const STUN_SERVERS = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:global.stun.twilio.com:3478' }
    ]
};

export const useWebRTC = (sessionId, playerId) => {
    const [localStream, setLocalStream] = useState(null);
    const [peers, setPeers] = useState({}); // { playerId: { stream, pc } }

    const peerConnections = useRef({}); // { targetId: RTCPeerConnection }

    // Initialize Local Media
    useEffect(() => {
        console.log("[WebRTC] Initializing local media...");

        const acquireMedia = async () => {
            const constraints = [
                { video: true, audio: true },
                { audio: true, video: false },
                { video: true, audio: false }
            ];

            for (const constraint of constraints) {
                try {
                    console.log(`[WebRTC] Attempting to acquire media with: ${JSON.stringify(constraint)}`);
                    const stream = await navigator.mediaDevices.getUserMedia(constraint);
                    console.log("[WebRTC] Local stream acquired successfully", constraint);
                    setLocalStream(stream);
                    return;
                } catch (err) {
                    console.warn(`[WebRTC] Failed to acquire media with ${JSON.stringify(constraint)}:`, err.name);
                }
            }
            console.error("[WebRTC] Could not acquire any media (mic or camera). Proceeding without local stream.");
        };

        acquireMedia();

        return () => {
            console.log("[WebRTC] Cleaning up streams and connections");
            if (localStream) {
                localStream.getTracks().forEach(track => track.stop());
            }
            Object.values(peerConnections.current).forEach(pc => pc.close());
        };
    }, []);

    // Effect to add tracks to ALL existing connections when localStream is acquired
    useEffect(() => {
        if (!localStream) return;

        console.log("[WebRTC] LocalStream available, syncing with active peers...");
        Object.entries(peerConnections.current).forEach(([targetId, pc]) => {
            const senders = pc.getSenders();
            localStream.getTracks().forEach(track => {
                // Only add if not already present
                const alreadyAdded = senders.some(s => s.track && s.track.kind === track.kind);
                if (!alreadyAdded) {
                    console.log(`[WebRTC] Adding ${track.kind} track to peer: ${targetId}`);
                    pc.addTrack(track, localStream);
                }
            });
        });
    }, [localStream]);

    const createPeerConnection = useCallback((targetId, socket) => {
        if (peerConnections.current[targetId]) return peerConnections.current[targetId];

        console.log(`[WebRTC] Creating PeerConnection for: ${targetId}`);
        const pc = new RTCPeerConnection(STUN_SERVERS);

        // Add tracks if we already have the stream
        if (localStream) {
            localStream.getTracks().forEach(track => {
                console.log(`[WebRTC] Adding ${track.kind} track (at creation) to peer: ${targetId}`);
                pc.addTrack(track, localStream);
            });
        }

        pc.onicecandidate = (event) => {
            if (event.candidate && socket.readyState === WebSocket.OPEN) {
                socket.send(JSON.stringify({
                    type: "SIGNAL",
                    payload: {
                        target: targetId,
                        signal: { type: 'candidate', candidate: event.candidate }
                    }
                }));
            }
        };

        pc.ontrack = (event) => {
            console.log(`[WebRTC] Received remote track from: ${targetId}`);
            const remoteStream = event.streams[0];
            setPeers(prev => ({
                ...prev,
                [targetId]: { stream: remoteStream, pc }
            }));
        };

        pc.oniceconnectionstatechange = () => {
            console.log(`[WebRTC] ICE Connection State for ${targetId}: ${pc.iceConnectionState}`);
            if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
                // Clean up peer if disconnected
                setPeers(prev => {
                    const newPeers = { ...prev };
                    delete newPeers[targetId];
                    return newPeers;
                });
                if (peerConnections.current[targetId]) {
                    peerConnections.current[targetId].close();
                    delete peerConnections.current[targetId];
                }
            }
        };

        peerConnections.current[targetId] = pc;
        return pc;
    }, [localStream]);

    const signalingQueue = useRef({}); // { targetId: Promise }

    const handleSignal = useCallback(async (payload, socket) => {
        const { sender, signal } = payload;
        if (!signal) return;

        // Ensure signals for the same peer are processed sequentially
        const currentQueue = signalingQueue.current[sender] || Promise.resolve();

        signalingQueue.current[sender] = currentQueue.then(async () => {
            console.log(`[WebRTC] Processing signal: ${signal.type} from ${sender}. Current State: ${peerConnections.current[sender]?.signalingState}`);

            let pc = peerConnections.current[sender];
            if (!pc) {
                pc = createPeerConnection(sender, socket);
            }

            try {
                if (signal.type === 'offer') {
                    // Handle Glare: If we are 'polite' (idA > idB) and have an offer out, roll back
                    const isPolite = playerId > sender;
                    if (pc.signalingState !== 'stable') {
                        if (!isPolite) {
                            console.warn(`[WebRTC] Glare detected. I am impolite, ignoring offer from ${sender}`);
                            return;
                        }
                        console.log(`[WebRTC] Glare detected. I am polite, rolling back to handle offer from ${sender}`);
                        await Promise.all([
                            pc.setLocalDescription({ type: "rollback" }),
                            pc.setRemoteDescription(new RTCSessionDescription(signal.sdp || signal))
                        ]);
                    } else {
                        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp || signal));
                    }

                    const answer = await pc.createAnswer();
                    await pc.setLocalDescription(answer);

                    socket.send(JSON.stringify({
                        type: "SIGNAL",
                        payload: {
                            target: sender,
                            signal: { type: 'answer', sdp: answer }
                        }
                    }));
                } else if (signal.type === 'answer') {
                    if (pc.signalingState === 'have-local-offer') {
                        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp || signal));
                    } else {
                        console.warn(`[WebRTC] Received answer for ${sender} in state ${pc.signalingState}. Ignoring.`);
                    }
                } else if (signal.type === 'candidate') {
                    if (signal.candidate) {
                        try {
                            // Only add candidate if remote description is set or it's allowed by state
                            if (pc.remoteDescription) {
                                await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
                            } else {
                                console.log(`[WebRTC] Buffering candidate from ${sender} (remoteDescription not set)`);
                            }
                        } catch (e) {
                            console.error(`[WebRTC] Error adding ICE candidate from ${sender}:`, e);
                        }
                    }
                }
            } catch (e) {
                console.error(`[WebRTC] Signaling Processing Error for ${sender}:`, e);
            }
        });
    }, [createPeerConnection, playerId]);

    const connectToPeer = useCallback(async (targetId, socket) => {
        console.log(`[WebRTC] Initiating connection to: ${targetId}`);
        const pc = createPeerConnection(targetId, socket);
        try {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);

            socket.send(JSON.stringify({
                type: "SIGNAL",
                payload: {
                    target: targetId,
                    signal: { type: 'offer', sdp: offer }
                }
            }));
        } catch (e) {
            console.error(`[WebRTC] Error connecting to peer ${targetId}:`, e);
        }
    }, [createPeerConnection]);

    return { localStream, peers, handleSignal, connectToPeer };
};
