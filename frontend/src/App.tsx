import React, { useState, useEffect } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
import Navbar from "./components/Navbar";
import LandingPage from "./components/LandingPage";
import Dashboard from "./components/Dashboard";
import ResumeUpload from "./components/ResumeUpload";
import SkillAnalysis from "./components/SkillAnalysis";
import RoadmapGenerator from "./components/RoadmapGenerator";
import InterviewCoach from "./components/InterviewCoach";
import VoiceCoach from "./components/VoiceCoach";
import ProfileSettings from "./components/ProfileSettings";
import AIAssistant from "./components/AIAssistant";
import { Sparkles, Loader2, MessageSquare } from "lucide-react";

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [history, setHistory] = useState<string[]>(["dashboard"]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Custom navigation wrapper to record transitions
  const navigateTo = (tab: string, triggerHistory = true) => {
    setActiveTab(tab);
    if (triggerHistory) {
      const newHistory = history.slice(0, historyIndex + 1);
      if (newHistory[newHistory.length - 1] !== tab) {
        newHistory.push(tab);
        setHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
      }
    }
  };

  const navigateBack = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      setActiveTab(history[prevIndex]);
    }
  };

  const navigateForward = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setActiveTab(history[nextIndex]);
    }
  };

  const navigateHome = () => {
    navigateTo("dashboard");
  };

  // App active databases caches
  const [careerProfile, setCareerProfile] = useState<any>(null);
  const [resumeData, setResumeData] = useState<any>(null);
  const [roadmap, setRoadmap] = useState<any>(null);
  const [assessment, setAssessment] = useState<any>(null);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (clientUser) => {
      setAuthLoading(true);
      if (clientUser) {
        setUser(clientUser);
        await loadUserData(clientUser.uid);
      } else {
        setUser(null);
        clearAllState();
      }
      setAuthLoading(false);
    });

    return unsubscribe;
  }, []);

  const clearAllState = () => {
    setCareerProfile(null);
    setResumeData(null);
    setRoadmap(null);
    setAssessment(null);
    setHistory(["dashboard"]);
    setHistoryIndex(0);
  };

  const loadUserData = async (uid: string) => {
    try {
      console.log(`Loading system configuration caches for candidate ${uid}...`);
      
      // 1. Get career profile
      let profSnap;
      try {
        profSnap = await getDoc(doc(db, "career_profiles", uid));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `career_profiles/${uid}`);
      }

      if (profSnap && profSnap.exists()) {
        setCareerProfile(profSnap.data());
      } else {
        // Build base placeholder if new user
        setCareerProfile({
          userId: uid,
          name: auth.currentUser?.displayName || "Guest Scholar",
          email: auth.currentUser?.email || "",
          targetRole: "AI Engineer",
          skills: [],
          technologies: [],
          education: [],
          experience: [],
        });
      }

      // 2. Get resume data analysis
      let resSnap;
      try {
        resSnap = await getDoc(doc(db, "resumes", `analysis_${uid}`));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `resumes/analysis_${uid}`);
      }

      if (resSnap && resSnap.exists()) {
        setResumeData(resSnap.data());
      }

      // 3. Get roadmap
      let mapSnap;
      try {
        mapSnap = await getDoc(doc(db, "roadmaps", `roadmap_${uid}`));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `roadmaps/roadmap_${uid}`);
      }

      if (mapSnap && mapSnap.exists()) {
        setRoadmap(mapSnap.data());
      }

      // 4. Get skill assessment
      let assSnap;
      try {
        assSnap = await getDoc(doc(db, "skill_assessments", `assess_${uid}`));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `skill_assessments/assess_${uid}`);
      }

      if (assSnap && assSnap.exists()) {
        setAssessment(assSnap.data());
      }
    } catch (err) {
      console.error("Error matching firestore documents on mount:", err);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      clearAllState();
    } catch (e) {
      console.error("Logout failed:", e);
    }
  };

  const handleLoginSuccess = async (sandboxOrGoogleUser: any) => {
    setUser(sandboxOrGoogleUser);
    setAuthLoading(true);
    await loadUserData(sandboxOrGoogleUser.uid);
    setAuthLoading(false);
  };

  const getActiveView = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <Dashboard
            careerProfile={careerProfile}
            resumeData={resumeData}
            roadmap={roadmap}
            onNavigate={(tab) => navigateTo(tab)}
          />
        );
      case "resume":
        return (
          <ResumeUpload
            user={user}
            resumeData={resumeData}
            setResumeData={setResumeData}
            careerProfile={careerProfile}
            setCareerProfile={setCareerProfile}
            onRefreshProfile={() => loadUserData(user.uid)}
          />
        );
      case "skills":
        return (
          <SkillAnalysis
            user={user}
            careerProfile={careerProfile}
            assessment={assessment}
            setAssessment={setAssessment}
          />
        );
      case "roadmap":
        return (
          <RoadmapGenerator
            user={user}
            careerProfile={careerProfile}
            roadmap={roadmap}
            setRoadmap={setRoadmap}
          />
        );
      case "interview":
        return <InterviewCoach user={user} careerProfile={careerProfile} />;
      case "voice":
        return <VoiceCoach user={user} careerProfile={careerProfile} />;
      case "assistant":
        return <AIAssistant user={user} careerProfile={careerProfile} />;
      case "settings":
        return (
          <ProfileSettings
            user={user}
            careerProfile={careerProfile}
            setCareerProfile={setCareerProfile}
          />
        );
      default:
        return <Dashboard careerProfile={careerProfile} resumeData={resumeData} roadmap={roadmap} onNavigate={(tab) => navigateTo(tab)} />;
    }
  };

  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100 font-sans space-y-4">
        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
        <span className="text-slate-400 text-xs tracking-widest font-mono uppercase">Retrieving session context...</span>
      </div>
    );
  }

  if (!user) {
    return <LandingPage onLoginSuccess={handleLoginSuccess} isLoading={authLoading} />;
  }

  return (
    <div id="main-root-container" className="min-h-screen flex flex-col lg:flex-row font-sans bg-slate-955 text-slate-100">
      
      {/* Sidebar Navigation */}
      <Navbar
        activeTab={activeTab}
        onNavigate={navigateTo}
        onBack={navigateBack}
        onForward={navigateForward}
        onHome={navigateHome}
        canGoBack={historyIndex > 0}
        canGoForward={historyIndex < history.length - 1}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main Content Pane wrapper */}
      <div className="flex-1 flex flex-col min-h-screen overflow-y-auto relative">
        {/* Main Panel Frame */}
        <main className="flex-1 px-4 py-8 md:px-8 max-w-7xl w-full mx-auto relative">
          <div className="absolute top-0 left-1/3 w-[300px] h-[300px] bg-indigo-600/5 blur-[120px] pointer-events-none"></div>
          {getActiveView()}
        </main>

        {/* Floating Chat Button Option */}
        <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
          {activeTab !== "assistant" && (
            <button
              onClick={() => setIsChatOpen(!isChatOpen)}
              className="w-14 h-14 bg-indigo-600 hover:bg-indigo-500 rounded-full flex items-center justify-center text-white shadow-2xl transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer shadow-indigo-600/30 border border-indigo-500/20 group relative"
              title="Chat with AI Career Coach"
            >
              <div className="absolute -top-12 right-0 bg-slate-900 border border-slate-800 text-slate-300 text-[10px] px-2.5 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition whitespace-nowrap shadow-xl pointer-events-none font-sans font-medium">
                Talk with Career AI
              </div>
              <MessageSquare className="w-6 h-6 text-indigo-50" />
            </button>
          )}
        </div>

        {/* Global Modal Overlay with separate Backdrop styling */}
        {isChatOpen && activeTab !== "assistant" && (
          <AIAssistant 
            user={user} 
            careerProfile={careerProfile} 
            isFloating={true} 
            onClose={() => setIsChatOpen(false)} 
          />
        )}

        {/* Footer credit branding (Anti AI Slop - Human & Humble) */}
        <footer className="py-6 border-t border-slate-900 bg-slate-950/20 text-center text-[11px] text-slate-600 font-mono">
          © {new Date().getFullYear()} AI Career Copilot • Autonomous Multi-Agent Development Environment
        </footer>
      </div>

    </div>
  );
}
