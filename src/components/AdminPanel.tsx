import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Users, FileText, BarChart3, Trash2, Award, Zap, RefreshCw, Layers } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';
import { DashboardStats, User, Resume } from '../types';

interface AdminPanelProps {
  token: string;
  addToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export default function AdminPanel({ token, addToast }: AdminPanelProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [resumes, setResumes] = useState<(Resume & { userName: string; userEmail: string })[]>([]);
  const [activeTab, setActiveTab] = useState<'analytics' | 'users' | 'resumes'>('analytics');
  const [loading, setLoading] = useState(false);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      const [statsRes, usersRes, resumesRes] = await Promise.all([
        fetch('/api/admin/stats', { headers }),
        fetch('/api/admin/users', { headers }),
        fetch('/api/admin/resumes', { headers })
      ]);

      if (!statsRes.ok || !usersRes.ok || !resumesRes.ok) {
        throw new Error('Failed to load some administrator lists.');
      }

      const statsData = await statsRes.json();
      const usersData = await usersRes.json();
      const resumesData = await resumesRes.json();

      setStats(statsData);
      setUsers(usersData);
      setResumes(resumesData);
    } catch (err: any) {
      addToast(err.message || 'Error loading admin datasets', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Are you absolutely sure you want to delete this user? All their resumes, histories, and AI analyses will be permanently erased.')) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete user');
      
      addToast('User and their entire workspace successfully purged.', 'success');
      // Refresh datasets
      fetchAdminData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  // Setup Pie Chart Data for ATS Score
  const pieData = stats ? [
    { name: 'Red (0-49)', value: stats.atsDistribution.red, color: '#f43f5e' },
    { name: 'Yellow (50-79)', value: stats.atsDistribution.yellow, color: '#f59e0b' },
    { name: 'Green (80-100)', value: stats.atsDistribution.green, color: '#10b981' }
  ].filter(d => d.value > 0) : [];

  return (
    <div id="admin-panel" className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-neutral-800/80 pb-6">
        <div>
          <h2 id="admin-header-title" className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Layers className="w-6 h-6 text-indigo-400" />
            System Control Panel
          </h2>
          <p className="text-neutral-400 text-sm mt-1">Monitor tenant users, database operations, and AI intelligence frequency</p>
        </div>
        <button
          id="admin-refresh-btn"
          onClick={fetchAdminData}
          disabled={loading}
          className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 hover:bg-neutral-800 px-4 py-2.5 rounded-xl text-sm font-semibold text-neutral-200 transition-all cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Registry
        </button>
      </div>

      {/* Tabs */}
      <div id="admin-tabs-list" className="flex gap-2 p-1 bg-neutral-950/80 border border-neutral-800/60 rounded-xl w-fit">
        <button
          id="admin-tab-analytics"
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'analytics'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Analytics Dashboard
        </button>
        <button
          id="admin-tab-users"
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'users'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Users className="w-4 h-4" />
          Users List ({users.length})
        </button>
        <button
          id="admin-tab-resumes"
          onClick={() => setActiveTab('resumes')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'resumes'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          Resume Database ({resumes.length})
        </button>
      </div>

      {loading && !stats ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
          <p className="text-neutral-400 text-sm">Querying admin warehouse statistics...</p>
        </div>
      ) : (
        <motion.div
          id="admin-tab-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === 'analytics' && stats && (
            <div className="space-y-6">
              {/* Stat Cards Grid */}
              <div id="admin-stats-cards" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl flex items-center gap-4">
                  <div className="p-3.5 bg-blue-500/10 rounded-xl text-blue-400">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs text-neutral-400 font-semibold block">Total Registries</span>
                    <span className="text-2xl font-bold text-white mt-1 block">{stats.totalUsers}</span>
                  </div>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl flex items-center gap-4">
                  <div className="p-3.5 bg-indigo-500/10 rounded-xl text-indigo-400">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs text-neutral-400 font-semibold block">Uploaded Resumes</span>
                    <span className="text-2xl font-bold text-white mt-1 block">{stats.totalResumes}</span>
                  </div>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl flex items-center gap-4">
                  <div className="p-3.5 bg-emerald-500/10 rounded-xl text-emerald-400">
                    <Zap className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs text-neutral-400 font-semibold block">AI Evaluations Run</span>
                    <span className="text-2xl font-bold text-white mt-1 block">{stats.totalAnalyses}</span>
                  </div>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl flex items-center gap-4">
                  <div className="p-3.5 bg-amber-500/10 rounded-xl text-amber-400">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs text-neutral-400 font-semibold block">Avg Platform ATS</span>
                    <span className="text-2xl font-bold text-white mt-1 block">{stats.averageAtsScore}%</span>
                  </div>
                </div>
              </div>

              {/* Charts Grid */}
              <div id="admin-charts-grid" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Chart 1: ATS Distribution */}
                <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-2xl">
                  <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-wider text-neutral-400">ATS Score Segment Frequency</h3>
                  <div className="h-64 flex items-center justify-center">
                    {pieData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={85}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {pieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', borderRadius: '12px', color: '#fff' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <span className="text-xs text-neutral-500 font-mono">No analyses computed yet</span>
                    )}
                  </div>
                  {/* Legend */}
                  <div className="flex justify-center gap-6 mt-4">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-emerald-500" />
                      <span className="text-xs text-neutral-400 font-semibold">Green (80-100): {stats.atsDistribution.green}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-amber-500" />
                      <span className="text-xs text-neutral-400 font-semibold">Yellow (50-79): {stats.atsDistribution.yellow}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-rose-500" />
                      <span className="text-xs text-neutral-400 font-semibold">Red (0-49): {stats.atsDistribution.red}</span>
                    </div>
                  </div>
                </div>

                {/* Chart 2: Top Missing Skills */}
                <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-2xl">
                  <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-wider text-neutral-400">Most Identified Missing Skills</h3>
                  <div className="h-72">
                    {stats.skillFrequency.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.skillFrequency} layout="vertical">
                          <XAxis type="number" stroke="#737373" fontSize={11} />
                          <YAxis dataKey="name" type="category" stroke="#737373" fontSize={11} width={85} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', borderRadius: '12px', color: '#fff' }}
                          />
                          <Bar dataKey="count" fill="url(#barGradient)" radius={[0, 4, 4, 0]}>
                            {stats.skillFrequency.map((entry, index) => (
                              <Cell key={`cell-${index}`} />
                            ))}
                          </Bar>
                          <defs>
                            <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.6} />
                              <stop offset="100%" stopColor="#6366f1" stopOpacity={1} />
                            </linearGradient>
                          </defs>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <span className="text-xs text-neutral-500 font-mono">No skills identified yet</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-[24px] overflow-hidden">
              <div className="overflow-x-auto">
                <table id="admin-users-table" className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-neutral-950/80 border-b border-neutral-800 text-neutral-400 text-xs font-bold uppercase tracking-wider">
                      <th className="p-4 pl-6">Profile Details</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Role / Access</th>
                      <th className="p-4">Joined Date</th>
                      <th className="p-4 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/60 text-sm">
                    {users.map((user) => (
                      <tr key={user.id} className="hover:bg-neutral-950/20 text-neutral-300">
                        <td className="p-4 pl-6 font-semibold text-white">{user.name}</td>
                        <td className="p-4 font-mono text-neutral-400">{user.email}</td>
                        <td className="p-4">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            user.role === 'admin' 
                              ? 'bg-purple-950 border border-purple-500/30 text-purple-300' 
                              : 'bg-indigo-950 border border-indigo-500/30 text-indigo-300'
                          }`}>
                            {user.role.toUpperCase()}
                          </span>
                        </td>
                        <td className="p-4 text-xs text-neutral-400">{new Date(user.createdAt).toLocaleDateString()}</td>
                        <td className="p-4 pr-6 text-right">
                          {user.role !== 'admin' && (
                            <button
                              id={`delete-user-${user.id}`}
                              onClick={() => handleDeleteUser(user.id)}
                              className="text-rose-400 hover:text-rose-300 p-2 hover:bg-rose-500/10 rounded-lg transition-all cursor-pointer"
                              title="Purge User Account"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'resumes' && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-[24px] overflow-hidden">
              <div className="overflow-x-auto">
                <table id="admin-resumes-table" className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-neutral-950/80 border-b border-neutral-800 text-neutral-400 text-xs font-bold uppercase tracking-wider">
                      <th className="p-4 pl-6">Resume File Name</th>
                      <th className="p-4">Uploaded By</th>
                      <th className="p-4">Owner Email</th>
                      <th className="p-4">File Specs</th>
                      <th className="p-4 pr-6">Date Uploaded</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/60 text-sm">
                    {resumes.map((resume) => (
                      <tr key={resume.id} className="hover:bg-neutral-950/20 text-neutral-300">
                        <td className="p-4 pl-6 font-semibold text-white flex items-center gap-2">
                           <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                          {resume.fileName}
                        </td>
                        <td className="p-4 font-medium text-neutral-300">{resume.userName}</td>
                        <td className="p-4 font-mono text-xs text-neutral-400">{resume.userEmail}</td>
                        <td className="p-4 text-xs text-neutral-400 font-mono">
                          {(resume.fileSize / 1024).toFixed(1)} KB ({resume.fileType})
                        </td>
                        <td className="p-4 pr-6 text-xs text-neutral-400">{new Date(resume.uploadedAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
