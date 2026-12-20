import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Eye } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/Card';
import StatusBadge from '../../components/StatusBadge';

export default function AdminVerifyPayments() {
  const [payments, setPayments] = useState([]);
  const [previewImg, setPreviewImg] = useState('');
  const [msg, setMsg] = useState('');

  const loadPayments = async () => {
    const res = await api.get('/payments');
    setPayments(res.data.payments || []);
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const handleVerify = async (paymentId, action) => {
    setMsg('');
    const res = await api.patch(`/payments/${paymentId}/verify`, { action });
    setMsg(res.data.message);
    await loadPayments();
  };

  const pending = payments.filter((p) => p.status === 'pending_verification');
  const reviewed = payments.filter((p) => p.status !== 'pending_verification');

  return (
    <div className="space-y-6">
      {msg && (
        <div className="p-3 rounded-md bg-[#14532D] border border-[#166534] text-xs font-medium text-[#4ADE80]">
          {msg}
        </div>
      )}

      {previewImg && (
        <Card
          title="TRANSACTION PROOF IMAGE"
          action={
            <button onClick={() => setPreviewImg('')} className="text-xs text-[#A1A1AA] hover:text-[#F4F4F5]">
              Close Preview
            </button>
          }
        >
          <div className="flex justify-center">
            <img src={previewImg} alt="Transaction receipt" className="max-h-96 rounded-md border border-[#2E2E35]" />
          </div>
        </Card>
      )}

      <Card
        title={`PENDING PAYMENT VERIFICATIONS (${pending.length})`}
        subtitle="Inspect uploaded transaction screenshots and approve memberships"
      >
        {pending.length === 0 ? (
          <p className="text-xs text-[#A1A1AA] py-4">No payments awaiting verification.</p>
        ) : (
          <div className="space-y-4">
            {pending.map((p) => (
              <div
                key={p._id}
                className="p-4 rounded-md border border-[#2E2E35] bg-[#121214] flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#F4F4F5]">{p.userId?.name || 'Member'}</span>
                    <span className="font-mono text-[#A1A1AA]">({p.userId?.memberCode || p.receiptNumber})</span>
                    <StatusBadge label={p.status} />
                  </div>
                  <p className="text-[#A1A1AA]">
                    Package: <span className="font-semibold text-[#F4F4F5]">{p.membershipId?.planType || '-'}</span> | Amount:{' '}
                    <span className="font-mono font-bold text-[#4ADE80] tabular-nums">${p.amount}</span> | Method:{' '}
                    <span className="font-mono uppercase">{p.method}</span>
                  </p>
                  {p.notes && <p className="text-[#A1A1AA]">Notes: {p.notes}</p>}
                  <p className="text-[11px] font-mono text-[#71717A] tabular-nums">
                    Submitted: {new Date(p.paidAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {p.proofImage && (
                    <button
                      onClick={() => setPreviewImg(p.proofImage)}
                      className="px-3 py-2 bg-[#1A1A1E] border border-[#2E2E35] text-[#F4F4F5] text-xs font-semibold rounded-md flex items-center gap-1.5 hover:border-[#3F3F46]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Proof</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleVerify(p._id, 'approve')}
                    className="px-3.5 py-2 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verify & Approve</span>
                  </button>
                  <button
                    onClick={() => handleVerify(p._id, 'reject')}
                    className="px-3 py-2 bg-[#450A0A] border border-[#991B1B] text-[#F87171] text-xs font-semibold rounded-md flex items-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="REVIEWED PAYMENT HISTORY">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121214] border-b border-[#2E2E35] text-[#A1A1AA] font-mono uppercase">
              <tr>
                <th className="py-2.5 px-3 font-medium">Receipt</th>
                <th className="py-2.5 px-3 font-medium">Member</th>
                <th className="py-2.5 px-3 font-medium">Plan</th>
                <th className="py-2.5 px-3 font-medium">Amount</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium">Proof</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2E35]">
              {reviewed.map((p) => (
                <tr key={p._id}>
                  <td className="py-2.5 px-3 font-mono">{p.receiptNumber}</td>
                  <td className="py-2.5 px-3 font-semibold">{p.userId?.name || '-'}</td>
                  <td className="py-2.5 px-3">{p.membershipId?.planType || '-'}</td>
                  <td className="py-2.5 px-3 font-mono font-bold tabular-nums">${p.amount}</td>
                  <td className="py-2.5 px-3"><StatusBadge label={p.status} /></td>
                  <td className="py-2.5 px-3">
                    {p.proofImage ? (
                      <button onClick={() => setPreviewImg(p.proofImage)} className="text-[#4ADE80] hover:underline">
                        View Image
                      </button>
                    ) : (
                      <span className="text-[#71717A]">Front Desk</span>
                    )}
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
