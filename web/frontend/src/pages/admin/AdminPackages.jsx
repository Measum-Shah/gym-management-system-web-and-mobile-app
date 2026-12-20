import { useEffect, useState } from 'react';
import { Plus, X, Check } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/Card';
import StatusBadge from '../../components/StatusBadge';

export default function AdminPackages() {
  const [packages, setPackages] = useState([]);
  const [members, setMembers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [pkgForm, setPkgForm] = useState({
    name: '',
    durationDays: 30,
    price: 40,
    description: '',
    includesTrainer: false,
    features: ['Gym Floor Access', 'Digital QR Pass'],
  });
  const [featureInput, setFeatureInput] = useState('');
  const [payForm, setPayForm] = useState({ userId: '', packageId: '', method: 'cash' });
  const [msg, setMsg] = useState('');

  const loadAll = async () => {
    const [pkgRes, memRes, payRes] = await Promise.all([
      api.get('/packages'),
      api.get('/users?role=member'),
      api.get('/payments'),
    ]);
    setPackages(pkgRes.data.packages || []);
    setMembers(memRes.data.users || []);
    setPayments(payRes.data.payments || []);
    if (memRes.data.users?.length && !payForm.userId) {
      setPayForm((f) => ({ ...f, userId: memRes.data.users[0]._id }));
    }
    if (pkgRes.data.packages?.length && !payForm.packageId) {
      setPayForm((f) => ({ ...f, packageId: pkgRes.data.packages[0]._id }));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const addFeature = () => {
    const val = featureInput.trim();
    if (!val) return;
    setPkgForm((prev) => ({ ...prev, features: [...prev.features, val] }));
    setFeatureInput('');
  };

  const removeFeature = (idx) => {
    setPkgForm((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== idx),
    }));
  };

  const handleCreatePkg = async (e) => {
    e.preventDefault();
    await api.post('/packages', pkgForm);
    setPkgForm({
      name: '',
      durationDays: 30,
      price: 40,
      description: '',
      includesTrainer: false,
      features: ['Gym Floor Access', 'Digital QR Pass'],
    });
    setMsg('Membership package created.');
    await loadAll();
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setMsg('');
    const pkg = packages.find((p) => p._id === payForm.packageId);
    await api.post('/payments', {
      userId: payForm.userId,
      packageId: payForm.packageId,
      amount: pkg?.price || 0,
      method: payForm.method,
    });
    setMsg('Front-desk payment recorded and membership activated.');
    await loadAll();
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div className="p-3 rounded-md bg-[#14532D] border border-[#166534] text-xs font-medium text-[#4ADE80]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="CREATE MEMBERSHIP PACKAGE" subtitle="Configure pricing, features, and trainer access">
          <form onSubmit={handleCreatePkg} className="space-y-3">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Package Name</label>
              <input
                type="text"
                required
                value={pkgForm.name}
                onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                placeholder="e.g. Student Monthly"
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Duration (days)</label>
                <input
                  type="number"
                  required
                  value={pkgForm.durationDays}
                  onChange={(e) => setPkgForm({ ...pkgForm, durationDays: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Price ($)</label>
                <input
                  type="number"
                  required
                  value={pkgForm.price}
                  onChange={(e) => setPkgForm({ ...pkgForm, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Description</label>
              <input
                type="text"
                value={pkgForm.description}
                onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-md bg-[#121214] border border-[#2E2E35]">
              <div>
                <p className="text-xs font-semibold text-[#F4F4F5]">Personal Trainer Included</p>
                <p className="text-[11px] text-[#A1A1AA]">
                  {pkgForm.includesTrainer ? 'ON: Members can be assigned a trainer' : 'OFF: Self-guided (no trainer assigned)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPkgForm((p) => ({ ...p, includesTrainer: !p.includesTrainer }))}
                className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold transition-colors ${
                  pkgForm.includesTrainer ? 'bg-[#16A34A] text-[#121214]' : 'bg-[#27272A] text-[#A1A1AA]'
                }`}
              >
                {pkgForm.includesTrainer ? 'ON' : 'OFF'}
              </button>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Package Features</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={featureInput}
                  onChange={(e) => setFeatureInput(e.target.value)}
                  placeholder="Add a feature (e.g. Sauna Access)"
                  className="flex-1 px-3 py-1.5 text-xs border-[1.5px] border-[#2E2E35] rounded-md"
                />
                <button
                  type="button"
                  onClick={addFeature}
                  className="px-3 py-1.5 bg-[#F4F4F5] text-[#121214] text-xs font-bold rounded-md flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pkgForm.features.map((f, i) => (
                  <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#121214] border border-[#2E2E35] rounded text-xs">
                    {f}
                    <button type="button" onClick={() => removeFeature(i)} className="text-[#A1A1AA] hover:text-[#F87171]">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <button type="submit" className="px-4 py-2 bg-[#F4F4F5] text-[#121214] text-xs font-bold rounded-md">
              Create Package
            </button>
          </form>
        </Card>

        <Card title="RECORD FRONT-DESK FEE PAYMENT" subtitle="Cash / front-desk payments activate immediately">
          <form onSubmit={handleRecordPayment} className="space-y-3">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Member</label>
              <select
                value={payForm.userId}
                onChange={(e) => setPayForm({ ...payForm, userId: e.target.value })}
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              >
                {members.map((m) => (
                  <option key={m._id} value={m._id}>{m.name} ({m.memberCode})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Package</label>
              <select
                value={payForm.packageId}
                onChange={(e) => setPayForm({ ...payForm, packageId: e.target.value })}
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              >
                {packages.map((p) => (
                  <option key={p._id} value={p._id}>{p.name} - ${p.price}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">Payment Method</label>
              <select
                value={payForm.method}
                onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
                className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
            <button type="submit" className="px-4 py-2 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md">
              Record Payment & Activate
            </button>
          </form>
        </Card>
      </div>

      <Card title="ACTIVE MEMBERSHIP PACKAGES">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {packages.map((p) => (
            <div key={p._id} className="p-4 rounded-md border border-[#2E2E35] bg-[#121214] text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#F4F4F5]">{p.name}</span>
                <span className="font-mono font-bold text-[#4ADE80] tabular-nums">${p.price}</span>
              </div>
              <p className="font-mono text-[#A1A1AA]">
                {p.durationDays} days | Trainer: <span className="font-bold text-[#F4F4F5]">{p.includesTrainer ? 'ON' : 'OFF'}</span>
              </p>
              <ul className="space-y-1 pt-1">
                {(p.features || []).map((f, idx) => (
                  <li key={idx} className="flex items-center gap-1.5 text-[#F4F4F5]">
                    <Check className="w-3 h-3 text-[#4ADE80]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card title="FEE PAYMENT LEDGER">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121214] border-b border-[#2E2E35] text-[#A1A1AA] font-mono uppercase">
              <tr>
                <th className="py-2.5 px-3 font-medium">Receipt</th>
                <th className="py-2.5 px-3 font-medium">Member</th>
                <th className="py-2.5 px-3 font-medium">Plan</th>
                <th className="py-2.5 px-3 font-medium">Amount</th>
                <th className="py-2.5 px-3 font-medium">Method</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2E35]">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="py-2.5 px-3 font-mono">{p.receiptNumber}</td>
                  <td className="py-2.5 px-3 font-semibold">{p.userId?.name || '-'}</td>
                  <td className="py-2.5 px-3">{p.membershipId?.planType || '-'}</td>
                  <td className="py-2.5 px-3 font-mono font-bold tabular-nums">${p.amount}</td>
                  <td className="py-2.5 px-3 font-mono uppercase text-[11px]">{p.method}</td>
                  <td className="py-2.5 px-3"><StatusBadge label={p.status} /></td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">{new Date(p.paidAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
