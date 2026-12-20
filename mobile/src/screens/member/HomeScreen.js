import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Badge from '../../components/Badge';
import { COLORS, FONT_DISPLAY, FONT_MONO } from '../../theme';

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [state, setState] = useState({
    membership: null,
    profile: null,
    macros: null,
    plans: null,
    attendance: [],
    adherenceAvg: 0,
  });
  const [msg, setMsg] = useState({ text: '', isError: false });

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const uid = user.id || user._id;
      const [memRes, profRes, planRes, attRes, adhRes] = await Promise.all([
        api.get(`/memberships/${uid}`),
        api.get('/health-profile'),
        api.get('/ai/plans'),
        api.get('/attendance'),
        api.get('/adherence'),
      ]);
      setState({
        membership: memRes.data.current,
        profile: profRes.data.profile,
        macros: profRes.data.macros,
        plans: planRes.data,
        attendance: attRes.data.attendance || [],
        adherenceAvg: adhRes.data.averageAdherence || 0,
      });
    } catch {
      // ignore offline
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const openSession = state.attendance.find((a) => !a.checkOut);

  const handleQuickCheck = async () => {
    setMsg({ text: '', isError: false });
    try {
      if (openSession) {
        await api.post('/attendance/checkout', {});
        setMsg({ text: 'Checked out successfully.', isError: false });
      } else {
        await api.post('/attendance/checkin', {});
        setMsg({ text: 'Checked in successfully.', isError: false });
      }
      await loadData();
    } catch (err) {
      setMsg({ text: err.response?.data?.message || 'Action failed', isError: true });
    }
  };

  const firstWorkoutDay = state.plans?.latestWorkout?.details?.days?.[0];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Top Brand + Status Row matching mockup */}
      <View style={styles.topRow}>
        <Text style={styles.brand}>
          SMARTGYM <Text style={{ color: COLORS.primaryBright }}>AI</Text>
        </Text>
        <View style={styles.statusPill}>
          <Text style={styles.statusPillText}>{state.membership?.status || 'PENDING'}</Text>
        </View>
      </View>

      {/* Bold Condensed Hero Greeting */}
      <Text style={styles.welcome}>WELCOME,{'\n'}{user?.name?.toUpperCase()}</Text>
      {user?.assignedTrainerId?.name ? (
        <Text style={styles.trainerSub}>COACH: {user.assignedTrainerId.name.toUpperCase()}</Text>
      ) : null}

      {/* Full-width Emerald Quick Check-In Button */}
      <TouchableOpacity
        style={[
          styles.checkBtn,
          { backgroundColor: openSession ? COLORS.accent : COLORS.primaryBright },
        ]}
        onPress={handleQuickCheck}
      >
        <Text style={styles.checkBtnText}>{openSession ? 'CHECK OUT NOW' : 'QUICK CHECK-IN'}</Text>
      </TouchableOpacity>
      {msg.text ? (
        <Text style={[styles.msg, msg.isError && { color: COLORS.danger }]}>{msg.text}</Text>
      ) : null}

      {/* 2 Side-by-Side KPI Cards matching mockup */}
      <View style={styles.row}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>BMI</Text>
          <Text style={styles.kpiVal}>{state.profile ? state.profile.bmi : '--'}</Text>
          {state.profile ? (
            <View style={{ marginTop: 8 }}>
              <Badge label={state.profile.bmiCategory} />
            </View>
          ) : (
            <Text style={styles.kpiSub}>SET PROFILE</Text>
          )}
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>CALORIES</Text>
          <Text style={styles.kpiVal}>{state.profile ? state.profile.calorieTarget : '--'}</Text>
          <Text style={styles.kpiUnit}>kcal</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.max(20, state.adherenceAvg)}%` }]} />
          </View>
        </View>
      </View>

      {/* Today's Workout Card matching mockup */}
      <View style={styles.todayCard}>
        <Text style={styles.todayTitle}>
          TODAY: {firstWorkoutDay ? firstWorkoutDay.focus.toUpperCase() : 'AI WORKOUT PLAN'}
        </Text>
        <Text style={styles.todaySub}>
          {firstWorkoutDay
            ? `${firstWorkoutDay.exercises?.length || 0} EXERCISES · ${state.membership?.planType?.toUpperCase() || 'ACTIVE'}`
            : 'GENERATE YOUR PERSONALIZED ROUTINE'}
        </Text>
        <View style={styles.todayActions}>
          <TouchableOpacity style={styles.startBtn} onPress={() => navigation.navigate('Plans')}>
            <Text style={styles.startBtnText}>START</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.passBtn} onPress={() => navigation.navigate('Pass')}>
            <Text style={styles.passBtnText}>QR PASS</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 18 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  brand: { fontSize: 18, fontWeight: '800', fontFamily: FONT_DISPLAY, color: COLORS.ink, letterSpacing: 0.6 },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  statusPillText: { fontSize: 11, fontWeight: '700', fontFamily: FONT_MONO, color: '#4ADE80', textTransform: 'uppercase' },
  welcome: {
    fontSize: 34,
    fontWeight: '800',
    fontFamily: FONT_DISPLAY,
    color: COLORS.ink,
    lineHeight: 36,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  trainerSub: { fontSize: 11, fontFamily: FONT_MONO, color: COLORS.muted, marginBottom: 10 },
  checkBtn: {
    marginTop: 10,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  checkBtnText: { color: '#121214', fontSize: 15, fontWeight: '800', fontFamily: FONT_DISPLAY, letterSpacing: 0.8 },
  msg: { fontSize: 12, color: '#4ADE80', marginTop: 8, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12, marginTop: 14 },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 16,
  },
  kpiLabel: { fontSize: 11, fontFamily: FONT_MONO, color: COLORS.muted, letterSpacing: 0.8 },
  kpiVal: { fontSize: 32, fontWeight: '800', fontFamily: FONT_DISPLAY, color: COLORS.ink, marginTop: 4 },
  kpiUnit: { fontSize: 12, fontFamily: FONT_MONO, color: COLORS.muted },
  kpiSub: { fontSize: 11, fontFamily: FONT_MONO, color: COLORS.muted, marginTop: 8 },
  progressTrack: {
    height: 6,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 3,
    marginTop: 10,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: COLORS.primaryBright, borderRadius: 3 },
  todayCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 16,
    marginTop: 14,
  },
  todayTitle: { fontSize: 18, fontWeight: '800', fontFamily: FONT_DISPLAY, color: COLORS.ink, letterSpacing: 0.4 },
  todaySub: { fontSize: 11, fontFamily: FONT_MONO, color: COLORS.muted, marginTop: 4 },
  todayActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  startBtn: {
    backgroundColor: COLORS.primaryBright,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 6,
  },
  startBtnText: { color: '#121214', fontSize: 12, fontWeight: '800', fontFamily: FONT_MONO },
  passBtn: {
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  passBtnText: { color: COLORS.ink, fontSize: 12, fontWeight: '700', fontFamily: FONT_MONO },
});
