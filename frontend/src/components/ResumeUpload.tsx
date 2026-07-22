import React, { useState, useRef } from "react";
import { FileUp, ClipboardList, Sparkles, Loader2, AlertCircle, FileText, CheckCircle2, UserPlus } from "lucide-react";
import { doc, setDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { apiUrl } from "../config";

interface ResumeUploadProps {
  user: any;
  resumeData: any;
  setResumeData: (data: any) => void;
  careerProfile: any;
  setCareerProfile: (data: any) => void;
  onRefreshProfile: () => void;
}

export default function ResumeUpload({
  user,
  resumeData,
  setResumeData,
  careerProfile,
  setCareerProfile,
  onRefreshProfile,
}: ResumeUploadProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper: Convert File to Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64Raw = reader.result as string;
        // Strip out metadata prefix (e.g., "data:application/pdf;base64,") before sending
        const base64Clean = base64Raw.split(",")[1];
        resolve(base64Clean);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleFileProcess = async (file: File) => {
    if (!file) return;
    setIsParsing(true);
    setParseError(null);

    // Support pdf, txt, clear formats
    const allowedTypes = ["application/pdf", "text/plain"];
    if (!allowedTypes.includes(file.type) && !file.name.endsWith(".txt")) {
      setParseError("Unsupported file type. Please upload a PDF resume or .txt text document.");
      setIsParsing(false);
      return;
    }

    try {
      const base64Str = await fileToBase64(file);
      
      console.log("Posting resume base64 payload to server parse endpoint...");
      const response = await fetch(apiUrl("/api/resume/parse"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileBase64: base64Str,
          fileName: file.name,
          mimeType: file.type || "application/pdf",
          userId: user.uid,
        }),
      });

      if (!response.ok) {
        throw new Error("Server parser returned error. Please check your Gemini API configuration.");
      }

      const result = await response.json();
      if (result.success && result.data) {
        const parsedData = result.data;

        // 1. Save Resume Analysis to Firestore
        const docId = `analysis_${user.uid}`;
        try {
          await setDoc(doc(db, "resumes", docId), parsedData);
        } catch (dbErr) {
          handleFirestoreError(dbErr, OperationType.WRITE, `resumes/${docId}`);
        }

        // 2. Save Skill Assessment to Firestore (AI Engineer Skill Gaps)
        if (result.assessment) {
          const assDocId = `assess_${user.uid}`;
          const finalAssessment = {
            userId: user.uid,
            targetRole: "AI Engineer",
            score: result.assessment.score || 0,
            skillGaps: result.assessment.skillGaps || [],
            evaluatedAt: new Date().toISOString(),
          };
          try {
            await setDoc(doc(db, "skill_assessments", assDocId), finalAssessment);
          } catch (dbErr) {
            handleFirestoreError(dbErr, OperationType.WRITE, `skill_assessments/${assDocId}`);
          }
        }

        // 3. Automagically sync to Career Profile (skills, technologies, education, experience)
        const profileId = user.uid;
        const targetRole = "AI Engineer"; // Force AI Engineer for this specific parsing requirement
        const updatedProfile = {
          userId: user.uid,
          name: user.displayName || "Scholar Player",
          email: user.email,
          targetRole,
          skills: parsedData.skills || [],
          technologies: parsedData.technologies || [],
          education: parsedData.education || [],
          experience: parsedData.experience || [],
          updatedAt: new Date().toISOString(),
        };

        try {
          await setDoc(doc(db, "career_profiles", profileId), updatedProfile);
        } catch (pErr) {
          handleFirestoreError(pErr, OperationType.WRITE, `career_profiles/${profileId}`);
        }

        // Trigger updates in parent state
        setResumeData(parsedData);
        setCareerProfile(updatedProfile);
        onRefreshProfile();
      } else {
        throw new Error("Unable to parse resume structure.");
      }
    } catch (e: any) {
      console.error(e);
      setParseError(e.message || "An exception occurred uploading the resume.");
    } finally {
      setIsParsing(false);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const onDragLeave = () => {
    setIsDragActive(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileProcess(e.target.files[0]);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-10">
      {/* Page Header */}
      <div className="space-y-2">
        <h2 className="text-3xl font-display font-semibold tracking-tight text-white mb-2">Resume Analyzer Agent</h2>
        <p className="text-slate-400 text-sm max-w-xl">
          Upload your resume PDF. Gemini will extract core skills, evaluate structural formatting, list educational indices, and suggest improvements.
        </p>
      </div>

      {/* Upload Zone */}
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center transition p-12 text-center cursor-pointer relative ${
          isDragActive
            ? "border-indigo-500 bg-indigo-950/20"
            : "border-slate-800 bg-slate-900/30 hover:bg-slate-900/50 hover:border-slate-700"
        }`}
        onClick={triggerFileInput}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".pdf,.txt"
          className="hidden"
        />

        {isParsing ? (
          <div className="space-y-4 py-4">
            <Loader2 className="w-10 h-10 text-indigo-400 animate-spin mx-auto" />
            <div className="space-y-1">
              <p className="text-slate-200 text-sm font-medium">Analyzing resume structure...</p>
              <p className="text-slate-500 text-xs">Applying LLM Multimodal parsing on resume contents.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto">
              <FileUp className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <p className="text-slate-200 text-sm font-medium">
                Drag and drop your resume file here, or <span className="text-indigo-400 hover:underline">browse</span>
              </p>
              <p className="text-slate-500 text-xs">Supports PDF or .TXT files up to 10MB</p>
            </div>
          </div>
        )}

        {parseError && (
          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-center gap-2 text-rose-400 text-xs py-2 bg-rose-950/20 border border-rose-900/40 rounded-xl">
            <AlertCircle className="w-4 h-4" />
            {parseError}
          </div>
        )}
      </div>

      {/* Parsing results view */}
      {resumeData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Output Score card */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6 self-start">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              <h3 className="font-display font-medium text-slate-100 text-base">Competency Rating</h3>
            </div>

            <div className="flex flex-col items-center justify-center py-6 relative">
              <div className="text-6xl font-display font-bold text-white mb-2">{resumeData.score}</div>
              <span className="text-xs uppercase font-mono text-indigo-400 font-medium tracking-wide">Quality Score / 100</span>
              <div className="w-full bg-slate-850 h-1.5 rounded-full mt-6 overflow-hidden">
                <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${resumeData.score}%` }}></div>
              </div>
            </div>

            {/* Extracted file metadata */}
            <div className="space-y-2 border-t border-slate-855 pt-4 text-xs font-mono text-slate-400">
              <div className="flex justify-between">
                <span>File Name:</span>
                <span className="text-slate-300 truncate max-w-[160px]">{resumeData.fileName}</span>
              </div>
              <div className="flex justify-between">
                <span>Analyzed On:</span>
                <span className="text-slate-300">
                  {resumeData.uploadTime ? new Date(resumeData.uploadTime).toLocaleDateString() : "Just Now"}
                </span>
              </div>
            </div>
          </div>

          {/* Extracted Sections & Suggestions */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl lg:col-span-2 space-y-6">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
              <ClipboardList className="w-5 h-5 text-indigo-400" />
              <h3 className="font-display font-semibold text-slate-100 text-base">Structuring Feedback</h3>
            </div>

            <div className="space-y-6">
              {/* Missing Info warnings */}
              {resumeData.missingInfo && resumeData.missingInfo.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-slate-200 text-xs font-semibold uppercase tracking-wider font-mono">Discovered Formatting Gaps</h4>
                  <ul className="space-y-2">
                    {resumeData.missingInfo.map((info: string, idx: number) => (
                      <li key={idx} className="text-xs text-amber-300 flex items-start gap-2 bg-amber-950/10 border border-amber-900/20 py-2 px-3 rounded-xl">
                        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        {info}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Suggestions */}
              {resumeData.suggestions && resumeData.suggestions.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-slate-200 text-xs font-semibold uppercase tracking-wider font-mono">Formative Actions</h4>
                  <ul className="space-y-2">
                    {resumeData.suggestions.map((sug: string, idx: number) => (
                      <li key={idx} className="text-xs text-slate-300 flex items-start gap-2.5 bg-slate-950/20 border border-slate-800 py-2.5 px-3.5 rounded-xl leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        {sug}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Extracted Technologies list */}
              <div className="space-y-3">
                <h4 className="text-slate-200 text-xs font-semibold uppercase tracking-wider font-mono">Parsed Core Skills</h4>
                <div className="flex flex-wrap gap-1.5">
                  {(resumeData.skills || []).concat(resumeData.technologies || []).map((tech: string, idx: number) => (
                    <span
                      key={idx}
                      className="bg-slate-950/40 text-slate-300 border border-slate-800/80 px-2.5 py-1 rounded-lg text-[11px] font-mono"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
