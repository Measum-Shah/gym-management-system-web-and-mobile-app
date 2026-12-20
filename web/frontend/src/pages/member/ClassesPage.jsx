import { useEffect, useState } from 'react';
import { Calendar, Clock, Users, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Card from '../../components/Card';

export default function ClassesPage() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const uid = user?.id || user?._id;
      const [clsRes, memRes] = await Promise.all([
        api.get('/classes'),
        api.get(`/memberships/${uid}`),
      ]);
      setClasses(clsRes.data.classes || []);
      setMembership(memRes.data.current);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const toggleEnroll = async (id) => {
    setError('');
    try {
      await api.post(`/classes/${id}/enroll`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update enrollment');
    }
  };

  if (loading) return <p className="text-sm font-mono text-[#A1A1AA]">Loading class schedule...</p>;

  const uid = user?.id || user?._id;
  const activePkgId = membership?.packageId?._id || membership?.packageId || '';
  const hasActiveMem = membership && ['Active', 'Expiring Soon'].includes(membership.status);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-bold font-display text-[#F4F4F5]">WEEKLY GROUP CLASS SCHEDULE</h2>
        <p className="text-xs font-mono text-[#A1A1AA]">
          ACTIVE PACKAGE: {membership?.planType || 'NONE'}
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-[#450A0A] border border-[#991B1B] text-xs font-medium text-[#F87171]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {classes.map((cls) => {
          const enrolled = (cls.enrolledMemberIds || []).some((id) => id === uid);
          const full = (cls.enrolledMemberIds?.length || 0) >= cls.capacity;
          const allowedPkgs = cls.allowedPackageIds || [];
          const pkgEligible =
            hasActiveMem &&
            (allowedPkgs.length === 0 || allowedPkgs.some((p) => (p._id || p) === activePkgId));

          return (
            <Card key={cls._id} title={cls.title} subtitle={cls.trainerId ? `Coach: ${cls.trainerId.name}` : 'Staff Coach'}>
              <p className="text-xs text-[#A1A1AA] mb-3">{cls.description || 'Structured group training session.'}</p>

              <div className="flex flex-wrap gap-1.5 mb-3">
                {allowedPkgs.length > 0 ? (
                  allowedPkgs.map((p) => (
                    <span key={p._id || p} className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-[#121214] border border-[#2E2E35] rounded text-[#F4F4F5]">
                      {p.name || 'Package'}
                    </span>
                  ))
                ) : (
                  <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-[#14532D] text-[#4ADE80] border border-[#166534] rounded">
                    ALL ACTIVE PACKAGES
                  </span>
                )}
              </div>

              <div className="space-y-2 text-xs text-[#F4F4F5] mb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  <span>{cls.dayOfWeek}</span>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  <span>{cls.startTime} - {cls.endTime}</span>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  <Users className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  <span>{cls.enrolledMemberIds?.length || 0} / {cls.capacity} enrolled</span>
                </div>
              </div>

              <button
                onClick={() => toggleEnroll(cls._id)}
                disabled={!enrolled && (!pkgEligible || full)}
                className={`w-full py-2 px-3 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  enrolled
                    ? 'bg-[#222228] text-[#F4F4F5] border border-[#3F3F46] hover:bg-[#2E2E35]'
                    : !pkgEligible
                      ? 'bg-[#121214] text-[#71717A] border border-[#2E2E35] cursor-not-allowed'
                      : 'bg-[#16A34A] text-[#121214] hover:bg-[#22C55E] disabled:opacity-50'
                }`}
              >
                {!enrolled && !pkgEligible && <Lock className="w-3.5 h-3.5" />}
                <span>
                  {enrolled ? 'Leave Class' : !pkgEligible ? 'Requires Eligible Package' : full ? 'Class Full' : 'Enroll in Class'}
                </span>
              </button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
