import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Card from '../../components/Card';

export default function AttendancePage() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [msg, setMsg] = useState({ text: '', isError: false });

  const loadAttendance = async () => {
    const res = await api.get('/attendance');
    setRecords(res.data.attendance || []);
  };

  useEffect(() => {
    loadAttendance();
  }, []);

  const openSession = records.find((r) => !r.checkOut);

  const handleToggle = async () => {
    setMsg({ text: '', isError: false });
    try {
      if (openSession) {
        await api.post('/attendance/checkout', {});
        setMsg({ text: 'Checked out successfully.', isError: false });
      } else {
        await api.post('/attendance/checkin', {});
        setMsg({ text: 'Checked in successfully.', isError: false });
      }
      await loadAttendance();
    } catch (err) {
      setMsg({ text: err.response?.data?.message || 'Action failed', isError: true });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card title="DIGITAL GYM PASS" subtitle="Show this QR code at the front desk scanner">
        <div className="flex flex-col items-center text-center space-y-4 py-2">
          <div className="p-4 bg-[#F4F4F5] border-2 border-[#2E2E35] rounded-lg">
            <QRCodeSVG value={user?.memberCode || 'SG-MEMBER'} size={160} fgColor="#121214" bgColor="#F4F4F5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#F4F4F5]">{user?.name}</p>
            <p className="text-xs font-mono text-[#A1A1AA] mt-0.5">{user?.memberCode || 'Pending Code'}</p>
          </div>
          <button
            onClick={handleToggle}
            className={`w-full py-2.5 px-4 rounded-md text-xs font-bold text-[#121214] ${
              openSession ? 'bg-[#EA580C] hover:bg-[#F97316]' : 'bg-[#16A34A] hover:bg-[#22C55E]'
            }`}
          >
            {openSession ? 'Check Out of Gym' : 'Check In to Gym'}
          </button>
          {msg.text && (
            <p className={`text-xs font-medium ${msg.isError ? 'text-[#F87171]' : 'text-[#4ADE80]'}`}>{msg.text}</p>
          )}
        </div>
      </Card>

      <Card title="ATTENDANCE HISTORY" subtitle="Recent gym visits and session durations" className="lg:col-span-2">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121214] border-b border-[#2E2E35] text-[#A1A1AA] font-mono uppercase">
              <tr>
                <th className="py-2.5 px-3 font-medium">Check-In</th>
                <th className="py-2.5 px-3 font-medium">Check-Out</th>
                <th className="py-2.5 px-3 font-medium">Duration</th>
                <th className="py-2.5 px-3 font-medium">Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2E35]">
              {records.map((r) => (
                <tr key={r._id}>
                  <td className="py-2.5 px-3 font-mono tabular-nums">{new Date(r.checkIn).toLocaleString()}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">
                    {r.checkOut ? new Date(r.checkOut).toLocaleString() : 'Active Session'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">{r.durationMinutes ? `${r.durationMinutes} min` : '-'}</td>
                  <td className="py-2.5 px-3 font-mono uppercase text-[11px] text-[#A1A1AA]">{r.method}</td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-[#A1A1AA]">No attendance records yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
