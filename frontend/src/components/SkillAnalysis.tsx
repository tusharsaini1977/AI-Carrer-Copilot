import React, { useState, useEffect } from "react";
import { BarChart3, ShieldAlert, BadgeHelp, CheckCircle, Flame, Server, Sparkles, Loader2, Play } from "lucide-react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { SkillGapItem, SkillAssessment } from "../types";
import { apiUrl } from "../config";

interface SkillAnalysisProps {
  user: any;
  careerProfile: any;
  assessment: SkillAssessment | null;
  setAssessment: (data: SkillAssessment) => void;
}

export default function SkillAnalysis({ user, careerProfile, assessment, setAssessment }: SkillAnalysisProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Trigger evaluation via server API
  const handleRunEvaluation = async () => {
    if (!careerProfile?.targetRole) {
      setError("Please select your Target Role in Settings before running an evaluation.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      console.log("Analyzing skill gaps against target role...");
      const response = await fetch(apiUrl("/api/skills/assess"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: careerProfile.targetRole,
          skills: careerProfile.skills || [],
          technologies: careerProfile.technologies || [],
          userId: user.uid,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to assess skills via backend model. Check server endpoints.");
      }

      const result = await response.json();
      if (result.success && result.data) {
        const docId = `assess_${user.uid}`;
        
        // Save to Firestore
        try {
          await setDoc(doc(db, "skill_assessments", docId), result.data);
        } catch (dbErr) {
          handleFirestoreError(dbErr, OperationType.WRITE, `skill_assessments/${docId}`);
        }

        setAssessment(result.data);
      } else {
        throw new Error("Unable to parse skill assessment results.");
      }
    } catch (e: any) {
      console.error(e);
      setError(e.message || "An error occurred evaluating skills gap.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: "Missing" | "Partial" | "Sufficient") => {
    switch (status) {
      case "Sufficient":
        return <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />;
      case "Partial":
        return <BadgeHelp className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />;
      case "Missing":
        return <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />;
    }
  };

  const getStatusBadgeClass = (status: "Missing" | "Partial" | "Sufficient") => {
    switch (status) {
      case "Sufficient":
        return "bg-emerald-950/20 text-emerald-400 border-emerald-500/10";
      case "Partial":
        return "bg-amber-955/20 text-amber-400 border-amber-500/10";
      case "Missing":
        return "bg-rose-950/20 text-rose-400 border-rose-500/10";
    }
  };

  const getImportanceBadgeClass = (importance: "High" | "Medium" | "Low") => {
    switch (importance) {
      case "High":
        return "bg-rose-955/10 text-rose-400 border-rose-505/10";
      case "Medium":
        return "bg-indigo-955/10 text-indigo-400 border-indigo-505/10";
      case "Low":
        return "bg-slate-800 text-slate-400";
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-10">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-3xl font-display font-semibold tracking-tight text-white mb-2">Skill Gap Analysis</h2>
          <p className="text-slate-400 text-sm max-w-xl">
            Evaluate your uploaded portfolio attributes against professional market requirements for your target discipline.
          </p>
        </div>

        {careerProfile?.targetRole && (
          <button
            onClick={handleRunEvaluation}
            disabled={loading}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-805 text-white text-sm font-semibold py-3.5 px-6 rounded-xl transition duration-300 shadow active:scale-95 cursor-pointer shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing gaps...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                Evaluate Skill Gaps
              </>
            )}
          </button>
        )}
      </div>

      {error && (
        <div className="text-rose-400 text-xs py-3.5 px-4 bg-rose-950/20 border border-rose-905/30 rounded-xl">
          {error}
        </div>
      )}

      {/* Main Analysis View */}
      {!assessment ? (
        <div className="border border-slate-800 bg-slate-900/10 rounded-2xl p-12 text-center flex flex-col items-center justify-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-sm mx-auto">
            <h3 className="font-display font-medium text-slate-200">No active evaluation</h3>
            <p className="text-slate-500 text-xs font-sans">
              To trigger a skill gaps matrix against professionals requirements, make sure your target role is set and click evaluate above.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Score Callout */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1">
              <span className="text-xs font-mono text-indigo-400 uppercase tracking-widest font-semibold">Ready Index</span>
              <h3 className="text-2xl font-display font-semibold text-white">Target Role: {careerProfile?.targetRole}</h3>
              <p className="text-slate-400 text-xs font-sans">Dynamic market mapping completed on {assessment.evaluatedAt ? new Date(assessment.evaluatedAt).toLocaleDateString() : "Just Now"}</p>
            </div>
            
            <div className="flex items-center gap-4 bg-slate-950/40 py-3.5 px-6 rounded-xl border border-slate-800">
              <div className="text-right">
                <span className="text-slate-500 text-[10px] block font-mono">ROLE MATCH</span>
                <span className="text-2xl font-bold font-display text-emerald-400">{assessment.score}%</span>
              </div>
              <div className="w-2.5 h-10 bg-slate-850 rounded-full overflow-hidden">
                <div className="bg-emerald-500 w-full rounded-full" style={{ height: `${assessment.score}%` }}></div>
              </div>
            </div>
          </div>

          {/* Gaps List */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="border-b border-slate-800 pb-3 flex items-center gap-2">
              <Flame className="w-4 h-4 text-indigo-400" />
              <h4 className="font-display font-medium text-slate-100 text-base">Competency Breakdown</h4>
            </div>

            <div className="divide-y divide-slate-850">
              {assessment.skillGaps.map((gap: SkillGapItem, idx: number) => (
                <div key={idx} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1 md:max-w-2xl">
                    <div className="flex items-center gap-2.5">
                      {getStatusIcon(gap.status)}
                      <span className="text-slate-100 font-display font-semibold text-sm">{gap.skill}</span>
                      <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded-full border ${getImportanceBadgeClass(gap.importance)}`}>
                        {gap.importance} Priority
                      </span>
                    </div>
                    <p className="text-slate-400 text-xs leading-relaxed font-sans pl-6">
                      {gap.recommendation}
                    </p>
                  </div>

                  <div className="md:text-right shrink-0">
                    <span className={`inline-block text-[11px] font-mono px-2.5 py-1 rounded-lg border font-medium ${getStatusBadgeClass(gap.status)}`}>
                      {gap.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
