import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail, Lock, User as UserIcon, ArrowRight, ShieldCheck, HelpCircle, Eye, EyeOff } from 'lucide-react';
import { User } from '../types';

interface LoginProps {
  onLoginSuccess: (token: string, user: User) => void;
  addToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export default function Login({ onLoginSuccess, addToast }: LoginProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return addToast('Please enter your email', 'error');

    if (mode === 'register') {
      if (!name) return addToast('Please enter your name', 'error');
      if (password.length < 6) return addToast('Password must be at least 6 characters', 'error');
      if (password !== confirmPassword) return addToast('Passwords do not match', 'error');
    } else if (mode === 'login') {
      if (!password) return addToast('Please enter your password', 'error');
    } else if (mode === 'forgot') {
      if (!password) return addToast('Please enter a new password', 'error');
      if (password.length < 6) return addToast('Password must be at least 6 characters', 'error');
    }

    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/register' : mode === 'login' ? '/api/login' : '/api/forgot-password';
      const payload = mode === 'register' 
        ? { name, email, password } 
        : mode === 'login' 
        ? { email, password } 
        : { email, newPassword: password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      if (mode === 'forgot') {
        addToast('Password has been reset successfully! You can now log in.', 'success');
        setMode('login');
        setPassword('');
      } else {
        addToast(mode === 'register' ? 'Registration successful!' : 'Welcome back!', 'success');
        onLoginSuccess(data.token, data.user);
      }
    } catch (err: any) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login-screen" className="min-h-screen w-full flex items-center justify-center p-4 bg-neutral-950 relative overflow-hidden">
      {/* Abstract Glowing Background Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        id="login-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative max-w-md w-full backdrop-blur-xl bg-neutral-900 border border-neutral-800 p-8 rounded-[24px] shadow-2xl"
      >
        {/* App Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-blue-500 to-indigo-600 rounded-2xl shadow-lg shadow-indigo-500/20 mb-4">
            <ShieldCheck className="w-8 h-8 text-white animate-pulse" id="brand-logo-icon" />
          </div>
          <h1 id="brand-title" className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white via-neutral-200 to-neutral-400 bg-clip-text text-transparent">
            AI Resume Analyzer
          </h1>
          <p id="brand-subtitle" className="text-neutral-400 text-sm mt-1">
            {mode === 'login' && 'Unlock instant ATS grading and optimization insights'}
            {mode === 'register' && 'Create your account to start optimizing your resume'}
            {mode === 'forgot' && 'Reset your secure dashboard credentials'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-neutral-300 ml-1">Full Name</label>
              <div className="relative">
                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  id="reg-name-input"
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-neutral-950/40 border border-neutral-800 rounded-xl text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 text-white placeholder-neutral-500 transition-all"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-neutral-300 ml-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                id="email-input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-neutral-950/40 border border-neutral-800 rounded-xl text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 text-white placeholder-neutral-500 transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center px-1">
              <label className="text-xs font-semibold text-neutral-300">
                {mode === 'forgot' ? 'New Password' : 'Password'}
              </label>
              {mode === 'login' && (
                <button
                  id="forgot-mode-btn"
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  Forgot Password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                id="password-input"
                type={showPass ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-10 py-3 bg-neutral-950/40 border border-neutral-800 rounded-xl text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 text-white placeholder-neutral-500 transition-all"
              />
              <button
                id="toggle-pass-btn"
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white transition-colors"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-neutral-300 ml-1">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  id="confirm-password-input"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-neutral-950/40 border border-neutral-800 rounded-xl text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 text-white placeholder-neutral-500 transition-all"
                />
              </div>
            </div>
          )}

          <button
            id="auth-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3 px-4 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                {mode === 'login' && 'Sign In'}
                {mode === 'register' && 'Create Account'}
                {mode === 'forgot' && 'Reset Password'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-xs">
          {mode === 'login' ? (
            <p className="text-neutral-400">
              Don't have an account?{' '}
              <button
                id="switch-reg-btn"
                type="button"
                onClick={() => setMode('register')}
                className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
              >
                Sign Up
              </button>
            </p>
          ) : (
            <p className="text-neutral-400">
              Already have an account?{' '}
              <button
                id="switch-login-btn"
                type="button"
                onClick={() => setMode('login')}
                className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
              >
                Sign In
              </button>
            </p>
          )}
        </div>

        {/* Demo Credentials Alert Card */}
        <div id="credentials-card" className="mt-8 bg-neutral-950/60 border border-neutral-800/60 rounded-xl p-4 flex items-start gap-3">
          <HelpCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5 animate-bounce" />
          <div className="text-left">
            <span className="text-xs font-bold text-indigo-300 block mb-1">Demo Accounts Included</span>
            <span className="text-[11px] text-neutral-400 block font-mono">
              User: <span className="text-neutral-200">demo@analyzer.ai</span> / <span className="text-neutral-200">demo123</span>
            </span>
            <span className="text-[11px] text-neutral-400 block font-mono mt-0.5">
              Admin: <span className="text-neutral-200">admin@analyzer.ai</span> / <span className="text-neutral-200">admin123</span>
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
