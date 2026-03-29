import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const ROLE_COLORS = {
  admin: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  manager: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  finance: 'bg-green-500/20 text-green-300 border-green-500/30',
  director: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  employee: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
};

function NavItem({ to, icon, label, badge }) {
  return (
    <NavLink to={to} className={({ isActive }) =>
      `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm font-medium ${
        isActive
          ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
          : 'text-slate-400 hover:text-white hover:bg-white/5'
      }`
    }>
      <span className="text-lg">{icon}</span>
      <span>{label}</span>
      {badge > 0 && (
        <span className="ml-auto bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
          {badge}
        </span>
      )}
    </NavLink>
  );
}

export default function Layout({ children, pendingCount = 0 }) {
  const { user, company, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = () => { logout(); navigate('/auth'); };

  const navItems = [
    { to: '/dashboard', icon: '📊', label: 'Dashboard', roles: ['admin', 'manager', 'finance', 'director', 'employee'] },
    { to: '/expenses/new', icon: '➕', label: 'New Expense', roles: ['employee', 'admin'] },
    { to: '/expenses', icon: '📋', label: 'My Expenses', roles: ['employee', 'admin', 'manager', 'finance', 'director'] },
    { to: '/approvals', icon: '✅', label: 'Approvals', badge: pendingCount, roles: ['manager', 'finance', 'director', 'admin'] },
    { to: '/admin/users', icon: '👥', label: 'Users', roles: ['admin'] },
    { to: '/admin/stats', icon: '📈', label: 'Analytics', roles: ['admin'] },
  ].filter(item => item.roles.includes(user?.role));

  return (
    <div className="flex h-screen bg-slate-950 text-white overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-16'} transition-all duration-300 bg-slate-900 border-r border-white/5 flex flex-col flex-shrink-0`}>
        {/* Logo */}
        <div className="p-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-500/30">
              <span className="text-lg">💳</span>
            </div>
            {sidebarOpen && (
              <div>
                <div className="font-bold text-sm text-white">ReimburseIQ</div>
                <div className="text-xs text-slate-500 truncate max-w-[140px]">{company?.name}</div>
              </div>
            )}
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(item => (
            <NavItem key={item.to} to={item.to} icon={item.icon} label={sidebarOpen ? item.label : ''} badge={item.badge} />
          ))}
        </nav>

        {/* User info */}
        <div className="p-3 border-t border-white/5">
          {sidebarOpen && (
            <div className="mb-3 px-3 py-2 bg-white/5 rounded-xl">
              <div className="text-sm font-medium text-white truncate">{user?.name}</div>
              <div className="text-xs text-slate-500 truncate">{user?.email}</div>
              <span className={`inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-xs border ${ROLE_COLORS[user?.role] || ''}`}>
                {user?.role}
              </span>
            </div>
          )}
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all text-sm">
            <span>🚪</span>{sidebarOpen && 'Logout'}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        <div className="p-6 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
