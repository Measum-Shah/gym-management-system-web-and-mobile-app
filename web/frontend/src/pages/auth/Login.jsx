import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Dumbbell, ArrowRight, HeartPulse, QrCode, ShieldCheck, BarChart3 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const HIGHLIGHTS = [
  { icon: HeartPulse, title: 'BMI & AI PLANS', desc: 'Mifflin-St Jeor calories, macros & KNN plan matching.' },
  { icon: QrCode, title: 'QR PASS & CLASSES', desc: 'Instant gate check-in and package-gated classes.' },
  { icon: BarChart3, title: '7D / 15D ANALYTICS', desc: 'Peak hours, revenue trends & retention patterns.' },
  { icon: ShieldCheck, title: 'SHARED BACKEND', desc: 'Single Node + MongoDB API synced with Mobile.' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(`/${user.role}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="min-h-screen lg:h-screen bg-[#121214] flex items-center justify-center p-4 lg:p-6 overflow-y-auto lg:overflow-hidden">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left Grid: Software Information */}
        <div className="bg-[#1A1A1E] border-[1.5px] border-[#2E2E35] rounded-lg p-6 lg:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-md bg-[#22C55E] flex items-center justify-center shrink-0">
                <Dumbbell className="w-5 h-5 text-[#121214]" />
              </div>
              <span className="px-2.5 py-1 rounded bg-[#121214] border border-[#2E2E35] text-[10px] font-mono font-semibold uppercase tracking-widest text-[#A1A1AA]">
                MERN · REACT NATIVE · SCIKIT-LEARN
              </span>
            </div>

            <h1 className="text-4xl lg:text-5xl font-extrabold text-[#F4F4F5] font-display uppercase tracking-tight leading-none">
              SMARTGYM{' '}
              <span className="inline-block px-2.5 py-0.5 bg-[#22C55E] text-[#121214] rounded-md">
                AI
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-[#A1A1AA] mt-3 leading-relaxed">
              Centralized gym operations and BMI-driven fitness personalization. Manage memberships,
              verify fee payments, track daily adherence, and sync plans across Web and Mobile.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="p-3.5 rounded-md bg-[#121214] border border-[#2E2E35]">
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="w-3.5 h-3.5 text-[#22C55E]" />
                    <span className="text-[11px] font-mono font-bold text-[#F4F4F5] tracking-wide">
                      {item.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#A1A1AA] leading-snug">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Grid: Authentication Form */}
        <div className="bg-[#1A1A1E] border-[1.5px] border-[#2E2E35] rounded-lg p-6 lg:p-8 flex flex-col justify-center">
          <div className="mb-4 pb-3 border-b border-[#2E2E35]">
            <h2 className="text-2xl font-bold text-[#F4F4F5] font-display uppercase tracking-tight">
              SIGN IN
            </h2>
            <p className="text-[11px] font-mono text-[#A1A1AA] uppercase tracking-wider mt-0.5">
              ACCESS YOUR MEMBER, TRAINER OR ADMIN WORKSPACE
            </p>
          </div>

          {error && (
            <div className="mb-3 p-2.5 rounded-md bg-[#450A0A] border border-[#991B1B] text-xs font-medium text-[#F87171]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@smartgym.ai"
                className="w-full px-3 py-2 text-sm bg-[#121214] border-[1.5px] border-[#2E2E35] rounded-md text-[#F4F4F5] focus:border-[#22C55E]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3 py-2 text-sm bg-[#121214] border-[1.5px] border-[#2E2E35] rounded-md text-[#F4F4F5] focus:border-[#22C55E]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#22C55E] hover:bg-[#4ADE80] text-[#121214] text-sm font-bold rounded-md flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#2E2E35]">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[#A1A1AA] mb-2">
              Quick Demo Accounts
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('member@smartgym.ai', 'Member123!')}
                className="px-2 py-1.5 text-xs font-semibold bg-[#121214] hover:bg-[#222228] text-[#F4F4F5] rounded-md border border-[#2E2E35] hover:border-[#3F3F46] truncate"
              >
                Member
              </button>
              <button
                type="button"
                onClick={() => fillDemo('trainer@smartgym.ai', 'Trainer123!')}
                className="px-2 py-1.5 text-xs font-semibold bg-[#121214] hover:bg-[#222228] text-[#F4F4F5] rounded-md border border-[#2E2E35] hover:border-[#3F3F46] truncate"
              >
                Trainer
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@smartgym.ai', 'Admin123!')}
                className="px-2 py-1.5 text-xs font-semibold bg-[#121214] hover:bg-[#222228] text-[#F4F4F5] rounded-md border border-[#2E2E35] hover:border-[#3F3F46] truncate"
              >
                Admin
              </button>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-[#A1A1AA]">
            New member?{' '}
            <Link to="/register" className="text-[#4ADE80] font-semibold hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
