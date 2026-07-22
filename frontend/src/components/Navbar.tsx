import React, { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  FileText, 
  BarChart3, 
  Route, 
  BookOpen, 
  Mic, 
  Settings, 
  LogOut, 
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Home,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  MessageSquare
} from "lucide-react";

interface NavbarProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  onBack: () => void;
  onForward: () => void;
  onHome: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  user: any;
  onLogout: () => void;
}

export default function Navbar({ 
  activeTab, 
  onNavigate, 
  onBack, 
  onForward, 
  onHome, 
  canGoBack, 
  canGoForward, 
  user, 
  onLogout 
}: NavbarProps) {
  // Sidebar state
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem("sidebar_collapsed");
    return saved === "true";
  });
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Sync collapsed state to localStorage
  const toggleCollapse = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    localStorage.setItem("sidebar_collapsed", String(newState));
  };

  // Close mobile drawer on navigation
  const handleMobileNavigate = (tab: string) => {
    onNavigate(tab);
    setIsMobileOpen(false);
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "resume", label: "Resume Upload", icon: FileText },
    { id: "skills", label: "Skill Gap", icon: BarChart3 },
    { id: "roadmap", label: "Career Roadmap", icon: Route },
    { id: "interview", label: "Interview Coach", icon: BookOpen },
    { id: "voice", label: "Voice Coach", icon: Mic },
    { id: "assistant", label: "AI Assistant", icon: MessageSquare },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <>
      {/* 1. Mobile & Tablet Top Bar (Sticky, visible below lg breakpoint) */}
      <header className="lg:hidden sticky top-0 z-40 w-full flex items-center justify-between bg-slate-950/95 backdrop-blur-md border-b border-slate-900 px-4 py-3">
        <div className="flex items-center gap-2.5">
          {/* Hamburger toggle */}
          <button
            onClick={() => setIsMobileOpen(true)}
            title="Open Menu"
            className="p-1.5 rounded-lg border border-slate-900 bg-slate-900/30 text-slate-300 hover:text-white"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-1.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-4 h-4 text-indigo-100" />
            </div>
            <span className="font-display font-bold text-sm tracking-tight text-white block">Copilot AI</span>
          </div>
        </div>

        {/* Browser-style quick nav for mobile layout in header itself */}
        <div className="flex items-center gap-1 bg-slate-900/40 border border-slate-900/60 p-0.5 rounded-lg">
          <button
            onClick={onBack}
            disabled={!canGoBack}
            className={`p-1 rounded transition-colors ${
              canGoBack ? "text-slate-200 hover:bg-slate-800" : "text-slate-700 opacity-30 cursor-not-allowed"
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onHome}
            className="p-1 rounded text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onForward}
            disabled={!canGoForward}
            className={`p-1 rounded transition-colors ${
              canGoForward ? "text-slate-200 hover:bg-slate-800" : "text-slate-700 opacity-30 cursor-not-allowed"
            }`}
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* 2. Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div 
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* 3. Mobile Sidebar Drawer Structure */}
      <aside 
        className={`lg:hidden fixed inset-y-0 left-0 z-50 w-72 bg-slate-950 border-r border-slate-900 flex flex-col p-4 shadow-2xl transition-transform duration-300 ease-out ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Mobile Sidebar Head */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-900 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Sparkles className="w-4.5 h-4.5 text-indigo-100" />
            </div>
            <div>
              <span className="font-display font-bold text-sm tracking-tight text-white block">Copilot AI</span>
              <span className="text-[9px] text-indigo-400 font-mono uppercase tracking-wider">Career Agent</span>
            </div>
          </div>
          <button
            onClick={() => setIsMobileOpen(false)}
            title="Close Menu"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Navigation controls inside sidebar */}
        <div className="bg-slate-900/60 border border-slate-900/80 p-2 rounded-xl mb-4 flex items-center justify-between">
          <span className="text-xs text-slate-400 font-medium px-1">Navigation:</span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onBack}
              disabled={!canGoBack}
              title="Go Back"
              className={`p-1.5 rounded-lg transition-colors ${
                canGoBack ? "text-slate-200 hover:bg-slate-800" : "text-slate-600 opacity-40"
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              onClick={onHome}
              title="Go Home"
              className="p-1.5 rounded-lg text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <Home className="w-4 h-4" />
            </button>
            <button
              onClick={onForward}
              disabled={!canGoForward}
              title="Go Forward"
              className={`p-1.5 rounded-lg transition-colors ${
                canGoForward ? "text-slate-200 hover:bg-slate-800" : "text-slate-600 opacity-40"
              }`}
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Items list */}
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleMobileNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  isActive
                    ? "bg-slate-900 border border-slate-800 text-indigo-400"
                    : "text-slate-400 hover:bg-slate-900/40 hover:text-slate-150"
                }`}
              >
                <Icon className={`w-4.5 h-4.5 shrink-0 ${isActive ? "text-indigo-400" : "text-slate-500"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Mobile User Profile Footer bar */}
        <div className="border-t border-slate-900 pt-4 mt-auto">
          <div className="flex items-center justify-between bg-slate-900/40 border border-slate-900/60 p-2.5 rounded-xl">
            <div className="flex items-center gap-2.5 min-w-0">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="Avatar" className="w-8 h-8 rounded-full border border-indigo-500/20" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-semibold shrink-0">
                  {user?.displayName ? user.displayName.charAt(0) : "U"}
                </div>
              )}
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-200 block truncate">{user?.displayName || "User Player"}</span>
                <span className="text-[10px] text-slate-500 block truncate">{user?.email || "No email"}</span>
              </div>
            </div>
            <button
              onClick={onLogout}
              title="Sign out"
              className="p-1.5 rounded-lg border border-slate-800/80 hover:bg-red-950/20 hover:text-red-400 text-slate-400 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* 4. Desktop Sidebar persistent panel (Visible on lg breakpoint and above) */}
      <aside 
        className={`hidden lg:flex flex-col h-screen sticky top-0 border-r border-slate-900 bg-slate-950 shrink-0 transition-all duration-300 ease-in-out select-none ${
          isCollapsed ? "w-20" : "w-64"
        }`}
        id="desktop-sidebar"
      >
        {/* Core application branding */}
        <div className="p-5 flex items-center justify-between relative border-b border-slate-900/60">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20 shrink-0">
              <Sparkles className="w-5 h-5 text-indigo-100" />
            </div>
            {!isCollapsed && (
              <div className="transition-opacity duration-200 whitespace-nowrap">
                <span className="font-display font-bold text-base tracking-tight text-white block">Copilot AI</span>
                <span className="text-[10px] text-indigo-400 font-mono tracking-widest uppercase block">Career Agent</span>
              </div>
            )}
          </div>

          {/* Minimize / Expand Toggle arrow */}
          <button
            onClick={toggleCollapse}
            title={isCollapsed ? "Expand panel" : "Collapse panel"}
            className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded-full flex items-center justify-center shadow-lg cursor-pointer transition-transform duration-200 hover:scale-105"
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Browser-centric custom forward & backward handles */}
        <div className={`p-4 border-b border-slate-900/40 bg-slate-950/60 flex ${isCollapsed ? "flex-col items-center gap-2" : "items-center justify-between"} gap-1.5`}>
          {!isCollapsed && <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Navigate</span>}
          <div className={`flex ${isCollapsed ? "flex-col" : "items-center"} gap-1.5 bg-slate-900/60 border border-slate-900/80 p-1 rounded-xl`}>
            <button
              onClick={onBack}
              disabled={!canGoBack}
              title="Go Back"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                canGoBack
                  ? "text-slate-200 hover:bg-slate-800 hover:text-white"
                  : "text-slate-600 opacity-40 cursor-not-allowed"
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onHome}
              title="Go Home"
              className="p-1.5 rounded-lg text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onForward}
              disabled={!canGoForward}
              title="Go Forward"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                canGoForward
                  ? "text-slate-200 hover:bg-slate-800 hover:text-white"
                  : "text-slate-600 opacity-40 cursor-not-allowed"
              }`}
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center rounded-xl text-sm font-medium transition duration-200 cursor-pointer ${
                  isCollapsed ? "justify-center p-3" : "px-3.5 py-2.5 gap-3"
                } ${
                  isActive
                    ? "bg-slate-900 border border-indigo-500/10 text-indigo-400"
                    : "text-slate-400 border border-transparent hover:bg-slate-900/40 hover:text-slate-100"
                }`}
              >
                <Icon className={`w-4.5 h-4.5 shrink-0 transition-transform duration-200 ${isActive ? "text-indigo-400 scale-105" : "text-slate-400"}`} />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* User Identity area */}
        <div className="p-4 border-t border-slate-900/80 bg-slate-950/20">
          {isCollapsed ? (
            <div className="flex flex-col items-center gap-3">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="Avatar" className="w-8 h-8 rounded-full border border-indigo-500/20" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-semibold">
                  {user?.displayName ? user.displayName.charAt(0) : "U"}
                </div>
              )}
              <button
                onClick={onLogout}
                title="Sign out"
                className="p-2 rounded-xl border border-slate-900 bg-slate-900/30 hover:bg-red-950/20 hover:border-red-900/40 hover:text-red-400 text-slate-400 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between bg-slate-900/40 border border-slate-900/80 p-3 rounded-2xl overflow-hidden">
              <div className="flex items-center gap-2.5 min-w-0 mr-1">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="w-8 h-8 rounded-full border border-indigo-500/10" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-semibold shrink-0">
                    {user?.displayName ? user.displayName.charAt(0) : "U"}
                  </div>
                )}
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-200 block truncate leading-tight">
                    {user?.displayName || "Scholar Player"}
                  </span>
                  <span className="text-[9px] text-slate-500 block truncate">
                    {user?.email || "No email address"}
                  </span>
                </div>
              </div>

              <button
                onClick={onLogout}
                title="Sign out"
                className="p-2 rounded-xl border border-slate-800 bg-slate-900/30 hover:bg-red-950/20 hover:border-red-900/40 hover:text-red-400 text-slate-400 transition cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
