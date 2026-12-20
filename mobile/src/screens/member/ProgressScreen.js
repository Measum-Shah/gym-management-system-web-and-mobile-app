import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Card from '../../components/Card';
import { COLORS } from '../../theme';

export default function ProgressScreen() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [weightKg, setWeightKg] = useState('');
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState('');

  const loadProgress = useCallback(async () => {
    if (!user) return;
    try {
      const uid = user.id || user._id;
      const res = await api.get(`/ai/progress-forecast/${uid}`);
      setLogs(res.data.logs || []);
      setForecast(res.data.forecast);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const handleSave = async () => {
    if (!weightKg) return;
    setMsg('');
    await api.post('/progress', { weightKg: Number(weightKg), notes });
    setWeightKg('');
    setNotes('');
    setMsg('Weight logged.');
    await loadProgress();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card title="Log Body Weight">
        <Text style={styles.label}>Weight (kg)</Text>
        <TextInput
          style={styles.input}
          keyboardType="decimal-pad"
          value={weightKg}
          onChangeText={setWeightKg}
          placeholder="e.g. 77.2"
        />
        <Text style={styles.label}>Notes</Text>
        <TextInput
          style={styles.input}
          value={notes}
          onChangeText={setNotes}
          placeholder="Morning weigh-in"
        />
        <TouchableOpacity style={styles.btn} onPress={handleSave}>
          <Text style={styles.btnText}>Save Progress Entry</Text>
        </TouchableOpacity>
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}
      </Card>

      {forecast?.hasEnoughData ? (
        <Card
          title="AI 4-Week Weight Forecast"
          subtitle={`Estimated weekly change: ${forecast.weeklyRateKg > 0 ? '+' : ''}${forecast.weeklyRateKg} kg/week`}
        >
          <View style={styles.forecastRow}>
            {forecast.forecast.map((f) => (
              <View key={f.week} style={styles.forecastBox}>
                <Text style={styles.weekLabel}>Week +{f.week}</Text>
                <Text style={styles.weekVal}>{f.predictedWeightKg} kg</Text>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      <Card title="Progress History">
        {logs.slice().reverse().map((l) => (
          <View key={l._id} style={styles.logRow}>
            <View style={styles.logTop}>
              <Text style={styles.logWeight}>{l.weightKg} kg</Text>
              <Text style={styles.logDate}>{new Date(l.date).toLocaleDateString()}</Text>
            </View>
            {l.notes ? <Text style={styles.logNote}>{l.notes}</Text> : null}
            {l.trainerFeedback ? <Text style={styles.logFeedback}>Trainer: {l.trainerFeedback}</Text> : null}
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16 },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.ink, marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
    marginBottom: 12,
  },
  btn: { backgroundColor: COLORS.primary, paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  msg: { fontSize: 12, color: COLORS.primary, marginTop: 8 },
  forecastRow: { flexDirection: 'row', gap: 8 },
  forecastBox: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  weekLabel: { fontSize: 11, color: COLORS.muted },
  weekVal: { fontSize: 13, fontWeight: '700', color: COLORS.accent, marginTop: 3 },
  logRow: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  logTop: { flexDirection: 'row', justifyContent: 'space-between' },
  logWeight: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  logDate: { fontSize: 12, color: COLORS.muted },
  logNote: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  logFeedback: { fontSize: 12, color: COLORS.primary, marginTop: 3, fontWeight: '500' },
});
