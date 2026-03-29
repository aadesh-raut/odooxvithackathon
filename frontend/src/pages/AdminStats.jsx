import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer } from 'recharts';
import { useAuth } from '../contexts/AuthContext';

const STATUS_COLORS = { approved: '#22c55e', rejected: '#ef4444', pending: '#f59e0b', in_review: '#3b82f6', cancelled: '#6b7280' };

export default function AdminStats() {
  const { API, company } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    API.get('/admin/stats').then(r => setStats(r.data));
  }, []);

  if (!stats) return <div className="text-slate-400 text-center py-12">Loading analytics...</div>;

  const totalAmount = stats.expenseStats.reduce((s, e) => s + e.total, 0);
  const approvedAmount = stats.expenseStats.find(s => s.status === 'approved')?.total || 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Company Analytics</h1>
        <p className="text-slate-400 text-sm mt-1">{stats.company?.name} · {stats.company?.country} · {stats.company?.currency_code}</p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPI icon="👥" label="Total Users" value={stats.userCount?.count || 0} />
        <KPI icon="📋" label="Total Expenses" value={stats.expenseStats.reduce((s, e) => s + e.count, 0)} />
        <KPI icon="💰" label="Total Submitted" value={`${company?.currency_symbol}${totalAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} />
        <KPI icon="✅" label="Total Approved" value={`${company?.currency_symbol}${approvedAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} color="green" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Expenses by Status (Count)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stats.expenseStats}>
              <XAxis dataKey="status" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }} />
              <Bar dataKey="count" radius={6}>
                {stats.expenseStats.map(s => <Cell key={s.status} fill={STATUS_COLORS[s.status] || '#888'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Expenses by Status (Amount)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stats.expenseStats}>
              <XAxis dataKey="status" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => `${company?.currency_symbol}${(v/1000).toFixed(0)}k`} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }}
                formatter={v => [`${company?.currency_symbol}${v.toFixed(2)}`, 'Amount']} />
              <Bar dataKey="total" radius={6}>
                {stats.expenseStats.map(s => <Cell key={s.status} fill={STATUS_COLORS[s.status] || '#888'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top spenders */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-4">Top Spenders</h3>
        {stats.topSpenders.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-4">No expense data yet</p>
        ) : (
          <div className="space-y-3">
            {stats.topSpenders.map((s, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500/40 to-purple-500/30 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                  {i + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-white font-medium">{s.name}</span>
                    <span className="text-sm font-bold text-white">{company?.currency_symbol}{Number(s.total).toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-white/10 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${(s.total / stats.topSpenders[0].total) * 100}%` }} />
                    </div>
                    <span className="text-xs text-slate-500">{s.count} expense{s.count !== 1 ? 's' : ''}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function KPI({ icon, label, value, color = 'blue' }) {
  return (
    <div className={`bg-gradient-to-br ${color === 'green' ? 'from-green-500/15 to-green-600/5 border-green-500/15' : 'from-blue-500/15 to-blue-600/5 border-blue-500/15'} border rounded-2xl p-4`}>
      <span className="text-2xl">{icon}</span>
      <div className="text-xl font-bold text-white mt-2">{value}</div>
      <div className="text-xs text-slate-400 mt-0.5">{label}</div>
    </div>
  );
}
