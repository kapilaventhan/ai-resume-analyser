import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, UploadCloud, Trash2, ArrowRight, Sparkles, BookOpen, Search, Filter, RefreshCw, BarChart2, Shield, Calendar, Terminal } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area } from 'recharts';
import { Resume, Analysis, HistoryItem } from '../types';

interface DashboardProps {
  token: string;
  user: { name: string; role: 'admin' | 'user' };
  onAnalysisSelect: (analysis: Analysis, fileName: string) => void;
  addToast: (message: string, type: 'success' | 'error' | 'info') => void;
  onAdminToggle: (isAdmin: boolean) => void;
  showAdmin: boolean;
}

const MOTIVATIONAL_TIPS = [
  "Running optical keyword matching on core frameworks...",
  "Grading document readability against applicant tracking system patterns...",
  "Structuring experience descriptions using the STAR framework...",
  "Evaluating grammatical voice, active verbs, and quantitative metrics...",
  "Formulating customized software upskilling recommendations...",
  "Curating matching technical career trajectories..."
];

export default function Dashboard({ token, user, onAnalysisSelect, addToast, onAdminToggle, showAdmin }: DashboardProps) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Custom paste resume state
  const [pasteMode, setPasteMode] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [pastedFileName, setPastedFileName] = useState('');

  // Local drag-over state
  const [isDragOver, setIsDragOver] = useState(false);

  // Stats for local charts
  const [chartData, setChartData] = useState<{ name: string; score: number }[]>([]);

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/history', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setHistory(data);
        // Formulate chart metrics (limit to last 5 analyses for trend)
        const sorted = [...data].reverse();
        const formatted = sorted.slice(-5).map((item: any) => ({
          name: item.fileName.length > 12 ? item.fileName.slice(0, 12) + '...' : item.fileName,
          score: item.atsScore
        }));
        setChartData(formatted);
      }
    } catch {
      addToast('Could not sync resume analysis logs.', 'error');
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // Tip slider effect when loading
  useEffect(() => {
    let interval: any;
    if (loading) {
      interval = setInterval(() => {
        setTipIndex((prev) => (prev + 1) % MOTIVATIONAL_TIPS.length);
      }, 3500);
    } else {
      setTipIndex(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const processUpload = async (fileName: string, textOrData: string, fileSize: number, isBase64 = false) => {
    setLoading(true);
    try {
      const bodyPayload: any = {
        fileName,
        fileSize,
        fileType: fileName.endsWith('.pdf') ? 'application/pdf' : 'text/plain',
      };

      if (isBase64) {
        bodyPayload.fileData = textOrData;
      } else {
        if (!textOrData.trim() || textOrData.length < 50) {
          return addToast('Extracted resume text must contain at least 50 characters to produce robust AI recommendations.', 'error');
        }
        bodyPayload.text = textOrData;
      }

      // 1. Upload Resume
      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(bodyPayload)
      });

      const resumeObj = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(resumeObj.error || 'Failed to register resume metadata');

      // 2. Trigger analysis
      const analyzeRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          resumeId: resumeObj.id,
          text: resumeObj.text
        })
      });

      const analysisObj = await analyzeRes.json();
      if (!analyzeRes.ok) throw new Error(analysisObj.error || 'AI analysis parser experienced an issue');

      addToast('ATS Resume Evaluation Complete!', 'success');
      onAnalysisSelect(analysisObj, fileName);
      fetchHistory();

      // Reset paste states if any
      setPastedText('');
      setPastedFileName('');
      setPasteMode(false);
    } catch (err: any) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Handle native file input selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      return addToast('Maximum file size constraint is 5 MB.', 'error');
    }

    const reader = new FileReader();
    reader.onload = () => {
      const fileData = reader.result as string;
      processUpload(file.name, fileData, file.size, true);
    };
    reader.readAsDataURL(file);
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      return addToast('Maximum file size constraint is 5 MB.', 'error');
    }

    const reader = new FileReader();
    reader.onload = () => {
      const fileData = reader.result as string;
      processUpload(file.name, fileData, file.size, true);
    };
    reader.readAsDataURL(file);
  };

  // Re-run previous analysis
  const handleReanalyze = async (item: HistoryItem) => {
    setLoading(true);
    try {
      // Fetch full resume text
      const resumeRes = await fetch(`/api/resume/${item.resumeId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const resumeObj = await resumeRes.json();
      if (!resumeRes.ok) throw new Error('Could not pull historic resume texts');

      const analyzeRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          resumeId: item.resumeId,
          text: resumeObj.text
        })
      });

      const analysisObj = await analyzeRes.json();
      if (!analyzeRes.ok) throw new Error('AI analysis reboot failed');

      addToast('ATS Score updated successfully.', 'success');
      onAnalysisSelect(analysisObj, item.fileName);
      fetchHistory();
    } catch (err: any) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleViewAnalysis = async (item: HistoryItem) => {
    try {
      const res = await fetch(`/api/analysis/${item.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        onAnalysisSelect(data, item.fileName);
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      addToast(err.message || 'Error pulling selected analysis report', 'error');
    }
  };

  const handleDeleteHistory = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this resume from your logs permanently?')) return;
    try {
      // Find history entry
      const hItem = history.find(h => h.id === id);
      if (!hItem) return;

      const res = await fetch(`/api/resume/${hItem.resumeId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        addToast('Resume deleted successfully.', 'success');
        fetchHistory();
      } else {
        const d = await res.json();
        throw new Error(d.error);
      }
    } catch (err: any) {
      addToast(err.message || 'Purging action failed', 'error');
    }
  };

  // Filter history logs based on search query
  const filteredHistory = history.filter(item =>
    item.fileName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div id="dashboard-wrapper" className="space-y-6">
      {/* Loading Overlay */}
      <AnimatePresence>
        {loading && (
          <motion.div
            id="analysis-loader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-neutral-950/90 z-50 flex flex-col items-center justify-center p-6 text-center"
          >
            <div className="relative mb-6">
              <div className="w-20 h-20 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
              <Sparkles className="w-8 h-8 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
            </div>
            
            <h3 className="text-xl font-bold text-white mb-2">Analyzing Resume</h3>
            <p className="text-indigo-400 font-mono text-xs max-w-md h-8 flex items-center justify-center">
              {MOTIVATIONAL_TIPS[tipIndex]}
            </p>
            <span className="text-neutral-500 text-xs mt-6">This usually takes about 5 to 10 seconds.</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Greeting Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-neutral-900/60 border border-neutral-800/80 p-8 rounded-[32px] backdrop-blur-xl">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-2.5 py-1 rounded-md">Candidate Core</span>
            {user.role === 'admin' && (
              <span className="text-xs font-bold text-purple-400 uppercase tracking-widest bg-purple-500/10 px-2.5 py-1 rounded-md flex items-center gap-1">
                <Shield className="w-3 h-3" /> Admin
              </span>
            )}
          </div>
          <h2 id="welcome-header" className="text-2xl font-bold text-white tracking-tight mt-3">Welcome, {user.name}!</h2>
          <p className="text-neutral-400 text-sm mt-1">Let's audit and optimize your professional documents for ATS algorithms.</p>
        </div>

        {user.role === 'admin' && (
          <button
            id="admin-toggle-btn"
            onClick={() => onAdminToggle(!showAdmin)}
            className="bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm px-5 py-3 rounded-xl transition-all shadow-lg shadow-purple-600/20 cursor-pointer"
          >
            {showAdmin ? 'Exit System Console' : 'Access System Console'}
          </button>
        )}
      </div>

      {/* Primary Panels Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Upload Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-neutral-900 border border-neutral-800 p-8 rounded-[32px] backdrop-blur-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Document Uploader</h3>
              
              <button
                id="toggle-paste-mode"
                onClick={() => setPasteMode(!pasteMode)}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition-all cursor-pointer"
              >
                {pasteMode ? 'Use Drag & Drop File Upload' : 'Paste Raw Resume Text Instead'}
              </button>
            </div>

            {!pasteMode ? (
              /* Drag & Drop File Upload Panel */
              <div
                id="drop-zone"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center text-center justify-center transition-all relative group ${
                  isDragOver 
                    ? 'border-indigo-500 bg-indigo-500/5 shadow-inner' 
                    : 'border-neutral-800 bg-neutral-950/20 group-hover:border-neutral-700'
                }`}
              >
                <div className="w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <UploadCloud className="w-8 h-8 text-indigo-500" />
                </div>
                
                <p className="text-lg font-semibold text-white">Upload your Resume</p>
                <p className="text-sm text-neutral-500 mt-1">Drag & drop PDF or DOCX (max 5MB)</p>
                
                <div className="mt-5 relative">
                  <input
                    id="file-selector-input"
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <button
                    id="trigger-file-select-btn"
                    type="button"
                    className="px-6 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-500 shadow-lg shadow-indigo-500/20 transition-all pointer-events-none"
                  >
                    Browse Files
                  </button>
                </div>
              </div>
            ) : (
              /* Plain Text Paste Box Panel */
              <div id="paste-textbox-panel" className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-neutral-400">Document Display Title</label>
                  <input
                    id="paste-filename-input"
                    type="text"
                    placeholder="e.g. Resume_Software_Engineer_2026.pdf"
                    value={pastedFileName}
                    onChange={(e) => setPastedFileName(e.target.value)}
                    className="w-full bg-neutral-950/40 border border-neutral-800 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 text-white font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-neutral-400">Paste Full Resume Text</label>
                  <textarea
                    id="paste-textarea"
                    rows={8}
                    placeholder="Paste technical skills, work experience details, and achievements here..."
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    className="w-full bg-neutral-950/40 border border-neutral-800 rounded-xl p-4 text-xs font-mono focus:outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 text-white placeholder-neutral-600 resize-none"
                  />
                </div>

                <button
                  id="submit-pasted-text"
                  onClick={() => processUpload(pastedFileName || 'Pasted_Resume.txt', pastedText, pastedText.length)}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/10"
                >
                  <Sparkles className="w-4 h-4 animate-spin" />
                  Evaluate Pasted Content
                </button>
              </div>
            )}
          </div>

          {/* Historical lists */}
          <div className="bg-neutral-900 border border-neutral-800 p-8 rounded-[32px] backdrop-blur-xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Evaluation History</h3>
              
              <div className="relative w-full sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                <input
                  id="search-history-input"
                  type="text"
                  placeholder="Search evaluations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-neutral-950/40 border border-neutral-800 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-indigo-500/50 text-white placeholder-neutral-500"
                />
              </div>
            </div>

            {filteredHistory.length > 0 ? (
              <div className="space-y-3" id="history-items-list">
                {filteredHistory.map((item) => {
                  const isOptimal = item.atsScore >= 80;
                  const isModerate = item.atsScore >= 50;
                  return (
                    <div
                      key={item.id}
                      id={`history-item-${item.id}`}
                      onClick={() => handleViewAnalysis(item)}
                      className="bg-neutral-950/30 hover:bg-neutral-950/60 border border-neutral-800/60 hover:border-neutral-700/80 p-4 rounded-2xl flex items-center justify-between gap-4 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                          isOptimal 
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                            : isModerate 
                            ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' 
                            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                        }`}>
                          <span className="text-xs font-black">{item.atsScore}</span>
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-white truncate group-hover:text-indigo-400 transition-colors">{item.fileName}</h4>
                          <span className="text-[10px] text-neutral-500 flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3" />
                            {new Date(item.analyzedAt).toLocaleDateString()} at {new Date(item.analyzedAt).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          id={`reanalyze-btn-${item.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReanalyze(item);
                          }}
                          className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 p-2 rounded-lg text-neutral-400 hover:text-white transition-all cursor-pointer"
                          title="Re-analyze Resume"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          id={`delete-btn-${item.id}`}
                          onClick={(e) => handleDeleteHistory(item.id, e)}
                          className="bg-neutral-900 border border-neutral-800 hover:border-rose-500/30 p-2 rounded-lg text-neutral-400 hover:text-rose-400 transition-all cursor-pointer"
                          title="Purge Evaluation"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-10 bg-neutral-950/20 border border-neutral-800/40 rounded-2xl">
                <FileText className="w-8 h-8 text-neutral-600 mx-auto mb-2 animate-bounce" />
                <span className="text-xs text-neutral-500 font-mono">No evaluation records matches found</span>
              </div>
            )}
          </div>
        </div>

        {/* Analytics & Skill Coverage Column */}
        <div className="space-y-6">
          {/* Charts widget */}
          <div className="bg-neutral-900 border border-neutral-800 p-8 rounded-[32px] backdrop-blur-xl">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <BarChart2 className="w-4.5 h-4.5 text-indigo-400" />
              ATS Score Analytics
            </h3>
            
            <div className="h-44 w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="atsGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                    <XAxis dataKey="name" stroke="#a3a3a3" fontSize={10} tickLine={false} />
                    <YAxis stroke="#a3a3a3" fontSize={10} tickLine={false} domain={[0, 100]} />
                    <Tooltip contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', color: '#fff', fontSize: '11px', borderRadius: '12px' }} />
                    <Area type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#atsGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center border border-dashed border-neutral-800 rounded-2xl">
                  <span className="text-[11px] text-neutral-500 font-mono text-center px-4">Upload and evaluate resumes to compile scoring benchmarks</span>
                </div>
              )}
            </div>
            
            <div className="mt-4 bg-indigo-950/10 border border-indigo-500/20 p-3.5 rounded-xl">
              <span className="text-[11px] text-neutral-400 leading-relaxed block font-medium">
                The score trend chart tracks your last 5 ATS evaluation runs. Aim for at least <strong className="text-emerald-400">80%</strong> keywords coverage to surpass corporate screenings.
              </span>
            </div>
          </div>

          {/* Guidelines info card */}
          <div className="bg-neutral-900 border border-neutral-800 p-8 rounded-[32px] backdrop-blur-xl space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4.5 h-4.5 text-indigo-400" />
              ATS Scoring Benchmarks
            </h3>

            <div className="space-y-3.5">
              <div className="flex items-start gap-2.5">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
                <div>
                  <span className="text-xs font-bold text-neutral-200 block">Green (80-100) - Highly Optimal</span>
                  <p className="text-[11px] text-neutral-400 leading-relaxed mt-0.5">Resume has rich keyword saturation, metrics-focused phrasing, and clean structural headers.</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0 mt-1.5" />
                <div>
                  <span className="text-xs font-bold text-neutral-200 block">Yellow (50-79) - Needs Revisions</span>
                  <p className="text-[11px] text-neutral-400 leading-relaxed mt-0.5">Some missing technologies detected or bullet points are structurally generic.</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0 mt-1.5" />
                <div>
                  <span className="text-xs font-bold text-neutral-200 block">Red (0-49) - Poor Match</span>
                  <p className="text-[11px] text-neutral-400 leading-relaxed mt-0.5">Lacks fundamental technical keywords, contains poor formatting, or lacks STAR structure.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
