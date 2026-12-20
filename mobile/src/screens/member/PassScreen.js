import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Badge from '../../components/Badge';
import { COLORS, FONT_DISPLAY, FONT_MONO } from '../../theme';

export default function PassScreen() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [msg, setMsg] = useState({ text: '', isError: false });

  const loadAttendance = useCallback(async () => {
    try {
      const res = await api.get('/attendance');
      setRecords(res.data.attendance || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header Row matching mockup */}
      <View style={styles.headerRow}>
        <Text style={styles.pageTitle}>GYM PASS</Text>
        <View style={styles.idPill}>
          <Text style={styles.idPillText}>ID #{user?.memberCode || 'SG-1001'}</Text>
        </View>
      </View>

      {/* QR Card matching mockup */}
      <View style={styles.qrCard}>
        <View style={styles.qrBox}>
          <QRCode value={user?.memberCode || 'SG-MEMBER'} size={175} color="#121214" backgroundColor="#F4F4F5" />
        </View>
        <Text style={styles.name}>{user?.name?.toUpperCase()}</Text>
        <View style={{ marginTop: 6, marginBottom: 14 }}>
          <Badge label="Active" />
        </View>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: openSession ? COLORS.accent : COLORS.primaryBright }]}
          onPress={handleToggle}
        >
          <Text style={styles.btnText}>{openSession ? 'CHECK OUT OF GYM' : 'CHECK IN TO GYM'}</Text>
        </TouchableOpacity>
        {msg.text ? (
          <Text style={[styles.msg, msg.isError && { color: COLORS.danger }]}>{msg.text}</Text>
        ) : null}
      </View>

      {/* Attendance Log matching mockup */}
      <Text style={styles.sectionTitle}>ATTENDANCE LOG</Text>
      <View style={styles.logCard}>
        {records.slice(0, 10).map((r) => (
          <View key={r._id} style={styles.row}>
            <Text style={styles.date}>
              {new Date(r.checkIn).toLocaleDateString()} ·{' '}
              {new Date(r.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
            <Badge label="VERIFIED" />
          </View>
        ))}
        {records.length === 0 ? <Text style={styles.empty}>No attendance records yet.</Text> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 18 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  pageTitle: { fontSize: 28, fontWeight: '800', fontFamily: FONT_DISPLAY, color: COLORS.ink, letterSpacing: 0.5 },
  idPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  idPillText: { fontSize: 11, fontFamily: FONT_MONO, fontWeight: '700', color: COLORS.ink },
  qrCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 18,
  },
  qrBox: {
    padding: 16,
    backgroundColor: '#F4F4F5',
    borderRadius: 10,
  },
  name: { fontSize: 20, fontWeight: '800', fontFamily: FONT_DISPLAY, color: COLORS.ink, marginTop: 14, letterSpacing: 0.5 },
  btn: { width: '100%', paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#121214', fontSize: 13, fontWeight: '800', fontFamily: FONT_MONO },
  msg: { fontSize: 12, color: '#4ADE80', marginTop: 8, fontWeight: '600' },
  sectionTitle: { fontSize: 13, fontWeight: '700', fontFamily: FONT_MONO, color: COLORS.muted, letterSpacing: 0.8, marginBottom: 8 },
  logCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  date: { fontSize: 12, fontFamily: FONT_MONO, color: COLORS.ink, fontWeight: '600' },
  empty: { fontSize: 12, color: COLORS.muted, paddingVertical: 14 },
});
