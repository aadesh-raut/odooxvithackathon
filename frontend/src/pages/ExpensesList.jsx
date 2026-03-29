import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';

const STATUS_STYLES = {
  approved: 'bg-green-500/20 text-green-400',
  rejected: 'bg-red-500/20 text-red-400',
  pending: 'bg-amber-500/20 text-amber-400',
  in_review: 'bg-blue-500/20 text-blue-400',
  cancelled: 'bg-slate-500/20 text-slate-400',
};

export default function ExpensesList() {
  const { API, company } = useAuth();
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    API.get('/expenses').then(r => { setExpenses(r.data); setLoading(false); });
  }, []);

  const filtered = filter === 'all' ? expenses : expenses.filter(e => e.status === filter);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Expenses</h1>
          <p className="text-slate-400 text-sm mt-1">{expenses.length} total expense{expenses.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => navigate('/expenses/new')}
          className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-500/30">
          + New Expense
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {['all', 'pending', 'in_review', 'approved', 'rejected'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              filter === f ? 'bg-blue-500 text-white' : 'bg-white/5 text-slate-400 hover:text-white'
            }`}>
            {f === 'all' ? 'All' : f === 'in_review' ? 'In Review' : f.charAt(0).toUpperCase() + f.slice(1)}
            <span className="ml-1.5 text-xs opacity-70">
              ({f === 'all' ? expenses.length : expenses.filter(e => e.status === f).length})
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center text-slate-500 py-12">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white/5 border border-white/10 rounded-2xl">
          <div className="text-4xl mb-3">📋</div>
          <p className="text-slate-400">No expenses found</p>
          <button onClick={() => navigate('/expenses/new')}
            className="mt-4 text-blue-400 hover:text-blue-300 text-sm">
            Submit your first expense →
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(exp => (
            <div key={exp.id}
              onClick={() => navigate(`/expenses/${exp.id}`)}
              className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 hover:border-white/20 cursor-pointer transition-all group">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500/30 to-purple-500/20 rounded-xl flex items-center justify-center text-lg flex-shrink-0">
                  {getCategoryEmoji(exp.category_name)}
                </div>
                <div>
                  <div className="text-sm font-medium text-white group-hover:text-blue-300 transition-colors">{exp.description}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {exp.category_name} · {exp.submitter_name}
                    {exp.original_currency !== exp.base_currency && (
                      <span className="text-slate-600"> · Originally {exp.original_currency} {Number(exp.original_amount).toFixed(2)}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-sm font-bold text-white">{company?.currency_symbol}{Number(exp.amount).toFixed(2)}</div>
                  <div className="text-xs text-slate-600">{format(new Date(exp.expense_date), 'MMM d, yyyy')}</div>
                </div>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${STATUS_STYLES[exp.status]}`}>
                  {exp.status === 'in_review' ? 'In Review' : exp.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function getCategoryEmoji(cat) {
  const map = { 'Travel': '✈️', 'Accommodation': '🏨', 'Meals & Entertainment': '🍽️', 'Office Supplies': '📎', 'Software & Subscriptions': '💻', 'Training & Education': '📚', 'Marketing': '📣', 'Miscellaneous': '📦' };
  return map[cat] || '💼';
}
