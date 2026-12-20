import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import api from '../../api/client';
import Card from '../../components/Card';
import { COLORS } from '../../theme';

export default function AdminScanScreen() {
  const [memberCode, setMemberCode] = useState('');
  const [records, setRecords] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const loadAttendance = async () => {
    try {
      const res = await api.get('/attendance');
      setRecords(res.data.attendance || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAttendance();
  }, []);

  const handleScan = async () => {
    setError('');
    setResult(null);
    try {
      const res = await api.post('/attendance/qr-scan', { memberCode });
      setResult(res.data);
      setMemberCode('');
      await loadAttendance();
    } catch (err) {
      setError(err.response?.data?.message || 'Scan failed');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card title="Gate Check-In / Out" subtitle="Enter member pass code (e.g. SG-1001)">
        <TextInput
          style={styles.input}
          autoCapitalize="characters"
          value={memberCode}
          onChangeText={setMemberCode}
          placeholder="SG-1001"
        />
        <TouchableOpacity style={styles.btn} onPress={handleScan}>
          <Text style={styles.btnText}>Verify & Toggle Check-In</Text>
        </TouchableOpacity>
        {result ? (
          <Text style={styles.ok}>
            {result.action === 'checkin' ? 'Checked In' : 'Checked Out'}: {result.member?.name}
          </Text>
        ) : null}
        {error ? <Text style={styles.err}>{error}</Text> : null}
      </Card>

      <Card title="Recent Check-Ins">
        {records.slice(0, 12).map((r) => (
          <View key={r._id} style={styles.row}>
            <View>
              <Text style={styles.name}>{r.userId?.name || '-'}</Text>
              <Text style={styles.sub}>{new Date(r.checkIn).toLocaleString()}</Text>
            </View>
            <Text style={styles.code}>{r.userId?.memberCode || '-'}</Text>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16 },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
    marginBottom: 10,
  },
  btn: { backgroundColor: COLORS.primary, paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  ok: { color: COLORS.primary, fontSize: 12, fontWeight: '600', marginTop: 10 },
  err: { color: COLORS.danger, fontSize: 12, fontWeight: '600', marginTop: 10 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  name: { fontSize: 13, fontWeight: '600', color: COLORS.ink },
  sub: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  code: { fontSize: 12, fontWeight: '600', color: COLORS.muted },
});
