import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';

const STEP_LABELS = ['Manager Review', 'Finance Review', 'Director Approval'];

export default function Approvals() {
  const { API, company, user } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState({});

  const load = () => {
    API.get('/approvals/pending').then(r => { setPending(r.data); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const quickVote = async (expenseId, vote) => {
    setVoting(p => ({ ...p, [expenseId]: true }));
    try {
      await API.post(`/approvals/${expenseId}/vote`, { vote });
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Vote failed');
    } finally {
      setVoting(p => ({ ...p, [expenseId]: false }));
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Pending Approvals</h1>
        <p className="text-slate-400 text-sm mt-1">
          {pending.length} expense{pending.length !== 1 ? 's' : ''} awaiting your review · 60% approval threshold
        </p>
      </div>

      {/* 60% rule explainer */}
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 mb-6">
        <div className="flex items-start gap-3">
          <span className="text-xl">⚖️</span>
          <div>
            <p className="text-sm font-semibold text-blue-300">The 60% Rule</p>
            <p className="text-xs text-blue-400/70 mt-1">
              An expense advances to the next stage when ≥60% of votes at the current step are "Approve".
              It is rejected outright if &gt;40% vote "Reject". The flow: <strong className="text-blue-300">Manager → Finance → Director</strong>.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-slate-400 text-center py-12">Loading...</div>
      ) : pending.length === 0 ? (
        <div className="text-center py-16 bg-white/5 border border-white/10 rounded-2xl">
          <div className="text-4xl mb-3">🎉</div>
          <p className="text-slate-300 font-medium">All caught up!</p>
          <p className="text-slate-500 text-sm mt-1">No pending approvals at your level.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map(exp => {
            const approveCount = exp.stepVotes?.find(v => v.vote === 'approve')?.count || 0;
            const rejectCount = exp.stepVotes?.find(v => v.vote === 'reject')?.count || 0;
            const totalVotes = approveCount + rejectCount;

            return (
              <div key={exp.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500/30 to-purple-500/20 rounded-xl flex items-center justify-center text-lg flex-shrink-0 mt-0.5">
                      💼
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{exp.description}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {exp.submitter_name} · {exp.category_name} · {format(new Date(exp.expense_date), 'MMM d, yyyy')}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 text-xs rounded-lg border border-blue-500/20">
                          Step {(exp.current_step || 0) + 1}: {STEP_LABELS[exp.current_step] || 'Review'}
                        </span>
                        {totalVotes > 0 && (
                          <span className="text-xs text-slate-500">{approveCount}✅ {rejectCount}❌ so far</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-4">
                    <div className="text-lg font-bold text-white">{company?.currency_symbol}{Number(exp.amount).toFixed(2)}</div>
                    <div className="text-xs text-slate-500">{exp.base_currency}</div>
                  </div>
                </div>

                {/* Progress bar */}
                {totalVotes > 0 && (
                  <div className="mb-3">
                    <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                      <div className="h-full flex">
                        <div className="bg-green-500 transition-all" style={{ width: `${(approveCount / totalVotes) * 100}%` }} />
                        <div className="bg-red-500 transition-all" style={{ width: `${(rejectCount / totalVotes) * 100}%` }} />
                      </div>
                    </div>
                    <div className="flex justify-between text-xs text-slate-600 mt-1">
                      <span>{Math.round((approveCount / totalVotes) * 100)}% approved</span>
                      <span>60% needed to advance</span>
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                {exp.myVote ? (
                  <div className="text-xs text-slate-400 bg-white/5 rounded-xl px-3 py-2">
                    You voted <span className={exp.myVote.vote === 'approve' ? 'text-green-400' : 'text-red-400'}>
                      {exp.myVote.vote}
                    </span>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button onClick={() => quickVote(exp.id, 'approve')} disabled={voting[exp.id]}
                      className="flex-1 bg-green-500/20 hover:bg-green-500/30 border border-green-500/30 text-green-400 text-sm font-medium py-2 rounded-xl transition-all disabled:opacity-50">
                      ✅ Approve
                    </button>
                    <button onClick={() => quickVote(exp.id, 'reject')} disabled={voting[exp.id]}
                      className="flex-1 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 text-sm font-medium py-2 rounded-xl transition-all disabled:opacity-50">
                      ❌ Reject
                    </button>
                    <button onClick={() => navigate(`/expenses/${exp.id}`)}
                      className="px-4 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white text-sm rounded-xl transition-all border border-white/10">
                      View
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
