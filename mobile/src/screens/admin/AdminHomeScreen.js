import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import { COLORS } from '../../theme';

export default function AdminHomeScreen() {
  const { user } = useAuth();
  const [reports, setReports] = useState(null);
  const [insights, setInsights] = useState({ churnPredictions: [] });
  const [refreshing, setRefreshing] = useState(false);
  const [msg, setMsg] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [repRes, insRes] = await Promise.all([api.get('/reports'), api.get('/ai/insights')]);
      setReports(repRes.data);
      setInsights(insRes.data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const sendAlerts = async () => {
    setMsg('');
    const res = await api.post('/notifications/run-alerts');
    setMsg(res.data.message);
  };

  const kpis = reports?.kpis || {};

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await loadAll();
            setRefreshing(false);
          }}
        />
      }
    >
      <Card>
        <Text style={styles.welcome}>Admin: {user?.name}</Text>
        <Text style={styles.sub}>Gym Operations & AI Insights</Text>
        <TouchableOpacity style={styles.alertBtn} onPress={sendAlerts}>
          <Text style={styles.alertBtnText}>Send Renewal Alerts</Text>
        </TouchableOpacity>
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}
      </Card>

      <View style={styles.row}>
        <Card title="Total Members" style={styles.half}>
          <Text style={styles.metric}>{kpis.totalMembers ?? '--'}</Text>
          <Text style={styles.sub}>{kpis.totalTrainers ?? 0} trainers</Text>
        </Card>
        <Card title="Active Plans" style={styles.half}>
          <Text style={[styles.metric, { color: COLORS.primary }]}>{kpis.activeMemberships ?? '--'}</Text>
          <Text style={styles.sub}>{kpis.expiringSoon ?? 0} expiring soon</Text>
        </Card>
      </View>

      <View style={styles.row}>
        <Card title="Total Revenue" style={styles.half}>
          <Text style={styles.metric}>${kpis.totalRevenue ?? 0}</Text>
          <Text style={styles.sub}>Verified fees</Text>
        </Card>
        <Card title="Today Check-Ins" style={styles.half}>
          <Text style={styles.metric}>{kpis.todayCheckins ?? 0}</Text>
          <Text style={styles.sub}>Live attendance</Text>
        </Card>
      </View>

      <Card title="7-Day & 15-Day Attendance Patterns">
        {(insights.churnPredictions || []).map((c) => (
          <View key={c.userId} style={styles.churnRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>
                {c.name} · {c.pattern || 'Regular'}
              </Text>
              <Text style={styles.sub}>
                7d: {c.checkinsLast7Days ?? 0} | 15d: {c.checkinsLast15Days ?? 0} —{' '}
                {c.reasons?.length ? c.reasons.join('; ') : 'Consistent attendance'}
              </Text>
            </View>
            <Badge label={c.riskLevel} />
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16 },
  welcome: { fontSize: 17, fontWeight: '700', color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  alertBtn: { backgroundColor: COLORS.ink, paddingVertical: 10, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  alertBtnText: { color: '#121214', fontSize: 13, fontWeight: '700' },
  msg: { fontSize: 12, color: COLORS.primary, marginTop: 8, fontWeight: '500' },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  metric: { fontSize: 22, fontWeight: '700', color: COLORS.ink },
  churnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  name: { fontSize: 13, fontWeight: '600', color: COLORS.ink },
});
