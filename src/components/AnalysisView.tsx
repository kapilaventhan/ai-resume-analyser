import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Award, CheckCircle2, AlertTriangle, HelpCircle, Copy, Check, FileText, Briefcase, Zap, Info, Printer, Download } from 'lucide-react';
import { Analysis } from '../types';

interface AnalysisViewProps {
  analysis: Analysis;
  fileName: string;
  addToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export default function AnalysisView({ analysis, fileName, addToast }: AnalysisViewProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'improvements' | 'skills' | 'jobs'>('overview');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const handleCopy = (text: string, sectionName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionName);
    addToast(`${sectionName} copied to clipboard!`, 'success');
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  // Determine ATS Color
  const getScoreColor = (score: number) => {
    if (score >= 80) return { text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', fill: '#10b981' };
    if (score >= 50) return { text: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30', fill: '#f59e0b' };
    return { text: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/30', fill: '#f43f5e' };
  };

  const scoreTheme = getScoreColor(analysis.atsScore);

  return (
    <div id="analysis-view" className="space-y-6 print:bg-white print:text-black">
      {/* Header card */}
      <div className="bg-neutral-900 border border-neutral-800 p-8 rounded-[32px] backdrop-blur-xl relative overflow-hidden print:border-none print:shadow-none print:p-0">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/5 rounded-full blur-3xl pointer-events-none print:hidden" />
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div>
            <span id="analysis-filename" className="text-xs font-semibold text-indigo-400 uppercase tracking-wider print:text-black">Evaluation Result</span>
            <h2 id="analysis-report-title" className="text-2xl font-bold text-white mt-1 tracking-tight print:text-black">{fileName}</h2>
            <p className="text-neutral-400 text-sm mt-1 print:text-slate-600">Generated on {new Date(analysis.analyzedAt).toLocaleDateString()} at {new Date(analysis.analyzedAt).toLocaleTimeString()}</p>
          </div>
          
          <div className="flex items-center gap-3 shrink-0 print:hidden">
            <button
              id="print-analysis-btn"
              onClick={handlePrint}
              className="flex items-center gap-2 bg-neutral-950 border border-neutral-800 hover:border-neutral-700 px-4 py-2.5 rounded-xl text-sm font-semibold text-neutral-200 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Download / Print PDF
            </button>
          </div>
        </div>

        {/* Scoring Grid */}
        <div id="analysis-scoring-grid" className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 pt-6 border-t border-neutral-800/80 print:text-black print:border-slate-300">
          {/* Gauge Widget */}
          <div className="flex items-center gap-4 bg-neutral-950/60 border border-neutral-800/60 p-5 rounded-2xl print:bg-slate-100 print:border-slate-300">
            <div className={`w-20 h-20 rounded-full flex flex-col items-center justify-center shrink-0 border-4 ${scoreTheme.border} ${scoreTheme.bg}`}>
              <span id="score-text" className={`text-2xl font-black ${scoreTheme.text}`}>{analysis.atsScore}</span>
              <span className="text-[9px] uppercase font-bold text-neutral-400 tracking-wider">ATS</span>
            </div>
            <div>
              <span className="text-xs font-semibold text-neutral-400 block">Overall ATS Score</span>
              <span id="score-level-badge" className={`text-sm font-bold ${scoreTheme.text} block mt-1`}>
                {analysis.atsScore >= 80 ? 'Highly Competitive (Optimal)' : analysis.atsScore >= 50 ? 'Moderate (Needs Tweaking)' : 'Critical Improvements Required'}
              </span>
            </div>
          </div>

          <div className="md:col-span-2 bg-neutral-950/60 border border-neutral-800/60 p-5 rounded-2xl flex items-start gap-3 print:bg-slate-100 print:border-slate-300">
            <Info className="w-5 h-5 text-indigo-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-xs font-semibold text-neutral-400 block">Executive Summary</span>
              <p id="analysis-summary-text" className="text-sm text-neutral-200 mt-1.5 leading-relaxed font-medium print:text-black">{analysis.summary}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs list */}
      <div id="analysis-tabs-list" className="flex border-b border-neutral-800/80 gap-6 print:hidden">
        <button
          id="tab-overview"
          onClick={() => setActiveTab('overview')}
          className={`pb-4 text-sm font-semibold relative transition-colors cursor-pointer ${
            activeTab === 'overview' ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          Overview & Edits
          {activeTab === 'overview' && <motion.div layoutId="activeTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />}
        </button>
        <button
          id="tab-improvements"
          onClick={() => setActiveTab('improvements')}
          className={`pb-4 text-sm font-semibold relative transition-colors cursor-pointer ${
            activeTab === 'improvements' ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          AI Rewriting Helpers
          {activeTab === 'improvements' && <motion.div layoutId="activeTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />}
        </button>
        <button
          id="tab-skills"
          onClick={() => setActiveTab('skills')}
          className={`pb-4 text-sm font-semibold relative transition-colors cursor-pointer ${
            activeTab === 'skills' ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          Missing Skills ({analysis.missingSkills.length})
          {activeTab === 'skills' && <motion.div layoutId="activeTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />}
        </button>
        <button
          id="tab-jobs"
          onClick={() => setActiveTab('jobs')}
          className={`pb-4 text-sm font-semibold relative transition-colors cursor-pointer ${
            activeTab === 'jobs' ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          Job Matching Engine ({analysis.recommendedJobs.length})
          {activeTab === 'jobs' && <motion.div layoutId="activeTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />}
        </button>
      </div>

      {/* Printable Area Wrapper */}
      <div id="printable-analysis-report" className="space-y-6">
        
        {/* TAB 1: OVERVIEW & EDITS */}
        {(activeTab === 'overview' || window.matchMedia('print').matches) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-1">
            {/* Strengths & Weaknesses */}
            <div className="space-y-6">
              <div id="strengths-card" className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl print:border-slate-300">
                <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider flex items-center gap-2 print:text-black">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  Key Resume Strengths
                </h3>
                <ul className="space-y-3">
                  {analysis.strengths.map((str, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-neutral-300 leading-relaxed print:text-black">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mt-2" />
                      {str}
                    </li>
                  ))}
                  {analysis.strengths.length === 0 && (
                    <span className="text-xs text-neutral-500">No specific strengths parsed</span>
                  )}
                </ul>
              </div>

              <div id="weaknesses-card" className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl print:border-slate-300">
                <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider flex items-center gap-2 print:text-black">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  Areas for Improvement
                </h3>
                <ul className="space-y-3">
                  {analysis.weaknesses.map((weak, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-neutral-300 leading-relaxed print:text-black">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-2" />
                      {weak}
                    </li>
                  ))}
                  {analysis.weaknesses.length === 0 && (
                    <span className="text-xs text-neutral-500">No weaknesses detected</span>
                  )}
                </ul>
              </div>
            </div>

            {/* Grammar, structure & formatting */}
            <div className="space-y-6">
              <div id="grammar-card" className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl print:border-slate-300">
                <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider flex items-center gap-2 print:text-black">
                  <FileText className="w-5 h-5 text-indigo-400" />
                  Style & Grammar Suggestions
                </h3>
                <ul className="space-y-3">
                  {analysis.grammarSuggestions.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-neutral-300 leading-relaxed print:text-black">
                      <span className="text-xs font-bold text-indigo-400 shrink-0 mt-0.5 font-mono">[{idx + 1}]</span>
                      {item}
                    </li>
                  ))}
                  {analysis.grammarSuggestions.length === 0 && (
                    <li className="text-sm text-neutral-400 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      Pristine formatting! No grammar or styling errors detected.
                    </li>
                  )}
                </ul>
              </div>

              <div id="projects-feedback-card" className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl print:border-slate-300">
                <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider flex items-center gap-2 print:text-black">
                  <Zap className="w-5 h-5 text-indigo-400" />
                  Structural & Impact Guidelines
                </h3>
                <ul className="space-y-3">
                  {analysis.projectSuggestions.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-neutral-300 leading-relaxed print:text-black">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0 mt-2" />
                      {item}
                    </li>
                  ))}
                  {analysis.projectSuggestions.length === 0 && (
                    <span className="text-xs text-neutral-500">No structural changes needed</span>
                  )}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: AI REWRITING HELPERS */}
        {(activeTab === 'improvements' || window.matchMedia('print').matches) && (
          <div className="space-y-6 print:page-break-before">
            <h3 className="text-lg font-bold text-white border-b border-neutral-800/60 pb-3 print:text-black print:border-slate-300">AI Rewriting Copilot</h3>
            <p className="text-neutral-400 text-sm mt-1 print:hidden">Deploy these highly optimized, metrics-driven revisions directly to your resume sections.</p>

            <div className="grid grid-cols-1 gap-6">
              {/* Better Professional Summary */}
              {analysis.improvedSummary && (
                <div className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl relative group print:border-slate-300">
                  <div className="flex justify-between items-start gap-4 mb-3">
                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Optimized Professional Summary</span>
                    <button
                      id="copy-improved-summary"
                      onClick={() => handleCopy(analysis.improvedSummary, 'Professional Summary')}
                      className="bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 p-2 rounded-lg transition-all flex items-center gap-1 text-xs cursor-pointer print:hidden"
                    >
                      {copiedSection === 'Professional Summary' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Summary
                    </button>
                  </div>
                  <blockquote className="text-sm text-neutral-200 bg-neutral-950/60 border-l-4 border-indigo-500 p-4 rounded-r-xl italic leading-relaxed font-medium print:bg-slate-100 print:text-black print:border-indigo-600">
                    "{analysis.improvedSummary}"
                  </blockquote>
                </div>
              )}

              {/* Better Projects Rewrite */}
              {analysis.improvedProjects && (
                <div className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl relative group print:border-slate-300">
                  <div className="flex justify-between items-start gap-4 mb-3">
                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">STAR-Formatted Project Description</span>
                    <button
                      id="copy-improved-projects"
                      onClick={() => handleCopy(analysis.improvedProjects || '', 'Project Description')}
                      className="bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 p-2 rounded-lg transition-all flex items-center gap-1 text-xs cursor-pointer print:hidden"
                    >
                      {copiedSection === 'Project Description' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Projects
                    </button>
                  </div>
                  <div className="text-sm text-neutral-300 bg-neutral-950/60 border-l-4 border-indigo-500 p-4 rounded-r-xl leading-relaxed whitespace-pre-line font-medium print:bg-slate-100 print:text-black print:border-indigo-600">
                    {analysis.improvedProjects}
                  </div>
                </div>
              )}

              {/* Better Skills Grid */}
              {analysis.improvedSkills && (
                <div className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl relative group print:border-slate-300">
                  <div className="flex justify-between items-start gap-4 mb-3">
                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Structured Technical Core Competencies</span>
                    <button
                      id="copy-improved-skills"
                      onClick={() => handleCopy(analysis.improvedSkills || '', 'Skills Core')}
                      className="bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 p-2 rounded-lg transition-all flex items-center gap-1 text-xs cursor-pointer print:hidden"
                    >
                      {copiedSection === 'Skills Core' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Skills Layout
                    </button>
                  </div>
                  <div className="text-sm text-neutral-300 bg-neutral-950/60 border-l-4 border-indigo-500 p-4 rounded-r-xl leading-relaxed whitespace-pre-line font-mono print:bg-slate-100 print:text-black print:border-indigo-600">
                    {analysis.improvedSkills}
                  </div>
                </div>
              )}

              {/* Better Achievements & Strengths Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {analysis.improvedAchievements && (
                  <div className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl relative group print:border-slate-300">
                    <div className="flex justify-between items-start gap-4 mb-3">
                      <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Measurable Key Achievements</span>
                      <button
                        id="copy-improved-achieve"
                        onClick={() => handleCopy(analysis.improvedAchievements || '', 'Achievements')}
                        className="bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 p-2 rounded-lg transition-all flex items-center gap-1 text-xs cursor-pointer print:hidden"
                      >
                        {copiedSection === 'Achievements' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        Copy
                      </button>
                    </div>
                    <div className="text-sm text-neutral-300 bg-neutral-950/60 border-l-4 border-indigo-500 p-4 rounded-r-xl leading-relaxed whitespace-pre-line font-medium print:bg-slate-100 print:text-black print:border-indigo-600">
                      {analysis.improvedAchievements}
                    </div>
                  </div>
                )}

                {analysis.improvedStrengths && (
                  <div className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl relative group print:border-slate-300">
                    <div className="flex justify-between items-start gap-4 mb-3">
                      <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Candidate Interview Differentiators</span>
                      <button
                        id="copy-improved-strengths"
                        onClick={() => handleCopy(analysis.improvedStrengths || '', 'Interview Strengths')}
                        className="bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 p-2 rounded-lg transition-all flex items-center gap-1 text-xs cursor-pointer print:hidden"
                      >
                        {copiedSection === 'Interview Strengths' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        Copy
                      </button>
                    </div>
                    <div className="text-sm text-neutral-300 bg-neutral-950/60 border-l-4 border-indigo-500 p-4 rounded-r-xl leading-relaxed whitespace-pre-line font-medium print:bg-slate-100 print:text-black print:border-indigo-600">
                      {analysis.improvedStrengths}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MISSING SKILLS */}
        {(activeTab === 'skills' || window.matchMedia('print').matches) && (
          <div className="space-y-6 print:page-break-before">
            <h3 className="text-lg font-bold text-white border-b border-neutral-800/60 pb-3 print:text-black print:border-slate-300">Missing Core Technologies</h3>
            
            <div className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl print:border-slate-300">
              <span className="text-xs font-semibold text-neutral-400 block mb-4">The following industry keywords are missing or underrepresented in your document:</span>
              
              <div id="missing-skills-tags-list" className="flex flex-wrap gap-2.5">
                {analysis.missingSkills.map((skill, idx) => (
                  <span
                    key={idx}
                    id={`missing-skill-${idx}`}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 font-mono flex items-center gap-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    {skill}
                  </span>
                ))}
                {analysis.missingSkills.length === 0 && (
                  <span className="text-sm text-emerald-400 font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    Brilliant! You cover all critical technologies matched to your engineering vertical.
                  </span>
                )}
              </div>

              {analysis.missingSkills.length > 0 && (
                <div className="mt-6 bg-neutral-950/60 border border-neutral-800/60 rounded-xl p-4 flex items-start gap-3 print:bg-slate-100 print:text-black">
                  <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-bold text-white block mb-1 print:text-black">Strategic Upskilling Recommendations</span>
                    <p className="text-xs text-neutral-400 leading-relaxed print:text-slate-700">
                      We recommend integrating these tools into the projects section of your resume by creating dedicated subsections or mentioning them as key technical integrations. Modern applicant systems look for exact matches inside job listings.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: JOB RECOMMENDATIONS */}
        {(activeTab === 'jobs' || window.matchMedia('print').matches) && (
          <div className="space-y-6 print:page-break-before">
            <h3 className="text-lg font-bold text-white border-b border-neutral-800/60 pb-3 print:text-black print:border-slate-300">Target Role Match Percentage</h3>
            <p className="text-neutral-400 text-sm mt-1 print:hidden">Matching percentages and required skill vectors determined by structural semantic scanning:</p>

            <div id="job-recommendations-list" className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analysis.recommendedJobs.map((job, idx) => (
                <div
                  key={idx}
                  id={`recommended-job-card-${idx}`}
                  className="bg-neutral-900/40 border border-neutral-800/80 p-5 rounded-2xl flex flex-col justify-between print:border-slate-300 print:text-black"
                >
                  <div>
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <h4 className="font-bold text-white text-base flex items-center gap-2 print:text-black">
                        <Briefcase className="w-4.5 h-4.5 text-indigo-400 shrink-0" />
                        {job.jobTitle}
                      </h4>
                      <span className="text-xs font-black text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full shrink-0 border border-emerald-500/30">
                        {job.matchPercentage}% Match
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider mb-1">Required Competencies</span>
                        <div className="flex flex-wrap gap-1">
                          {job.requiredSkills.map((s, sIdx) => (
                            <span key={sIdx} className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-neutral-950 text-neutral-300 font-mono print:bg-slate-200 print:text-black">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      {job.missingSkills.length > 0 && (
                        <div>
                          <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider mb-1">Missing for this role</span>
                          <div className="flex flex-wrap gap-1">
                            {job.missingSkills.map((s, sIdx) => (
                              <span key={sIdx} className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30 font-mono">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {analysis.recommendedJobs.length === 0 && (
                <div className="col-span-2 text-center text-neutral-500 py-10 font-mono">
                  No direct job profile matches found based on resume keywords
                </div>
              )}
            </div>
          </div>
        )}

        {/* Global Feedback Segment for Printing */}
        {analysis.overallFeedback && (
          <div className="bg-indigo-950/10 border border-indigo-500/20 p-6 rounded-[24px] mt-6 print:bg-slate-100 print:text-black print:border-indigo-600 print:p-4">
            <h4 className="text-sm font-bold text-indigo-300 uppercase tracking-wider mb-2 flex items-center gap-2 print:text-indigo-950">
              <Award className="w-5 h-5 text-indigo-400" />
              Strategic Feedback Summary
            </h4>
            <p id="analysis-overall-feedback" className="text-sm text-indigo-100 leading-relaxed print:text-black">
              {analysis.overallFeedback}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
