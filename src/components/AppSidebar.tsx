import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FolderOpen, Star, Shield, User, ChevronLeft, Menu, Gavel, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const navItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Materi', path: '/materials', icon: FolderOpen },
  { label: 'Favorit', path: '/favorites', icon: Star },
  { label: 'Perhitungan Suara', path: '/vote', icon: Gavel },
];

export function AppSidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, isGuest, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      {/* Mobile overlay */}
      <button
        className="fixed top-4 left-4 z-50 lg:hidden rounded-lg bg-card p-2 shadow-md border border-border"
        onClick={() => setCollapsed(!collapsed)}
      >
        <Menu className="h-5 w-5 text-foreground" />
      </button>

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex flex-col bg-sidebar text-sidebar-foreground transition-all duration-300',
          collapsed ? 'w-0 lg:w-16 overflow-hidden' : 'w-64',
          'lg:relative'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <img src="/logo.svg" alt="Muscab Hub Logo" className="h-8 w-8 rounded-lg" />
              <div>
                <h1 className="text-sm font-bold text-sidebar-accent-foreground">Muscab</h1>
                <p className="text-xs text-sidebar-foreground/60">Digital Hub</p>
                <p className="text-[11px] text-sidebar-foreground/70 mt-1">
                  Role: <span className="font-semibold text-sidebar-accent-foreground">{isGuest ? 'Member' : isAdmin ? 'Admin' : 'Member'}</span>
                </p>
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md hover:bg-sidebar-accent transition-colors"
          >
            <ChevronLeft className={cn('h-4 w-4 transition-transform', collapsed && 'rotate-180')} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => {
            const active = pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => window.innerWidth < 1024 && setCollapsed(true)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                )}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User info and login/logout */}
        {!collapsed && (
          <div className="p-3 border-t border-sidebar-border">
            <div className="rounded-lg bg-sidebar-accent p-3">
              {isGuest ? (
                <>
                  <div className="flex items-center gap-2 mb-2">
                    <User className="h-4 w-4 text-sidebar-foreground" />
                    <span className="text-xs font-medium text-sidebar-accent-foreground">Guest (Member)</span>
                  </div>
                  <button
                    onClick={() => navigate('/login')}
                    className="w-full text-xs rounded-md bg-sidebar-primary/20 text-sidebar-primary py-1.5 hover:bg-sidebar-primary/30 transition-colors font-medium flex items-center justify-center gap-1"
                  >
                    <Shield className="h-3 w-3" />
                    Login Admin
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 mb-2">
                    {isAdmin ? (
                      <Shield className="h-4 w-4 text-sidebar-primary" />
                    ) : (
                      <User className="h-4 w-4 text-sidebar-foreground" />
                    )}
                    <span className="text-xs font-medium text-sidebar-accent-foreground">{user?.email}</span>
                  </div>
                  <button
                    onClick={signOut}
                    className="w-full text-xs rounded-md bg-sidebar-primary/20 text-sidebar-primary py-1.5 hover:bg-sidebar-primary/30 transition-colors font-medium flex items-center justify-center gap-1"
                  >
                    <LogOut className="h-3 w-3" />
                    Logout
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* Mobile backdrop */}
      {!collapsed && (
        <div
          className="fixed inset-0 z-30 bg-foreground/20 backdrop-blur-sm lg:hidden"
          onClick={() => setCollapsed(true)}
        />
      )}
    </>
  );
}
