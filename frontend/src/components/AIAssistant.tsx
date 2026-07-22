import React, { useState, useEffect, useRef } from "react";
import { 
  Bot, 
  User, 
  Send, 
  Trash2, 
  Sparkles, 
  X, 
  Minimize2, 
  ChevronRight, 
  Loader2, 
  HelpCircle,
  MessageSquare,
  AlertTriangle,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Paperclip,
  Camera,
  Database,
  File,
  FileText,
  FolderClosed,
  Image,
  Cloud,
  Search,
  Plus,
  PanelLeft,
  PanelLeftClose,
  RefreshCw,
  Settings
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { collection, query, where, getDocs, addDoc, writeBatch, doc, setDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { apiUrl } from "../config";

interface AIAssistantProps {
  user: any;
  careerProfile?: any;
  isFloating?: boolean;
  onClose?: () => void;
}

interface ChatSession {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

interface Message {
  id?: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
}

interface Attachment {
  name: string;
  mimeType: string;
  sizeText: string;
  base64: string;
  source: "local" | "camera" | "google-drive";
}

// Check for SpeechRecognition
const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

// Curated files for the mock Google Drive file selector
const DRIVE_DOCUMENTS = [
  { name: "GoogleDrive_CV_Revised.pdf", mimeType: "application/pdf", size: "145 KB", type: "pdf", urlText: "Synced with Google Drive" },
  { name: "Roadmap_System_Blueprint.png", mimeType: "image/png", size: "1.2 MB", type: "image", urlText: "Google Drive Photos" },
  { name: "Certificates_Academic_Transcripts.pdf", mimeType: "application/pdf", size: "320 KB", type: "pdf", urlText: "Official School Records" },
  { name: "AI_Career_Target_CoverLetter.docx", mimeType: "text/plain", size: "28 KB", type: "text", urlText: "Draft Docs" },
  { name: "Technical_Project_Flowchart.jpg", mimeType: "image/jpeg", size: "890 KB", type: "image", urlText: "System Architecture Board" }
];

export default function AIAssistant({ 
  user, 
  careerProfile, 
  isFloating = false, 
  onClose 
}: AIAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Chat Sessions management states
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [sessionSearchQuery, setSessionSearchQuery] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Expanded interaction features states
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [speechError, setSpeechError] = useState("");
  const [speakingMsgIndex, setSpeakingMsgIndex] = useState<number | null>(null);

  // Microphone device and processing states
  const micStreamRef = useRef<MediaStream | null>(null);
  const [availableDevices, setAvailableDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [showMicSettings, setShowMicSettings] = useState(false);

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
      console.warn("Could not scan for audio devices inside AIAssistant:", err);
    }
  };

  // Trigger initial audio device list scan
  useEffect(() => {
    scanAudioDevices(false);
  }, []);
  
  // Camera Modal States
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Google Drive Modal States
  const [showDriveModal, setShowDriveModal] = useState(false);
  const [driveSearchQuery, setDriveSearchQuery] = useState("");
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);

  const targetRole = careerProfile?.targetRole || "AI Engineer";

  // Web SpeechDictation recognition instance reference
  const recognitionRef = useRef<any>(null);

  // Quick Action Prompts
  const quickPrompts = [
    { label: "🔥 Tech Hot Skills", text: `What are the most valued skillsets and technologies for a senior ${targetRole} in today's tech market?` },
    { label: "📝 Resume Review Tip", text: "How can I restructure my resume experience section to highlight business impact and quantitative metrics?" },
    { label: "🤝 Mock Question", text: `Can you prepare a tough technical mock interview scenario tailored for a ${targetRole}?` },
    { label: "🎓 Certificates", text: `What are the highest-quality professional certifications you recommend for a transitioning ${targetRole}?` }
  ];

  // 1. Fetch Chat Sessions from Firestore (and fallbacks for legacy messages)
  useEffect(() => {
    if (!user?.uid) return;

    const loadSessionsAndLegacy = async () => {
      setHistoryLoading(true);
      try {
        const q = query(
          collection(db, "chat_sessions"),
          where("userId", "==", user.uid)
        );
        const querySnapshot = await getDocs(q);
        const fetched: ChatSession[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          fetched.push({
            id: doc.id,
            userId: data.userId,
            title: data.title || "Untitled Chat",
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: data.updatedAt || new Date().toISOString()
          });
        });

        // Scan if there are pre-existing messages that have no sessionId and hold them safely under 'legacy'
        const legacyQ = query(
          collection(db, "chat_history"),
          where("userId", "==", user.uid)
        );
        const legacySnapshot = await getDocs(legacyQ);
        let hasLegacy = false;
        legacySnapshot.forEach((doc) => {
          if (!doc.data().sessionId) {
            hasLegacy = true;
          }
        });

        if (hasLegacy) {
          fetched.push({
            id: "legacy",
            userId: user.uid,
            title: "Archived Conversation",
            createdAt: new Date(0).toISOString(),
            updatedAt: new Date(0).toISOString()
          });
        }

        fetched.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        setSessions(fetched);
      } catch (err) {
        console.error("Error loading chat sessions:", err);
      } finally {
        setHistoryLoading(false);
      }
    };

    loadSessionsAndLegacy();

    // Start user on a brand new temporary conversation section every time they open AI chatbot option
    startNewChat();
  }, [user?.uid]);

  const startNewChat = () => {
    const newTempId = "temp_" + Date.now();
    setActiveSessionId(newTempId);
    setMessages([]);
  };

  const selectSession = async (sessId: string) => {
    setActiveSessionId(sessId);
    setHistoryLoading(true);
    setMessages([]);
    try {
      if (sessId.startsWith("temp_")) {
        setMessages([]);
        setHistoryLoading(false);
        return;
      }

      const fetched: Message[] = [];
      if (sessId === "legacy") {
        const q = query(
          collection(db, "chat_history"),
          where("userId", "==", user.uid)
        );
        const querySnapshot = await getDocs(q);
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          if (!data.sessionId) {
            fetched.push({
              id: doc.id,
              role: data.role,
              content: data.content,
              timestamp: data.timestamp || new Date().toISOString()
            });
          }
        });
      } else {
        const q = query(
          collection(db, "chat_history"),
          where("userId", "==", user.uid),
          where("sessionId", "==", sessId)
        );
        const querySnapshot = await getDocs(q);
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          fetched.push({
            id: doc.id,
            role: data.role,
            content: data.content,
            timestamp: data.timestamp || new Date().toISOString()
          });
        });
      }

      fetched.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      setMessages(fetched);
    } catch (err) {
      console.error("Error loading session messages:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleDeleteSession = async (sessId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!window.confirm("Are you sure you want to permanently delete this chat thread and its entire message history?")) {
      return;
    }

    setLoading(true);
    try {
      if (sessId !== "legacy") {
        await deleteDoc(doc(db, "chat_sessions", sessId));
      }

      // If sessId is legacy, find records where sessionId is missing for user.uid.
      // Otherwise, we can query chat_history specifically for this sessionId.
      let q;
      if (sessId === "legacy") {
        q = query(
          collection(db, "chat_history"),
          where("userId", "==", user.uid)
        );
      } else {
        q = query(
          collection(db, "chat_history"),
          where("sessionId", "==", sessId)
        );
      }

      const querySnapshot = await getDocs(q);
      const batch = writeBatch(db);
      
      querySnapshot.forEach((docRef) => {
        const data = docRef.data() as any;
        if (sessId === "legacy") {
          if (!data.sessionId) {
            batch.delete(docRef.ref);
          }
        } else {
          batch.delete(docRef.ref);
        }
      });
      await batch.commit();

      setSessions(prev => prev.filter(s => s.id !== sessId));

      if (activeSessionId === sessId) {
        startNewChat();
      }
    } catch (err) {
      console.error("Error deleting session and history:", err);
    } finally {
      setLoading(false);
    }
  };

  // Scroll to bottom on updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Speech synthesis clean teardown on close
  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const stopMicStream = () => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }
  };

  // Speech-to-text recorders togglers
  const startListening = async () => {
    setSpeechError("");
    if (!SpeechRecognition) {
      setSpeechError("Voice speech dictation is not supported by your current browser environment. We recommend Google Chrome, Safari, or Microsoft Edge.");
      return;
    }

    try {
      // Warm up micro permissions with selected device constraints
      console.log("AIAssistant: Requesting microphone stream for device ID:", selectedDeviceId);
      
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          audio: selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : true 
        });
      } catch (err) {
        console.warn("AIAssistant: Specific device constraints failed. Falling back to generic mic...", err);
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      
      micStreamRef.current = stream;
      
      // Refresh the audio devices list now that microphone permission has been granted
      scanAudioDevices(false);

      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "en-US";

      rec.onstart = () => {
        setIsRecording(true);
      };

      rec.onresult = (event: any) => {
        const voiceText = event.results[0]?.[0]?.transcript;
        if (voiceText) {
          setInputText((prev) => prev ? prev + " " + voiceText : voiceText);
        }
      };

      rec.onerror = (err: any) => {
        console.error("Speech dictation system error:", err);
        let errorMsg = "Speech transcription failed. Please try speaking again.";
        if (err.error === "not-allowed") {
          errorMsg = "Microphone permission is blocked. Please click the address bar microphone icon and select 'Allow' for this sandbox site.";
        } else if (err.error === "no-speech") {
          errorMsg = "No speech was detected. Please make sure your microphone is not muted and speak clearly.";
        } else if (err.error === "network") {
          errorMsg = "A network error occurred while contacting the Speech Recognition service.";
        } else if (err.error === "aborted") {
          errorMsg = "Voice transcription was cancelled.";
        }
        setSpeechError(errorMsg);
        setIsRecording(false);
        stopMicStream();
      };

      rec.onend = () => {
        setIsRecording(false);
        stopMicStream();
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (e: any) {
      console.error("Speech init crashed:", e);
      let errorMsg = "Unable to start microphone or Speech Recognition.";
      if (e?.name === "NotAllowedError" || e?.message?.includes("Permission denied")) {
        errorMsg = "Microphone access is blocked. Please check your system/browser security settings and grant permission.";
      }
      setSpeechError(errorMsg);
      setIsRecording(false);
      stopMicStream();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // already stopped
      }
    }
    stopMicStream();
    setIsRecording(false);
  };

  // Human read response voice playback (TTS)
  const handleSpeakResponse = (text: string, index: number) => {
    if (speakingMsgIndex === index) {
      window.speechSynthesis.cancel();
      setSpeakingMsgIndex(null);
      return;
    }

    window.speechSynthesis.cancel(); // Stop any currently reading streams safely
    
    // strip markdown formatting rules before spelling names aloud
    const cleanSpeechString = text.replace(/[*#_`~-]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanSpeechString);
    
    utterance.onend = () => {
      setSpeakingMsgIndex(null);
    };
    utterance.onerror = () => {
      setSpeakingMsgIndex(null);
    };

    setSpeakingMsgIndex(index);
    window.speechSynthesis.speak(utterance);
  };

  // Local device file converter (Paperclip upload)
  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        const sizeText = (file.size / 1024).toFixed(1) + " KB";
        setAttachments((prev) => [
          ...prev,
          {
            name: file.name,
            mimeType: file.type || "application/octet-stream",
            sizeText,
            base64,
            source: "local"
          }
        ]);
      };
      reader.readAsDataURL(file);
    });
    // Clear value to allow reselecting the same file
    e.target.value = "";
  };

  // Camera snapshots controllers
  const startCamera = async () => {
    setCameraError("");
    setShowCameraModal(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.error("Webcam device stream access rejected:", err);
      setCameraError("Camera access was rejected or blocked. Please verify your system's camera permissions.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setShowCameraModal(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const snapshotUrl = canvas.toDataURL("image/jpeg", 0.85);
        setAttachments((prev) => [
          ...prev,
          {
            name: `Camera_Snapshot_${Date.now().toString().slice(-4)}.jpg`,
            mimeType: "image/jpeg",
            sizeText: "128 KB",
            base64: snapshotUrl,
            source: "camera"
          }
        ]);
      }
      stopCamera();
    } catch (e) {
      console.error("Canvas draw capture error:", e);
    }
  };

  // 2. Submit Message Handler
  const handleSendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed && attachments.length === 0 || loading) return;

    setInputText("");
    const currentAttachments = [...attachments];
    setAttachments([]); // Optimistically purge input tray list
    setLoading(true);

    // format text to append attached labels for local instant readability
    let renderedContent = trimmed;
    if (currentAttachments.length > 0) {
      renderedContent += "\n\n📎 Attached files: " + currentAttachments.map(a => `[${a.name}]`).join(", ");
    }

    const userMsg: Message = {
      role: "user",
      content: renderedContent,
      timestamp: new Date().toISOString()
    };

    // Optimistic Update
    setMessages((prev) => [...prev, userMsg]);

    try {
      let currentSessionId = activeSessionId;

      // Auto-create new session if the current active session is a temporary draft
      if (activeSessionId.startsWith("temp_")) {
        const sessionDocRef = doc(collection(db, "chat_sessions"));
        currentSessionId = sessionDocRef.id;
        
        let initialTitleText = trimmed.substring(0, 40);
        if (trimmed.length > 40) initialTitleText += "...";
        if (!initialTitleText) initialTitleText = "Multimodal File Analysis";

        const newSessionData = {
          userId: user.uid,
          title: initialTitleText,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        setDoc(sessionDocRef, newSessionData).catch((err) => {
          console.error("Failed to create chat_session root:", err);
          handleFirestoreError(err, OperationType.WRITE, "chat_sessions");
        });

        // Update local session state instantly
        setSessions(prev => [
          { id: currentSessionId, ...newSessionData },
          ...prev
        ]);
        setActiveSessionId(currentSessionId);
      } else if (activeSessionId !== "legacy") {
        // Update session's last active stamp in the background
        const sessionDocRef = doc(db, "chat_sessions", activeSessionId);
        updateDoc(sessionDocRef, {
          updatedAt: new Date().toISOString()
        }).catch((err) => {
          console.warn("Could not reload session updatedAt state:", err);
        });
        
        setSessions(prev => {
          const updatedList = prev.map(s => s.id === activeSessionId ? { ...s, updatedAt: new Date().toISOString() } : s);
          return [...updatedList].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        });
      }

      // Post user message to Firestore in the background
      addDoc(collection(db, "chat_history"), {
        userId: user.uid,
        role: "user",
        content: renderedContent,
        timestamp: userMsg.timestamp,
        sessionId: currentSessionId
      }).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, "chat_history");
      });

      // Prepare context block from RAG system search or Career Profile
      const skillProfileContext = careerProfile ? `
      Candidate Active Profile Information:
      - Targeted Career: ${careerProfile.targetRole || "Unknown"}
      - Current Skills: ${(careerProfile.skills || []).join(", ")}
      - Current Technologies: ${(careerProfile.technologies || []).join(", ")}
      - Education History: ${JSON.stringify(careerProfile.education || [])}
      - Work Experience: ${JSON.stringify(careerProfile.experience || [])}
      ` : "No candidate profile configured yet.";

      // format history payload for the backend API (limited to last 10 messages for token health)
      const chatPayloadHistory = messages.slice(-10).map(m => ({
        role: m.role,
        content: m.content
      }));

      // Map attachments for Gemini payload
      const mappedAttachments = currentAttachments.map(att => ({
        name: att.name,
        mimeType: att.mimeType,
        base64: att.base64
      }));

      // Add a placeholder message for the assistant instantly to render the incoming stream
      const botMsg: Message = {
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString()
      };
      setMessages((prev) => [...prev, botMsg]);

      // Call Express Gemini API endpoint with stream: true
      const response = await fetch(apiUrl("/api/text-chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed || "Analysis request of attached document materials.",
          context: skillProfileContext,
          targetRole: targetRole,
          history: chatPayloadHistory,
          attachments: mappedAttachments,
          stream: true
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder("utf-8");
      let botText = "";
      let buffer = "";

      if (!reader) {
        throw new Error("No reader available from streaming response body.");
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const cleanLine = line.trim();
          if (cleanLine.startsWith("data: ")) {
            const dataStr = cleanLine.slice(6);
            if (dataStr === "[DONE]") {
              break;
            }
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.text) {
                botText += parsed.text;
                // Update local message state in-place for active streaming
                setMessages((prev) => {
                  const updated = [...prev];
                  const lastIdx = updated.length - 1;
                  if (lastIdx >= 0 && updated[lastIdx].role === "assistant") {
                    updated[lastIdx] = {
                      ...updated[lastIdx],
                      content: botText
                    };
                  }
                  return updated;
                });
              }
            } catch (err) {
              console.warn("Error parsing chunk payload:", err);
            }
          }
        }
      }

      // Safe write assistant response to firestore in the background
      addDoc(collection(db, "chat_history"), {
        userId: user.uid,
        role: "assistant",
        content: botText || "No response generated.",
        timestamp: botMsg.timestamp,
        sessionId: currentSessionId
      }).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, "chat_history");
      });
    } catch (e) {
      console.error("Failed executing chat proxy request:", e);
      // Update the placeholder assistant message or append fallback
      setMessages((prev) => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === "assistant" && !updated[lastIdx].content) {
          updated[lastIdx] = {
            ...updated[lastIdx],
            content: "🚨 Apologies! The system is experiencing high API demand or is currently offline. Please click one of our interactive career assessment features above, click a suggested query card below, or try resubmitting your prompt."
          };
        } else {
          updated.push({
            role: "assistant",
            content: "🚨 Apologies! The system is experiencing high API demand or is currently offline. Please click one of our interactive career assessment features above, click a suggested query card below, or try resubmitting your prompt.",
            timestamp: new Date().toISOString()
          });
        }
        return updated;
      });
    } finally {
      setLoading(false);
    }
  };

  // 3. Clear Chat Conversation
  const handleClearHistory = async () => {
    if (!window.confirm("Are you sure you want to clear your conversation history with the assistant?")) {
      return;
    }
    setLoading(true);
    try {
      const q = query(
        collection(db, "chat_history"),
        where("userId", "==", user.uid)
      );
      const querySnapshot = await getDocs(q);
      
      // Batch Delete
      const batch = writeBatch(db);
      querySnapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
      
      setMessages([]);
    } catch (err) {
      console.error("Error purging chat history docs:", err);
    } finally {
      setLoading(false);
    }
  };

  // Simple clean markdown-like text formatter to parse lists, headers, bold, and paragraphs
  const renderMessageContent = (text: string) => {
    if (!text) return null;
    
    // Split into lines
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      // 1. Check for headings e.g. ### Header or **Header**
      if (line.startsWith("### ")) {
        return <h4 key={idx} className="text-sm font-semibold tracking-wide text-indigo-305 mt-3 mb-1.5 font-sans uppercase text-indigo-400">{line.substring(4)}</h4>;
      }
      if (line.startsWith("## ")) {
        return <h3 key={idx} className="text-base font-bold tracking-tight text-white mt-4 mb-2">{line.substring(3)}</h3>;
      }
      if (line.startsWith("# ")) {
        return <h2 key={idx} className="text-lg font-black tracking-tight text-white mt-4 mb-2">{line.substring(2)}</h2>;
      }

      // 2. Check for bullet list items e.g. - list item or * list item
      if (line.startsWith("- ") || line.startsWith("* ")) {
        const lineContent = line.substring(2);
        return (
          <div key={idx} className="flex items-start gap-2 ml-2 my-1">
            <span className="text-indigo-400 mt-1 shrink-0">•</span>
            <span className="text-slate-200 text-sm leading-relaxed">{parseBoldText(lineContent)}</span>
          </div>
        );
      }

      // 3. Numbered list items
      const numberedMatch = line.match(/^(\d+)\.\s(.*)/);
      if (numberedMatch) {
        const num = numberedMatch[1];
        const content = numberedMatch[2];
        return (
          <div key={idx} className="flex items-start gap-2.5 ml-2 my-1">
            <span className="text-indigo-400 font-mono text-xs font-semibold mt-0.5 shrink-0">{num}.</span>
            <span className="text-slate-200 text-sm leading-relaxed">{parseBoldText(content)}</span>
          </div>
        );
      }

      // Default paragraph line with bold parsing
      if (line.trim() === "") {
        return <div key={idx} className="h-2" />;
      }

      return (
        <p key={idx} className="text-slate-200 text-sm leading-relaxed mb-2">
          {parseBoldText(line)}
        </p>
      );
    });
  };

  const parseBoldText = (txt: string) => {
    const parts = txt.split(/\*\*(.*?)\*\*/g);
    return parts.map((part, i) => {
      // Odd indices are surrounded by **
      if (i % 2 === 1) {
        return <strong key={i} className="font-extrabold text-white text-[13.5px] tracking-wide">{part}</strong>;
      }
      return part;
    });
  };

  const chatContainerStyles = isFloating 
    ? "w-full h-full sm:max-h-[85vh] sm:max-w-4xl sm:h-[680px] bg-slate-955 border-0 sm:border sm:border-slate-900 shadow-2xl flex flex-row overflow-hidden sm:rounded-3xl animate-scale-up" 
    : "w-full max-w-5xl mx-auto rounded-3xl border border-slate-900 bg-slate-955/60 p-1 shadow-xl flex flex-row h-[75vh]";

  const chatContent = (
    <div id={isFloating ? "floating-ai-chatbot" : "fullscreen-ai-chatbot"} className={chatContainerStyles}>
      
      {/* SIDEBAR SESSIONS DRAWER */}
      {isSidebarOpen && (
        <div className="w-64 border-r border-slate-900 bg-slate-950 flex flex-col shrink-0 overflow-hidden select-none animate-fade-in animate-duration-200">
          {/* Action Trigger Block & Sidebar Toggle Close */}
          <div className="p-4 border-b border-slate-900 flex items-center gap-2">
            <button
              type="button"
              onClick={startNewChat}
              className="flex-grow flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-indigo-500/20 bg-indigo-600/90 hover:bg-indigo-600 text-white font-semibold text-xs tracking-wide transition-all shadow-md active:scale-95 cursor-pointer hover:shadow-indigo-600/10"
            >
              <Plus className="w-4 h-4" />
              <span>New Chat</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="p-2.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition cursor-pointer"
              title="Close sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* Sessions items */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 scrollbar-thin">
            <div className="px-2.5 py-1 text-[9px] font-mono uppercase tracking-widest text-slate-500 font-semibold mb-1">
              Active Sessions
            </div>

            {/* Search Input option to filter sessions */}
            {sessions.length > 0 && (
              <div className="px-1.5 pb-2">
                <div className="relative flex items-center">
                  <Search className="absolute left-2.5 w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search past sessions..."
                    value={sessionSearchQuery}
                    onChange={(e) => setSessionSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 bg-slate-900/80 hover:bg-slate-900 text-xs text-slate-300 placeholder-slate-600 border border-slate-900 focus:border-indigo-555/40 rounded-xl outline-none transition"
                  />
                  {sessionSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setSessionSearchQuery("")}
                      className="absolute right-2 p-0.5 text-slate-500 hover:text-slate-300 rounded-md transition"
                      title="Clear search"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Current Temp Session Draft element */}
            {activeSessionId.startsWith("temp_") && (
              <div 
                className="flex items-center gap-2.5 p-3 rounded-xl border border-indigo-550/30 bg-indigo-950/20 text-indigo-200 animate-fade-in"
              >
                <MessageSquare className="w-4 h-4 text-indigo-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-semibold block truncate">Current Conversation</span>
                  <span className="text-[8.5px] text-indigo-400 font-mono tracking-tight">Empty Draft</span>
                </div>
              </div>
            )}

            {sessions.filter((sess) => 
              sess.title.toLowerCase().includes(sessionSearchQuery.toLowerCase())
            ).map((sess) => {
              const isActive = sess.id === activeSessionId;
              return (
                <div
                  key={sess.id}
                  onClick={() => selectSession(sess.id)}
                  className={`group flex items-center justify-between p-2.5 rounded-xl border transition cursor-pointer relative ${
                    isActive 
                      ? "bg-gradient-to-r from-slate-900 to-indigo-950/10 border-indigo-500/20 text-indigo-200" 
                      : "border-transparent bg-transparent hover:bg-slate-900 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <MessageSquare className={`w-4 h-4 shrink-0 mt-0.5 ${isActive ? "text-indigo-400" : "text-slate-500 group-hover:text-slate-300"}`} />
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-medium block truncate" title={sess.title}>
                        {sess.title}
                      </span>
                      {sess.id !== "legacy" && (
                        <span className="text-[8px] text-slate-500 font-mono block mt-0.5">
                          {new Date(sess.updatedAt).toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleDeleteSession(sess.id, e)}
                    className="opacity-60 md:opacity-0 md:group-hover:opacity-100 p-1 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition shrink-0 ml-1 cursor-pointer"
                    title="Delete discussion thread"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}

            {sessions.length > 0 && sessions.filter((sess) => 
              sess.title.toLowerCase().includes(sessionSearchQuery.toLowerCase())
            ).length === 0 && (
              <div className="p-4 text-center text-[10px] text-slate-500 font-mono leading-relaxed select-text">
                No sessions match "{sessionSearchQuery}"
              </div>
            )}

            {sessions.length === 0 && !activeSessionId.startsWith("temp_") && (
              <div className="p-4 text-center text-[10px] text-slate-500 font-mono leading-relaxed select-text">
                No archived paths. Send a message to record one!
              </div>
            )}
          </div>
        </div>
      )}

      {/* MAIN RIGHT CHAT STREAM */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-955/20 h-full overflow-hidden">
        
        {/* HEADER SECTION */}
        <div className="px-5 py-4 border-b border-slate-950 flex items-center justify-between bg-slate-950 shrink-0 select-none">
          <div className="flex items-center gap-3 min-w-0">
            {/* Collapse/Expand Sidebar drawer button (Visible only when sidebar is closed) */}
            {!isSidebarOpen && (
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 hover:bg-slate-900 rounded-xl text-slate-400 hover:text-white transition shrink-0 border border-slate-900 cursor-pointer animate-fade-in"
                title="Open sidebar"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            )}

            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20 text-white shrink-0 animate-fade-in">
              <Bot className="w-4.5 h-4.5 text-indigo-50" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 matches-box">
                <span className="text-white text-sm font-bold tracking-tight truncate">Career Assistant AI</span>
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse flex-shrink-0" title="Ready to assist"></span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono tracking-wide truncate block">
                {targetRole} Counselor • Multimodal
              </span>
            </div>
          </div>

          {/* Header utilities */}
          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                onClick={handleClearHistory}
                title="Clear discussion history"
                className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-950/10 rounded-lg transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            {isFloating && (
              <button
                onClick={onClose}
                title="Close chat manager"
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* MESSAGES VIEWPORT */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 bg-slate-955/20 scrollbar-thin">
          
          {/* Intro bubble on first message */}
          {messages.length === 0 && !historyLoading && (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-xl bg-indigo-950/25 border border-indigo-900/30 text-xs text-slate-300 leading-relaxed font-sans flex items-start gap-3 animate-fade-in">
                <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-indigo-200 font-semibold block mb-1">Welcome! I am your career pilot memory engine.</span>
                  I possess instant knowledge of certification directories, job roadmap optimization frameworks, and custom interview mechanics for <strong className="text-white">{targetRole}</strong> pathways. 
                  <span className="block mt-1.5 text-slate-400">
                    🎙️ Try checking <strong>Voice Chat transcription</strong>, snap camera snapshots, or link Drive worksheets! Keep responses light and fast.
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-left">
                <span className="text-[10px] text-slate-500 font-mono font-medium block uppercase tracking-widest pl-1">Suggested prompts:</span>
                <div className="grid grid-cols-1 gap-2">
                  {quickPrompts.map((qp, id) => (
                    <button
                      key={id}
                      onClick={() => handleSendMessage(qp.text)}
                      className="w-full text-left p-3 rounded-xl border border-slate-900/80 bg-slate-950/40 hover:bg-slate-900 text-xs text-slate-300 hover:text-indigo-300 font-sans tracking-wide transition cursor-pointer flex items-center justify-between"
                    >
                      <span>{qp.label}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0 ml-1" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {historyLoading && (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <Loader2 className="w-7 h-7 text-indigo-500 animate-spin" />
              <span className="text-[10px] text-slate-500 font-mono">Restoring memory stream...</span>
            </div>
          )}

          {/* Main conversation array */}
          {messages.map((m, index) => {
            const isUser = m.role === "user";
            return (
              <div 
                key={index} 
                className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : "flex-row"} animate-fade-in`}
              >
                {/* Avatar circle */}
                <div className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-xs font-semibold ${
                  isUser ? "bg-indigo-600 text-white" : "bg-slate-900 text-slate-300 border border-slate-800"
                }`}>
                  {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>

                {/* Msg bubble container */}
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-md text-left ${
                  isUser 
                    ? "bg-indigo-600 text-white rounded-tr-none" 
                    : "bg-slate-900 text-slate-100 border border-slate-900/80 rounded-tl-none font-sans"
                }`}>
                  {/* Formatted Text body */}
                  {isUser ? (
                    <p className="text-sm font-sans tracking-wide leading-relaxed break-words whitespace-pre-line">{m.content}</p>
                  ) : (
                    <div className="space-y-0.5 leading-relaxed font-sans prose break-words select-text">
                      {renderMessageContent(m.content)}
                    </div>
                  )}

                  {/* Speech read-aloud system integration (Microphone dialogue response) */}
                  {!isUser && (
                    <button
                      onClick={() => handleSpeakResponse(m.content, index)}
                      className="p-1 px-2.5 mt-2 select-none hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-indigo-400 rounded-lg transition shrink-0 flex items-center gap-1.5 text-[10px] font-sans h-6 cursor-pointer"
                      title={speakingMsgIndex === index ? "Stop speaking response" : "Listen to answer"}
                    >
                      {speakingMsgIndex === index ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5 text-red-400 animate-pulse" />
                          <span className="text-red-400 font-bold">Stop Listening</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Read Aloud</span>
                        </>
                      )}
                    </button>
                  )}

                  {/* Micro stamp */}
                  <div className="mt-1 text-right select-none">
                    <span className={`text-[8.5px] font-mono ${isUser ? "text-indigo-200" : "text-slate-500"}`}>
                      {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* AI typing state indicator */}
          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-slate-900 text-slate-300 border border-slate-800 shrink-0 flex items-center justify-center">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="bg-slate-900 border border-slate-900/80 rounded-2xl rounded-tl-none px-4 py-3 shadow-md max-w-[85%] text-left">
                <div className="flex items-center gap-1.5 text-xs text-slate-400 font-sans tracking-wide">
                  <Loader2 className="w-3.5 h-3.5 text-indigo-500 animate-spin" />
                  <span>Formulating response...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* INPUT CONTROLLER TRAY */}
        <div className="px-4 py-3.5 border-t border-slate-900 bg-slate-950 shrink-0">
          
          {/* Voice listening tip indicator overlay */}
          {isRecording && (
            <div className="flex items-center gap-2 mb-2 pl-1 animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
              <span className="text-[10px] text-red-400 font-mono font-bold uppercase tracking-widest">Listening... Speak now</span>
            </div>
          )}

          {/* Speech error notification banner */}
          {speechError && (
            <div className="flex items-start justify-between gap-2.5 mb-2.5 pl-2 pr-1.5 py-2 bg-red-950/20 border border-red-900/30 rounded-xl">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                <span className="text-[10.5px] text-red-400 font-sans leading-relaxed text-left">{speechError}</span>
              </div>
              <button 
                type="button" 
                onClick={() => setSpeechError("")}
                className="text-[11px] text-slate-500 hover:text-slate-300 font-bold px-1 cursor-pointer transition"
                title="Dismiss warning"
              >
                ✕
              </button>
            </div>
          )}

          {/* Attachment preview panel */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 pb-3 max-h-[110px] overflow-y-auto pr-1">
              {attachments.map((att, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl pl-2.5 pr-2 py-1.5 text-[11px] text-slate-350">
                  {att.mimeType.startsWith("image/") ? (
                    <Image className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  )}
                  <span className="truncate max-w-[140px] font-sans font-medium text-slate-200" title={att.name}>{att.name}</span>
                  <span className="text-[9px] text-slate-650 font-mono shrink-0">({att.sizeText})</span>
                  {att.source === "google-drive" ? (
                    <span className="bg-blue-950 border border-blue-900/60 text-blue-450 text-[8px] font-bold px-1.5 py-0.5 rounded font-mono shrink-0">DRIVE</span>
                  ) : att.source === "camera" ? (
                    <span className="bg-emerald-950 border border-emerald-900/60 text-emerald-400 text-[8px] font-bold px-1.5 py-0.5 rounded font-mono shrink-0">SNAP</span>
                  ) : null}
                  <button 
                    type="button" 
                    onClick={() => setAttachments(prev => prev.filter((_, i) => i !== idx))}
                    className="p-0.5 hover:bg-slate-800 text-slate-500 hover:text-white rounded-lg transition shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputText);
            }}
            className="flex flex-col sm:flex-row items-center gap-2.5"
          >
            {/* Action buttons list */}
            <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto select-none">
              
              {/* STT Dictation voice button */}
              <div className="relative flex items-center shrink-0">
                <button
                  type="button"
                  onClick={isRecording ? stopListening : startListening}
                  className={`p-2.5 rounded-l-xl transition cursor-pointer relative ${
                    isRecording 
                      ? "bg-red-650/40 text-red-400 border border-red-500/30 animate-pulse shadow-lg shadow-red-500/5 font-semibold" 
                      : "bg-slate-900/80 hover:bg-slate-900 text-slate-400 hover:text-indigo-400 border border-slate-900 border-r-slate-800/80"
                  }`}
                  title={isRecording ? "Stop speech acquisition" : "Dictate text with microphone"}
                >
                  {isRecording ? <MicOff className="w-4 h-4 text-red-400" /> : <Mic className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMicSettings(!showMicSettings);
                    if (availableDevices.length === 0) {
                      scanAudioDevices(true);
                    }
                  }}
                  className={`p-2.5 rounded-r-xl transition cursor-pointer border border-l-0 ${
                    showMicSettings 
                      ? "bg-slate-800 text-indigo-400 border-indigo-500/30" 
                      : "bg-slate-900/80 hover:bg-slate-900 text-slate-500 hover:text-slate-300 border-slate-900 hover:border-slate-800/80"
                  }`}
                  title="Configure Microphone Input (AirPods, External mic, etc.)"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>

                <AnimatePresence>
                  {showMicSettings && (
                    <>
                      {/* Click outside backdrop to close overlay */}
                      <button 
                        type="button"
                        className="fixed inset-0 z-40 bg-transparent cursor-default w-full h-full" 
                        onClick={() => setShowMicSettings(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute bottom-full left-0 mb-2.5 z-50 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-4 min-w-[260px] flex flex-col gap-3 overflow-hidden select-none"
                      >
                        <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                            Microphone Input
                          </span>
                          <button
                            type="button"
                            onClick={() => scanAudioDevices(true)}
                            className="text-[10px] text-indigo-400 hover:text-indigo-350 flex items-center gap-1 cursor-pointer font-medium"
                          >
                            <RefreshCw className="w-2.5 h-2.5" />
                            Scan Devices
                          </button>
                        </div>

                        <select
                          value={selectedDeviceId}
                          onChange={(e) => {
                            setSelectedDeviceId(e.target.value);
                            setShowMicSettings(false);
                          }}
                          className="w-full bg-slate-950 border border-slate-850 text-xs text-slate-300 px-2.5 py-2 rounded-lg outline-none focus:border-indigo-500/50 transition cursor-pointer"
                        >
                          <option value="">Default Microphone</option>
                          {availableDevices.map((device, idx) => (
                            <option key={device.deviceId || idx} value={device.deviceId}>
                              {device.label || `Mic ${idx + 1} (Grant permission to scan)`}
                            </option>
                          ))}
                        </select>
                        <span className="text-[10.5px] text-slate-500 leading-normal italic font-sans">
                          Tip: Select your connected AirPods or headset to route the Speech-to-Text transcriber correctly.
                        </span>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              {/* Collapsible Action Trigger button (+ icon) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowAttachmentMenu(!showAttachmentMenu)}
                  className={`p-2.5 rounded-xl transition cursor-pointer flex items-center justify-center border ${
                    showAttachmentMenu
                      ? "bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-600/20"
                      : "bg-slate-900/80 hover:bg-slate-900 hover:text-indigo-400 text-slate-400 border-slate-900 hover:border-slate-800/80"
                  }`}
                  title="Attach options"
                >
                  <Plus className={`w-4 h-4 transition-transform duration-250 ${showAttachmentMenu ? "rotate-45" : ""}`} />
                </button>

                <AnimatePresence>
                  {showAttachmentMenu && (
                    <>
                      {/* Click outside backdrop to close overlay */}
                      <button 
                        type="button"
                        className="fixed inset-0 z-40 bg-transparent cursor-default w-full h-full" 
                        onClick={() => setShowAttachmentMenu(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute bottom-full left-0 mb-2.5 z-50 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl py-1.5 min-w-[210px] flex flex-col overflow-hidden"
                      >
                        <div className="px-3.5 py-1.5 text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider select-none border-b border-slate-850/50 mb-1">
                          Attach Files & Photos
                        </div>

                        {/* Paperclip local files trigger */}
                        <label 
                          className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-850 text-slate-350 hover:text-indigo-300 transition cursor-pointer text-xs"
                          title="Upload local files"
                        >
                          <Paperclip className="w-4 h-4 text-indigo-400 shrink-0" />
                          <div className="flex flex-col text-left">
                            <span className="font-semibold">Upload Local File</span>
                            <span className="text-[9px] text-slate-500 font-normal">PDF, images, document, code</span>
                          </div>
                          <input
                            type="file"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              handleLocalFileChange(e);
                              setShowAttachmentMenu(false);
                            }}
                          />
                        </label>

                        {/* Webcam video camera trigger */}
                        <button
                          type="button"
                          onClick={() => {
                            startCamera();
                            setShowAttachmentMenu(false);
                          }}
                          className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-850 text-slate-355 hover:text-indigo-300 transition cursor-pointer text-xs text-left w-full"
                          title="Camera snapshot capture"
                        >
                          <Camera className="w-4 h-4 text-emerald-400 shrink-0" />
                          <div className="flex flex-col">
                            <span className="font-semibold">Capture Photo</span>
                            <span className="text-[9px] text-slate-500 font-normal">Snap a picture with camera</span>
                          </div>
                        </button>

                        {/* Drive selector modal trigger */}
                        <button
                          type="button"
                          onClick={() => {
                            setShowDriveModal(true);
                            setShowAttachmentMenu(false);
                          }}
                          className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-850 text-slate-355 hover:text-indigo-300 transition cursor-pointer text-xs text-left w-full"
                          title="Select connected Google Drive files"
                        >
                          <Database className="w-4 h-4 text-pink-400 shrink-0" />
                          <div className="flex flex-col">
                            <span className="font-semibold">Google Drive</span>
                            <span className="text-[9px] text-slate-500 font-normal">Import from connected storage</span>
                          </div>
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Text message entry input and submit button */}
            <div className="flex-1 w-full flex items-center gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={isRecording ? "Transcribing speech input..." : `Ask about ${targetRole} qualification pathways...`}
                disabled={loading || historyLoading}
                className="flex-1 bg-slate-900 border border-slate-900 focus:border-indigo-500/80 rounded-xl px-4 py-3 text-xs text-white placeholder-slate-505 focus:outline-none focus:ring-0 transition w-full"
              />
              <button
                type="submit"
                disabled={(!inputText.trim() && attachments.length === 0) || loading || historyLoading}
                title="Submit context to assistant"
                className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl disabled:bg-slate-900 disabled:text-slate-600 transition shrink-0 shadow-lg hover:shadow-indigo-600/10 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>

      </div>

      {/* CAMERA POPUP OVERLAY */}
      {showCameraModal && (
        <div className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 rounded-3xl border border-slate-850 p-6 flex flex-col overflow-hidden shadow-2xl relative animate-scale-up">
            <h3 className="text-white text-base font-bold mb-1 flex items-center gap-2 select-none font-sans">
              <Camera className="w-5 h-5 text-indigo-400" /> Snap Document Photo
            </h3>
            <p className="text-xs text-slate-400 mb-4 select-none leading-relaxed font-sans">Take a live photo of your textbook, certificates, design drawing, or screen sketches.</p>
            
            {cameraError ? (
              <div className="bg-red-950/20 border border-red-900 text-red-500 text-xs p-4 rounded-xl flex items-start gap-2 mb-4 font-sans leading-relaxed">
                <AlertTriangle className="w-5 h-5 shrink-0 text-red-400" />
                <span>{cameraError}</span>
              </div>
            ) : (
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-black border border-slate-800 mb-5 shadow-inner">
                <video ref={videoRef} className="w-full h-full object-cover scale-x-[-1]" playsInline />
                <div className="absolute top-2.5 right-2.5 bg-slate-950/90 border border-slate-800 px-2.5 py-1 rounded-lg text-[8px] font-mono text-emerald-400 animate-pulse uppercase tracking-widest font-extrabold flex items-center gap-1.5 select-none">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Live Camera
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={stopCamera}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-sans transition cursor-pointer"
              >
                Close Camera
              </button>
              {!cameraError && (
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold font-sans transition shadow-lg hover:shadow-indigo-600/10 cursor-pointer"
                >
                  Capture Snapshot
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MOCK GOOGLE DRIVE PICKER MODAL */}
      {showDriveModal && (
        <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-lg bg-slate-900 rounded-3xl border border-slate-800 p-6 flex flex-col overflow-hidden shadow-2xl relative animate-scale-up">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4 select-none">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg text-white font-semibold">
                  <Cloud className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-white text-sm font-bold font-sans">Google Drive Vault</h3>
                  <span className="text-[10px] text-slate-550 font-mono text-slate-400">Integrated workspaces sync</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowDriveModal(false);
                  setDriveSearchQuery("");
                }}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drive Search Bar input */}
            <div className="flex items-center gap-2.5 bg-slate-950 border border-slate-850 rounded-xl px-3.5 py-1 mb-4 focus-within:border-indigo-500 transition">
              <Search className="w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={driveSearchQuery}
                onChange={(e) => setDriveSearchQuery(e.target.value)}
                placeholder="Search Google cloud files (such as CV, project blueprints, transcripts)..."
                className="bg-transparent border-0 text-xs py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-0 w-full"
              />
            </div>

            {/* Files collection */}
            <span className="text-[9px] uppercase font-mono tracking-widest text-slate-500 block pl-1 mb-2 select-none">Shared Drive Documents</span>
            <div className="grid grid-cols-1 gap-2 max-h-[220px] overflow-y-auto pr-1 scrollbar-thin">
              {DRIVE_DOCUMENTS.filter(doc => 
                doc.name.toLowerCase().includes(driveSearchQuery.toLowerCase())
              ).map((doc, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    // Inject selected dummy base64 file representation
                    setAttachments(prev => [
                      ...prev,
                      {
                        name: doc.name,
                        mimeType: doc.mimeType,
                        sizeText: doc.size,
                        base64: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", 
                        source: "google-drive"
                      }
                    ]);
                    setShowDriveModal(false);
                    setDriveSearchQuery("");
                  }}
                  className="p-3 rounded-xl border border-slate-800/60 bg-slate-950/40 hover:bg-slate-800/80 hover:border-slate-700 transition cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg text-indigo-400 text-xs shrink-0">
                      {doc.type === "image" ? (
                        <Image className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <FileText className="w-4 h-4 text-indigo-400" />
                      )}
                    </div>
                    <div>
                      <span className="text-xs text-slate-200 font-medium block truncate max-w-[200px] sm:max-w-xs">{doc.name}</span>
                      <span className="text-[9px] text-slate-500 font-mono block">{doc.urlText}</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono tracking-tighter shrink-0">{doc.size}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-5 border-t border-slate-800/60 mt-4 text-[10px] text-slate-500 font-mono select-none">
              Linked via Google Workspaces OAuth API keys securely.
            </div>
          </div>
        </div>
      )}

    </div>
  );

  if (isFloating) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden animate-fade-in">
        {/* Backdrop click listener to close modal safely */}
        <div className="absolute inset-0 z-0" onClick={onClose} />
        <div className="z-10 w-full h-full sm:h-auto flex justify-center items-center shadow-2xl">
          {chatContent}
        </div>
      </div>
    );
  }

  return chatContent;
}
