import { useEffect, useState } from 'react';
import api from '../../api/client';
import Card from '../../components/Card';

export default function TrainerClasses() {
  const [classes, setClasses] = useState([]);
  const [packages, setPackages] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    dayOfWeek: 'Monday',
    startTime: '18:00',
    endTime: '19:00',
    capacity: 15,
    allowedPackageIds: [],
  });

  const loadData = async () => {
    const [clsRes, pkgRes] = await Promise.all([api.get('/classes'), api.get('/packages')]);
    setClasses(clsRes.data.classes || []);
    setPackages(pkgRes.data.packages || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const togglePackage = (pkgId) => {
    setForm((prev) => {
      const exists = prev.allowedPackageIds.includes(pkgId);
      return {
        ...prev,
        allowedPackageIds: exists
          ? prev.allowedPackageIds.filter((id) => id !== pkgId)
          : [...prev.allowedPackageIds, pkgId],
      };
    });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/classes', form);
    setForm({
      title: '',
      description: '',
      dayOfWeek: 'Monday',
      startTime: '18:00',
      endTime: '19:00',
      capacity: 15,
      allowedPackageIds: [],
    });
    await loadData();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card title="ADD CLASS SESSION" subtitle="Assign which packages include this class">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Class Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Core & Conditioning"
              className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Day of Week</label>
            <select
              value={form.dayOfWeek}
              onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}
              className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
            >
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Start</label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">End</label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Capacity</label>
            <input
              type="number"
              min={1}
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">Included in Packages</label>
            <div className="space-y-1.5 p-2.5 border border-[#2E2E35] rounded-md bg-[#121214]">
              {packages.map((p) => (
                <label key={p._id} className="flex items-center gap-2 text-xs text-[#F4F4F5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allowedPackageIds.includes(p._id)}
                    onChange={() => togglePackage(p._id)}
                  />
                  <span>{p.name} (${p.price})</span>
                </label>
              ))}
              {form.allowedPackageIds.length === 0 && (
                <p className="text-[11px] text-[#71717A]">Leave unchecked to allow all active packages.</p>
              )}
            </div>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
            />
          </div>
          <button type="submit" className="w-full py-2 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md">
            Create Class
          </button>
        </form>
      </Card>

      <Card title="SCHEDULED GYM CLASSES" className="lg:col-span-2">
        <div className="divide-y divide-[#2E2E35]">
          {classes.map((c) => (
            <div key={c._id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-[#F4F4F5]">{c.title}</p>
                <p className="text-[#A1A1AA] font-mono mt-0.5">
                  {c.dayOfWeek} | {c.startTime} - {c.endTime} | Coach: {c.trainerId?.name || 'Staff'}
                </p>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {(c.allowedPackageIds || []).length > 0 ? (
                    c.allowedPackageIds.map((p) => (
                      <span key={p._id} className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-[#121214] border border-[#2E2E35] rounded text-[#F4F4F5]">
                        {p.name}
                      </span>
                    ))
                  ) : (
                    <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-[#14532D] text-[#4ADE80] border border-[#166534] rounded">
                      ALL ACTIVE PACKAGES
                    </span>
                  )}
                </div>
              </div>
              <span className="font-mono font-semibold text-[#F4F4F5] tabular-nums shrink-0">
                {c.enrolledMemberIds?.length || 0} / {c.capacity} enrolled
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
