import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';

const STATUS_STYLES = {
  approved: 'bg-green-500/20 text-green-400 border-green-500/30',
  rejected: 'bg-red-500/20 text-red-400 border-red-500/30',
  pending: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  in_review: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
};

export default function ExpenseDetail() {
  const { id } = useParams();
  const { API, company, user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [comment, setComment] = useState('');

  const load = () => {
    API.get(`/expenses/${id}`).then(r => { setData(r.data); setLoading(false); });
  };

  useEffect(() => { load(); }, [id]);

  const handleVote = async (vote) => {
    setVoting(true);
    try {
      await API.post(`/approvals/${id}/vote`, { vote, comment });
      load();
      setComment('');
    } catch (err) {
      alert(err.response?.data?.error || 'Vote failed');
    } finally { setVoting(false); }
  };

  if (loading) return <div className="text-slate-400 text-center py-12">Loading...</div>;
  if (!data) return <div className="text-red-400 text-center py-12">Expense not found</div>;

  const { expense, approvalRequest, votes } = data;
  const myVote = votes?.find(v => v.approver_id === user.id);
  const canVote = ['manager', 'finance', 'director', 'admin'].includes(user.role) &&
    expense.status === 'in_review' && !myVote;

  const approveVotes = votes?.filter(v => v.vote === 'approve').length || 0;
  const rejectVotes = votes?.filter(v => v.vote === 'reject').length || 0;
  const totalVotes = votes?.length || 0;

  return (
    <div className="max-w-2xl">
      <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-white text-sm flex items-center gap-1 mb-6">
        ← Back
      </button>

      {/* Header */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-4">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-white">{expense.description}</h1>
            <p className="text-slate-400 text-sm mt-1">
              Submitted by <span className="text-white">{expense.submitter_name}</span> · {format(new Date(expense.created_at), 'MMM d, yyyy HH:mm')}
            </p>
          </div>
          <span className={`px-3 py-1.5 rounded-xl text-sm font-semibold border ${STATUS_STYLES[expense.status] || ''}`}>
            {expense.status === 'in_review' ? '🔍 In Review' :
             expense.status === 'approved' ? '✅ Approved' :
             expense.status === 'rejected' ? '❌ Rejected' : '⏳ Pending'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Detail label="Amount" value={`${company?.currency_symbol}${Number(expense.amount).toFixed(2)} ${expense.base_currency}`} highlight />
          {expense.original_currency !== expense.base_currency && (
            <Detail label="Original Amount" value={`${expense.original_currency} ${Number(expense.original_amount).toFixed(2)}`} />
          )}
          <Detail label="Category" value={expense.category_name} />
          <Detail label="Expense Date" value={format(new Date(expense.expense_date), 'MMMM d, yyyy')} />
        </div>

        {expense.receipt_path && (
          <div className="mt-4">
            <p className="text-xs text-slate-500 mb-2">Receipt</p>
            <img src={`http://localhost:5000/${expense.receipt_path}`} alt="Receipt"
              className="max-h-64 rounded-xl border border-white/10" />
          </div>
        )}

        {expense.receipt_ocr_text && (
          <details className="mt-4">
            <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-300">View OCR extracted text</summary>
            <pre className="mt-2 text-xs text-slate-600 bg-white/5 p-3 rounded-xl whitespace-pre-wrap max-h-32 overflow-auto">
              {expense.receipt_ocr_text}
            </pre>
          </details>
        )}
      </div>

      {/* Approval Flow */}
      {approvalRequest && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-4">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Approval Flow</h3>

          {/* Vote summary */}
          {totalVotes > 0 && (
            <div className="mb-4 p-3 bg-white/5 rounded-xl">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span>Vote Progress (60% threshold needed)</span>
                <span>{approveVotes}/{totalVotes} approve</span>
              </div>
              <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                <div className="h-full flex">
                  <div className="bg-green-500 transition-all" style={{ width: `${totalVotes ? (approveVotes/totalVotes)*100 : 0}%` }} />
                  <div className="bg-red-500 transition-all" style={{ width: `${totalVotes ? (rejectVotes/totalVotes)*100 : 0}%` }} />
                </div>
              </div>
              <div className="flex gap-4 mt-2 text-xs">
                <span className="text-green-400">✅ {approveVotes} approve</span>
                <span className="text-red-400">❌ {rejectVotes} reject</span>
                <span className="text-blue-400 ml-auto">Step {approvalRequest.current_step + 1} of 3</span>
              </div>
            </div>
          )}

          {/* Votes list */}
          {votes.length > 0 && (
            <div className="space-y-2 mb-4">
              {votes.map(v => (
                <div key={v.id} className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
                  <div className="flex items-center gap-3">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-sm ${v.vote === 'approve' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                      {v.vote === 'approve' ? '✅' : '❌'}
                    </span>
                    <div>
                      <div className="text-sm text-white">{v.approver_name}</div>
                      <div className="text-xs text-slate-500">{v.approver_role} · Step {v.step + 1} · {format(new Date(v.voted_at), 'MMM d, HH:mm')}</div>
                    </div>
                  </div>
                  {v.comment && <p className="text-xs text-slate-400 italic max-w-xs text-right">"{v.comment}"</p>}
                </div>
              ))}
            </div>
          )}

          {/* Voting UI */}
          {canVote && (
            <div className="border-t border-white/10 pt-4">
              <p className="text-sm text-slate-300 mb-3">Cast your vote</p>
              <textarea value={comment} onChange={e => setComment(e.target.value)}
                placeholder="Add a comment (optional)..."
                className="w-full bg-white/10 border border-white/15 rounded-xl px-3 py-2 text-white placeholder-white/30 text-sm resize-none h-20 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3" />
              <div className="flex gap-3">
                <button onClick={() => handleVote('approve')} disabled={voting}
                  className="flex-1 bg-green-500/20 hover:bg-green-500/30 border border-green-500/30 text-green-400 font-semibold py-2.5 rounded-xl transition-all text-sm disabled:opacity-50">
                  {voting ? '...' : '✅ Approve'}
                </button>
                <button onClick={() => handleVote('reject')} disabled={voting}
                  className="flex-1 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 font-semibold py-2.5 rounded-xl transition-all text-sm disabled:opacity-50">
                  {voting ? '...' : '❌ Reject'}
                </button>
              </div>
            </div>
          )}

          {myVote && (
            <div className="border-t border-white/10 pt-4">
              <p className="text-sm text-slate-400">
                You voted <span className={myVote.vote === 'approve' ? 'text-green-400' : 'text-red-400'}>
                  {myVote.vote}
                </span> on this expense.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Detail({ label, value, highlight }) {
  return (
    <div>
      <p className="text-xs text-slate-500 mb-0.5">{label}</p>
      <p className={`text-sm font-medium ${highlight ? 'text-blue-300 text-lg font-bold' : 'text-white'}`}>{value}</p>
    </div>
  );
}
