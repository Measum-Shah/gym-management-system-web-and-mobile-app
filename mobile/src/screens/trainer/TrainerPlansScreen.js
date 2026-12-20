import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import api from '../../api/client';
import Card from '../../components/Card';
import { COLORS } from '../../theme';

export default function TrainerPlansScreen() {
  const [members, setMembers] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [dietPlan, setDietPlan] = useState(null);
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/users').then((res) => {
      const list = res.data.users || [];
      setMembers(list);
      if (list.length > 0) setSelectedId(list[0]._id);
    });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    api.get(`/ai/plans?userId=${selectedId}`).then((res) => {
      setDietPlan(res.data.latestDiet);
      setNotes(res.data.latestDiet?.trainerNotes || '');
    });
  }, [selectedId]);

  const saveOverride = async () => {
    if (!dietPlan) return;
    await api.put(`/ai/plans/${dietPlan._id}`, { trainerNotes: notes });
    setMsg('Coaching notes saved & member notified.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card title="Select Assigned Member">
        <View style={styles.chipRow}>
          {members.map((m) => (
            <TouchableOpacity
              key={m._id}
              style={[styles.chip, selectedId === m._id && styles.chipActive]}
              onPress={() => { setSelectedId(m._id); setMsg(''); }}
            >
              <Text style={[styles.chipText, selectedId === m._id && { color: '#FFFFFF' }]}>{m.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      <Card title={dietPlan ? dietPlan.title : 'Member AI Plan'}>
        {dietPlan ? (
          <>
            <Text style={styles.sub}>Target: {dietPlan.calorieTarget} kcal/day</Text>
            <Text style={styles.label}>Trainer Coaching Notes</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              multiline
              value={notes}
              onChangeText={setNotes}
              placeholder="Enter plan adjustment notes..."
            />
            <TouchableOpacity style={styles.btn} onPress={saveOverride}>
              <Text style={styles.btnText}>Approve & Save Notes</Text>
            </TouchableOpacity>
            {msg ? <Text style={styles.msg}>{msg}</Text> : null}
          </>
        ) : (
          <Text style={styles.sub}>No AI plan generated for this member yet.</Text>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.muted, marginBottom: 10 },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.ink, marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
    marginBottom: 12,
  },
  btn: { backgroundColor: COLORS.primary, paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  msg: { fontSize: 12, color: COLORS.primary, marginTop: 8 },
});
