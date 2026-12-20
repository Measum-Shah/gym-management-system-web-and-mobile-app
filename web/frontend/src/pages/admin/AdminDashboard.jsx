import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Users, DollarSign, UserCheck, AlertTriangle, BellRing } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/Card';
import StatusBadge from '../../components/StatusBadge';

export default function AdminDashboard() {
  const [reports, setReports] = useState(null);
  const [insights, setInsights] = useState({ churnPredictions: [], peakHours: [] });
  const [alertMsg, setAlertMsg] = useState('');

  const loadAll = async () => {
    const [repRes, insRes] = await Promise.all([api.get('/reports'), api.get('/ai/insights')]);
    setReports(repRes.data);
    setInsights(insRes.data);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRunAlerts = async () => {
    const res = await api.post('/notifications/run-alerts');
    setAlertMsg(res.data.message);
  };

  if (!reports) return <p className="text-sm font-mono text-[#A1A1AA]">Loading admin analytics...</p>;

  const { kpis } = reports;

  return (
    <div className="space-y-6">
      <div className="bg-[#1A1A1E] border-[1.5px] border-[#2E2E35] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-[#A1A1AA] mb-1">
            OPERATIONS & RETENTION INTELLIGENCE
          </p>
          <h2 className="text-xl font-bold font-display text-[#F4F4F5]">
            GYM ANALYTICS{' '}
            <span className="inline-block px-2 py-0.5 bg-[#22C55E] text-[#121214] rounded">LIVE</span>
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {alertMsg && <span className="text-xs font-medium text-[#4ADE80]">{alertMsg}</span>}
          <button
            onClick={handleRunAlerts}
            className="px-4 py-2 bg-[#F4F4F5] hover:bg-white text-[#121214] text-xs font-bold rounded-md flex items-center gap-1.5"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>Send Renewal Alerts</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#A1A1AA]">
            <span>Total Members</span>
            <Users className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold font-mono text-[#F4F4F5] mt-2 tabular-nums">{kpis.totalMembers}</p>
          <p className="text-xs font-mono text-[#A1A1AA] mt-1 tabular-nums">{kpis.totalTrainers} active trainers</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#A1A1AA]">
            <span>Active Plans</span>
            <UserCheck className="w-4 h-4 text-[#4ADE80]" />
          </div>
          <p className="text-2xl font-bold font-mono text-[#4ADE80] mt-2 tabular-nums">{kpis.activeMemberships}</p>
          <p className="text-xs font-mono text-[#A1A1AA] mt-1 tabular-nums">
            {kpis.expiringSoon} expiring | {kpis.expiredMemberships} expired
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#A1A1AA]">
            <span>Total Revenue</span>
            <DollarSign className="w-4 h-4 text-[#4ADE80]" />
          </div>
          <p className="text-2xl font-bold font-mono text-[#F4F4F5] mt-2 tabular-nums">${kpis.totalRevenue}</p>
          <p className="text-xs font-mono text-[#A1A1AA] mt-1">Verified fee payments</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#A1A1AA]">
            <span>Today Check-Ins</span>
            <AlertTriangle className="w-4 h-4 text-[#FB923C]" />
          </div>
          <p className="text-2xl font-bold font-mono text-[#F4F4F5] mt-2 tabular-nums">{kpis.todayCheckins}</p>
          <p className="text-xs font-mono text-[#A1A1AA] mt-1 tabular-nums">
            {insights.churnPredictions.filter((c) => c.riskLevel === 'High').length} high retention watch
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="MONTHLY REVENUE TREND" subtitle="Fee collections by month">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reports.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2E2E35" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                <YAxis tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={{ backgroundColor: '#1A1A1E', borderColor: '#3F3F46', color: '#F4F4F5' }} />
                <Bar dataKey="revenue" name="Revenue ($)" fill="#22C55E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="ATTENDANCE PEAK HOURS" subtitle="Check-ins by hour over the last 30 days">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insights.peakHours}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2E2E35" />
                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#A1A1AA' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={{ backgroundColor: '#1A1A1E', borderColor: '#3F3F46', color: '#F4F4F5' }} />
                <Bar dataKey="checkins" name="Check-ins" fill="#EA580C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card
        title="7-DAY & 15-DAY ATTENDANCE PATTERNS"
        subtitle="Evaluates recent 7-day and 15-day check-in consistency without alarming on single quiet days"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121214] border-b border-[#2E2E35] text-[#A1A1AA] font-mono uppercase">
              <tr>
                <th className="py-2.5 px-3 font-medium">Member</th>
                <th className="py-2.5 px-3 font-medium">Pattern</th>
                <th className="py-2.5 px-3 font-medium">Last 7 Days</th>
                <th className="py-2.5 px-3 font-medium">Last 15 Days</th>
                <th className="py-2.5 px-3 font-medium">Retention Level</th>
                <th className="py-2.5 px-3 font-medium">Observations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2E35]">
              {insights.churnPredictions.map((c) => (
                <tr key={c.userId}>
                  <td className="py-2.5 px-3 font-semibold text-[#F4F4F5]">{c.name}</td>
                  <td className="py-2.5 px-3 font-mono text-[#F4F4F5]">{c.pattern || 'Regular'}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">{c.checkinsLast7Days ?? 0} visits</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">{c.checkinsLast15Days ?? 0} visits</td>
                  <td className="py-2.5 px-3">
                    <StatusBadge label={c.riskLevel} />
                  </td>
                  <td className="py-2.5 px-3 text-[#A1A1AA]">
                    {c.reasons.length ? c.reasons.join('; ') : 'Consistent 7-day & 15-day attendance'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
