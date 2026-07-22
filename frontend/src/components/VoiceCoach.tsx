import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, MessageSquare, AlertCircle, Loader2, Sparkles, Send, Volume2, User, Bot, HelpCircle, RefreshCw, Settings } from "lucide-react";
import { apiUrl, apiWsUrl } from "../config";

interface VoiceCoachProps {
  user: any;
  careerProfile: any;
}

export default function VoiceCoach({ user, careerProfile }: VoiceCoachProps) {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const isMutedRef = useRef(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Microphone device and processing states
  const [availableDevices, setAvailableDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [echoCancellation, setEchoCancellation] = useState(true);
  const [noiseSuppression, setNoiseSuppression] = useState(true);
  const [autoGainControl, setAutoGainControl] = useState(true);
  const [showAdvancedAudio, setShowAdvancedAudio] = useState(false);

  const scanAudioDevices = async (requestPermissionFirst = false) => {
    try {
      if (requestPermissionFirst) {
        const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        tempStream.getTracks().forEach(track => track.stop());
      }
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter(device => device.kind === "audioinput");
      setAvailableDevices(audioInputs);
      
      if (audioInputs.length > 0) {
        const hasSelected = audioInputs.some(d => d.deviceId === selectedDeviceId);
        if (!hasSelected) {
          const defaultDev = audioInputs.find(d => d.deviceId === "default") || audioInputs[0];
          setSelectedDeviceId(defaultDev.deviceId);
        }
      }
    } catch (err) {
      console.warn("Could not scan for audio devices:", err);
    }
  };

  // Trigger initial audio device list scan
  useEffect(() => {
    scanAudioDevices(false);
  }, []);

  // Sync mute state to ref for callbacks
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);
  
  // Real-time Chat records
  const [chatLogs, setChatLogs] = useState<{ role: "user" | "assistant"; text: string }[]>([
    { role: "assistant", text: "Hello! I am your AI Career Voice Coach. Practice a live mock interview or ask me any career-related questions. Click 'Connect Live Coach' to start speaking!" }
  ]);
  const [typeInput, setTypeInput] = useState("");
  const [isThinkingText, setIsThinkingText] = useState(false);

  // Audio refs & websockets
  const socketRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const micProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // scroll chat to bottom
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatLogs, isThinkingText]);

  // Clean on unmount
  useEffect(() => {
    return () => {
      disconnectLiveSession();
    };
  }, []);

  const disconnectLiveSession = () => {
    // Stop mic capture
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => track.stop());
      micStreamRef.current = null;
    }
    // Disconnect processors
    if (micProcessorRef.current) {
      micProcessorRef.current.disconnect();
      micProcessorRef.current = null;
    }
    // Close context
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    // Close ws socket
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
    setIsConnected(false);
    setIsConnecting(false);
  };

  const handleToggleLiveSession = async () => {
    if (isConnected) {
      disconnectLiveSession();
      setChatLogs(prev => [...prev, { role: "assistant", text: "Voice coaching session ended. Let me know if you want to start again!" }]);
      return;
    }

    setIsConnecting(true);
    setErrorText(null);
    nextPlayTimeRef.current = 0;

    try {
      // 1. Prompt micro permissions with selected device and processing constraints
      const audioConstraints: any = {
        echoCancellation,
        noiseSuppression,
        autoGainControl
      };

      if (selectedDeviceId) {
        audioConstraints.deviceId = { exact: selectedDeviceId };
      }

      console.log("Requesting microphone stream with constraints:", audioConstraints);

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
      } catch (err) {
        console.warn("Targeted audio constraints failed. Falling back to generic mic request...", err);
        stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch((nestedErr) => {
          throw new Error("Unable to access microphone. Please ensure permissions are active or use Text Chat below.");
        });
      }
      micStreamRef.current = stream;

      // Refresh the audio devices list now that microphone permission has been officially granted
      // (This populates device names and labels like 'AirPods' instead of empty strings)
      scanAudioDevices(false);

      // 2. Establish WebSocket connection to backend
      const socketUrl = apiWsUrl("/api/live-coach");
      console.log(`Connecting voice web socket: ${socketUrl}`);

      const ws = new WebSocket(socketUrl);
      socketRef.current = ws;

      // 3. Setup browser AudioContext for Float32/Int16 PCM streaming
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      try {
        if (audioCtx.state === "suspended") {
          await audioCtx.resume();
        }
      } catch (err) {
        console.warn("Failed resuming AudioContext on initial creation:", err);
      }
      audioContextRef.current = audioCtx;

      ws.onopen = () => {
        console.log("WebSocket connection established. Initializing roles context...");
        ws.send(JSON.stringify({
          type: "init",
          targetRole: careerProfile?.targetRole || "AI Engineer",
          name: user.displayName || "Scholar player"
        }));
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          if (message.type === "ready") {
            setIsConnecting(false);
            setIsConnected(true);
            setChatLogs(prev => [...prev, { role: "assistant", text: message.message }]);
            
            // Connect and start capture processing once Gemini is ready
            startMicrophoneCapture();
          }

          if (message.type === "audio") {
            playAudioChunkSync(message.audio);
          }

          if (message.type === "text") {
            // Append spoken transcripts dynamically also as text logs
            setChatLogs(prev => {
              const last = prev[prev.length - 1];
              if (last && last.role === "assistant" && last.text.startsWith("🎙️")) {
                // Update stream in place
                return [...prev.slice(0, -1), { role: "assistant", text: last.text + " " + message.text }];
              } else {
                return [...prev, { role: "assistant", text: `🎙️ Coach: ${message.text}` }];
              }
            });
          }

          if (message.type === "interrupted") {
            console.log("Output speech interrupted by user talking.");
            nextPlayTimeRef.current = 0; // abort queue
          }

          if (message.type === "error") {
            throw new Error(message.error);
          }
        } catch (err: any) {
          console.error("WS parse message error:", err);
          setErrorText(err.message || "Failed parsing Live Coach sockets.");
          disconnectLiveSession();
        }
      };

      ws.onerror = (e) => {
        console.error("WebSocket socket error:", e);
        setErrorText("Voice streaming socket disconnected. API key might be inactive.");
        disconnectLiveSession();
      };

      ws.onclose = () => {
        console.log("WebSocket socket closed.");
        setIsConnected(false);
        setIsConnecting(false);
      };

    } catch (e: any) {
      console.error(e);
      setErrorText(e.message || "Failed starting Gemini Voice Session.");
      disconnectLiveSession();
    }
  };

  // Convert Float32 mic arrays to Int16 PCM base64
  const pcmToBase64 = (float32Array: Float32Array): string => {
    const buffer = new ArrayBuffer(float32Array.length * 2);
    const view = new DataView(buffer);
    let offset = 0;
    for (let i = 0; i < float32Array.length; i++, offset += 2) {
      let s = Math.max(-1, Math.min(1, float32Array[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  // Helper to safely downsample arbitrary PCM input channels to 16kHz
  const resampleTo16k = (float32Array: Float32Array, inputSampleRate: number): Float32Array => {
    if (inputSampleRate === 16000) return float32Array;
    const ratio = inputSampleRate / 16000;
    const newLength = Math.round(float32Array.length / ratio);
    const result = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) {
      result[i] = float32Array[Math.floor(i * ratio)];
    }
    return result;
  };

  const startMicrophoneCapture = async () => {
    const audioCtx = audioContextRef.current;
    const stream = micStreamRef.current;
    const ws = socketRef.current;
    if (!audioCtx || !stream || !ws) return;

    try {
      if (audioCtx.state === "suspended") {
        console.log("Resuming suspended AudioContext before starting microphone capture...");
        await audioCtx.resume();
      }

      const source = audioCtx.createMediaStreamSource(stream);
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      micProcessorRef.current = processor;

      source.connect(processor);
      processor.connect(audioCtx.destination);

      processor.onaudioprocess = (e) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        if (isMutedRef.current) return;

        const channelData = e.inputBuffer.getChannelData(0);
        const resampledData = resampleTo16k(channelData, audioCtx.sampleRate);
        const base64PCM = pcmToBase64(resampledData);
        
        ws.send(JSON.stringify({
          type: "audio",
          audio: base64PCM
        }));
      };
    } catch (err) {
      console.error("Failed capturing microphone samples:", err);
    }
  };

  // Plays 24kHz raw PCM server chunks dynamically on sync grid timeline
  const playAudioChunkSync = (base64Audio: string) => {
    const audioCtx = audioContextRef.current;
    if (!audioCtx) return;

    try {
      const binary = atob(base64Audio);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      
      const int16Array = new Int16Array(bytes.buffer);
      const float32Array = new Float32Array(int16Array.length);
      for (let i = 0; i < int16Array.length; i++) {
        float32Array[i] = int16Array[i] / (int16Array[i] < 0 ? 0x8000 : 0x7FFF);
      }

      // Live models output at 24000Hz (highly stable)
      const buffer = audioCtx.createBuffer(1, float32Array.length, 24000);
      buffer.getChannelData(0).set(float32Array);

      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtx.destination);

      const currentTime = audioCtx.currentTime;
      if (nextPlayTimeRef.current < currentTime) {
        nextPlayTimeRef.current = currentTime + 0.15; // smooth buffer start offset
      }

      source.start(nextPlayTimeRef.current);
      nextPlayTimeRef.current += buffer.duration;
    } catch (e) {
      console.error("Error playing audio chunk:", e);
    }
  };

  // RAG text fallback submit
  const handleTypeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typeInput.trim()) return;

    const query = typeInput.trim();
    setTypeInput("");
    setErrorText(null);

    // Add user text log
    setChatLogs(prev => [...prev, { role: "user", text: query }]);
    setIsThinkingText(true);

    try {
      // Hybrid matching query endpoint - searches RAG of certifications, courses, paths
      console.log("Posting text query to RAG database search...");
      const ragRes = await fetch(apiUrl("/api/rag/search"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          category: careerProfile?.targetRole || "AI Engineer"
        })
      });

      let ragContext = "";
      if (ragRes.ok) {
        const ragData = await ragRes.json();
        if (ragData.results && ragData.results.length > 0) {
          // compile RAG context text
          ragContext = "Retrieval Augmented Knowledge background for reference:\n" + 
            ragData.results.map((doc: any) => `[Source: ${doc.title} (${doc.url})]\n${doc.content}`).join("\n\n");
        }
      }

      // Prompt Gemini directly for a written text coaching response
      // For basic Q&A, we utilize gemini-3.5-flash server-side endpoint
      const response = await fetch(apiUrl("/api/text-chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: query,
          context: ragContext,
          targetRole: careerProfile?.targetRole || "AI Engineer",
          history: chatLogs.slice(-10).map(c => ({ role: c.role, text: c.text }))
        })
      });

      if (!response.ok) {
        throw new Error("Chat model endpoint returned an issue.");
      }

      const result = await response.json();
      if (result.text) {
        setChatLogs(prev => [...prev, { role: "assistant", text: result.text }]);
      } else {
        throw new Error("No response string from model.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorText(err.message || "Unable to retrieve text advice.");
    } finally {
      setIsThinkingText(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-10">
      
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-3xl font-display font-semibold tracking-tight text-white mb-2">Voice &amp; Chat Career Coach</h2>
        <p className="text-slate-400 text-sm max-w-xl">
          Connect your microphone to review your portfolio or practices technical mock scenarios using Gemini Live API, or type a text query grounded in our RAG knowledge database below.
        </p>
      </div>

      {errorText && (
        <div className="text-rose-400 text-xs py-3 px-4 bg-rose-955/20 border border-rose-900/40 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {errorText}
        </div>
      )}

      {/* Main Console split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left column: Voice connection controls */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="border-b border-slate-800 pb-3">
              <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-400 font-bold block">REAL-TIME MULTIMODAL API</span>
              <h3 className="font-display font-semibold text-slate-100 text-base">Copilot Voice Room</h3>
            </div>

            {/* Connecting visual state */}
            <div className="flex flex-col items-center justify-center py-8 space-y-4">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center border-2 transition duration-500 ${
                isConnected
                  ? "bg-emerald-950/20 border-emerald-500 animate-pulse text-emerald-400 shadow-lg shadow-emerald-500/10"
                  : isConnecting
                  ? "bg-indigo-950/20 border-indigo-500 text-indigo-400"
                  : "bg-slate-950/40 border-slate-800 text-slate-500"
              }`}>
                {isConnecting ? (
                  <Loader2 className="w-8 h-8 animate-spin" />
                ) : isConnected && !isMuted ? (
                  <Volume2 className="w-8 h-8 text-emerald-400 animate-bounce" />
                ) : (
                  <Mic className="w-8 h-8" />
                )}
              </div>
              <span className="text-xs font-mono font-medium tracking-tight text-slate-350 bg-slate-950/60 border border-slate-850 px-2.5 py-1 rounded-full">
                {isConnected ? "LIVE CONNECTED" : isConnecting ? "CONNECTING..." : "DISCONNECTED"}
              </span>
            </div>

            {/* Connection instruction checklist */}
            <div className="space-y-2 bg-slate-950/40 border border-slate-850 rounded-xl p-3.5 text-[11px] font-sans leading-normal text-slate-400">
              <span className="text-slate-300 font-semibold uppercase block mb-1">Session Instructions:</span>
              <p>• Connect headset to prevent echo feedbacks loops.</p>
              <p>• In sandbox preview frames, popups Google logins might be intercepted; use 'Connect' to open WebSocket PCM stream.</p>
              <p>• Say briefly "Greet me for Mock interview" once connected.</p>
            </div>

            {/* Microphone Selector */}
            <div className="space-y-3 bg-slate-950/40 border border-slate-850 p-4 rounded-xl">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-indigo-400" />
                  Select Input Device
                </label>
                <button
                  onClick={() => scanAudioDevices(true)}
                  type="button"
                  className="text-[10px] text-indigo-400 hover:text-indigo-350 font-medium transition flex items-center gap-1 cursor-pointer"
                  title="Scan or refresh microphone list"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  Refresh
                </button>
              </div>
              
              <select
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 text-xs text-slate-300 px-3 py-2 rounded-lg outline-none focus:border-indigo-500/50 transition cursor-pointer"
              >
                <option value="">Default System Microphone</option>
                {availableDevices.map((device, idx) => (
                  <option key={device.deviceId || idx} value={device.deviceId}>
                    {device.label || `Microphone ${idx + 1} (Permission needed)`}
                  </option>
                ))}
              </select>

              {/* Advanced Audio Options */}
              <div className="border-t border-slate-850/60 pt-2.5">
                <button
                  type="button"
                  onClick={() => setShowAdvancedAudio(!showAdvancedAudio)}
                  className="text-[10px] text-slate-400 hover:text-slate-300 font-mono flex items-center gap-1 cursor-pointer"
                >
                  <Settings className="w-3 h-3" />
                  {showAdvancedAudio ? "Hide advanced settings" : "Bluetooth / Latency options"}
                </button>

                {showAdvancedAudio && (
                  <div className="space-y-2 mt-2 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-400 select-none">
                      <input
                        type="checkbox"
                        checked={echoCancellation}
                        onChange={(e) => setEchoCancellation(e.target.checked)}
                        className="rounded border-slate-800 text-indigo-600 focus:ring-0 bg-slate-900"
                      />
                      Echo Cancellation
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-400 select-none">
                      <input
                        type="checkbox"
                        checked={noiseSuppression}
                        onChange={(e) => setNoiseSuppression(e.target.checked)}
                        className="rounded border-slate-800 text-indigo-600 focus:ring-0 bg-slate-900"
                      />
                      Noise Suppression
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-400 select-none">
                      <input
                        type="checkbox"
                        checked={autoGainControl}
                        onChange={(e) => setAutoGainControl(e.target.checked)}
                        className="rounded border-slate-800 text-indigo-600 focus:ring-0 bg-slate-900"
                      />
                      Auto Gain Control
                    </label>
                    <p className="text-[10px] text-slate-500 leading-normal font-sans italic mt-1 bg-slate-950 p-2 rounded">
                      Tip: If your AirPods sound choppy or silent, try disabling Echo Cancellation and Noise Suppression to let the headset's built-in processor handle streaming.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-slate-850">
            <button
              onClick={handleToggleLiveSession}
              disabled={isConnecting}
              className={`w-full py-3.5 rounded-xl text-center text-xs font-bold transition duration-300 flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
                isConnected
                  ? "bg-red-600 hover:bg-red-500 text-white"
                  : "bg-indigo-600 hover:bg-indigo-505 text-white"
              }`}
            >
              {isConnected ? "Disconnect Voice Room" : "Connect Live Voice Room"}
            </button>

            {isConnected && (
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="w-full text-center text-xs py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-450 rounded-xl transition cursor-pointer"
              >
                {isMuted ? "Unmute Mic Input" : "Mute Microphone"}
              </button>
            )}
          </div>
        </div>

        {/* Right column: Adaptive Text / Log area fallback */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col h-[520px] overflow-hidden">
          
          {/* Box Header */}
          <div className="bg-slate-950/60 border-b border-slate-850 p-4 shrink-0 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              <h4 className="font-display font-medium text-slate-205 text-sm">Transcript &amp; Text RAG Fallback</h4>
            </div>
            <span className="text-[10px] text-indigo-400 border border-indigo-500/10 bg-indigo-955/20 py-0.5 px-2 rounded-full font-sans">
              RAG Active
            </span>
          </div>

          {/* Messages Loop */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {chatLogs.map((log, idx) => {
              const isAssistant = log.role === "assistant";
              return (
                <div
                  key={idx}
                  className={`flex gap-3 max-w-[85%] ${
                    isAssistant ? "mr-auto" : "ml-auto flex-row-reverse"
                  }`}
                >
                  <div className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-xs ${
                    isAssistant ? "bg-indigo-600/15 text-indigo-400" : "bg-slate-950/60 text-slate-350"
                  }`}>
                    {isAssistant ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                  </div>
                  
                  <div className={`p-3.5 rounded-2xl text-xs md:text-sm font-sans leading-relaxed border ${
                    isAssistant
                      ? "bg-slate-950/40 border-slate-850 text-slate-200"
                      : "bg-indigo-600 border-indigo-505 text-white"
                  }`}>
                    {log.text}
                  </div>
                </div>
              );
            })}

            {isThinkingText && (
              <div className="flex gap-3 max-w-[80%] mr-auto">
                <div className="w-7 h-7 rounded-lg bg-indigo-600/15 text-indigo-400 flex items-center justify-center text-xs shrink-0">
                  <Bot className="w-4 h-4 animate-spin-slow" />
                </div>
                <div className="p-3.5 bg-slate-955/40 border border-slate-850 text-slate-500 rounded-2xl text-xs italic animate-pulse">
                  Querying semantic RAG indices and formatting answers...
                </div>
              </div>
            )}
            <div ref={chatBottomRef}></div>
          </div>

          {/* Typing Area */}
          <form onSubmit={handleTypeSubmit} className="bg-slate-950/80 border-t border-slate-850 p-3 flex gap-2.5 items-center shrink-0">
            <input
              type="text"
              value={typeInput}
              onChange={(e) => setTypeInput(e.target.value)}
              placeholder="Ask questions (e.g., 'What aws certifications are in the DB?')"
              className="flex-1 bg-slate-900 border border-slate-850 focus:border-indigo-455 py-2.5 px-4 text-xs md:text-sm outline-none font-sans rounded-xl text-slate-200 resize-none"
            />
            <button
              type="submit"
              disabled={isConnecting || isThinkingText || !typeInput.trim()}
              className="bg-indigo-600 hover:bg-indigo-505 disabled:bg-slate-800 disabled:text-slate-600 text-white p-2.5 rounded-xl cursor-pointer transition shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>

      </div>

    </div>
  );
}
