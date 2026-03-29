import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/shared/Layout';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import NewExpense from './pages/NewExpense';
import ExpensesList from './pages/ExpensesList';
import ExpenseDetail from './pages/ExpenseDetail';
import Approvals from './pages/Approvals';
import AdminUsers from './pages/AdminUsers';
import AdminStats from './pages/AdminStats';

function ProtectedApp() {
  const { user, loading, API } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (user && ['manager', 'finance', 'director', 'admin'].includes(user.role)) {
      API.get('/approvals/pending').then(r => setPendingCount(r.data.length)).catch(() => {});
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-2xl">💳</span>
          </div>
          <p className="text-slate-400 text-sm">Loading ReimburseIQ...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  return (
    <Layout pendingCount={pendingCount}>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/expenses/new" element={<NewExpense />} />
        <Route path="/expenses/:id" element={<ExpenseDetail />} />
        <Route path="/expenses" element={<ExpensesList />} />
        <Route path="/approvals" element={<Approvals />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/stats" element={<AdminStats />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/*" element={<ProtectedApp />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
