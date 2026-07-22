import React from "react";
import { auth } from "../firebase";
import { signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";
import { Compass, Sparkles, ShieldCheck, ArrowRight, BrainCircuit, Users, Mic } from "lucide-react";
import { motion } from "motion/react";

interface LandingPageProps {
  onLoginSuccess: (user: any) => void;
  isLoading: boolean;
}

export default function LandingPage({ onLoginSuccess, isLoading }: LandingPageProps) {
 const handleGoogleLogin = async () => {
  alert("Google button clicked");

  console.log("Google button clicked");

  const provider = new GoogleAuthProvider();

  provider.setCustomParameters({
    prompt: "select_account",
  });

  try {
    const result = await signInWithPopup(auth, provider);
    console.log(result.user);
    onLoginSuccess(result.user);
  } catch (error) {
    console.error("Google Sign-In Error:", error);
    alert(String(error));
  }
};

  const handleDemoLogin = () => {
    // Generate a randomized unique sandbox candidate ID on every click
    // to isolate user data and create a completely fresh, empty environment.
    const randomSuffix = Math.random().toString(36).substring(2, 11);
    const sandboxUser = {
      uid: `sandbox_candidate_${randomSuffix}`,
      email: `sandbox_${randomSuffix}@careercc.ai`,
      displayName: `Guest Scholar #${randomSuffix.toUpperCase()}`,
      photoURL: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=60",
    };
    onLoginSuccess(sandboxUser);
  };

  return (
    <div className="relative overflow-hidden min-h-screen flex flex-col items-center justify-center py-20 px-4">
      {/* Background ambient light effects */}
      <div className="ambient-orb w-[500px] h-[500px] bg-indigo-600/10 -top-40 -left-40"></div>
      <div className="ambient-orb w-[400px] h-[400px] bg-emerald-600/10 top-1/2 right-0"></div>

      <div className="max-w-4xl text-center z-13">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 bg-indigo-950/60 border border-indigo-500/20 px-3 py-1.5 rounded-full text-indigo-300 text-xs font-medium mb-8"
        >
          <Sparkles className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
          The Ultimate Agentic Career Platform
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-5xl md:text-7xl font-display font-semibold tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent leading-[1.1] mb-6"
        >
          AI Career Copilot
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed font-sans"
        >
          An autonomous multi-agent carrier companion. Parse resumes uploads, bridge technical skill gaps, map dynamic certifications paths, and experience real-time Gemini Voice coaching.
        </motion.p>

        {/* Dynamic Buttons */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16"
        >
          <button
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full sm:w-auto flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-505 text-white px-8 py-4 rounded-xl font-medium transition duration-300 shadow-lg shadow-indigo-600/30 group border border-indigo-400/20 active:scale-95 cursor-pointer"
          >
            {isLoading ? (
              <span className="w-5 h-5 border-2 border-white/50 border-t-white rounded-full animate-spin"></span>
            ) : (
              <>
                Sign In with Google
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition duration-300" />
              </>
            )}
          </button>

          <button
            onClick={handleDemoLogin}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 px-8 py-4 rounded-xl font-medium transition duration-300 active:scale-95 cursor-pointer"
          >
            Quick Guest Sandbox Mode
          </button>
        </motion.div>

        {/* Feature Bento Grid */}
        <div id="features" className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="bg-slate-900/50 border border-slate-800/80 p-6 rounded-2xl relative"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center mb-4 text-indigo-400">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <h3 className="font-display font-medium text-lg text-slate-100 mb-2">Resume Analyzer Agent</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Upload PDF artifacts and let Gemini dynamically parse technical competencies, score structure, and identify formatting improvements.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="bg-slate-900/50 border border-slate-800/80 p-6 rounded-2xl relative"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-4 text-emerald-400">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="font-display font-medium text-lg text-slate-100 mb-2">Roadmap Planner Agent</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Synthesize clear 5-stage chronological milestones mapping course suggestions, mock project scopes, and credentials targets.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="bg-slate-900/50 border border-slate-800/80 p-6 rounded-2xl relative"
          >
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center mb-4 text-violet-400">
              <Mic className="w-5 h-5" />
            </div>
            <h3 className="font-display font-medium text-lg text-slate-100 mb-2">Gemini Live Voice Coach</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Engage with low-latency, real-time spoken mock interviewing and coaching using the state-of-the-art Gemini Live API.
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
