import React, { useState, useEffect, useRef } from "react";
import { BookOpen, UserCheck, Timer, ChevronRight, ArrowRight, Loader2, Sparkles, MessageSquare, AlertCircle, RefreshCw, CheckCircle2, Camera, CameraOff } from "lucide-react";
import { doc, setDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { apiUrl } from "../config";

interface InterviewCoachProps {
  user: any;
  careerProfile: any;
}

interface Question {
  id: number;
  question: string;
  type: string;
  context: string;
}

interface PerformanceReport {
  score: number;
  feedback: string;
  gaps: string[];
  detailedCritique: {
    questionId: number;
    question: string;
    userAnswer: string;
    score: number;
    pros: string;
    cons: string;
    modelAnswerOutline: string;
  }[];
}

export default function InterviewCoach({ user, careerProfile }: InterviewCoachProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState("");
  
  const [isLoadingQns, setIsLoadingQns] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [errorOnRoute, setErrorOnRoute] = useState<string | null>(null);
  const [report, setReport] = useState<PerformanceReport | null>(null);

  // Practice camera states and references
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      videoStreamRef.current = stream;
      setIsCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch (err) {
      console.error("Camera permissions rejected:", err);
      setErrorOnRoute("Unable to access camera feed. Verify browser permissions.");
    }
  };

  const stopCamera = () => {
    if (videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach((track) => track.stop());
      videoStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (videoStreamRef.current) {
        videoStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // 1. Fetch tailored interview questions from Express API
  const handleStartSimulation = async () => {
    if (!careerProfile?.targetRole) {
      setErrorOnRoute("Select your Target Role in Settings before starting a mock interview.");
      return;
    }
    setIsLoadingQns(true);
    setErrorOnRoute(null);
    setReport(null);
    setAnswers([]);
    setCurrentIdx(0);
    setCurrentAnswer("");

    try {
      console.log("Fetching custom simulated questions from endpoint...");
      const response = await fetch(apiUrl("/api/interview/questions"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: careerProfile.targetRole,
          skills: careerProfile.skills || [],
          technologies: careerProfile.technologies || [],
        }),
      });

      if (!response.ok) {
        throw new Error("Questions model server error. Please retry.");
      }

      const result = await response.json();
      if (result.questions && result.questions.length > 0) {
        setQuestions(result.questions);
      } else {
        throw new Error("Unable to synthesize mock questions.");
      }
    } catch (e: any) {
      console.error(e);
      setErrorOnRoute(e.message || "An error occurred starting the interview.");
    } finally {
      setIsLoadingQns(false);
    }
  };

  // 2. Propose current answer & advance
  const handleProceedNext = () => {
    const updatedAnswers = [...answers];
    updatedAnswers[currentIdx] = currentAnswer.trim() || "(No answer provided)";
    setAnswers(updatedAnswers);

    if (currentIdx < questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
      setCurrentAnswer(answers[currentIdx + 1] || "");
    }
  };

  const handleProceedPrevious = () => {
    // save current input first
    const updatedAnswers = [...answers];
    updatedAnswers[currentIdx] = currentAnswer.trim();
    setAnswers(updatedAnswers);

    if (currentIdx > 0) {
      setCurrentIdx(currentIdx - 1);
      setCurrentAnswer(answers[currentIdx - 1] || "");
    }
  };

  // 3. Post answers to evaluation endpoint
  const handleSubmitSimulation = async () => {
    // Commit final answer first
    const updatedAnswers = [...answers];
    updatedAnswers[currentIdx] = currentAnswer.trim() || "(No answer provided)";
    setAnswers(updatedAnswers);

    setIsEvaluating(true);
    setErrorOnRoute(null);

    const qnaPayload = questions.map((q, idx) => ({
      questionId: q.id,
      question: q.question,
      answer: updatedAnswers[idx] || "(No answer provided)",
    }));

    try {
      console.log("Submitting answers for AI evaluation comparison...");
      const response = await fetch(apiUrl("/api/interview/evaluate"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: careerProfile.targetRole,
          QnAs: qnaPayload,
        }),
      });

      if (!response.ok) {
        throw new Error("Evaluation model response failed.");
      }

      const reportResult = await response.json();
      
      // Save report logs to Firestore
      const docId = `interview_${user.uid}_${Date.now()}`;
      const firestorePayload = {
        userId: user.uid,
        targetRole: careerProfile.targetRole,
        evaluationReport: reportResult,
        evaluatedAt: new Date().toISOString(),
      };

      try {
        await setDoc(doc(db, "skill_assessments", docId), firestorePayload);
      } catch (dbErr) {
        handleFirestoreError(dbErr, OperationType.WRITE, `skill_assessments/${docId}`);
      }

      setReport(reportResult);
    } catch (e: any) {
      console.error(e);
      setErrorOnRoute(e.message || "An error occurred fetching performance report.");
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-10">
      
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-3xl font-display font-semibold tracking-tight text-white mb-2">Simulated Interview Coach</h2>
        <p className="text-slate-400 text-sm max-w-xl">
          Conduct customizable mock behavioral and technical coding scenarios. Submit your textual inputs to test conceptual alignment.
        </p>
      </div>

      {errorOnRoute && (
        <div className="text-rose-400 text-xs py-3 px-4 bg-rose-955/20 border border-rose-900/40 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {errorOnRoute}
        </div>
      )}

      {/* 1. INITIAL ENTRY VIEW */}
      {questions.length === 0 && !report && (
        <div className="border border-slate-800 bg-slate-900/10 rounded-2xl p-12 text-center flex flex-col items-center justify-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <BookOpen className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-sm mx-auto">
            <h3 className="font-display font-medium text-slate-205 text-lg">Interactive Technical Simulation</h3>
            <p className="text-slate-500 text-xs font-sans">
              Test your engineering and project articulation. Generates 4 customized questions based on your profile skills and chosen career path.
            </p>
          </div>
          <button
            onClick={handleStartSimulation}
            disabled={isLoadingQns}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-805 text-white text-sm font-semibold py-3 px-6 rounded-xl transition duration-300 shadow cursor-pointer active:scale-95"
          >
            {isLoadingQns ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Synthesizing session context...
              </>
            ) : (
              <>
                Start Simulated Interview
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      )}

      {/* 2. ONGOING SIMULATION WORKSPACE */}
      {questions.length > 0 && !report && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Nav list on Left */}
          <div className="lg:col-span-4 space-y-3">
            <span className="text-xs font-semibold uppercase tracking-wider font-mono text-slate-400 px-1">Questions List</span>
            <div className="space-y-2">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIdx;
                const hasAnswer = (answers[idx] || "").trim().length > 0;
                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      // save current input before context shift
                      const updated = [...answers];
                      updated[currentIdx] = currentAnswer.trim();
                      setAnswers(updated);
                      setCurrentIdx(idx);
                      setCurrentAnswer(updated[idx] || "");
                    }}
                    className={`w-full p-4 rounded-xl border text-left cursor-pointer transition flex items-center justify-between gap-3 ${
                      isCurrent
                        ? "bg-slate-900 border-indigo-505/50 text-slate-100"
                        : "bg-slate-900/40 border-slate-900 hover:border-slate-800 text-slate-400"
                    }`}
                  >
                    <div className="truncate pr-2">
                      <span className="text-[10px] block font-mono font-medium">QUESTION {idx + 1}</span>
                      <p className="text-xs font-medium truncate mt-0.5">{q.question}</p>
                    </div>
                    {hasAnswer && (
                      <span className="w-2 h-2 bg-emerald-450 rounded-full shrink-0"></span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-900 flex justify-between gap-2">
              <button
                onClick={handleStartSimulation}
                className="w-full text-center text-xs py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 rounded-xl cursor-pointer transition"
              >
                Reset Session
              </button>
            </div>

            {/* Practice Camera Feedback */}
            <div className="mt-6 bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Camera className={`w-4 h-4 ${isCameraActive ? "text-indigo-400 animate-pulse" : "text-slate-500"}`} />
                  <span className="text-xs font-semibold font-mono uppercase tracking-wide text-slate-400 font-sans">Practice Cam</span>
                </div>
                <button
                  type="button"
                  onClick={isCameraActive ? stopCamera : startCamera}
                  className={`text-[10px] font-mono px-2 py-1 rounded-md transition border ${
                    isCameraActive
                      ? "bg-rose-950/30 border-rose-900/40 text-rose-300 hover:bg-rose-900/50"
                      : "bg-indigo-950/30 border-indigo-900/40 text-indigo-300 hover:bg-indigo-900/50"
                  }`}
                >
                  {isCameraActive ? "Disable Cam" : "Enable Cam"}
                </button>
              </div>

              <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-850 flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover scale-x-[-1] ${isCameraActive ? "block" : "hidden"}`}
                />
                {!isCameraActive && (
                  <div className="text-center p-3 space-y-1">
                    <CameraOff className="w-6 h-6 text-slate-600 mx-auto" />
                    <p className="text-[10px] text-slate-500 font-mono">Camera feed is offline</p>
                  </div>
                )}
              </div>
              <p className="text-[10px] text-slate-500 font-mono text-center leading-normal">
                Self-verify posture and mock interview pacing during your response layout drills.
              </p>
            </div>
          </div>

          {/* Active Question Panel */}
          <div className="lg:col-span-8 bg-slate-900 border border-slate-800 p-6 md:p-8 rounded-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-850 pb-4">
              <span className="text-xs font-mono uppercase bg-indigo-950/40 text-indigo-400 px-2.5 py-1 rounded-full">{questions[currentIdx].type} Scenario</span>
              <span className="text-slate-500 font-mono text-xs">{currentIdx + 1} / {questions.length}</span>
            </div>

            <div className="space-y-4">
              <h3 className="text-slate-100 font-display font-semibold text-lg md:text-xl leading-relaxed">
                {questions[currentIdx].question}
              </h3>
              <p className="text-slate-500 text-xs italic font-sans">
                Testing parameter: {questions[currentIdx].context}
              </p>
            </div>

            {/* Answer Input */}
            <div className="space-y-2">
              <label className="text-xs uppercase font-mono text-slate-400 font-semibold">Your Answer Response</label>
              <textarea
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder="Types your formulation or code outline here. Try to cover star format: Situation, Task, Action, and results benchmarks..."
                rows={8}
                className="w-full bg-slate-950 border border-slate-850 focus:border-indigo-455 rounded-xl p-4 text-sm text-slate-300 font-sans outline-none focus:ring-1 focus:ring-indigo-505 resize-none placeholder-slate-650 leading-relaxed"
              ></textarea>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-850">
              <button
                onClick={handleProceedPrevious}
                disabled={currentIdx === 0}
                className="text-xs text-slate-400 hover:text-slate-205 py-2 px-4 rounded-xl hover:bg-slate-955 transition disabled:opacity-30 cursor-pointer"
              >
                Back
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  onClick={handleProceedNext}
                  className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-505 text-white text-xs font-semibold py-2.5 px-5 rounded-xl transition duration-300 shadow cursor-pointer active:scale-95"
                >
                  Save and Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmitSimulation}
                  disabled={isEvaluating}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-805 text-white text-xs font-bold py-3 px-6 rounded-xl transition duration-300 shadow active:scale-95 cursor-pointer"
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Evaluating final answers...
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-4 h-4" />
                      Submit & Evaluate Answers
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

        </div>
      )}

      {/* 3. PERFORMANCE EVALUATION REPORT */}
      {report && (
        <div className="space-y-8 animate-fade-in">
          
          {/* Top Rating Summary card */}
          <div className="bg-slate-900 border border-slate-800 p-6 md:p-8 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
            <div className="space-y-1.5 z-10">
              <span className="text-xs font-mono text-indigo-400 uppercase tracking-widest font-semibold block">Session Complete</span>
              <h3 className="text-2xl font-display font-semibold text-slate-100">Performance Index</h3>
              <p className="text-slate-400 text-sm leading-relaxed max-w-xl font-sans mt-2">{report.feedback}</p>
            </div>

            <div className="flex items-center gap-4 bg-slate-950/40 p-5 rounded-xl border border-slate-800 shrink-0 z-10 self-start md:self-auto">
              <div className="text-right">
                <span className="text-slate-500 text-[10px] block font-mono">OVERALL RATING</span>
                <span className="text-3xl font-bold font-display text-emerald-400">{report.score}%</span>
              </div>
              <div className="w-2.5 h-12 bg-slate-800 rounded-full overflow-hidden">
                <div className="bg-emerald-500 w-full rounded-full" style={{ height: `${report.score}%` }}></div>
              </div>
            </div>
          </div>

          {/* Gaps detected list */}
          {report.gaps && report.gaps.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
              <h4 className="text-xs uppercase font-mono tracking-widest font-semibold text-slate-400">Identified Concept Gaps</h4>
              <div className="flex flex-wrap gap-2">
                {report.gaps.map((gapItem, idx) => (
                  <span key={idx} className="bg-slate-950/40 text-slate-300 border border-slate-800 py-1.5 px-3 rounded-lg text-xs font-sans leading-relaxed">
                    ⚠️ {gapItem}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Detailed QnA comparison analysis */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider font-mono text-slate-400 px-1">Detailed Question Critique</span>
              <button
                onClick={handleStartSimulation}
                className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-305 transition hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Retake Mock Interview
              </button>
            </div>

            <div className="space-y-6">
              {report.detailedCritique.map((crit, idx) => (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-850 pb-3">
                    <h5 className="font-display font-semibold text-slate-150 text-base">Question {idx + 1}: {crit.question}</h5>
                    <span className="text-xs font-mono font-medium text-emerald-400 bg-emerald-955/20 px-2 py-0.5 border border-emerald-500/10 rounded-full">Score: {crit.score}/100</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans leading-relaxed">
                    {/* User response & outline criticism */}
                    <div className="space-y-3.5 bg-slate-955/30 border border-slate-855 rounded-xl p-4">
                      <div>
                        <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block">Submitted Formulation</span>
                        <p className="text-slate-330 mt-1 italic">"{crit.userAnswer}"</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-850 pt-3">
                        <div>
                          <span className="text-[10px] text-emerald-400 font-bold font-mono">PROS</span>
                          <p className="text-slate-400 mt-0.5">{crit.pros || "Constructive formatting matching."}</p>
                        </div>
                        <div>
                          <span className="text-[10px] text-rose-455 font-bold font-mono">CONS / MISSING</span>
                          <p className="text-slate-400 mt-0.5">{crit.cons || "No core concerns highlighted."}</p>
                        </div>
                      </div>
                    </div>

                    {/* True Model Outline answer */}
                    <div className="bg-slate-955/20 border border-slate-855 rounded-xl p-4 space-y-1.5 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] uppercase font-mono text-indigo-400 font-bold block">Optimal Model Formulation</span>
                        <p className="text-slate-300 mt-1.5">{crit.modelAnswerOutline}</p>
                      </div>
                      <div className="pt-3.5 border-t border-slate-850 text-[10px] text-slate-500 flex items-center gap-1.5 leading-none">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        Revise parameter to improve active answers.
                      </div>
                    </div>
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
