import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, Home, Layers, FileText, Shield, ArrowLeft, Heart } from 'lucide-react';
import Login from './components/Login.tsx';
import Dashboard from './components/Dashboard.tsx';
import AdminPanel from './components/AdminPanel.tsx';
import AnalysisView from './components/AnalysisView.tsx';
import ToastContainer, { Toast } from './components/Notifications.tsx';
import { Analysis, User } from './types.ts';

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('resume_analyzer_token'));
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('resume_analyzer_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState<Analysis | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [activeView, setActiveView] = useState<'dashboard' | 'analysis' | 'admin'>('dashboard');

  const addToast = (message: string, type: 'success' | 'error' | 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleLoginSuccess = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('resume_analyzer_token', newToken);
    localStorage.setItem('resume_analyzer_user', JSON.stringify(newUser));
    setActiveView('dashboard');
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setSelectedAnalysis(null);
    setSelectedFileName('');
    setActiveView('dashboard');
    localStorage.removeItem('resume_analyzer_token');
    localStorage.removeItem('resume_analyzer_user');
    addToast('Successfully signed out of session.', 'info');
  };

  const handleAnalysisSelect = (analysis: Analysis, fileName: string) => {
    setSelectedAnalysis(analysis);
    setSelectedFileName(fileName);
    setActiveView('analysis');
  };

  const handleAdminToggle = (showAdmin: boolean) => {
    setActiveView(showAdmin ? 'admin' : 'dashboard');
  };

  // If not authenticated, render Login/Auth container
  if (!token || !user) {
    return (
      <div className="bg-neutral-950 min-h-screen text-neutral-100 selection:bg-indigo-600/30">
        <Login onLoginSuccess={handleLoginSuccess} addToast={addToast} />
        <ToastContainer toasts={toasts} removeToast={removeToast} />
      </div>
    );
  }

  return (
    <div className="bg-neutral-950 min-h-screen text-neutral-100 selection:bg-indigo-600/30 flex flex-col justify-between">
      <div>
        {/* Top Header Navbar */}
        <header id="main-header" className="sticky top-0 z-40 backdrop-blur-md bg-neutral-950/80 border-b border-neutral-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            {/* Left Brand and Title */}
            <div className="flex items-center gap-3">
              <button
                id="header-brand-logo"
                onClick={() => setActiveView('dashboard')}
                className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20 cursor-pointer hover:bg-indigo-500 transition-all"
              >
                <Layers className="w-5 h-5 text-white" />
              </button>
              <div>
                <span id="header-brand-title" className="text-sm font-bold text-white tracking-tight cursor-pointer hover:text-indigo-400 transition-all" onClick={() => setActiveView('dashboard')}>
                  AI Resume Analyzer
                </span>
                <span className="hidden sm:inline-flex text-[10px] uppercase font-bold text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded ml-2 font-mono">v2.5</span>
              </div>
            </div>

            {/* Navigation Menus */}
            <nav id="header-nav" className="flex items-center gap-2">
              <button
                id="nav-dashboard"
                onClick={() => setActiveView('dashboard')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeView === 'dashboard'
                    ? 'bg-neutral-800/80 text-white border border-neutral-700/50'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                Dashboard
              </button>

              {selectedAnalysis && (
                <button
                  id="nav-analysis"
                  onClick={() => setActiveView('analysis')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    activeView === 'analysis'
                      ? 'bg-neutral-800/80 text-white border border-neutral-700/50'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Active Report
                </button>
              )}

              {user.role === 'admin' && (
                <button
                  id="nav-admin"
                  onClick={() => setActiveView('admin')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    activeView === 'admin'
                      ? 'bg-purple-950/40 border border-purple-500/30 text-purple-300'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 text-purple-400" />
                  Admin Console
                </button>
              )}
            </nav>

            {/* Right Profile details and Logout */}
            <div className="flex items-center gap-3">
              <div className="hidden md:flex flex-col text-right">
                <span id="user-display-name" className="text-xs font-bold text-white">{user.name}</span>
                <span className="text-[9px] text-neutral-500 font-mono">{user.email}</span>
              </div>
              <button
                id="header-logout-btn"
                onClick={handleLogout}
                className="p-2.5 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 hover:text-rose-400 rounded-xl transition-all cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* View Port Content Container */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Breadcrumb Back Option for report screens */}
          {activeView !== 'dashboard' && (
            <button
              id="back-breadcrumb-btn"
              onClick={() => setActiveView('dashboard')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-white mb-6 transition-colors cursor-pointer print:hidden"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to general dashboard
            </button>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
            >
              {activeView === 'dashboard' && (
                <Dashboard
                  token={token}
                  user={user}
                  onAnalysisSelect={handleAnalysisSelect}
                  addToast={addToast}
                  onAdminToggle={(isAdmin) => setActiveView(isAdmin ? 'admin' : 'dashboard')}
                  showAdmin={activeView === 'admin'}
                />
              )}

              {activeView === 'analysis' && selectedAnalysis && (
                <AnalysisView
                  analysis={selectedAnalysis}
                  fileName={selectedFileName}
                  addToast={addToast}
                />
              )}

              {activeView === 'admin' && user.role === 'admin' && (
                <AdminPanel token={token} addToast={addToast} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Elegant minimalist footer */}
      <footer id="main-footer" className="border-t border-neutral-900 bg-neutral-950/40 py-6 mt-12 text-center text-xs text-neutral-500 print:hidden">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-3">
          <span>&copy; {new Date().getFullYear()} AI Resume Analyzer. Premium Recruiting Metrics.</span>
          <span className="flex items-center gap-1">
            Built with <Heart className="w-3 h-3 text-rose-500 animate-pulse fill-rose-500" /> powered by Gemini AI.
          </span>
        </div>
      </footer>

      {/* Global Toasts */}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </div>
  );
}
