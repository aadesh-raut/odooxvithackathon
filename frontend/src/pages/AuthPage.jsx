import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const COUNTRIES = [
  'United States', 'United Kingdom', 'India', 'Germany', 'France', 'Japan',
  'Canada', 'Australia', 'Brazil', 'Singapore', 'UAE', 'Netherlands', 'Sweden',
  'Switzerland', 'Mexico', 'South Korea', 'Italy', 'Spain', 'Portugal', 'Norway'
];

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [signupForm, setSignupForm] = useState({
    companyName: '', country: 'India', adminName: '', adminEmail: '', adminPassword: ''
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await login(loginForm.email, loginForm.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally { setLoading(false); }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await signup(signupForm);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-500 rounded-2xl mb-4 shadow-lg shadow-blue-500/30">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">ReimburseIQ</h1>
          <p className="text-blue-300 mt-1 text-sm">Smart expense management for modern teams</p>
        </div>

        {/* Card */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-8">
          {/* Tabs */}
          <div className="flex bg-white/5 rounded-xl p-1 mb-6">
            {['login', 'signup'].map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); }}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                  mode === m ? 'bg-blue-500 text-white shadow-lg' : 'text-blue-200 hover:text-white'
                }`}>
                {m === 'login' ? 'Sign In' : 'Create Company'}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/40 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-blue-200 text-sm mb-1.5">Email Address</label>
                <input type="email" required value={loginForm.email}
                  onChange={e => setLoginForm(p => ({ ...p, email: e.target.value }))}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  placeholder="admin@company.com" />
              </div>
              <div>
                <label className="block text-blue-200 text-sm mb-1.5">Password</label>
                <input type="password" required value={loginForm.password}
                  onChange={e => setLoginForm(p => ({ ...p, password: e.target.value }))}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  placeholder="••••••••" />
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-blue-500/30 mt-2">
                {loading ? 'Signing in...' : 'Sign In →'}
              </button>
              <p className="text-center text-blue-300/60 text-xs mt-4">
                Demo: admin@odoo.com / odoo@123
              </p>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="space-y-4">
              <InputField label="Company Name" value={signupForm.companyName}
                onChange={v => setSignupForm(p => ({ ...p, companyName: v }))} placeholder="Odoo" />
              <div>
                <label className="block text-blue-200 text-sm mb-1.5">Country (sets base currency)</label>
                <select value={signupForm.country}
                  onChange={e => setSignupForm(p => ({ ...p, country: e.target.value }))}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm">
                  {COUNTRIES.map(c => <option key={c} value={c} className="bg-slate-800">{c}</option>)}
                </select>
              </div>
              <InputField label="Your Name" value={signupForm.adminName}
                onChange={v => setSignupForm(p => ({ ...p, adminName: v }))} placeholder="John Smith" />
              <InputField label="Email" type="email" value={signupForm.adminEmail}
                onChange={v => setSignupForm(p => ({ ...p, adminEmail: v }))} placeholder="admin@company.com" />
              <InputField label="Password" type="password" value={signupForm.adminPassword}
                onChange={v => setSignupForm(p => ({ ...p, adminPassword: v }))} placeholder="Min 8 characters" />
              <button type="submit" disabled={loading}
                className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-blue-500/30">
                {loading ? 'Setting up...' : '🚀 Create Company & Admin'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function InputField({ label, value, onChange, type = 'text', placeholder }) {
  return (
    <div>
      <label className="block text-blue-200 text-sm mb-1.5">{label}</label>
      <input type={type} required value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
    </div>
  );
}
