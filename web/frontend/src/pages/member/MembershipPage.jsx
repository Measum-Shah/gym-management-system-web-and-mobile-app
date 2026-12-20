import { useEffect, useState } from 'react';
import { Printer, Check, Upload, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Card from '../../components/Card';
import StatusBadge from '../../components/StatusBadge';

function formatCountdown(endDate) {
  if (!endDate) return null;
  const diff = new Date(endDate).getTime() - Date.now();
  if (diff <= 0) return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { expired: false, days, hours, minutes, seconds };
}

export default function MembershipPage() {
  const { user } = useAuth();
  const [packages, setPackages] = useState([]);
  const [membership, setMembership] = useState(null);
  const [payments, setPayments] = useState([]);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [payingPkg, setPayingPkg] = useState(null);
  const [payMethod, setPayMethod] = useState('bank_transfer');
  const [proofImage, setProofImage] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(null);

  const loadData = async () => {
    const uid = user.id || user._id;
    const [pkgRes, memRes, payRes] = await Promise.all([
      api.get('/packages'),
      api.get(`/memberships/${uid}`),
      api.get('/payments'),
    ]);
    setPackages(pkgRes.data.packages || []);
    setMembership(memRes.data.current);
    setPayments(payRes.data.payments || []);
  };

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  useEffect(() => {
    if (!membership?.endDate) {
      setCountdown(null);
      return;
    }
    const update = () => {
      const next = formatCountdown(membership.endDate);
      setCountdown(next);
      if (next?.expired && membership.status !== 'Expired') {
        loadData();
      }
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [membership?.endDate, membership?.status]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setProofImage(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!payingPkg) return;
    setError('');
    setMsg('');
    if (!proofImage) {
      setError('Please attach an image of your transaction receipt.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/payments', {
        packageId: payingPkg._id,
        amount: payingPkg.price,
        method: payMethod,
        proofImage,
        notes: payNotes || `Payment proof for ${payingPkg.name}`,
      });
      setMsg(
        `Payment submitted (${res.data.payment.receiptNumber}). Your membership will activate once Admin verifies the receipt.`
      );
      setPayingPkg(null);
      setProofImage('');
      setPayNotes('');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Payment submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const activeFeatures = membership?.packageId?.features || [];
  const includesTrainer = membership?.packageId?.includesTrainer;

  return (
    <div className="space-y-6">
      <Card
        title="MY MEMBERSHIP DETAILS"
        subtitle={membership?.packageId?.durationDays ? `Valid for ${membership.packageId.durationDays} days` : undefined}
        action={membership && <StatusBadge label={membership.status} />}
      >
        {membership ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <p className="text-[#A1A1AA] font-mono uppercase text-[10px]">Plan Type</p>
                <p className="text-sm font-bold text-[#F4F4F5] mt-0.5">{membership.planType}</p>
              </div>
              <div>
                <p className="text-[#A1A1AA] font-mono uppercase text-[10px]">Start Date</p>
                <p className="text-sm font-mono font-medium text-[#F4F4F5] mt-0.5 tabular-nums">
                  {membership.startDate ? new Date(membership.startDate).toLocaleDateString() : 'Pending Approval'}
                </p>
              </div>
              <div>
                <p className="text-[#A1A1AA] font-mono uppercase text-[10px]">Expiry Date</p>
                <p className="text-sm font-mono font-medium text-[#F4F4F5] mt-0.5 tabular-nums">
                  {membership.endDate ? new Date(membership.endDate).toLocaleDateString() : 'Pending Approval'}
                </p>
              </div>
              <div>
                <p className="text-[#A1A1AA] font-mono uppercase text-[10px]">Personal Trainer</p>
                <p className="text-sm font-semibold text-[#F4F4F5] mt-0.5">
                  {includesTrainer ? 'Included' : 'Not Included (Basic)'}
                </p>
              </div>
            </div>

            {countdown && (
              <div className="p-4 rounded-md bg-[#121214] border border-[#2E2E35] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#F4F4F5]">
                  <Clock className="w-4 h-4 text-[#4ADE80]" />
                  <span>{countdown.expired ? 'MEMBERSHIP VALIDITY COMPLETED' : 'TIME REMAINING'}</span>
                </div>
                {countdown.expired ? (
                  <span className="text-xs font-semibold text-[#F87171]">
                    Expired — Please renew your membership below.
                  </span>
                ) : (
                  <div className="flex items-center gap-2.5 tabular-nums">
                    {[
                      { label: 'Days', val: countdown.days },
                      { label: 'Hrs', val: countdown.hours },
                      { label: 'Min', val: countdown.minutes },
                      { label: 'Sec', val: countdown.seconds },
                    ].map((unit) => (
                      <div key={unit.label} className="px-2.5 py-1.5 bg-[#1A1A1E] border border-[#2E2E35] rounded text-center min-w-[50px]">
                        <span className="block text-sm font-mono font-bold text-[#4ADE80]">
                          {String(unit.val).padStart(2, '0')}
                        </span>
                        <span className="block text-[10px] font-mono uppercase text-[#A1A1AA]">{unit.label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeFeatures.length > 0 && (
              <div className="pt-3 border-t border-[#2E2E35]">
                <p className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-2">Included Features</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeFeatures.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-[#F4F4F5]">
                      <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#A1A1AA]">You do not have a membership yet. Select a package below to pay and activate.</p>
        )}
      </Card>

      {payingPkg && (
        <Card
          title={`SUBMIT PAYMENT PROOF: ${payingPkg.name} ($${payingPkg.price})`}
          subtitle="Attach a screenshot or photo of your transaction receipt for Admin verification"
          action={
            <button onClick={() => { setPayingPkg(null); setProofImage(''); setError(''); }} className="text-xs text-[#A1A1AA] hover:text-[#F4F4F5]">
              Cancel
            </button>
          }
          className="no-print"
        >
          <form onSubmit={handleSubmitPayment} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">Payment Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                >
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="online">Online Wallet / Transfer</option>
                  <option value="card">Debit / Credit Card</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">Transaction Reference (optional)</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="e.g. TXN-992811"
                  className="w-full px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">Attach Transaction Image (Required)</label>
              <label className="flex items-center justify-center gap-2 px-4 py-5 border border-dashed border-[#3F3F46] rounded-md bg-[#121214] cursor-pointer hover:border-[#22C55E]">
                <Upload className="w-4 h-4 text-[#A1A1AA]" />
                <span className="text-xs font-semibold text-[#F4F4F5]">
                  {proofImage ? 'Change Transaction Image' : 'Click to Upload Transaction Screenshot'}
                </span>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
              {proofImage && (
                <div className="mt-3">
                  <img src={proofImage} alt="Transaction preview" className="max-h-44 rounded-md border border-[#2E2E35]" />
                </div>
              )}
            </div>

            {error && <p className="text-xs font-medium text-[#F87171]">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Payment for Verification'}
            </button>
          </form>
        </Card>
      )}

      <div className="space-y-3 no-print">
        <h3 className="text-sm font-bold font-display text-[#F4F4F5]">AVAILABLE PACKAGES & RENEWAL</h3>
        {msg && (
          <div className="p-3 rounded-md bg-[#14532D] border border-[#166534] text-xs font-medium text-[#4ADE80]">
            {msg}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {packages.map((pkg) => (
            <Card
              key={pkg._id}
              title={pkg.name}
              subtitle={`${pkg.durationDays} days | ${pkg.includesTrainer ? 'Trainer Included' : 'No Trainer'}`}
            >
              <p className="text-2xl font-bold font-mono text-[#F4F4F5] tabular-nums mb-2">${pkg.price}</p>
              <p className="text-xs text-[#A1A1AA] mb-4">{pkg.description}</p>
              <ul className="space-y-1.5 mb-5">
                {(pkg.features || []).map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-xs text-[#F4F4F5]">
                    <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => { setPayingPkg(pkg); setError(''); setMsg(''); }}
                className="w-full py-2 px-4 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md"
              >
                Pay & Attach Receipt
              </button>
            </Card>
          ))}
        </div>
      </div>

      {selectedReceipt && (
        <Card
          title={`OFFICIAL RECEIPT: ${selectedReceipt.receiptNumber}`}
          action={
            <div className="flex items-center gap-2 no-print">
              <button
                onClick={() => window.print()}
                className="px-3 py-1.5 bg-[#F4F4F5] text-[#121214] text-xs font-bold rounded-md flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="px-3 py-1.5 border border-[#2E2E35] text-xs rounded-md text-[#A1A1AA]"
              >
                Close
              </button>
            </div>
          }
        >
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-[#A1A1AA]">Member:</span> <span className="font-semibold">{user?.name}</span></div>
            <div><span className="text-[#A1A1AA]">Date:</span> <span className="font-mono tabular-nums">{new Date(selectedReceipt.paidAt).toLocaleString()}</span></div>
            <div><span className="text-[#A1A1AA]">Plan:</span> <span>{selectedReceipt.membershipId?.planType || 'Membership'}</span></div>
            <div><span className="text-[#A1A1AA]">Method:</span> <span className="font-mono uppercase">{selectedReceipt.method}</span></div>
            <div><span className="text-[#A1A1AA]">Amount Paid:</span> <span className="font-mono font-bold text-[#4ADE80] tabular-nums">${selectedReceipt.amount}</span></div>
            <div><span className="text-[#A1A1AA]">Status:</span> <StatusBadge label={selectedReceipt.status} /></div>
          </div>
        </Card>
      )}

      <Card title="PAYMENT HISTORY & RECEIPTS" className="no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121214] border-b border-[#2E2E35] text-[#A1A1AA] font-mono uppercase">
              <tr>
                <th className="py-2.5 px-3 font-medium">Receipt #</th>
                <th className="py-2.5 px-3 font-medium">Plan</th>
                <th className="py-2.5 px-3 font-medium">Amount</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium">Paid At</th>
                <th className="py-2.5 px-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2E35]">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="py-2.5 px-3 font-mono">{p.receiptNumber}</td>
                  <td className="py-2.5 px-3">{p.membershipId?.planType || '-'}</td>
                  <td className="py-2.5 px-3 font-mono font-bold tabular-nums">${p.amount}</td>
                  <td className="py-2.5 px-3"><StatusBadge label={p.status} /></td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">{new Date(p.paidAt).toLocaleDateString()}</td>
                  <td className="py-2.5 px-3">
                    <button
                      onClick={() => setSelectedReceipt(p)}
                      className="text-[#4ADE80] font-semibold hover:underline"
                    >
                      View Receipt
                    </button>
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#A1A1AA]">No payments recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
