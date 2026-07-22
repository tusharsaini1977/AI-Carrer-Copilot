import React, { useState, useEffect, useMemo } from "react";
import { Settings, Save, CheckCircle2, Loader2, Sparkles, User, BadgeAlert, Search, Briefcase, Plus, Compass } from "lucide-react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";

interface ProfileSettingsProps {
  user: any;
  careerProfile: any;
  setCareerProfile: (data: any) => void;
}

// 60+ curated leading worldwide professional roles categorized across major career sectors
const WORLDWIDE_ROLES_CATALOG = [
  // 1. Engineering & Technology
  { name: "Software Engineer", category: "Technology" },
  { name: "AI Engineer", category: "Technology" },
  { name: "Machine Learning Engineer", category: "Technology" },
  { name: "Data Scientist", category: "Technology" },
  { name: "Prompt Architect", category: "Technology" },
  { name: "Data Engineer", category: "Technology" },
  { name: "Cloud Solutions Architect", category: "Technology" },
  { name: "Cybersecurity Analyst", category: "Technology" },
  { name: "DevOps Engineer", category: "Technology" },
  { name: "Full Stack Developer", category: "Technology" },
  { name: "Frontend Engineer", category: "Technology" },
  { name: "Backend Engineer", category: "Technology" },
  { name: "UI/UX Designer", category: "Technology" },
  { name: "Product Designer", category: "Technology" },
  { name: "SRE (Site Reliability Engineer)", category: "Technology" },
  { name: "Mobile App Developer", category: "Technology" },
  { name: "Blockchain Developer", category: "Technology" },
  { name: "Robotics Engineer", category: "Technology" },
  { name: "Aerospace Engineer", category: "Engineering" },
  { name: "Mechanical Engineer", category: "Engineering" },
  { name: "Electrical Engineer", category: "Engineering" },
  { name: "Civil Engineer", category: "Engineering" },
  { name: "Chemical Engineer", category: "Engineering" },

  // 2. Business & Management
  { name: "Product Manager", category: "Management" },
  { name: "Project Manager", category: "Management" },
  { name: "Scrum Master", category: "Management" },
  { name: "Operations Manager", category: "Management" },
  { name: "Business Systems Analyst", category: "Management" },
  { name: "Management Consultant", category: "Management" },
  { name: "Strategy Specialist", category: "Management" },
  { name: "Supply Chain Analyst", category: "Management" },

  // 3. Finance & Marketing
  { name: "Financial Analyst", category: "Finance" },
  { name: "Investment Banker", category: "Finance" },
  { name: "Portfolio Manager", category: "Finance" },
  { name: "Chartered Accountant (CPA)", category: "Finance" },
  { name: "Quantitative Developer", category: "Finance" },
  { name: "Growth Marketing Manager", category: "Marketing" },
  { name: "Digital Marketing Specialist", category: "Marketing" },
  { name: "SEO/SEM Manager", category: "Marketing" },
  { name: "Content Strategist", category: "Marketing" },
  { name: "Account Executive", category: "Sales" },
  { name: "Customer Success Manager", category: "Sales" },

  // 4. Healthcare, Science & Legal
  { name: "Research Scientist", category: "Sciences" },
  { name: "Clinical Pathologist", category: "Healthcare" },
  { name: "Physician / Medical Doctor", category: "Healthcare" },
  { name: "Registered Nurse (RN)", category: "Healthcare" },
  { name: "Bioinformatics Specialist", category: "Sciences" },
  { name: "Biomedical Engineer", category: "Sciences" },
  { name: "Quantum Computing Researcher", category: "Sciences" },
  { name: "Environmental Scientist", category: "Sciences" },
  { name: "Corporate Attorney / Lawyer", category: "Legal" },
  { name: "IP & Tech Legal Specialist", category: "Legal" },

  // 5. Creative, Creative Tech & Media
  { name: "Art Director", category: "Creative" },
  { name: "Copywriter", category: "Creative" },
  { name: "Motion Designer & Animator", category: "Creative" },
  { name: "Technical Artist (Game Tech)", category: "Creative" },
  { name: "Video Producer & Editor", category: "Creative" },
  { name: "Instructional Designer", category: "Education" },
  { name: "University Professor", category: "Education" },
  { name: "Curriculum Specialist", category: "Education" },
];

