import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createWorker } from 'tesseract.js';
import { useAuth } from '../contexts/AuthContext';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD', 'SGD', 'AED', 'CHF', 'SEK', 'NOK', 'MXN', 'BRL', 'KRW'];

export default function NewExpense() {
  const { API, company } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    amount: '',
    currency: company?.currency_code || 'USD',
    category_id: '',
    description: '',
    expense_date: new Date().toISOString().split('T')[0],
    ocr_text: '',
  });
  const [categories, setCategories] = useState([]);
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [converting, setConverting] = useState(false);
  const [convertedAmount, setConvertedAmount] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    API.get('/expenses/categories').then(r => setCategories(r.data));
    if (company?.currency_code) setForm(p => ({ ...p, currency: company.currency_code }));
  }, []);

  // Auto-convert on currency/amount change
  useEffect(() => {
    if (form.amount && form.currency && company?.currency_code && form.currency !== company.currency_code) {
      setConverting(true);
      const t = setTimeout(() => {
        API.get(`/expenses/convert?amount=${form.amount}&from=${form.currency}&to=${company.currency_code}`)
          .then(r => setConvertedAmount(r.data.convertedAmount))
          .catch(() => setConvertedAmount(null))
          .finally(() => setConverting(false));
      }, 600);
      return () => clearTimeout(t);
    } else {
      setConvertedAmount(null);
    }
  }, [form.amount, form.currency]);

  const handleReceiptUpload = async (file) => {
    if (!file) return;
    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
    setOcrLoading(true);
    setOcrProgress(0);

    try {
      const worker = await createWorker('eng', 1, {
        logger: m => { if (m.status === 'recognizing text') setOcrProgress(Math.round(m.progress * 100)); }
      });
      const { data: { text } } = await worker.recognize(file);
      await worker.terminate();

      setForm(p => ({ ...p, ocr_text: text }));

      // Try to auto-extract amount from OCR
      const amountMatch = text.match(/(?:total|amount|sum|₹|\$|€|£|¥)[\s:]*([0-9]+(?:[.,][0-9]+)?)/i);
      if (amountMatch) {
        const extracted = amountMatch[1].replace(',', '.');
        setForm(p => ({ ...p, amount: extracted }));
      }

      // Try to extract date
      const dateMatch = text.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/);
      if (dateMatch) {
        const [, d, m, y] = dateMatch;
        const year = y.length === 2 ? '20' + y : y;
        const isoDate = `${year}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;
        if (!isNaN(Date.parse(isoDate))) setForm(p => ({ ...p, expense_date: isoDate }));
      }
    } catch (e) {
      console.error('OCR failed', e);
    } finally {
      setOcrLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true); setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (receiptFile) fd.append('receipt', receiptFile);
      await API.post('/expenses', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      navigate('/expenses');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit expense');
    } finally { setSubmitting(false); }
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-white text-sm flex items-center gap-1 mb-4">
          ← Back
        </button>
        <h1 className="text-2xl font-bold text-white">New Expense</h1>
        <p className="text-slate-400 text-sm mt-1">Submit a new reimbursement request</p>
      </div>

      {/* Receipt Upload */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-5 mb-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-3">📄 Scan Receipt (optional)</h3>
        <div
          onClick={() => fileRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
            receiptPreview ? 'border-blue-500/50 bg-blue-500/5' : 'border-white/10 hover:border-blue-500/40 hover:bg-white/5'
          }`}
        >
          <input ref={fileRef} type="file" accept="image/*" className="hidden"
            onChange={e => handleReceiptUpload(e.target.files[0])} />
          {ocrLoading ? (
            <div>
              <div className="text-2xl mb-2">🔍</div>
              <div className="text-sm text-blue-400 mb-2">Running OCR... {ocrProgress}%</div>
              <div className="w-full bg-white/10 rounded-full h-2">
                <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${ocrProgress}%` }} />
              </div>
            </div>
          ) : receiptPreview ? (
            <div>
              <img src={receiptPreview} alt="Receipt" className="max-h-48 mx-auto rounded-lg mb-2" />
              <div className="text-xs text-green-400">✅ Receipt scanned — form auto-filled below</div>
            </div>
          ) : (
            <div>
              <div className="text-3xl mb-2">📷</div>
              <div className="text-sm text-slate-400">Click to upload receipt image</div>
              <div className="text-xs text-slate-600 mt-1">OCR will auto-fill amount and date</div>
            </div>
          )}
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
        {error && (
          <div className="p-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-300 text-sm">{error}</div>
        )}

        {/* Amount + Currency */}
        <div>
          <label className="block text-slate-300 text-sm mb-1.5">Amount & Currency</label>
          <div className="flex gap-2">
            <input type="number" step="0.01" min="0.01" required value={form.amount}
              onChange={e => setForm(p => ({ ...p, amount: e.target.value }))}
              placeholder="0.00"
              className="flex-1 bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
            <select value={form.currency} onChange={e => setForm(p => ({ ...p, currency: e.target.value }))}
              className="w-28 bg-white/10 border border-white/15 rounded-xl px-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm">
              {CURRENCIES.map(c => <option key={c} value={c} className="bg-slate-800">{c}</option>)}
            </select>
          </div>
          {/* Conversion info */}
          {form.currency !== company?.currency_code && form.amount && (
            <div className="mt-2 text-xs">
              {converting ? (
                <span className="text-slate-500">Converting...</span>
              ) : convertedAmount ? (
                <span className="text-green-400">
                  ≈ {company?.currency_symbol}{convertedAmount.toFixed(2)} {company?.currency_code} (will be stored in base currency)
                </span>
              ) : null}
            </div>
          )}
        </div>

        {/* Category */}
        <div>
          <label className="block text-slate-300 text-sm mb-1.5">Category</label>
          <select required value={form.category_id} onChange={e => setForm(p => ({ ...p, category_id: e.target.value }))}
            className="w-full bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm">
            <option value="" className="bg-slate-800">Select a category...</option>
            {categories.map(c => <option key={c.id} value={c.id} className="bg-slate-800">{c.name}</option>)}
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block text-slate-300 text-sm mb-1.5">Description</label>
          <input type="text" required value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            placeholder="e.g. Client lunch at restaurant, flight to conference..."
            className="w-full bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
        </div>

        {/* Date */}
        <div>
          <label className="block text-slate-300 text-sm mb-1.5">Expense Date</label>
          <input type="date" required value={form.expense_date}
            onChange={e => setForm(p => ({ ...p, expense_date: e.target.value }))}
            className="w-full bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
        </div>

        {/* OCR preview */}
        {form.ocr_text && (
          <div>
            <label className="block text-slate-400 text-xs mb-1">📝 OCR Extracted Text (for reference)</label>
            <textarea value={form.ocr_text} onChange={e => setForm(p => ({ ...p, ocr_text: e.target.value }))}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-slate-500 text-xs h-24 resize-none focus:outline-none" />
          </div>
        )}

        <button type="submit" disabled={submitting}
          className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-blue-500/30">
          {submitting ? 'Submitting...' : '🚀 Submit for Approval'}
        </button>
      </form>
    </div>
  );
}
