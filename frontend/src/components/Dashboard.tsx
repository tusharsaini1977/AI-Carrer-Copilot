import React from "react";
import { ArrowRight, BookOpen, BrainCircuit, CheckCircle2, ShieldCheck, Award, Flame, UserCheck, AlertTriangle, FileText } from "lucide-react";

interface DashboardProps {
  careerProfile: any;
  resumeData: any;
  roadmap: any;
  onNavigate: (tab: string) => void;
}

export default function Dashboard({ careerProfile, resumeData, roadmap, onNavigate }: DashboardProps) {
  const hasProfile = !!careerProfile?.targetRole;
  const hasResume = !!resumeData?.score;

  // Compute stats helper
  const resumeScore = resumeData?.score || 0;
  const skillCount = careerProfile?.skills?.length || 0;
  const techCount = careerProfile?.technologies?.length || 0;
  
  // Calculate a mock but solid cumulative career readiness index
  let readinessIndex = 15; // base
  if (hasProfile) readinessIndex += 20;
  if (hasResume) readinessIndex += 20;
  if (resumeScore > 0) readinessIndex += Math.round(resumeScore * 0.35);
  if (skillCount > 0) readinessIndex += Math.min(25, skillCount * 4);
  readinessIndex = Math.min(100, readinessIndex);

  // Get color ranges for score indexes
  const getScoreColorClass = (score: number) => {
    if (score >= 80) return "text-emerald-400 border-emerald-500/20 bg-emerald-950/20";
    if (score >= 50) return "text-indigo-400 border-indigo-500/20 bg-indigo-950/20";
    return "text-amber-400 border-amber-500/20 bg-amber-955/20";
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-7xl mx-auto pb-10">
      {/* Top Banner section */}
      <div className="relative overflow-hidden bg-slate-900 border border-slate-800 p-8 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="absolute top-0 right-0 w-[300px] h-full bg-indigo-600/5 blur-[80px] pointer-events-none"></div>
        <div className="space-y-2 z-10">
          <h2 className="text-3xl font-display font-semibold text-white tracking-tight">
            Hello, {careerProfile?.name || "Candidate"}!
          </h2>
          <p className="text-slate-400 text-sm max-w-xl font-sans leading-relaxed">
            {hasProfile
              ? `You are currently tracking towards becoming an expert ${careerProfile.targetRole}. Your dynamic AI agents have generated your transition guidelines.`
              : "Welcome to your AI Career Copilot. Let's build your unified career resume portfolio and analyze skills gap."}
          </p>
        </div>

        {!hasProfile && (
          <button
            onClick={() => onNavigate("settings")}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-3 px-5 rounded-xl transition duration-300 shadow shadow-indigo-600/20 active:scale-95 cursor-pointer self-start md:self-auto"
          >
            Select Target Role
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Main Grid telemetry of Readiness status */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Career Readiness Index */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl relative flex flex-col justify-between min-h-[160px]">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-xs font-medium uppercase font-mono tracking-wider">Readiness Meter</span>
            <UserCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="text-4xl font-display font-bold text-white mb-2">{readinessIndex}%</div>
            {/* Visual HTML Progress bar */}
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-amber-500 via-indigo-500 to-emerald-500 h-full rounded-full transition-all duration-1000"
                style={{ width: `${readinessIndex}%` }}
              ></div>
            </div>
          </div>
          <span className="text-[10px] text-slate-500 mt-2 block">Combined career profile progress index.</span>
        </div>

        {/* Resume Rating Grade */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl relative flex flex-col justify-between min-h-[160px]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-400 text-xs font-medium uppercase font-mono tracking-wider">Resume Score</span>
            <FileText className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            {hasResume ? (
              <>
                <div className="text-4xl font-display font-bold text-white mb-1">{resumeScore}<span className="text-base text-slate-500">/100</span></div>
                <div className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border font-sans ${getScoreColorClass(resumeScore)}`}>
                  {resumeScore >= 85 ? "Excellent Match" : resumeScore >= 65 ? "Proficient Format" : "Needs Review"}
                </div>
              </>
            ) : (
              <div className="text-slate-500 text-sm font-sans flex items-center gap-1.5 py-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Resume not parsed
              </div>
            )}
          </div>
          <button
            onClick={() => onNavigate("resume")}
            className="text-[10px] text-indigo-400 hover:text-indigo-300 font-medium tracking-tight mt-2 flex items-center gap-1 hover:underline cursor-pointer"
          >
            {hasResume ? "Review suggestions" : "Upload Resume PDF"} &rarr;
          </button>
        </div>

        {/* Custom tracked Skills Total */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl relative flex flex-col justify-between min-h-[160px]">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-xs font-medium uppercase font-mono tracking-wider">Identified Skills</span>
            <BrainCircuit className="w-4 h-4 text-violet-400" />
          </div>
          <div>
            <div className="text-4xl font-display font-bold text-white mb-1">
              {skillCount + techCount}
            </div>
            <span className="text-slate-400 text-xs font-sans">
              {skillCount} Core skills &amp; {techCount} Tech tags
            </span>
          </div>
          <button
            onClick={() => onNavigate("skills")}
            className="text-[10px] text-indigo-400 hover:text-indigo-300 font-medium tracking-tight mt-2 flex items-center gap-1 hover:underline cursor-pointer"
          >
            Open Skill Gap Report &rarr;
          </button>
        </div>

        {/* Interactive Milestones Roadmaps Track */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl relative flex flex-col justify-between min-h-[160px]">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-xs font-medium uppercase font-mono tracking-wider">Learning Plan</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <div className="text-4xl font-display font-bold text-white mb-1">
              {roadmap?.steps?.length || 0} <span className="text-sm text-slate-500 font-sans">Stages</span>
            </div>
            <span className="text-slate-400 text-xs font-sans">
              {roadmap?.steps ? "AI Roadmap active" : "No active map steps"}
            </span>
          </div>
          <button
            onClick={() => onNavigate("roadmap")}
            className="text-[10px] text-indigo-400 hover:text-indigo-300 font-medium tracking-tight mt-2 flex items-center gap-1 hover:underline cursor-pointer"
          >
            {roadmap?.steps ? "View learning path" : "Generate learning path"} &rarr;
          </button>
        </div>
      </div>

      {/* Two Columns Section: Focus Checklist + Core Project Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Steps Guide Checklist */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl lg:col-span-4 space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <CheckCircle2 className="w-5 h-5 text-indigo-400" />
            <h3 className="font-display font-semibold text-slate-100 text-lg">Getting Started Steps</h3>
          </div>

          <div className="space-y-4">
            <div 
              onClick={() => onNavigate("settings")}
              className="flex items-start gap-3 cursor-pointer hover:bg-slate-800/30 p-2 -m-2 rounded-xl transition-all group"
              title="Configure Target Role"
            >
              <div className={`w-5 h-5 mt-0.5 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${hasProfile ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400 group-hover:bg-slate-700"}`}>
                ✓
              </div>
              <div>
                <span className={`text-sm font-medium block transition-colors ${hasProfile ? "text-slate-400 line-through group-hover:text-slate-300" : "text-slate-100 group-hover:text-indigo-400"}`}>1. Select Target Role</span>
                <span className="text-[11px] text-slate-500">Pick a role in settings to configure recommendations.</span>
              </div>
            </div>

            <div 
              onClick={() => onNavigate("resume")}
              className="flex items-start gap-3 cursor-pointer hover:bg-slate-800/30 p-2 -m-2 rounded-xl transition-all group"
              title="Go to Resume upload"
            >
              <div className={`w-5 h-5 mt-0.5 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${hasResume ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400 group-hover:bg-slate-700"}`}>
                ✓
              </div>
              <div>
                <span className={`text-sm font-medium block transition-colors ${hasResume ? "text-slate-400 line-through group-hover:text-slate-300" : "text-slate-100 group-hover:text-indigo-400"}`}>2. Parse PDF Resume</span>
                <span className="text-[11px] text-slate-500">Analyze competencies rating by uploading your resume.</span>
              </div>
            </div>

            <div 
              onClick={() => onNavigate("roadmap")}
              className="flex items-start gap-3 cursor-pointer hover:bg-slate-800/30 p-2 -m-2 rounded-xl transition-all group"
              title="Go to Career Roadmap"
            >
              <div className={`w-5 h-5 mt-0.5 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${roadmap ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400 group-hover:bg-slate-700"}`}>
                ✓
              </div>
              <div>
                <span className={`text-sm font-medium block transition-colors ${roadmap ? "text-slate-400 line-through group-hover:text-slate-300" : "text-slate-100 group-hover:text-indigo-400"}`}>3. Plan Career Roadmap</span>
                <span className="text-[11px] text-slate-500">Create target certification matrices and course milestones.</span>
              </div>
            </div>

            <div 
              onClick={() => onNavigate("interview")}
              className="flex items-start gap-3 cursor-pointer hover:bg-slate-800/30 p-2 -m-2 rounded-xl transition-all group"
              title="Start Interview Coach"
            >
              <div className="w-5 h-5 mt-0.5 rounded-full bg-slate-800 text-slate-400 group-hover:bg-slate-700 group-hover:text-white flex items-center justify-center text-xs font-semibold shrink-0">
                4
              </div>
              <div>
                <span className="text-slate-100 text-sm font-medium block transition-colors group-hover:text-indigo-400">4. Practice Interviewing</span>
                <span className="text-[11px] text-slate-500">Engage text or speech simulators to evaluate response ratings.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Bento Recommended Custom Projects & Certifications guidelines */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-500" />
              <h3 className="font-display font-semibold text-slate-100 text-lg">Milestone Projects Suggestions</h3>
            </div>
            {roadmap?.steps && (
              <span className="text-xs bg-indigo-950/40 text-indigo-400 border border-indigo-500/10 py-1 px-2.5 rounded-full">
                Extracted from AI Plan
              </span>
            )}
          </div>

          {!roadmap ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500 text-center space-y-3 font-sans">
              <BookOpen className="w-10 h-10 text-slate-700" />
              <div>
                <p className="text-slate-300 text-sm font-medium">No projects loaded.</p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">Generate a career transition roadmap first to synthesize custom micro-project specs based on your skill gaps.</p>
              </div>
              <button
                onClick={() => onNavigate("roadmap")}
                className="text-xs bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 px-3.5 py-2 rounded-xl transition duration-300 cursor-pointer"
              >
                Go to Roadmap &rarr;
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {roadmap.steps.slice(0, 2).map((step: any, idx: number) => {
                const project = step.recommendedProjects?.[0];
                if (!project) return null;
                return (
                  <div key={idx} className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/80 space-y-2.5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] uppercase tracking-wider font-mono bg-indigo-955/20 text-indigo-400 px-2 py-0.5 rounded-full border border-indigo-505/10">
                          {project.difficulty || "Recommended"}
                        </span>
                        <span className="text-slate-500 text-[10px] font-sans">Stage {idx + 1}</span>
                      </div>
                      <h4 className="text-slate-100 font-display font-medium text-sm">{project.title}</h4>
                      <p className="text-slate-400 text-xs leading-relaxed font-sans mt-1 line-clamp-3">
                        {project.description}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-slate-900">
                      <span className="text-[10px] text-slate-500 block">Course context: {step.recommendedCourses?.[0] || "Foundations"}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
