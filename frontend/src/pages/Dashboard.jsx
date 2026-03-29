import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { format } from 'date-fns';

const STATUS_COLORS = { approved: '#22c55e', rejected: '#ef4444', pending: '#f59e0b', in_review: '#3b82f6', cancelled: '#6b7280' };
const STATUS_LABELS = { approved: '✅ Approved', rejected: '❌ Rejected', pending: '⏳ Pending', in_review: '🔍 In Review', cancelled: '🚫 Cancelled' };
const PIE_COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#22c55e', '#06b6d4', '#f97316', '#64748b'];

function StatCard({ label, value, sub, icon, color = 'blue' }) {
  const colors = {
    blue: 'from-blue-500/20 to-blue-600/10 border-blue-500/20',
    green: 'from-green-500/20 to-green-600/10 border-green-500/20',
    amber: 'from-amber-500/20 to-amber-600/10 border-amber-500/20',
    purple: 'from-purple-500/20 to-purple-600/10 border-purple-500/20',
  };
  return (
    <div className={`bg-gradient-to-br ${colors[color]} border rounded-2xl p-5`}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-2xl">{icon}</span>
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-sm text-slate-400 mt-1">{label}</div>
      {sub && <div className="text-xs text-slate-500 mt-1">{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const { API, company, user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/expenses/dashboard').then(r => { setStats(r.data); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Loading dashboard...</div>;

  const totalAmount = stats?.byStatus?.reduce((acc, s) => acc + s.total, 0) || 0;
  const approvedAmount = stats?.byStatus?.find(s => s.status === 'approved')?.total || 0;
  const pendingCount = stats?.byStatus?.find(s => s.status === 'in_review')?.count || 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">
          Welcome back, {user?.name} · {company?.name} · Base currency: <span className="text-blue-400 font-medium">{company?.currency_code} ({company?.currency_symbol})</span>
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon="💰" label="Total Expenses" value={stats?.total?.count || 0} sub={`${company?.currency_symbol}${totalAmount.toLocaleString(undefined, {maximumFractionDigits:2})}`} color="blue" />
        <StatCard icon="✅" label="Approved" value={`${company?.currency_symbol}${approvedAmount.toLocaleString(undefined, {maximumFractionDigits:2})}`} color="green" />
        <StatCard icon="🔍" label="Pending Review" value={pendingCount} color="amber" />
        <StatCard icon="👤" label="Your Role" value={user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)} color="purple" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Status breakdown */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Expenses by Status</h3>
          {stats?.byStatus?.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="50%" height={160}>
                <PieChart>
                  <Pie data={stats.byStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={45} outerRadius={70}>
                    {stats.byStatus.map((s, i) => (
                      <Cell key={s.status} fill={STATUS_COLORS[s.status] || PIE_COLORS[i]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v, STATUS_LABELS[n] || n]} contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {stats.byStatus.map(s => (
                  <div key={s.status} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: STATUS_COLORS[s.status] || '#888' }} />
                    <span className="text-xs text-slate-300">{STATUS_LABELS[s.status] || s.status}</span>
                    <span className="text-xs text-slate-500 ml-auto">{s.count}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <p className="text-slate-500 text-sm">No data yet</p>}
        </div>

        {/* Category breakdown */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Top Categories by Amount</h3>
          {stats?.byCategory?.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={stats.byCategory.slice(0, 5)} layout="vertical" margin={{ left: 0 }}>
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} width={100} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }} formatter={v => [`${company?.currency_symbol}${v.toFixed(2)}`]} />
                <Bar dataKey="total" radius={4}>
                  {stats.byCategory.slice(0,5).map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-slate-500 text-sm">No data yet</p>}
        </div>
      </div>

      {/* Recent expenses */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-4">Recent Expenses</h3>
        {stats?.recent?.length > 0 ? (
          <div className="space-y-2">
            {stats.recent.map(exp => (
              <div key={exp.id} className="flex items-center justify-between p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center text-sm">
                    {exp.category_name?.[0] || '?'}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">{exp.description}</div>
                    <div className="text-xs text-slate-500">{exp.submitter_name} · {format(new Date(exp.created_at), 'MMM d, yyyy')}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-sm font-semibold text-white">{company?.currency_symbol}{Number(exp.amount).toFixed(2)}</div>
                    <div className="text-xs text-slate-500">{exp.category_name}</div>
                  </div>
                  <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                    exp.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                    exp.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                    exp.status === 'in_review' ? 'bg-blue-500/20 text-blue-400' :
                    'bg-amber-500/20 text-amber-400'
                  }`}>{exp.status}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-500 text-sm text-center py-4">No expenses yet. Submit your first expense!</p>
        )}
      </div>
    </div>
  );
}
