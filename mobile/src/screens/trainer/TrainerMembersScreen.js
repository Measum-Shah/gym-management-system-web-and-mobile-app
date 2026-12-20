import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import { COLORS } from '../../theme';

export default function TrainerMembersScreen() {
  const { user, logout } = useAuth();
  const [members, setMembers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [adherence, setAdherence] = useState({ logs: [], averageAdherence: 0 });
  const [weightKg, setWeightKg] = useState('');
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/users').then((res) => setMembers(res.data.users || []));
  }, []);

  const selectMember = async (m) => {
    setSelected(m);
    setMsg('');
    try {
      const res = await api.get(`/adherence?userId=${m._id}`);
      setAdherence({
        logs: res.data.logs || [],
        averageAdherence: res.data.averageAdherence || 0,
      });
    } catch {
      setAdherence({ logs: [], averageAdherence: 0 });
    }
  };

  const recordWeight = async () => {
    if (!selected || !weightKg) return;
    await api.post('/progress', { userId: selected._id, weightKg: Number(weightKg), notes });
    setWeightKg('');
    setNotes('');
    setMsg(`Logged progress for ${selected.name}.`);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card title="Assigned Members" subtitle={`Coach: ${user?.name}`}>
        {members.map((m) => (
          <TouchableOpacity key={m._id} style={styles.memberRow} onPress={() => selectMember(m)}>
            <View>
              <Text style={styles.name}>{m.name}</Text>
              <Text style={styles.sub}>
                BMI: {m.healthProfile ? `${m.healthProfile.bmi} (${m.healthProfile.bmiCategory})` : 'N/A'}
              </Text>
            </View>
            <Badge label={m.membership?.status || 'Pending'} />
          </TouchableOpacity>
        ))}
      </Card>

      {selected ? (
        <>
        <Card
          title={`Health Profile: ${selected.name}`}
          right={selected.healthProfile ? <Badge label={selected.healthProfile.bmiCategory} /> : null}
        >
          {selected.healthProfile ? (
            <View style={{ gap: 4 }}>
              <Text style={styles.name}>
                BMI: {selected.healthProfile.bmi} ({selected.healthProfile.bmiCategory})
              </Text>
              <Text style={styles.sub}>
                Height / Weight: {selected.healthProfile.heightCm} cm / {selected.healthProfile.weightKg} kg
              </Text>
              <Text style={styles.sub}>
                Age / Gender: {selected.healthProfile.age} yrs / {selected.healthProfile.gender}
              </Text>
              <Text style={styles.sub}>
                Goal: {selected.healthProfile.goal?.replace('_', ' ')} | Activity: {selected.healthProfile.activityLevel?.replace('_', ' ')}
              </Text>
              <Text style={[styles.sub, { color: COLORS.primary, fontWeight: '600' }]}>
                Calorie Target: {selected.healthProfile.calorieTarget} kcal (BMR {selected.healthProfile.bmr} / TDEE {selected.healthProfile.tdee})
              </Text>
            </View>
          ) : (
            <Text style={styles.sub}>Member has not completed their health profile yet.</Text>
          )}
        </Card>

        <Card title={`Log Weight: ${selected.name}`}>
          <TextInput
            style={styles.input}
            keyboardType="decimal-pad"
            value={weightKg}
            onChangeText={setWeightKg}
            placeholder="Weight (kg)"
          />
          <TextInput
            style={styles.input}
            value={notes}
            onChangeText={setNotes}
            placeholder="Session notes"
          />
          <TouchableOpacity style={styles.btn} onPress={recordWeight}>
            <Text style={styles.btnText}>Save Member Weight</Text>
          </TouchableOpacity>
          {msg ? <Text style={styles.msg}>{msg}</Text> : null}
        </Card>

        <Card
          title={`Daily Meal & Workout Logs`}
          subtitle={`Average Adherence: ${adherence.averageAdherence}%`}
        >
          {adherence.logs.length === 0 ? (
            <Text style={styles.sub}>No daily logs recorded by {selected.name} yet.</Text>
          ) : (
            adherence.logs.slice(0, 7).map((log) => (
              <View key={log._id} style={styles.memberRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {log.dateKey} ({log.adherencePercent}%)
                  </Text>
                  <Text style={styles.sub}>
                    Meals: {log.completedMeals?.length ? log.completedMeals.join(', ') : 'None'}
                  </Text>
                  <Text style={styles.sub}>
                    Workouts: {log.completedExercises?.length ? log.completedExercises.map((e) => e.name).join(', ') : 'None'}
                  </Text>
                </View>
              </View>
            ))
          )}
        </Card>
        </>
      ) : null}

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16 },
  memberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  name: { fontSize: 14, fontWeight: '600', color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
    marginBottom: 10,
  },
  btn: { backgroundColor: COLORS.primary, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  msg: { fontSize: 12, color: COLORS.primary, marginTop: 8 },
  logoutBtn: {
    borderWidth: 1,
    borderColor: COLORS.danger,
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  logoutText: { color: COLORS.danger, fontSize: 13, fontWeight: '600' },
});