export default function ProfileSettings({ user, careerProfile, setCareerProfile }: ProfileSettingsProps) {
  const [name, setName] = useState(careerProfile?.name || user?.displayName || "Scholar Player");
  const [email, setEmail] = useState(careerProfile?.email || user?.email || "");
  const [targetRole, setTargetRole] = useState(careerProfile?.targetRole || "AI Engineer");
  
  // Search state variables
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Derive unique categories for pill filters
  const categories = useMemo(() => {
    const list = ["All"];
    WORLDWIDE_ROLES_CATALOG.forEach(role => {
      if (!list.includes(role.category)) {
        list.push(role.category);
      }
    });
    return list;
  }, []);

  // Filter list based on both activeCategory tab and search input query
  const filteredRoles = useMemo(() => {
    return WORLDWIDE_ROLES_CATALOG.filter(role => {
      const matchCategory = activeCategory === "All" || role.category === activeCategory;
      const matchSearch = role.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          role.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [searchQuery, activeCategory]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccess(false);

    try {
      const docId = user.uid;
      const docRef = doc(db, "career_profiles", docId);
      
      const payload = {
        userId: user.uid,
        name: name.trim(),
        email: email.trim(),
        targetRole,
        skills: careerProfile?.skills || [],
        technologies: careerProfile?.technologies || [],
        education: careerProfile?.education || [],
        experience: careerProfile?.experience || [],
        updatedAt: new Date().toISOString(),
      };

      console.log("Saving career profile configurations to Firestore doc:", docId);
      await setDoc(docRef, payload);
      
      setCareerProfile(payload);
      setSuccess(true);
      // clear success text after timer
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed writing profile settings to Firestore. Verify Rules policies.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in pb-12">
      
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-3xl font-display font-semibold tracking-tight text-white mb-2">Profile Settings</h2>
        <p className="text-slate-400 text-sm">
          Select or search your target career discipline below. We support all technology, management, medical, creative, and professional roles worldwide.
        </p>
      </div>

      <div className="bg-slate-900 border border-slate-800 p-6 md:p-8 rounded-2xl relative">
        <div className="absolute top-0 right-0 w-[150px] h-full bg-indigo-600/5 blur-[50px] pointer-events-none"></div>

        <form onSubmit={handleSaveProfile} className="space-y-8 z-10 relative">
          
          {/* Status logs block */}
          {errorMsg && (
            <div className="text-rose-400 text-xs py-3 px-4 bg-rose-950/20 border border-rose-900/40 rounded-xl flex items-center gap-2">
              <BadgeAlert className="w-4 h-4" />
              {errorMsg}
            </div>
          )}

          {success && (
            <div className="text-emerald-400 text-xs py-3 px-4 bg-emerald-950/20 border border-emerald-500/10 rounded-xl flex items-center gap-1.5 animate-pulse">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Your target career variables are successfully synchronized! Refreshing roadmaps and interview coach.
            </div>
          )}

          {/* User Profile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs uppercase font-mono tracking-wide text-slate-400 font-semibold">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-sm p-3 rounded-xl text-slate-200 outline-none font-sans transition"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase font-mono tracking-wide text-slate-450 text-slate-400 font-semibold">Contact Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-sm p-3 rounded-xl text-slate-200 outline-none font-sans transition"
              />
            </div>
          </div>

          {/* DISCIPLINE WIDE SEARCH CONTROLLER */}
          <div className="space-y-4 pt-4 border-t border-slate-800/60">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-indigo-400" />
                <label className="text-xs uppercase font-mono tracking-wide text-indigo-200 font-bold">Search Worldwide Career Roles</label>
              </div>
              <div className="bg-indigo-950/20 border border-indigo-500/10 px-3 py-1 rounded-full text-[10px] text-indigo-300 font-mono self-start">
                Current Role: <span className="font-extrabold text-white text-xs">{targetRole}</span>
              </div>
            </div>

            {/* Live Search and Custom Entry Handle */}
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 focus-within:border-indigo-500/80 transition shadow-inner">
              <Search className="w-4 h-4 text-slate-500 shrink-0 ml-1" />
              <input
                type="text"
                placeholder="Search worldwide roles (e.g., Accountant, AI Scientist, Civil Engineer, Art Director...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent border-0 text-sm text-slate-250 py-2 focus:ring-0 focus:outline-none placeholder-slate-500 w-full min-w-0"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-xs text-slate-505 hover:text-slate-300 px-1 font-sans cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Custom Input Trigger: In case search result is empty or they want a custom role */}
            {searchQuery.trim().length > 0 && !WORLDWIDE_ROLES_CATALOG.some(r => r.name.toLowerCase() === searchQuery.trim().toLowerCase()) && (
              <div className="bg-slate-950/60 p-3 rounded-xl border border-dashed border-indigo-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="text-slate-400 font-sans">
                  Can't find exact matches? Set custom role: <strong className="text-slate-205 text-indigo-300">"{searchQuery.trim()}"</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTargetRole(searchQuery.trim());
                    setSearchQuery("");
                  }}
                  className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-400 hover:text-white border border-indigo-500/32 rounded-lg text-[11px] font-sans transition cursor-pointer flex items-center gap-1 self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Select "{searchQuery.trim()}"
                </button>
              </div>
            )}

            {/* Industry Category Filter pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 -mx-2 px-2 scrollbar-none" style={{ scrollbarWidth: 'none' }}>
              {categories.map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => {
                    setActiveCategory(cat);
                  }}
                  className={`px-3 py-1 rounded-full text-[10px] font-mono tracking-tight shrink-0 transition cursor-pointer ${
                    activeCategory === cat
                      ? "bg-indigo-600 text-white font-bold"
                      : "bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Dynamic filtered list selection display */}
            <div className="max-h-[280px] overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {filteredRoles.length > 0 ? (
                filteredRoles.map((role) => {
                  const isSelected = targetRole === role.name;
                  return (
                    <div
                      key={role.name}
                      onClick={() => setTargetRole(role.name)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all duration-200 hover:scale-[1.01] ${
                        isSelected
                          ? "bg-indigo-950/30 border-indigo-500 text-indigo-300 shadow-md shadow-indigo-600/5 font-semibold"
                          : "bg-slate-950/40 border-slate-800 hover:bg-slate-950/80 hover:border-slate-700 text-slate-400"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs uppercase font-mono tracking-tighter text-slate-500 text-[9px]">
                          {role.category}
                        </span>
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping"></span>}
                      </div>
                      <span className="text-xs font-sans block truncate text-slate-200 hover:text-white">
                        {role.name}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-full py-8 text-center text-slate-500 text-xs font-sans flex flex-col items-center justify-center gap-2">
                  <Briefcase className="w-8 h-8 text-slate-600 animate-bounce" />
                  <span>No matches found. Clear search filters or type a custom role to choose.</span>
                </div>
              )}
            </div>
          </div>

          {/* Footer Submit trigger */}
          <div className="pt-6 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[10px] text-slate-500 font-mono">Updates automatically sync active copilots.</span>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white text-xs font-semibold py-3 px-6 rounded-xl transition duration-300 active:scale-95 shadow shadow-indigo-600/10 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving Target...
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  Save Profile Configuration
                </>
              )}
            </button>
          </div>

        </form>

      </div>
      
    </div>
  );
}

