import React, { useState } from "react";
import { Compass, GraduationCap, Laptop, Sparkles, Loader2, ArrowRight, CheckCircle2, ChevronRight, Award } from "lucide-react";
import { doc, setDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { Roadmap, RoadmapStep, TargetRole } from "../types";
import { apiUrl } from "../config";

interface RoadmapGeneratorProps {
  user: any;
  careerProfile: any;
  roadmap: Roadmap | null;
  setRoadmap: (data: Roadmap) => void;
}

export default function RoadmapGenerator({ user, careerProfile, roadmap, setRoadmap }: RoadmapGeneratorProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeStepId, setActiveStepId] = useState<string | null>(null);

  const handleGenerateRoadmap = async () => {
    if (!careerProfile?.targetRole) {
      setError("Please pick your Target Role in Settings before compiling details.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      console.log("Requesting dynamic career roadmap via server...");
      const response = await fetch(apiUrl("/api/roadmap/generate"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: careerProfile.targetRole,
          skills: careerProfile.skills || [],
          technologies: careerProfile.technologies || [],
          education: careerProfile.education || [],
          experience: careerProfile.experience || [],
          userId: user.uid,
        }),
      });

      if (!response.ok) {
        throw new Error("Roadmap generation endpoint returned an error. Check server log.");
      }

      const result = await response.json();
      if (result.success && result.data) {
        const docId = `roadmap_${user.uid}`;
        
        // Save Roadmap object to Firestore
        try {
          await setDoc(doc(db, "roadmaps", docId), result.data);
        } catch (dbErr) {
          handleFirestoreError(dbErr, OperationType.WRITE, `roadmaps/${docId}`);
        }

        setRoadmap(result.data);
        if (result.data.steps && result.data.steps.length > 0) {
          setActiveStepId(result.data.steps[0].id);
        }
      } else {
        throw new Error("Unable to synthesize roadmap steps.");
      }
    } catch (e: any) {
      console.error(e);
      setError(e.message || "An exception occurred compiling roadmap.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStepStatus = async (stepId: string) => {
    if (!roadmap) return;
    
    const updatedSteps = roadmap.steps.map((step) => {
      if (step.id === stepId) {
        const nextStatus: "Not Started" | "In Progress" | "Completed" =
          step.status === "Not Started"
            ? "In Progress"
            : step.status === "In Progress"
            ? "Completed"
            : "Not Started";
        return { ...step, status: nextStatus };
      }
      return step;
    });

    const updatedRoadmap = {
      ...roadmap,
      steps: updatedSteps,
    };

    // Update in Firestore
    const docId = `roadmap_${user.uid}`;
    try {
      await setDoc(doc(db, "roadmaps", docId), updatedRoadmap);
    } catch (dbErr) {
      handleFirestoreError(dbErr, OperationType.WRITE, `roadmaps/${docId}`);
    }

    setRoadmap(updatedRoadmap);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Completed":
        return "bg-emerald-505/20 text-emerald-450 border border-emerald-500/20";
      case "In Progress":
        return "bg-indigo-950/40 text-indigo-400 border border-indigo-500/10";
      default:
        return "bg-slate-800 text-slate-400 border border-slate-700";
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-10">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-3xl font-display font-semibold tracking-tight text-white mb-2">Personalized Career Roadmap</h2>
          <p className="text-slate-400 text-sm max-w-xl">
            A chronological multi-stage career progression pathway generated dynamically based on your qualifications and selected goals.
          </p>
        </div>

        {careerProfile?.targetRole && (
          <button
            onClick={handleGenerateRoadmap}
            disabled={loading}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-805 text-white text-sm font-semibold py-3.5 px-6 rounded-xl transition duration-300 shadow active:scale-95 cursor-pointer shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Planning path...
              </>
            ) : (
              <>
                <Compass className="w-4 h-4" />
                {roadmap ? "Regenerate Roadmap" : "Generate Core Roadmap"}
              </>
            )}
          </button>
        )}
      </div>

      {error && (
        <div className="text-rose-400 text-xs py-3 px-4 bg-rose-955/20 border border-rose-900/40 rounded-xl">
          {error}
        </div>
      )}

      {!roadmap ? (
        <div className="border border-slate-800 bg-slate-900/10 rounded-2xl p-12 text-center flex flex-col items-center justify-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <Compass className="w-6 h-6 animate-spin-slow" />
          </div>
          <div className="space-y-1.5 max-w-sm mx-auto">
            <h3 className="font-display font-medium text-slate-200">Generate Transition Timeline</h3>
            <p className="text-slate-500 text-xs font-sans">
              To design a step-by-step career milestones roadmap with projects, courses, and certifications benchmarks, trigger compilation above.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Vertical Stepper list */}
          <div className="lg:col-span-4 space-y-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider font-mono text-slate-400 px-1">Transition Pipeline</h3>
            <div className="space-y-2.5">
              {roadmap.steps.map((step: RoadmapStep, idx: number) => {
                const isSelected = activeStepId === step.id || (!activeStepId && idx === 0);
                return (
                  <div
                    key={step.id}
                    onClick={() => setActiveStepId(step.id)}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition flex items-center justify-between gap-3 ${
                      isSelected
                        ? "bg-slate-900 border-indigo-505/50 shadow-md shadow-indigo-650/5 text-slate-100"
                        : "bg-slate-900/40 border-slate-900 hover:border-slate-800 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <div className="space-y-1 truncate">
                      <span className="text-[10px] font-mono font-medium text-indigo-455 block">STAGE {idx + 1} • {step.duration}</span>
                      <h4 className="text-xs md:text-sm font-display font-medium text-slate-200 truncate">{step.title}</h4>
                    </div>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleStepStatus(step.id);
                      }}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 font-medium ${getStatusColor(step.status)}`}
                    >
                      {step.status || "Not Started"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Detail Panel */}
          <div className="lg:col-span-8 bg-slate-900 border border-slate-800 p-6 md:p-8 rounded-2xl space-y-8">
            {(() => {
              const selectedStep = roadmap.steps.find((s) => s.id === activeStepId) || roadmap.steps[0];
              if (!selectedStep) return null;
              return (
                <div className="space-y-8 animate-fade-in">
                  
                  {/* Step Title Header */}
                  <div className="space-y-2 border-b border-slate-800 pb-5">
                    <span className="text-[10px] font-mono uppercase text-indigo-400 font-bold bg-indigo-950/30 px-2.5 py-1 rounded-full">{selectedStep.duration} Duration</span>
                    <h3 className="text-xl md:text-2xl font-display font-semibold text-slate-100 tracking-tight">{selectedStep.title}</h3>
                    <p className="text-slate-400 text-sm leading-relaxed font-sans">{selectedStep.description}</p>
                  </div>

                  {/* Core Topics Checklist */}
                  <div className="space-y-3">
                    <h4 className="text-xs uppercase font-mono tracking-widest font-semibold text-slate-400">Core Subject Areas</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {selectedStep.topics.map((topic, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-slate-955/30 border border-slate-855 px-3.5 py-2.5 rounded-xl text-xs text-slate-300">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span className="truncate">{topic}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* recommended sources and Courses */}
                  <div className="space-y-3.5">
                    <h4 className="text-xs uppercase font-mono tracking-widest font-semibold text-slate-400 flex items-center gap-1.5">
                      <GraduationCap className="w-5 h-5 text-indigo-400" />
                      Recommended Training Content
                    </h4>
                    <ul className="space-y-2 text-xs">
                      {selectedStep.recommendedCourses.map((course, idx) => (
                        <li key={idx} className="bg-slate-950/30 border border-slate-850 p-3.5 rounded-xl text-slate-300 font-sans leading-relaxed flex items-center gap-3">
                          <ChevronRight className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                          <span>{course}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* milestones recommended Custom Projects */}
                  <div className="space-y-4">
                    <h4 className="text-xs uppercase font-mono tracking-widest font-semibold text-slate-400 flex items-center gap-1.5">
                      <Laptop className="w-5 h-5 text-emerald-400" />
                      Milestone Project Artifacts
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {selectedStep.recommendedProjects.map((proj, idx) => (
                        <div key={idx} className="bg-slate-955/20 border border-slate-850 p-4 rounded-xl space-y-2 flex flex-col justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] uppercase tracking-wider font-mono text-indigo-400">{proj.difficulty}</span>
                            </div>
                            <h5 className="text-xs md:text-sm font-semibold text-slate-205">{proj.title}</h5>
                            <p className="text-slate-404 text-[11px] leading-relaxed line-clamp-3">{proj.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Certifications Target paths */}
                  {selectedStep.certifications && selectedStep.certifications.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs uppercase font-mono tracking-widest font-semibold text-slate-400 flex items-center gap-1.5">
                        <Award className="w-5 h-5 text-amber-500" />
                        Credentials Benchmarks
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedStep.certifications.map((cert, idx) => (
                          <span
                            key={idx}
                            className="bg-amber-955/10 text-amber-300 border border-amber-900/10 px-3 py-1.5 rounded-lg text-xs leading-relaxed inline-flex items-center gap-1.5"
                          >
                            <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                            {cert}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              );
            })()}
          </div>

        </div>
      )}

    </div>
  );
}
