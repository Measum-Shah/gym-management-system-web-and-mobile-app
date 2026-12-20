import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  HeartPulse,
  ClipboardList,
  TrendingUp,
  CreditCard,
  QrCode,
  Calendar,
  Users,
  BarChart3,
  ScanLine,
  Package,
  Bell,
  LogOut,
  Menu,
  X,
  Dumbbell,
  MessageSquare,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

const NAV_BY_ROLE = {
  member: [
    { to: '/member', label: 'Overview', section: 'WORKSPACE', icon: LayoutDashboard, end: true },
    { to: '/member/health', label: 'Health & BMI', section: 'TRAINING', icon: HeartPulse },
    { to: '/member/plans', label: 'AI Diet & Workout', section: 'TRAINING', icon: ClipboardList },
    { to: '/member/progress', label: 'Progress & Forecast', section: 'TRAINING', icon: TrendingUp },
    { to: '/member/attendance', label: 'QR Pass & Check-In', section: 'OPERATIONS', icon: QrCode },
    { to: '/member/classes', label: 'Class Schedule', section: 'OPERATIONS', icon: Calendar },
    { to: '/member/membership', label: 'Membership & Fees', section: 'OPERATIONS', icon: CreditCard },
    { to: '/member/assistant', label: 'Fitness Assistant', section: 'OPERATIONS', icon: MessageSquare },
  ],
  trainer: [
    { to: '/trainer', label: 'Assigned Members', section: 'COACHING', icon: Users, end: true },
    { to: '/trainer/plans', label: 'Review AI Plans', section: 'COACHING', icon: ClipboardList },
    { to: '/trainer/classes', label: 'Class Schedule', section: 'OPERATIONS', icon: Calendar },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard & Insights', section: 'ANALYTICS', icon: BarChart3, end: true },
    { to: '/admin/members', label: 'Members & Trainers', section: 'OPERATIONS', icon: Users },
    { to: '/admin/checkin', label: 'QR Gate Check-In', section: 'OPERATIONS', icon: ScanLine },
    { to: '/admin/verify-payments', label: 'Payment Verification', section: 'FINANCE', icon: CreditCard },
    { to: '/admin/packages', label: 'Packages & Fees', section: 'FINANCE', icon: Package },
    { to: '/admin/classes', label: 'Class Schedule', section: 'OPERATIONS', icon: Calendar },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [notifications, setNotifications] = useState([]);

  const navItems = NAV_BY_ROLE[user?.role] || [];

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
    } catch {
      // ignore silently
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredCmds = navItems.filter((i) =>
    i.label.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  const sections = [...new Set(navItems.map((i) => i.section))];

  return (
    <div className="h-screen overflow-hidden flex bg-[#121214] text-[#F4F4F5]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Command Palette Modal (Ctrl+K) */}
      {cmdOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-50 flex items-start justify-center pt-24 p-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#1A1A1E] border-[1.5px] border-[#3F3F46] rounded-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#2E2E35] flex items-center gap-2.5">
              <Search className="w-4 h-4 text-[#A1A1AA]" />
              <input
                autoFocus
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to any page..."
                className="flex-1 bg-transparent text-sm text-[#F4F4F5] border-none focus:outline-none"
              />
              <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#222228] border border-[#2E2E35] rounded text-[#A1A1AA]">
                ESC
              </span>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-1">
              {filteredCmds.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    onClick={() => {
                      navigate(item.to);
                      setCmdOpen(false);
                      setCmdQuery('');
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium text-[#F4F4F5] hover:bg-[#222228] transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-[#22C55E]" />
                      <span>{item.label}</span>
                    </span>
                    <span className="text-[10px] font-mono text-[#71717A]">{item.section}</span>
                  </button>
                );
              })}
              {filteredCmds.length === 0 && (
                <p className="p-4 text-xs text-[#A1A1AA] text-center">No matching pages.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 h-full bg-[#121214] border-r-[1.5px] border-[#2E2E35] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b-[1.5px] border-[#2E2E35]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#16A34A] border border-[#22C55E] flex items-center justify-center">
              <Dumbbell className="w-4 h-4 text-[#121214]" />
            </div>
            <div>
              <span className="font-display font-bold text-sm tracking-tight block leading-none text-[#F4F4F5]">
                SMARTGYM AI
              </span>
              <span className="text-[10px] font-mono text-[#A1A1AA] uppercase tracking-widest">
                {user?.role}
              </span>
            </div>
          </div>
          <button className="lg:hidden text-[#A1A1AA]" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Everything Trigger */}
        <div className="p-3 border-b border-[#2E2E35]">
          <button
            onClick={() => setCmdOpen(true)}
            className="w-full px-3 py-2 rounded-md bg-[#1A1A1E] border-[1.5px] border-[#2E2E35] hover:border-[#3F3F46] flex items-center justify-between text-xs text-[#A1A1AA]"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5" />
              <span>Search everything</span>
            </span>
            <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#121214] border border-[#2E2E35] rounded text-[#F4F4F5]">
              Ctrl K
            </span>
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-4 overflow-y-auto thin-scrollbar">
          {sections.map((sec) => (
            <div key={sec}>
              <p className="px-2.5 mb-1.5 text-[10px] font-mono font-semibold uppercase tracking-widest text-[#71717A]">
                {sec}
              </p>
              <div className="space-y-1">
                {navItems
                  .filter((i) => i.section === sec)
                  .map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors border ${
                            isActive
                              ? 'bg-[#F4F4F5] text-[#121214] border-[#F4F4F5] font-semibold'
                              : 'text-[#A1A1AA] border-transparent hover:bg-[#1A1A1E] hover:text-[#F4F4F5] hover:border-[#2E2E35]'
                          }`
                        }
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                      </NavLink>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t-[1.5px] border-[#2E2E35]">
          <div className="px-3 py-2 mb-2 rounded-md bg-[#1A1A1E] border border-[#2E2E35]">
            <p className="text-xs font-semibold text-[#F4F4F5] truncate">{user?.name}</p>
            <p className="text-[11px] font-mono text-[#A1A1AA] truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-semibold bg-[#1A1A1E] border border-[#2E2E35] text-[#F87171] hover:border-[#991B1B] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="h-14 shrink-0 bg-[#121214] border-b-[1.5px] border-[#2E2E35] px-4 lg:px-6 flex items-center justify-between z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-[#2E2E35] bg-[#1A1A1E] text-[#F4F4F5]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xs font-mono font-semibold uppercase tracking-widest text-[#F4F4F5]">
                {user?.role} WORKSPACE
              </h1>
              <span className="hidden md:inline text-[#3F3F46]">|</span>
              <button
                onClick={() => setCmdOpen(true)}
                className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-[#A1A1AA] hover:text-[#F4F4F5]"
              >
                <span className="px-1.5 py-0.5 font-mono bg-[#1A1A1E] border border-[#2E2E35] rounded text-[#F4F4F5]">
                  Ctrl K
                </span>
                <span>quick jump</span>
              </button>
            </div>
          </div>

          <div className="relative flex items-center gap-2.5">
            {user?.memberCode && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded bg-[#1A1A1E] border border-[#2E2E35] text-[11px] font-mono font-semibold text-[#F4F4F5]">
                {user.memberCode}
              </span>
            )}
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#14532D] border border-[#166534] text-[11px] font-mono font-semibold text-[#4ADE80]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]" />
              SYNCED
            </span>
            <button
              onClick={() => setNotifOpen((v) => !v)}
              className="relative p-2 rounded-md bg-[#1A1A1E] border border-[#2E2E35] hover:border-[#3F3F46] text-[#F4F4F5]"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded bg-[#EA580C] text-[#121214] text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-[#1A1A1E] border-[1.5px] border-[#3F3F46] rounded-lg z-50">
                <div className="px-4 py-3 border-b border-[#2E2E35] flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#F4F4F5]">
                    Notifications
                  </span>
                  <button
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-[#A1A1AA] hover:text-[#F4F4F5]"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[#2E2E35]">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-xs text-[#A1A1AA]">No notifications yet.</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        onClick={() => !n.isRead && markRead(n._id)}
                        className={`p-3 text-xs cursor-pointer ${n.isRead ? 'bg-[#1A1A1E]' : 'bg-[#222228]'}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#F4F4F5]">{n.title}</span>
                          {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#EA580C]" />}
                        </div>
                        <p className="text-[#A1A1AA] mt-1">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto thin-scrollbar p-4 lg:p-6">
          <div className="max-w-7xl w-full mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
