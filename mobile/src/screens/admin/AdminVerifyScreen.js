import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, RefreshControl, StyleSheet } from 'react-native';
import api from '../../api/client';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import { COLORS } from '../../theme';

export default function AdminVerifyScreen() {
  const [payments, setPayments] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [msg, setMsg] = useState('');

  const loadPayments = useCallback(async () => {
    try {
      const res = await api.get('/payments');
      setPayments(res.data.payments || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleVerify = async (id, action) => {
    setMsg('');
    const res = await api.patch(`/payments/${id}/verify`, { action });
    setMsg(res.data.message);
    await loadPayments();
  };

  const pending = payments.filter((p) => p.status === 'pending_verification');

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await loadPayments();
            setRefreshing(false);
          }}
        />
      }
    >
      {msg ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>{msg}</Text>
        </View>
      ) : null}

      <Card title={`Pending Verifications (${pending.length})`} subtitle="Review transaction images and approve">
        {pending.length === 0 ? (
          <Text style={styles.empty}>No pending payments to verify.</Text>
        ) : (
          pending.map((p) => (
            <View key={p._id} style={styles.item}>
              <View style={styles.rowBetween}>
                <Text style={styles.name}>{p.userId?.name || 'Member'}</Text>
                <Text style={styles.amount}>${p.amount}</Text>
              </View>
              <Text style={styles.meta}>
                {p.membershipId?.planType || '-'} | {p.receiptNumber} | {p.method?.toUpperCase()}
              </Text>
              {p.proofImage ? (
                <Image source={{ uri: p.proofImage }} style={styles.proofImg} resizeMode="contain" />
              ) : null}
              <View style={styles.btnRow}>
                <TouchableOpacity style={styles.approveBtn} onPress={() => handleVerify(p._id, 'approve')}>
                  <Text style={styles.btnText}>Verify & Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => handleVerify(p._id, 'reject')}>
                  <Text style={styles.rejectText}>Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </Card>

      <Card title="Recent Payment Ledger">
        {payments.slice(0, 10).map((p) => (
          <View key={p._id} style={styles.ledgerRow}>
            <View>
              <Text style={styles.name}>{p.userId?.name || '-'}</Text>
              <Text style={styles.meta}>{p.receiptNumber} | ${p.amount}</Text>
            </View>
            <Badge label={p.status} />
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16 },
  notice: { backgroundColor: COLORS.primaryLight, padding: 12, borderRadius: 8, marginBottom: 12 },
  noticeText: { color: COLORS.primary, fontSize: 12, fontWeight: '600' },
  empty: { fontSize: 12, color: COLORS.muted },
  item: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 14, fontWeight: '600', color: COLORS.ink },
  amount: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  meta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  proofImg: {
    width: '100%',
    height: 180,
    borderRadius: 8,
    marginTop: 10,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  approveBtn: { flex: 1, backgroundColor: COLORS.primary, paddingVertical: 9, borderRadius: 6, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  rejectBtn: {
    paddingHorizontal: 16,
    backgroundColor: COLORS.dangerLight,
    paddingVertical: 9,
    borderRadius: 6,
    alignItems: 'center',
  },
  rejectText: { color: COLORS.danger, fontSize: 12, fontWeight: '600' },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
});
