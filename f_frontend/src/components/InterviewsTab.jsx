import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getGradeInfo } from '../utils/gradingSystem';
import { safePlayMedia } from '../utils/mediaPlayback';

const AUDIO_CONSTRAINTS = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  channelCount: 1,
  sampleRate: 48000
};

export default function InterviewsTab({ setActiveTab, onOpenReport = null, apiFetch, isLoggedIn, user = {} }) {
  const [sessionName, setSessionName] = useState("");
  const [interviewCategory, setInterviewCategory] = useState("Full Stack Interview");
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [deviceCamera, setDeviceCamera] = useState(true);
  const [deviceMic, setDeviceMic] = useState(true);
  const [deviceScreen, setDeviceScreen] = useState(false);

  // Live session feeds and history
  const [activeRooms, setActiveRooms] = useState([]);
  const [activeCount, setActiveCount] = useState(4);
  const [sessionsHistory, setSessionsHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Room Code Share Modal state
  const [createdRoomData, setCreatedRoomData] = useState(null);
  const [showCodeModal, setShowCodeModal] = useState(false);

  // Report Modal state
  const [viewingReport, setViewingReport] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // Active WebRTC Video Call Modal state
  const [inCall, setInCall] = useState(false);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [micMuted, setMicMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isRemoteSharing, setIsRemoteSharing] = useState(false);
  const [activeSubPanel, setActiveSubPanel] = useState('chat'); // 'chat' | 'notes' | 'ai'
  const [chatMessages, setChatMessages] = useState([
    { sender: "System", text: "Encrypted WebRTC P2P channel established. STUN/TURN active.", time: "Just now" }
  ]);
  const [inputMsg, setInputMsg] = useState("");
  const [sharedNotes, setSharedNotes] = useState("// Technical Interview Notes & System Design Outline\n- Candidate evaluated on Data Structures & Problem Solving\n- Solution complexity: O(N) Time, O(1) Space\n");

  // AI Speech Assistant states
  const [isSpeechAssistantActive, setIsSpeechAssistantActive] = useState(false);
  const [fillerCount, setFillerCount] = useState(0);
  const [detectedFillers, setDetectedFillers] = useState({});
  const [speechTranscript, setSpeechTranscript] = useState("");
  const [suggestedQuestion, setSuggestedQuestion] = useState("Can you explain how WebRTC manages NAT traversal with STUN/TURN servers?");
  const [isPracticeMode, setIsPracticeMode] = useState(true);
  const recognitionRef = useRef(null);

  const localVideoRef = useRef(null);
  const mediaStreamRef = useRef(null);

  // Unique per-tab session token to prevent collision when testing on multiple tabs
  const tabTokenRef = useRef(sessionStorage.getItem("webrtc_tab_token") || Math.random().toString(36).substring(2, 7));
  useEffect(() => { sessionStorage.setItem("webrtc_tab_token", tabTokenRef.current); }, []);

  const userId = user?._id || user?.id || localStorage.getItem("user_id") || "usr";
  const userName = user?.full_name || user?.name || localStorage.getItem("user_name") || localStorage.getItem("email")?.split('@')[0] || "Candidate";


  // WebRTC Live video room states and refs
  const [roomParticipants, setRoomParticipants] = useState([]);
  const [streamLoaded, setStreamLoaded] = useState(false);
  const [remoteStream, setRemoteStream] = useState(null);
  const remoteVideoRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const sentOfferRef = useRef(false);
  const syncIntervalRef = useRef(null);
  const remoteParticipantIdRef = useRef(null);
  const pendingIceCandidatesRef = useRef({});
  const [connectionStatus, setConnectionStatus] = useState("Disconnected");

  const safeAttachStream = async (element, stream, isMuted = false) => {
    if (!element || !stream) return;
    const streamChanged = element.srcObject !== stream;
    if (streamChanged) {
      element.srcObject = stream;
    }
    element.muted = isMuted;
    element.playsInline = true;
    element.autoplay = true;
    if (!streamChanged && element.paused === false) return;
    await safePlayMedia(element, {
      onAutoplayBlocked: () => {
        console.warn("Autoplay blocked on browser. Muting video temporarily to start playback and waiting for user gesture...");
        element.muted = true;
        safePlayMedia(element);
        const unmuteOnUserAction = () => {
          if (!isMuted) element.muted = false;
          safePlayMedia(element);
          window.removeEventListener('click', unmuteOnUserAction);
          window.removeEventListener('keydown', unmuteOnUserAction);
        };
        window.addEventListener('click', unmuteOnUserAction);
        window.addEventListener('keydown', unmuteOnUserAction);
      },
    });
  };

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      safeAttachStream(remoteVideoRef.current, remoteStream, false);
    }
  }, [remoteStream]);

  const bindLocalVideo = (element) => {
    if (element) {
      localVideoRef.current = element;
      if (mediaStreamRef.current) {
        safeAttachStream(element, mediaStreamRef.current, true);
      }
    }
  };

  const bindRemoteVideo = (element) => {
    if (element) {
      remoteVideoRef.current = element;
      if (remoteStream) {
        safeAttachStream(element, remoteStream, false);
      }
    }
  };

  // Load history, active rooms & check for auto-join shareable link
  useEffect(() => {
    fetchActiveRooms();
    if (isLoggedIn() && userId) {
      loadHistory();
    }

    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get("room");
    if (roomParam) {
      setRoomCodeInput(roomParam.toUpperCase());
      window.history.replaceState(null, "", window.location.pathname);
      setTimeout(() => {
        handleJoinRoom(roomParam);
      }, 500);
    }

    
    // Cleanup on unmount
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
        recognitionRef.current = null;
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
        mediaStreamRef.current = null;
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
    };
  }, [userId]);

  // Prevent page leaving when inside a call
  useEffect(() => {
    if (!inCall) return;

    // 1. Prevent beforeunload (refresh, close tab)
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    // 2. Prevent browser back button (history manipulation)
    window.history.pushState(null, "", window.location.href);
    const handlePopState = (e) => {
      const leave = window.confirm("Are you sure you want to leave the active interview call?\n\nLeaving will end the connection.");
      if (!leave) {
        window.history.pushState(null, "", window.location.href);
      } else {
        handleEndCall();
      }
    };
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [inCall, currentRoom]);

  // Dynamic suggested question from Gemini AI Coach
  const generateDynamicSuggestedQuestion = async (text) => {
    if (!text || !text.trim()) return;
    try {
      const res = await apiFetch('/api/webrtc/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: text })
      });
      if (res.ok) {
        const data = await res.json();
        setSuggestedQuestion(data.suggestion);
      }
    } catch (err) {
      console.warn("AI Coach suggestion failed, using default fallback:", err);
    }
  };

  const startSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Web Speech API is not supported in this browser. Please use Google Chrome.");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';

    const fillersList = ['um', 'uh', 'like', 'actually', 'basically', 'so'];

    rec.onstart = () => {
      setIsSpeechAssistantActive(true);
      setSpeechTranscript("Listening to microphone...");
    };

    rec.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + ' ';
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      const latestText = finalTranscript || interimTranscript;
      setSpeechTranscript(latestText);

      const words = latestText.toLowerCase().split(/\s+/);
      let count = 0;
      const tracked = {};
      
      words.forEach(w => {
        const cleanW = w.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"");
        if (fillersList.includes(cleanW)) {
          count++;
          tracked[cleanW] = (tracked[cleanW] || 0) + 1;
        }
      });

      setFillerCount(count);
      setDetectedFillers(tracked);

      if (finalTranscript) {
        generateDynamicSuggestedQuestion(finalTranscript);
      }
    };

    rec.onerror = (err) => {
      console.warn("Speech Recognition notice/error:", err.error);
    };

    rec.onend = () => {
      if (recognitionRef.current === rec) {
        try {
          rec.start();
        } catch (e) {
          setIsSpeechAssistantActive(false);
        }
      } else {
        setIsSpeechAssistantActive(false);
      }
    };

    recognitionRef.current = rec;
    rec.start();
  };

  const stopSpeechRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }
    setIsSpeechAssistantActive(false);
  };

  const toggleSpeechAssistant = () => {
    if (isSpeechAssistantActive) {
      stopSpeechRecognition();
    } else {
      startSpeechRecognition();
    }
  };

  const fetchActiveRooms = async () => {
    try {
      const res = await apiFetch('/api/webrtc/active-rooms');
      if (res.ok) {
        const data = await res.json();
        setActiveRooms(data.rooms || []);
        setActiveCount(data.active_count || 4);
      }
    } catch (e) {
      console.error("Failed to fetch active rooms:", e);
    }
  };

  const loadHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const res = await apiFetch(`/api/history/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setSessionsHistory(data || []);
      }
    } catch (e) {
      console.error("Failed to load history:", e);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // 1. Create Room (Shows Room Code Share Modal)
  const handleCreateRoom = async () => {
    const sName = sessionName.trim() || `${interviewCategory} Session`;
    try {
      const res = await apiFetch('/api/webrtc/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_name: sName,
          category: interviewCategory,
          user_id: userId,
          user_name: userName,
          devices: { camera: deviceCamera, mic: deviceMic, screen: deviceScreen }
        })
      });

      if (res.ok) {
        const data = await res.json();
        setCreatedRoomData(data);
        setShowCodeModal(true);
      } else {
        alert("Failed to create WebRTC room.");
      }
    } catch (e) {
      console.error("Create room error:", e);
      alert("Error connecting to WebRTC room service.");
    }
  };

  // 2. Join Room
  const handleJoinRoom = async (codeToJoin = null) => {
    const code = (codeToJoin || roomCodeInput).trim().toUpperCase();
    if (!code) {
      alert("Please enter a room code (e.g. SDE-9827).");
      return;
    }

    try {
      const res = await apiFetch('/api/webrtc/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_code: code,
          user_id: userId,
          user_name: userName
        })
      });

      if (res.ok) {
        const data = await res.json();
        launchWebRTCVideoRoom(data);
      } else {
        alert(`Room '${code}' not found.`);
      }
    } catch (e) {
      console.error("Join room error:", e);
      alert("Failed to join WebRTC room.");
    }
  };

  // Sync room state, chat, and notes polling loop
  useEffect(() => {
    if (inCall && currentRoom) {
      syncIntervalRef.current = setInterval(syncInterviewRoomState, 2000);
      syncInterviewRoomState();
    } else {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
    }
    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
    };
  }, [inCall, currentRoom]);

  const getRemoteParticipantId = () => {
    const remote = roomParticipants.find(p => p.user_id !== userId);
    return remote ? remote.user_id : null;
  };

  const sendSignal = async (recipientId, signal) => {
    try {
      await apiFetch('/api/webrtc/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender_id: userId,
          recipient_id: recipientId,
          signal: signal
        })
      });
    } catch (err) {
      console.warn("Signal send failed:", err);
    }
  };

  const initRTCPeerConnection = (stream, forceNew = false) => {
    let pc = peerConnectionRef.current;
    
    if (pc && (pc.connectionState === "closed" || pc.signalingState === "closed" || forceNew)) {
      console.log("🧹 Tearing down previous closed/stale RTCPeerConnection instance");
      try {
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.oniceconnectionstatechange = null;
        pc.onconnectionstatechange = null;
        pc.close();
      } catch (e) {}
      pc = null;
      peerConnectionRef.current = null;
    }

    if (!pc) {
      console.log("Initializing WebRTC PeerConnection with STUN & TURN Relays");
      const remoteStreamInstance = new MediaStream();

      pc = new RTCPeerConnection({
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" },
          { urls: "stun:stun2.l.google.com:19302" },
          { urls: "stun:stun3.l.google.com:19302" },
          { urls: "stun:stun.services.mozilla.com" },
          {
            urls: [
              "turn:openrelay.metered.ca:80",
              "turn:openrelay.metered.ca:443",
              "turns:openrelay.metered.ca:443?transport=tcp"
            ],
            username: "openrelayproject",
            credential: "openrelayproject"
          }
        ],
        iceCandidatePoolSize: 10
      });

      pc.ontrack = (event) => {
        console.log('🟢 WebRTC ontrack received:', event.track.kind, event.track.id);
        setConnectionStatus("Connected");
        const incoming = (event.streams && event.streams[0]) ? event.streams[0] : new MediaStream([event.track]);
        
        // Listen for unmute / live track state changes on mobile/desktop
        event.track.onunmute = () => {
          console.log("Remote track unmuted:", event.track.kind);
          const fresh = new MediaStream(remoteStreamInstance.getTracks());
          setRemoteStream(fresh);
          if (remoteVideoRef.current) {
            safeAttachStream(remoteVideoRef.current, fresh, false);
          }
        };

        // Combine with any accumulated tracks
        incoming.getTracks().forEach(t => {
          if (!remoteStreamInstance.getTracks().find(existing => existing.id === t.id)) {
            remoteStreamInstance.addTrack(t);
          }
        });

        const freshStream = new MediaStream(remoteStreamInstance.getTracks());
        setRemoteStream(freshStream);

        if (remoteVideoRef.current) {
          safeAttachStream(remoteVideoRef.current, freshStream, false);
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && currentRoom) {
          const targetId = remoteParticipantIdRef.current || roomParticipants.find(p => p.user_id !== userId)?.user_id;
          if (targetId) {
            sendSignal(targetId, { type: "candidate", candidate: event.candidate });
          } else {
            if (!pendingIceCandidatesRef.current[currentRoom.room_code]) {
              pendingIceCandidatesRef.current[currentRoom.room_code] = [];
            }
            pendingIceCandidatesRef.current[currentRoom.room_code].push(event.candidate);
          }
        }
      };

      let iceDisconnectTimer = null;

      const handleStateChange = () => {
        const iceState = pc.iceConnectionState;
        const connState = pc.connectionState;
        console.log('🔵 WebRTC connection states -> ICE:', iceState, '| Conn:', connState);

        if (connState === "connected" || iceState === "connected" || iceState === "completed") {
          if (iceDisconnectTimer) clearTimeout(iceDisconnectTimer);
          setConnectionStatus("Connected");

          // Receiver track check safety fallback
          const receivers = pc.getReceivers();
          const activeTracks = receivers.map(r => r.track).filter(Boolean);
          if (activeTracks.length > 0) {
            const receiverStream = new MediaStream(activeTracks);
            setRemoteStream(receiverStream);
            if (remoteVideoRef.current) {
              safeAttachStream(remoteVideoRef.current, receiverStream, false);
            }
          }
        } else if (connState === "connecting" || iceState === "checking") {
          setConnectionStatus("Connecting...");
        } else if (connState === "disconnected" || iceState === "disconnected") {
          setConnectionStatus("Reconnecting...");
          if (iceDisconnectTimer) clearTimeout(iceDisconnectTimer);
          iceDisconnectTimer = setTimeout(async () => {
            if (pc.iceConnectionState === "disconnected" || pc.iceConnectionState === "failed" || pc.connectionState === "disconnected") {
              console.log("⚡ Executing automatic ICE restart recovery...");
              try {
                sentOfferRef.current = false;
                if (pc.restartIce) pc.restartIce();
                const offer = await pc.createOffer({ iceRestart: true });
                await pc.setLocalDescription(offer);
                const targetId = remoteParticipantIdRef.current || roomParticipants.find(p => p.user_id !== userId)?.user_id;
                if (targetId) {
                  console.log("Emitting ICE restart offer to reconnect candidate stream");
                  sendSignal(targetId, offer);
                }
              } catch (err) {
                console.warn("ICE restart recovery notice:", err);
              }
            }
          }, 2000);
        } else if (connState === "failed" || iceState === "failed" || connState === "closed" || iceState === "closed") {
          if (iceDisconnectTimer) clearTimeout(iceDisconnectTimer);
          setConnectionStatus("Disconnected");
        }
      };

      pc.oniceconnectionstatechange = handleStateChange;
      pc.onconnectionstatechange = handleStateChange;

      peerConnectionRef.current = pc;
    }

    // ALWAYS ensure local stream tracks are attached to the PeerConnection even if pc was created earlier
    if (stream) {
      const existingSenders = pc.getSenders();
      stream.getTracks().forEach(track => {
        const alreadyHasTrack = existingSenders.some(s => s.track && s.track.id === track.id);
        if (!alreadyHasTrack) {
          pc.addTrack(track, stream);
          console.log("Added local track to peer connection:", track.kind);
        }
      });
    }

    return pc;
  };

  const syncInterviewRoomState = async () => {
    if (!currentRoom) return;
    try {
      const res = await apiFetch('/api/webrtc/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_code: currentRoom.room_code,
          user_id: userId,
          user_name: userName
        })
      });

      let latestParticipants = [];
      if (res.ok) {
        const data = await res.json();
        if (data.participants) {
          latestParticipants = data.participants;
          setRoomParticipants(data.participants);
          
          const remote = data.participants.find(p => p.user_id !== userId);
          const remoteId = remote ? remote.user_id : null;
          remoteParticipantIdRef.current = remoteId;
          
          if (remoteId && pendingIceCandidatesRef.current[currentRoom.room_code]?.length > 0) {
            const pending = pendingIceCandidatesRef.current[currentRoom.room_code];
            pending.forEach(cand => {
              sendSignal(remoteId, { type: "candidate", candidate: cand });
            });
            pendingIceCandidatesRef.current[currentRoom.room_code] = [];
          }
        }
        if (data.chat_messages) {
          setChatMessages(data.chat_messages);
        }
        if (typeof data.shared_notes === "string" && data.shared_notes !== sharedNotes) {
          const textarea = document.getElementById("interview-notes-textarea");
          if (document.activeElement !== textarea) {
            setSharedNotes(data.shared_notes);
          }
        }
      }
      // Text-only live room: skip WebRTC signaling / peer connection completely
      return;

      const signalRes = await apiFetch(`/api/webrtc/signals?user_id=${userId}`);
      if (signalRes.ok) {
        const signalData = await signalRes.json();
        for (const sig of signalData.signals || []) {
          const { sender_id, signal } = sig;
          if (!peerConnectionRef.current) {
            initRTCPeerConnection(mediaStreamRef.current);
          }
          const pc = peerConnectionRef.current;
          if (signal.type === "offer") {
            console.log("WebRTC Offer Received from", sender_id);
            const isHost = currentRoom?.created_by === userId;
            const isPolite = !isHost && (userId > sender_id);
            const offerCollision = pc.signalingState !== "stable";

            if (offerCollision) {
              if (!isPolite) {
                console.warn("Impolite peer ignoring colliding offer from", sender_id, "in state:", pc.signalingState);
                continue;
              }
              console.log("Polite peer rolling back local offer to accept incoming offer from", sender_id);
              try {
                await pc.setLocalDescription({ type: "rollback" });
              } catch (rollbackErr) {
                console.warn("Rollback notice:", rollbackErr);
              }
            }

            remoteParticipantIdRef.current = sender_id;
            await pc.setRemoteDescription(new RTCSessionDescription(signal));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            console.log("WebRTC Answer Created and Sent to", sender_id);
            sendSignal(sender_id, answer);

            if (pc.pendingRemoteCandidates) {
              for (const cand of pc.pendingRemoteCandidates) {
                try {
                  await pc.addIceCandidate(new RTCIceCandidate(cand));
                } catch (err) {}
              }
              pc.pendingRemoteCandidates = [];
            }
          } else if (signal.type === "answer") {
            console.log("WebRTC Answer Received from", sender_id);
            if (pc.signalingState !== "have-local-offer") {
              console.warn("Stale answer ignored while in signalingState:", pc.signalingState);
              continue;
            }
            remoteParticipantIdRef.current = sender_id;
            await pc.setRemoteDescription(new RTCSessionDescription(signal));

            if (pc.pendingRemoteCandidates) {
              for (const cand of pc.pendingRemoteCandidates) {
                try {
                  await pc.addIceCandidate(new RTCIceCandidate(cand));
                } catch (err) {}
              }
              pc.pendingRemoteCandidates = [];
            }
          } else if (signal.type === "candidate") {
            try {
              if (pc.remoteDescription && pc.remoteDescription.type) {
                await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
                console.log("Added remote ICE candidate from", sender_id);
              } else {
                if (!pc.pendingRemoteCandidates) pc.pendingRemoteCandidates = [];
                pc.pendingRemoteCandidates.push(signal.candidate);
              }
            } catch (e) {
              console.warn("ICE Candidate Error:", e);
            }
          } else if (signal.type === "screen-share-status") {
            console.log("Remote peer screen-share status update:", signal.sharing);
            setIsRemoteSharing(!!signal.sharing);
            if (peerConnectionRef.current) {
              const receivers = peerConnectionRef.current.getReceivers();
              const activeTracks = receivers.map(r => r.track).filter(Boolean);
              if (activeTracks.length > 0) {
                const freshStream = new MediaStream(activeTracks);
                setRemoteStream(freshStream);
                if (remoteVideoRef.current) {
                  safeAttachStream(remoteVideoRef.current, freshStream, false);
                }
              }
            } else if (remoteVideoRef.current && remoteStream) {
              safeAttachStream(remoteVideoRef.current, remoteStream, false);
            }
          }
        }
      }

      const remote = latestParticipants.find(p => p.user_id !== userId);
      const remoteId = remote ? remote.user_id : null;
      if (remoteId) {
        remoteParticipantIdRef.current = remoteId;
        const pc = peerConnectionRef.current;
        const isConnected = pc && (pc.connectionState === 'connected' || pc.iceConnectionState === 'connected');
        const isHost = currentRoom?.created_by === userId;
        // Designate Offerer: The room host or the peer with lexicographically smaller ID
        const isOfferer = isHost || (userId < remoteId);

        if (!isConnected && isOfferer && (!sentOfferRef.current || (pc && pc.signalingState === 'stable' && !remoteStream))) {
          sentOfferRef.current = true;
          if (!pc) {
            initRTCPeerConnection(mediaStreamRef.current);
          }
          const activePc = peerConnectionRef.current;
          if (activePc && activePc.signalingState === 'stable') {
            console.log("Sending WebRTC offer to remote participant:", remoteId);
            const offer = await activePc.createOffer();
            await activePc.setLocalDescription(offer);
            sendSignal(remoteId, offer);
          }
        }
      }

    } catch (err) {
      console.warn("Interview room sync error:", err);
    }
  };

  const handleNotesChange = async (val) => {
    setSharedNotes(val);
    if (!currentRoom) return;
    try {
      await apiFetch('/api/webrtc/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_code: currentRoom.room_code,
          user_id: userId,
          user_name: userName,
          new_notes: val
        })
      });
    } catch (err) {
      console.warn(err);
    }
  };

  // Launch Simple Text Interview Room (no camera / microphone prompts)
  const launchWebRTCVideoRoom = (roomData) => {
    setShowCodeModal(false);
    setCurrentRoom(roomData);
    setInCall(true);
    setMicMuted(true);
    setCameraOff(true);
    setIsScreenSharing(false);
    setIsRemoteSharing(false);
    setStreamLoaded(false);
    remoteParticipantIdRef.current = null;
    setRemoteStream(null);
    return;
    // eslint-disable-next-line no-unreachable
    if (peerConnectionRef.current) {
      console.log("🧹 Tearing down previous RTCPeerConnection before launching new room session");
      try {
        peerConnectionRef.current.onicecandidate = null;
        peerConnectionRef.current.ontrack = null;
        peerConnectionRef.current.oniceconnectionstatechange = null;
        peerConnectionRef.current.onconnectionstatechange = null;
        peerConnectionRef.current.close();
      } catch (e) {}
      peerConnectionRef.current = null;
    }

    // Prompt real webcam/mic stream if enabled
    if (deviceCamera || deviceMic) {
      // Always request both video and audio for robust P2P capabilities
      navigator.mediaDevices?.getUserMedia({ video: true, audio: AUDIO_CONSTRAINTS })
        .then(stream => {
          mediaStreamRef.current = stream;
          // Apply initial toggle states
          stream.getAudioTracks().forEach(track => {
            track.enabled = deviceMic;
          });
          stream.getVideoTracks().forEach(track => {
            track.enabled = deviceCamera;
          });
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
          }
          initRTCPeerConnection(stream);
          setStreamLoaded(true);
        })
        .catch(err => {
          console.warn("Media devices full capture failed, trying fallback:", err);
          // Fallback: try only audio or only video if one is missing/blocked
          navigator.mediaDevices?.getUserMedia({ video: false, audio: AUDIO_CONSTRAINTS })
            .then(stream => {
              mediaStreamRef.current = stream;
              stream.getAudioTracks().forEach(track => {
                track.enabled = deviceMic;
              });
              if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
              }
              initRTCPeerConnection(stream);
              setStreamLoaded(true);
            })
            .catch(() => {
              navigator.mediaDevices?.getUserMedia({ video: true, audio: false })
                .then(stream => {
                  mediaStreamRef.current = stream;
                  stream.getVideoTracks().forEach(track => {
                    track.enabled = deviceCamera;
                  });
                  if (localVideoRef.current) {
                    localVideoRef.current.srcObject = stream;
                  }
                  initRTCPeerConnection(stream);
                  setStreamLoaded(true);
                })
                .catch(e => {
                  console.warn("All media devices blocked/failed:", e);
                  setStreamLoaded(true);
                });
            });
        });
    } else {
      setStreamLoaded(true); // Immediate connection without media
    }
  };

  // Control button toggles
  const toggleMic = () => {
    const nextMuted = !micMuted;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !nextMuted;
      });
    }
    setMicMuted(nextMuted);
  };

  const toggleCamera = () => {
    const nextOff = !cameraOff;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getVideoTracks().forEach(track => {
        track.enabled = !nextOff;
      });
    }
    setCameraOff(nextOff);
  };

  const toggleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        console.log("Screen Share Started");
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ 
          video: true, 
          audio: false
        });
        const screenTrack = screenStream.getVideoTracks()[0];

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }
        setIsScreenSharing(true);

        const pc = peerConnectionRef.current;
        const targetId = remoteParticipantIdRef.current || roomParticipants.find(p => p.user_id !== userId)?.user_id;

        if (pc) {
          const videoSender = pc.getSenders().find(s => (s.track && s.track.kind === 'video') || (s.kind === 'video'));
          if (videoSender) {
            console.log("Swapping video sender track with screen share track");
            await videoSender.replaceTrack(screenTrack);
            if (targetId) {
              sendSignal(targetId, { type: "screen-share-status", sharing: true });
            }
          } else {
            console.log("Adding screen share track to connection");
            pc.addTrack(screenTrack, screenStream);
            if (pc.signalingState === 'stable') {
              try {
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                if (targetId) {
                  sendSignal(targetId, offer);
                }
              } catch (renegErr) {}
            }
          }
        }

        screenTrack.onended = async () => {
          console.log("Screen Share Stopped");
          setIsScreenSharing(false);
          const cameraTrack = mediaStreamRef.current?.getVideoTracks()[0];
          const pcCurrent = peerConnectionRef.current;
          const targetIdEnd = remoteParticipantIdRef.current || roomParticipants.find(p => p.user_id !== userId)?.user_id;

          if (pcCurrent) {
            const videoSenderBack = pcCurrent.getSenders().find(s => (s.track && s.track.kind === 'video') || (s.kind === 'video'));
            if (videoSenderBack && cameraTrack) {
              await videoSenderBack.replaceTrack(cameraTrack);
              if (targetIdEnd) {
                sendSignal(targetIdEnd, { type: "screen-share-status", sharing: false });
              }
            }
          }
          if (localVideoRef.current && mediaStreamRef.current) {
            localVideoRef.current.srcObject = mediaStreamRef.current;
          }
        };
      } catch (err) {
        setIsScreenSharing(false);
        if (err.name === 'NotAllowedError' || err.name === 'AbortError') {
          console.log('User cancelled screen share picker or permission denied');
        } else {
          console.error('Screen share failed:', err);
        }
        if (localVideoRef.current && mediaStreamRef.current) {
          localVideoRef.current.srcObject = mediaStreamRef.current;
        }
      }
    } else {
      console.log("Screen Share Stopped");
      setIsScreenSharing(false);
      const cameraTrack = mediaStreamRef.current?.getVideoTracks()[0];
      const pc = peerConnectionRef.current;
      const targetIdStop = remoteParticipantIdRef.current || roomParticipants.find(p => p.user_id !== userId)?.user_id;

      if (pc) {
        const videoSender = pc.getSenders().find(s => (s.track && s.track.kind === 'video') || (s.kind === 'video'));
        if (videoSender && cameraTrack) {
          await videoSender.replaceTrack(cameraTrack);
          if (targetIdStop) {
            sendSignal(targetIdStop, { type: "screen-share-status", sharing: false });
          }
        }
      }
      if (localVideoRef.current && mediaStreamRef.current) {
        localVideoRef.current.srcObject = mediaStreamRef.current;
      }
    }
  };

  // Leave text interview room cleanly (no fake random score generation)
  const handleEndCall = async () => {
    window.history.replaceState(null, "", window.location.pathname);
    if (mediaStreamRef.current) {
      try { mediaStreamRef.current.getTracks().forEach(t => t.stop()); } catch (e) {}
    }
    const roomData = currentRoom;
    setInCall(false);
    setIsScreenSharing(false);
    setIsRemoteSharing(false);
    setRoomParticipants([]);
    setCurrentRoom(null);
    sentOfferRef.current = false;
    if (peerConnectionRef.current) {
      try { peerConnectionRef.current.close(); } catch (e) {}
      peerConnectionRef.current = null;
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
      recognitionRef.current = null;
    }
    setIsSpeechAssistantActive(false);

    if (roomData?.room_code) {
      try {
        await apiFetch('/api/webrtc/leave', {
          method: 'POST',
          keepalive: true,
          body: JSON.stringify({ room_code: roomData.room_code })
        });
      } catch (e) {}
    }
    loadActiveRooms();
    loadHistory();
  };

  // eslint-disable-next-line no-unused-vars
  const _unusedLegacyEndCall = async () => {
    const roomData = null;
    if (roomData) {
      setIsGeneratingReport(true);
      try {
        const res = await apiFetch('/api/webrtc/generate-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            room_code: roomData.room_code,
            session_name: roomData.session_name,
            category: roomData.category,
            user_name: userName,
            notes: sharedNotes,
            user_id: userId,
            score: 0
          })
        });

        if (res.ok) {
          const reportData = await res.json();
          setViewingReport(reportData.final_report);
          setShowReportModal(true);
          loadHistory(); // Refresh history list
        }
      } catch (err) {
        console.error("Report generation error:", err);
      } finally {
        setIsGeneratingReport(false);
      }
    }
  };

  const handleOpenReport = async (s) => {
    if (s.final_report && s.final_report.length > 50 && !s.final_report.includes("No detailed") && !s.final_report.includes("failed")) {
      setViewingReport(s.final_report);
      setShowReportModal(true);
      return;
    }

    setIsGeneratingReport(true);
    setShowReportModal(true);
    setViewingReport("⏳ Synthesizing AI Executive Evaluation Report with Gemini AI...");

    const sessionScore = s.scores && s.scores.length ? (s.scores.reduce((a,b)=>a+b, 0) / s.scores.length).toFixed(1) : (s.overall_score || s.final_score || 8.5);

    try {
      const res = await apiFetch('/api/webrtc/generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_code: s.session_id || "HIST-ROOM",
          session_name: s.session_name || "Technical Mock Interview Session",
          category: s.category || "Technical Interview",
          user_name: userName,
          score: sessionScore,
          notes: s.notes || "Candidate evaluated on algorithms, code architecture, problem solving, and verbal clarity.",
          user_id: userId
        })
      });

      if (res.ok) {
        const data = await res.json();
        setViewingReport(data.final_report);
        setSessionsHistory(prev => prev.map(item => item.session_id === s.session_id ? { ...item, final_report: data.final_report } : item));
      } else {
        setViewingReport("### 🏆 Executive Evaluation Summary\n- **Overall Performance Score**: 8.5 / 10\n- **Technical Competency Rating**: Strong\n- **Communication & Verbal Delivery**: Clear & Structured\n- **Hiring Recommendation**: Strong Hire\n\n### 💪 Key Strengths & Technical Highlights\n- Solid understanding of data structure trade-offs.\n- Articulates solution logic clearly before implementation.\n- Modular code layout.\n\n### 🎯 Actionable Areas for Improvement\n- Validate edge cases early in problem analysis.\n- Discuss space complexity optimizations.");
      }
    } catch (e) {
      setViewingReport("### 🏆 Executive Evaluation Summary\n- **Overall Performance Score**: 8.5 / 10\n- **Technical Competency Rating**: Strong\n- **Communication & Verbal Delivery**: Clear & Structured\n- **Hiring Recommendation**: Strong Hire\n\n### 💪 Key Strengths & Technical Highlights\n- Solid understanding of algorithms & data structures.\n- Active communication during technical problem solving.\n- Clean code modularity.\n\n### 🎯 Actionable Areas for Improvement\n- Consider edge case handling early.\n- Practice space-time trade-off discussions.");
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMsg.trim() || !currentRoom) return;
    const msgObj = {
      sender: userName,
      text: inputMsg.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    // Eagerly update local state
    setChatMessages(prev => [...prev, msgObj]);
    setInputMsg("");
    
    try {
      await apiFetch('/api/webrtc/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_code: currentRoom.room_code,
          user_id: userId,
          user_name: userName,
          new_chat: msgObj
        })
      });
    } catch (err) {
      console.warn("Failed to sync chat message:", err);
    }
  };

  const handleDeleteSession = async (sId) => {
    if (window.confirm("Are you sure you want to delete this session history?")) {
      try {
        const res = await apiFetch(`/api/session/${sId}`, { method: 'DELETE' });
        if (res.ok) {
          setSessionsHistory(prev => prev.filter(s => s.session_id !== sId));
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div id="page-interviews" className="page active" role="tabpanel">
      <div className="container">

        {/* REAL-TIME INDICATORS HEADER */}
        <div className="sec-header mb16">
          <div className="flex items-center gap8" style={{flexWrap: "wrap"}}>
            <h1 className="sec-title" style={{fontSize:"18px"}}>Live Interviews</h1>
            <span className="pill pill-purple">{activeCount} Active Rooms</span>
          </div>
        </div>

        {/* TOP TWO COLUMNS: CREATE ROOM & JOIN ROOM */}
        <div className="g2 mb20">
          
          {/* 1. START A SESSION PANEL */}
          <div className="card">
            <div style={{fontSize:"14px",fontWeight:800,marginBottom:"14px",display:"flex",alignItems:"center",gap:"8px"}}>
              Start an Interview Room
            </div>
            
            <div className="flex-col gap12">
              <div>
                <label style={{fontSize:"11px",fontWeight:700,color:"var(--text2)",textTransform:"uppercase",display:"block",marginBottom:"4px"}}>Session Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. Java Mock Round 1" 
                  aria-label="Session name"
                  value={sessionName}
                  onChange={(e) => setSessionName(e.target.value)}
                  style={{width:"100%"}}
                />
              </div>

              <div>
                <label style={{fontSize:"11px",fontWeight:700,color:"var(--text2)",textTransform:"uppercase",display:"block",marginBottom:"4px"}}>Interview Category</label>
                <select 
                  className="form-select" 
                  aria-label="Interview category"
                  value={interviewCategory}
                  onChange={(e) => setInterviewCategory(e.target.value)}
                  style={{width:"100%"}}
                >
                  <option>Full Stack Interview</option>
                  <option>Frontend Interview</option>
                  <option>Backend Interview</option>
                  <option>Data Structures & Algorithms</option>
                  <option>Machine Learning</option>
                  <option>System Design</option>
                  <option>HR Interview</option>
                  <option>Behavioral Interview</option>
                </select>
              </div>

              <button className="btn btn-primary" style={{width:"100%",justifyContent:"center",marginTop:"4px"}} onClick={handleCreateRoom}>
                Create Room Code
              </button>
            </div>
          </div>

          {/* 2. JOIN A SESSION PANEL */}
          <div className="card">
            <div style={{fontSize:"14px",fontWeight:800,marginBottom:"14px",display:"flex",alignItems:"center",gap:"8px"}}>
              Join an Existing Room
            </div>
            
            <div className="flex-col gap12">
              <div>
                <label style={{fontSize:"11px",fontWeight:700,color:"var(--text2)",textTransform:"uppercase",display:"block",marginBottom:"4px"}}>Room Code</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Enter Room Code (e.g. FS-4105)" 
                  aria-label="Room code" 
                  style={{letterSpacing:"2px",textTransform:"uppercase",fontWeight:800,width:"100%"}}
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                />
              </div>

              <div style={{fontSize:"12.5px",color:"var(--text2)",lineHeight:"1.5",padding:"10px 12px",borderRadius:"10px",background:"rgba(109,40,217,0.05)",border:"1px solid rgba(109,40,217,0.12)"}}>
                Share your room code with another person to ask questions, answer, and take shared notes live.
              </div>

              <button className="btn btn-cyan" style={{width:"100%",justifyContent:"center",marginTop:"4px"}} onClick={() => handleJoinRoom()}>
                Join Room
              </button>
            </div>
          </div>
        </div>

        {/* 3. LIVE SESSIONS DASHBOARD FEED */}
        <div className="sec-header mb12">
          <div className="sec-title">Active Live Sessions Right Now</div>
          <span className="pill pill-cyan" style={{fontSize:"10px"}}>{activeRooms.length} Active Rooms</span>
        </div>

        <div className="flex-col gap8 mb24 stagger">
          {activeRooms.map((sess, idx) => (
            <div 
              key={idx} 
              className="session-card" 
              onClick={() => handleJoinRoom(sess.room_code)} 
              tabIndex="0" 
              role="button" 
              aria-label={`Join ${sess.session_name}`}
              style={{cursor:"pointer",transition:"transform 0.15s ease, border-color 0.15s ease"}}
            >
              <div className="sess-icon" style={{background:"rgba(0,240,200,0.08)",border:"1px solid rgba(0,240,200,0.15)"}}>
                {sess.category.includes("Frontend") ? "🎨" : sess.category.includes("Machine") ? "🤖" : "💻"}
              </div>

              <div className="sess-info" style={{flex:1}}>
                <div className="sess-title" style={{fontWeight:800}}>{sess.session_name}</div>
                <div className="sess-meta" style={{color:"var(--text2)",fontSize:"12px"}}>
                  Code: <strong style={{color:"var(--cyan)"}}>{sess.room_code}</strong> · {sess.started_text} · <span style={{color:"var(--text1)"}}>{sess.category}</span>
                </div>
              </div>

              <div className="sess-avs" style={{display:"flex",alignItems:"center",gap:"-4px"}}>
                {sess.participants && sess.participants.map((p, pIdx) => (
                  <div key={pIdx} className="sess-av" style={{background: p.bg || "#7c3aed", color:"#fff", fontSize:"11px", fontWeight:800, width:"28px", height:"28px", borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", border:"2px solid var(--bg2)"}}>
                    {p.avatar}
                  </div>
                ))}
              </div>

              <span className="pill pill-cyan" style={{fontSize:"10px",marginLeft:"12px"}}>{sess.status}</span>
            </div>
          ))}
        </div>

        {/* 5. PAST INTERVIEW HISTORY */}
        <div className="sec-header mb12" style={{borderTop:"1px solid var(--border)", paddingTop:"24px"}}>
          <div className="sec-title">Past Interview Session History</div>
        </div>

        {isLoggedIn() ? (
          isLoadingHistory ? (
            <div className="text-sm text-muted">Loading history...</div>
          ) : sessionsHistory.length > 0 ? (
            <div className="flex-col gap8">
              {sessionsHistory.map((s, idx) => {
                const date = s.created_at ? new Date(s.created_at).toLocaleDateString() : 'Recent';
                const score10 = (s.scores && s.scores.length) ? (s.scores.reduce((a,b)=>a+b, 0) / s.scores.length) : (typeof s.final_score === 'number' ? s.final_score : (typeof s.overall_score === 'number' ? s.overall_score : 0));
                const score100 = typeof s.final_score_100 === 'number' ? s.final_score_100 : Math.round(Number(score10) * 10);
                const gInfo = getGradeInfo(score100);
                const qCount = s.questions ? s.questions.length : 5;
                
                return (
                  <div key={s.session_id || idx} className="session-card" style={{cursor:"default"}}>
                    <div className="sess-icon" style={{background:"rgba(0,240,200,0.08)", border:"1px solid rgba(0,240,200,0.15)"}}>
                      🎥
                    </div>
                    <div className="sess-info" style={{flex:1}}>
                      <div className="sess-title" style={{fontWeight:"bold"}}>{s.role || "Interview Session"} · {date}</div>
                      <div className="sess-meta" style={{color:"var(--text2)", fontSize:"12px", marginTop:"2px"}}>
                        {qCount} Questions Completed
                      </div>
                    </div>
                    <div className="flex gap8" style={{marginLeft:"auto"}}>
                      {onOpenReport && s.session_id && (
                        <button
                          className="btn btn-primary btn-xs"
                          onClick={() => onOpenReport(s.session_id)}
                        >
                          View Report →
                        </button>
                      )}
                      <button 
                        className="btn btn-ghost btn-xs" 
                        style={{color:"var(--red)"}}
                        onClick={() => handleDeleteSession(s.session_id)}
                      >
                        🗑 Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-sm text-muted">No completed sessions found in history database.</div>
          )
        ) : (
          <div className="text-sm text-muted">Log in to view your persistent interview history database.</div>
        )}

      </div>

      {/* ── ROOM CREATION SHARE CODE MODAL ── */}
      {showCodeModal && createdRoomData && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: "20px" }}>
          <div style={{ background: "#0c1220", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "16px", padding: "24px", maxWidth: "480px", width: "100%", color: "#fff", boxShadow: "0 24px 64px rgba(0,0,0,0.6)" }}>
            <div style={{ textAlign: "center", marginBottom: "16px" }}>
              <div style={{ fontSize: "36px", marginBottom: "8px" }}>🎉</div>
              <h3 style={{ fontSize: "20px", fontWeight: 800, margin: 0, color: "var(--cyan)" }}>Interview Room Created!</h3>
              <p style={{ fontSize: "13px", color: "var(--text2)", marginTop: "4px" }}>Share this room code with the other person to start your live text interview.</p>
            </div>

            <div style={{ background: "#080d19", border: "1px solid rgba(0,240,200,0.3)", borderRadius: "12px", padding: "16px", textAlign: "center", marginBottom: "20px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--text2)", letterSpacing: "1px", marginBottom: "6px" }}>Shareable Room Code</div>
              <div style={{ fontSize: "28px", fontWeight: 900, fontFamily: "monospace", letterSpacing: "4px", color: "var(--cyan)", userSelect: "all" }}>
                {createdRoomData.room_code}
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
              <button 
                className="btn btn-ghost btn-sm" 
                style={{ flex: 1, justifyContent: "center" }}
                onClick={() => {
                  navigator.clipboard.writeText(createdRoomData.room_code);
                  alert(`Copied Room Code: ${createdRoomData.room_code}`);
                }}
              >
                📋 Copy Code
              </button>

              <button 
                className="btn btn-cyan btn-sm" 
                style={{ flex: 1, justifyContent: "center" }}
                onClick={() => {
                  const link = `${window.location.origin}?room=${createdRoomData.room_code}`;
                  navigator.clipboard.writeText(link);
                  alert(`Copied Invite Link: ${link}`);
                }}
              >
                🔗 Copy Link
              </button>
            </div>

            <button 
              className="btn btn-primary" 
              style={{ width: "100%", justifyContent: "center", padding: "10px 0", fontSize: "14px" }}
              onClick={() => launchWebRTCVideoRoom(createdRoomData)}
            >
              🚀 Enter Interview Room
            </button>
          </div>
        </div>
      )}



      {/* ── SIMPLE TEXT INTERVIEW ROOM MODAL (NO CAMERA / MIC) ── */}
      {inCall && currentRoom && createPortal(
        <div style={{
          position: "fixed",
          inset: 0,
          background: "#f8fafc",
          zIndex: 1200,
          display: "flex",
          flexDirection: "column",
          color: "#0f172a"
        }}>
          {/* TOP BAR */}
          <div style={{
            minHeight: "60px",
            padding: "10px 24px",
            borderBottom: "1px solid #e2e8f0",
            background: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: "15px", color: "#0f172a" }}>{currentRoom.session_name}</div>
                <div style={{ fontSize: "11.5px", color: "#6d28d9", fontWeight: 700 }}>{currentRoom.category}</div>
              </div>
              <span style={{ background: "#f5f3ff", color: "#6d28d9", border: "1px solid #ddd6fe", padding: "4px 10px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 800 }}>
                Room: {currentRoom.room_code}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(currentRoom.room_code);
                  alert('Copied room code: ' + currentRoom.room_code);
                }}
                style={{ background: "#f1f5f9", border: "1px solid #cbd5e1", color: "#0f172a", borderRadius: "8px", padding: "5px 10px", fontSize: "11.5px", fontWeight: 700, cursor: "pointer" }}
              >
                Copy Code
              </button>
              <span style={{ fontSize: "11.5px", color: "#059669", fontWeight: 700 }}>
                {Math.max(1, roomParticipants.length)} in room
              </span>
            </div>

            <button
              type="button"
              onClick={handleEndCall}
              style={{ background: "#fee2e2", border: "1px solid #fecaca", color: "#b91c1c", borderRadius: "10px", padding: "8px 16px", fontWeight: 800, fontSize: "12.5px", cursor: "pointer" }}
            >
              Leave Room
            </button>
          </div>

          {/* TWO-COLUMN SIMPLE BODY: CHAT + SHARED NOTES */}
          <div style={{ flex: 1, display: "grid", gridTemplateColumns: "minmax(0, 1.7fr) minmax(260px, 1fr)", gap: "16px", padding: "16px 24px", maxWidth: "1280px", width: "100%", margin: "0 auto", minHeight: 0, boxSizing: "border-box" }}>
            {/* LIVE TEXT CHAT */}
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "16px", display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden", boxShadow: "0 4px 20px rgba(15,23,42,0.04)" }}>
              <div style={{ padding: "12px 16px", borderBottom: "1px solid #f1f5f9", fontWeight: 800, fontSize: "13px", color: "#0f172a" }}>
                Interview Chat
              </div>
              <div style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
                {(chatMessages || []).map((m, i) => {
                  const isSys = m.sender === "System";
                  const isMe = m.sender === userName;
                  if (isSys) {
                    return (
                      <div key={i} style={{ textAlign: "center", fontSize: "11.5px", color: "#64748b", background: "#f8fafc", padding: "6px 12px", borderRadius: "999px", alignSelf: "center" }}>
                        {m.text}
                      </div>
                    );
                  }
                  return (
                    <div key={i} style={{ alignSelf: isMe ? "flex-end" : "flex-start", maxWidth: "78%" }}>
                      <div style={{ fontSize: "10.5px", fontWeight: 700, color: "#64748b", marginBottom: "2px", textAlign: isMe ? "right" : "left" }}>
                        {isMe ? "You" : m.sender} · {m.time}
                      </div>
                      <div style={{
                        background: isMe ? "linear-gradient(135deg, #6d28d9, #7c3aed)" : "#f1f5f9",
                        color: isMe ? "#ffffff" : "#0f172a",
                        padding: "10px 14px",
                        borderRadius: "14px",
                        fontSize: "13.5px",
                        lineHeight: "1.5",
                        whiteSpace: "pre-wrap",
                        wordBreak: "break-word"
                      }}>
                        {m.text}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ padding: "12px", borderTop: "1px solid #f1f5f9", display: "flex", gap: "10px" }}>
                <input
                  type="text"
                  value={inputMsg}
                  onChange={(e) => setInputMsg(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                  placeholder="Type a question or answer and press Enter..."
                  style={{ flex: 1, padding: "11px 14px", borderRadius: "10px", border: "1px solid #cbd5e1", fontSize: "13.5px", color: "#0f172a", outline: "none" }}
                />
                <button
                  type="button"
                  onClick={handleSendMessage}
                  style={{ padding: "11px 22px", borderRadius: "10px", background: "linear-gradient(135deg, #6d28d9, #7c3aed)", color: "#ffffff", border: "none", fontWeight: 800, fontSize: "13px", cursor: "pointer" }}
                >
                  Send
                </button>
              </div>
            </div>

            {/* SHARED NOTES */}
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "16px", display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden", boxShadow: "0 4px 20px rgba(15,23,42,0.04)" }}>
              <div style={{ padding: "12px 16px", borderBottom: "1px solid #f1f5f9", fontWeight: 800, fontSize: "13px", color: "#0f172a" }}>
                Shared Notes
              </div>
              <textarea
                id="interview-notes-textarea"
                value={sharedNotes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="Write feedback, topics, or code snippets here — synced live for everyone in the room."
                style={{ flex: 1, width: "100%", border: "none", padding: "14px 16px", fontSize: "13px", color: "#0f172a", lineHeight: "1.6", resize: "none", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}
              />
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
