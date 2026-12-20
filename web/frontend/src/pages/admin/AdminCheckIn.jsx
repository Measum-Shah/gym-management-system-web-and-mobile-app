import { useEffect, useState } from 'react';
import { ScanLine } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/Card';

export default function AdminCheckIn() {
  const [memberCode, setMemberCode] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState('');
  const [records, setRecords] = useState([]);

  const loadAttendance = async () => {
    const res = await api.get('/attendance');
    setRecords(res.data.attendance || []);
  };

  useEffect(() => {
    loadAttendance();
  }, []);

  const handleScan = async (e) => {
    e.preventDefault();
    setError('');
    setScanResult(null);
    try {
      const res = await api.post('/attendance/qr-scan', { memberCode });
      setScanResult(res.data);
      setMemberCode('');
      await loadAttendance();
    } catch (err) {
      setError(err.response?.data?.message || 'Scan failed');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card title="FRONT-DESK QR / CODE SCANNER" subtitle="Enter or scan member pass ID (e.g. SG-1001)">
        <form onSubmit={handleScan} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">
              Member Pass Code
            </label>
            <input
              type="text"
              required
              value={memberCode}
              onChange={(e) => setMemberCode(e.target.value)}
              placeholder="SG-1001"
              className="w-full px-3 py-2 text-sm font-mono uppercase border-[1.5px] border-[#2E2E35] rounded-md"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md flex items-center justify-center gap-2"
          >
            <ScanLine className="w-4 h-4" />
            <span>Verify & Toggle Check-In/Out</span>
          </button>

          {scanResult && (
            <div className="p-3 rounded-md bg-[#14532D] border border-[#166534] text-xs text-[#4ADE80]">
              <p className="font-bold">
                {scanResult.action === 'checkin' ? 'Checked In' : 'Checked Out'}: {scanResult.member.name}
              </p>
              <p className="font-mono mt-0.5">{scanResult.member.memberCode}</p>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-md bg-[#450A0A] border border-[#991B1B] text-xs font-medium text-[#F87171]">
              {error}
            </div>
          )}
        </form>
      </Card>

      <Card title="RECENT GYM CHECK-INS" className="lg:col-span-2">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121214] border-b border-[#2E2E35] text-[#A1A1AA] font-mono uppercase">
              <tr>
                <th className="py-2.5 px-3 font-medium">Member</th>
                <th className="py-2.5 px-3 font-medium">Code</th>
                <th className="py-2.5 px-3 font-medium">Check-In</th>
                <th className="py-2.5 px-3 font-medium">Check-Out</th>
                <th className="py-2.5 px-3 font-medium">Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2E35]">
              {records.map((r) => (
                <tr key={r._id}>
                  <td className="py-2.5 px-3 font-semibold text-[#F4F4F5]">{r.userId?.name || '-'}</td>
                  <td className="py-2.5 px-3 font-mono text-[#A1A1AA]">{r.userId?.memberCode || '-'}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">{new Date(r.checkIn).toLocaleString()}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">
                    {r.checkOut ? new Date(r.checkOut).toLocaleString() : 'In Gym'}
                  </td>
                  <td className="py-2.5 px-3 font-mono uppercase text-[11px] text-[#A1A1AA]">{r.method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
