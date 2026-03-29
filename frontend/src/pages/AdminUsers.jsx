import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const ROLES = ['employee', 'manager', 'finance', 'director', 'admin'];
const ROLE_COLORS = {
  admin: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  manager: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  finance: 'bg-green-500/20 text-green-300 border-green-500/30',
  director: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  employee: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
};

export default function AdminUsers() {
  const { API } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'employee' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    API.get('/admin/users').then(r => { setUsers(r.data); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true); setError('');
    try {
      await API.post('/admin/users', form);
      setForm({ name: '', email: '', password: '', role: 'employee' });
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create user');
    } finally { setSubmitting(false); }
  };

  const toggleActive = async (userId, currentStatus) => {
    await API.put(`/admin/users/${userId}`, { is_active: currentStatus ? 0 : 1 });
    load();
  };

  const changeRole = async (userId, role) => {
    await API.put(`/admin/users/${userId}`, { role });
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">User Management</h1>
          <p className="text-slate-400 text-sm mt-1">{users.length} users in your company</p>
        </div>
        <button onClick={() => setShowForm(p => !p)}
          className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-500/30">
          {showForm ? '✕ Cancel' : '+ Add User'}
        </button>
      </div>

      {/* Role legend */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-5">
        <p className="text-xs text-slate-400 mb-2 font-semibold">APPROVAL FLOW ROLES</p>
        <div className="flex flex-wrap gap-2">
          {[
            { role: 'employee', desc: 'Submits expenses' },
            { role: 'manager', desc: 'Step 1: Manager Review' },
            { role: 'finance', desc: 'Step 2: Finance Review' },
            { role: 'director', desc: 'Step 3: Director Approval' },
            { role: 'admin', desc: 'Full access, all steps' },
          ].map(r => (
            <div key={r.role} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs ${ROLE_COLORS[r.role]}`}>
              <span className="font-semibold capitalize">{r.role}</span>
              <span className="opacity-60">— {r.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Create user form */}
      {showForm && (
        <form onSubmit={handleCreate} className="bg-white/5 border border-blue-500/30 rounded-2xl p-5 mb-5">
          <h3 className="text-sm font-semibold text-blue-300 mb-4">Create New User</h3>
          {error && <div className="mb-3 p-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-300 text-sm">{error}</div>}
          <div className="grid grid-cols-2 gap-3 mb-3">
            <input required placeholder="Full Name" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              className="bg-white/10 border border-white/15 rounded-xl px-3 py-2.5 text-white placeholder-white/30 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input required type="email" placeholder="Email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              className="bg-white/10 border border-white/15 rounded-xl px-3 py-2.5 text-white placeholder-white/30 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input required type="password" placeholder="Password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              className="bg-white/10 border border-white/15 rounded-xl px-3 py-2.5 text-white placeholder-white/30 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
              className="bg-white/10 border border-white/15 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {ROLES.map(r => <option key={r} value={r} className="bg-slate-800 capitalize">{r}</option>)}
            </select>
          </div>
          <button type="submit" disabled={submitting}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition-all">
            {submitting ? 'Creating...' : '✅ Create User'}
          </button>
        </form>
      )}

      {/* Users table */}
      {loading ? (
        <div className="text-slate-400 text-center py-12">Loading...</div>
      ) : (
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-4 px-4 py-3 border-b border-white/10 text-xs text-slate-500 font-semibold uppercase tracking-wide">
            <span>Name / Email</span><span>Role</span><span>Status</span><span>Actions</span>
          </div>
          {users.map(u => (
            <div key={u.id} className="grid grid-cols-[1fr_1fr_auto_auto] gap-4 items-center px-4 py-3.5 border-b border-white/5 hover:bg-white/5 transition-all">
              <div>
                <div className="text-sm font-medium text-white">{u.name}</div>
                <div className="text-xs text-slate-500">{u.email}</div>
              </div>
              <select value={u.role} onChange={e => changeRole(u.id, e.target.value)}
                className={`w-32 px-2 py-1 rounded-lg text-xs border bg-transparent cursor-pointer focus:outline-none ${ROLE_COLORS[u.role]}`}>
                {ROLES.map(r => <option key={r} value={r} className="bg-slate-800">{r}</option>)}
              </select>
              <span className={`px-2 py-1 rounded-lg text-xs font-medium ${u.is_active ? 'bg-green-500/20 text-green-400' : 'bg-slate-500/20 text-slate-400'}`}>
                {u.is_active ? 'Active' : 'Inactive'}
              </span>
              <button onClick={() => toggleActive(u.id, u.is_active)}
                className="text-xs text-slate-400 hover:text-white transition-colors px-2 py-1 rounded-lg hover:bg-white/10">
                {u.is_active ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
