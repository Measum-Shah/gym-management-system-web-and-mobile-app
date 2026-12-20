import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { CheckSquare, Square } from 'lucide-react-native';
import api from '../../api/client';
import { COLORS, FONT_DISPLAY, FONT_MONO } from '../../theme';

export default function PlansScreen() {
  const [plans, setPlans] = useState({ latestDiet: null, latestWorkout: null });
  const [tab, setTab] = useState('diet'); // 'diet' | 'workout'
  const [completedMeals, setCompletedMeals] = useState([]);
  const [completedExercises, setCompletedExercises] = useState([]);
  const [adherencePct, setAdherencePct] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const todayKey = new Date().toISOString().slice(0, 10);

  const loadPlans = useCallback(async () => {
    try {
      const [planRes, adhRes] = await Promise.all([api.get('/ai/plans'), api.get('/adherence')]);
      setPlans(planRes.data);
      const todayLog = (adhRes.data.logs || []).find((l) => l.dateKey === todayKey);
      if (todayLog) {
        setCompletedMeals(todayLog.completedMeals || []);
        setCompletedExercises(todayLog.completedExercises || []);
        setAdherencePct(todayLog.adherencePercent || 0);
      }
    } catch {
      // ignore
    }
  }, [todayKey]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const syncAdherence = async (nextMeals, nextExercises) => {
    const totalMeals = plans.latestDiet?.details?.meals?.length || 0;
    const totalExercises = plans.latestWorkout?.details?.days?.[0]?.exercises?.length || 0;
    const res = await api.post('/adherence', {
      dateKey: todayKey,
      completedMeals: nextMeals,
      completedExercises: nextExercises,
      totalPlannedItems: Math.max(1, totalMeals + totalExercises),
    });
    setAdherencePct(res.data.adherence.adherencePercent);
  };

  const toggleMeal = async (slot) => {
    const next = completedMeals.includes(slot)
      ? completedMeals.filter((m) => m !== slot)
      : [...completedMeals, slot];
    setCompletedMeals(next);
    await syncAdherence(next, completedExercises);
  };

  const toggleExercise = async (ex) => {
    const exists = completedExercises.some((e) => e.name === ex.name);
    const next = exists
      ? completedExercises.filter((e) => e.name !== ex.name)
      : [...completedExercises, { name: ex.name, setsDone: ex.sets, repsDone: 10, weightUsedKg: 0 }];
    setCompletedExercises(next);
    await syncAdherence(completedMeals, next);
  };

  const regenerate = async () => {
    await api.post('/ai/recommend', {});
    await loadPlans();
  };

  const macros = plans.latestDiet?.macros;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await loadPlans();
            setRefreshing(false);
          }}
        />
      }
    >
      {/* Header Row matching mockup */}
      <View style={styles.headerRow}>
        <Text style={styles.pageTitle}>AI PLANS</Text>
        <TouchableOpacity style={styles.weekPill} onPress={regenerate}>
          <Text style={styles.weekPillText}>{adherencePct}% · REGEN</Text>
        </TouchableOpacity>
      </View>

      {/* Segmented DIET | WORKOUT Toggle matching mockup */}
      <View style={styles.segmentWrap}>
        <TouchableOpacity
          style={[styles.segmentBtn, tab === 'diet' && styles.segmentActive]}
          onPress={() => setTab('diet')}
        >
          <Text style={[styles.segmentText, tab === 'diet' && styles.segmentTextActive]}>DIET</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentBtn, tab === 'workout' && styles.segmentActive]}
          onPress={() => setTab('workout')}
        >
          <Text style={[styles.segmentText, tab === 'workout' && styles.segmentTextActive]}>WORKOUT</Text>
        </TouchableOpacity>
      </View>

      {/* 3 Macro Outline Pills matching mockup */}
      {macros ? (
        <View style={styles.macroRow}>
          <View style={[styles.macroPill, { borderColor: COLORS.primaryBright }]}>
            <Text style={[styles.macroText, { color: '#4ADE80' }]}>{macros.proteinGrams}G P</Text>
          </View>
          <View style={[styles.macroPill, { borderColor: COLORS.ink }]}>
            <Text style={[styles.macroText, { color: COLORS.ink }]}>{macros.carbsGrams}G C</Text>
          </View>
          <View style={[styles.macroPill, { borderColor: COLORS.accent }]}>
            <Text style={[styles.macroText, { color: '#FB923C' }]}>{macros.fatGrams}G F</Text>
          </View>
        </View>
      ) : null}

      {tab === 'diet' ? (
        <View style={{ gap: 10 }}>
          {(plans.latestDiet?.details?.meals || []).map((m) => {
            const done = completedMeals.includes(m.slot);
            return (
              <TouchableOpacity
                key={m.slot}
                style={[styles.mealCard, done && { borderColor: COLORS.primaryBright }]}
                onPress={() => toggleMeal(m.slot)}
              >
                <View style={styles.checkLeft}>
                  {done ? (
                    <CheckSquare size={20} color={COLORS.primaryBright} />
                  ) : (
                    <Square size={20} color={COLORS.muted} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.mealSlot}>{m.slot.toUpperCase()} · {m.calories} KCAL</Text>
                  <Text style={styles.mealName}>{m.name}</Text>
                  <Text style={styles.mealItems}>{(m.items || []).join(', ')}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {(plans.latestWorkout?.details?.days || []).map((dayObj) => (
            <View key={dayObj.day} style={styles.dayCard}>
              <Text style={styles.dayTitle}>
                {dayObj.day.toUpperCase()} · <Text style={{ color: COLORS.primaryBright }}>{dayObj.focus.toUpperCase()}</Text>
              </Text>
              {(dayObj.exercises || []).map((ex) => {
                const done = completedExercises.some((e) => e.name === ex.name);
                return (
                  <TouchableOpacity key={ex.name} style={styles.exRow} onPress={() => toggleExercise(ex)}>
                    <View style={styles.rowCenter}>
                      {done ? (
                        <CheckSquare size={16} color={COLORS.primaryBright} />
                      ) : (
                        <Square size={16} color={COLORS.muted} />
                      )}
                      <Text style={[styles.exName, done && styles.exDone]}>{ex.name}</Text>
                    </View>
                    <Text style={styles.exReps}>
                      {ex.sets} x {ex.reps}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 18 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  pageTitle: { fontSize: 28, fontWeight: '800', fontFamily: FONT_DISPLAY, color: COLORS.ink, letterSpacing: 0.5 },
  weekPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  weekPillText: { fontSize: 11, fontFamily: FONT_MONO, fontWeight: '700', color: COLORS.ink },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 999,
    padding: 3,
    marginBottom: 14,
  },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: 999, alignItems: 'center' },
  segmentActive: { backgroundColor: COLORS.primaryBright },
  segmentText: { fontSize: 12, fontFamily: FONT_MONO, fontWeight: '700', color: COLORS.muted },
  segmentTextActive: { color: '#121214' },
  macroRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  macroPill: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  macroText: { fontSize: 11, fontFamily: FONT_MONO, fontWeight: '700' },
  mealCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 14,
  },
  checkLeft: { justifyContent: 'center', alignItems: 'center' },
  mealSlot: { fontSize: 11, fontFamily: FONT_MONO, fontWeight: '700', color: COLORS.muted },
  mealName: { fontSize: 14, fontWeight: '700', color: COLORS.ink, marginTop: 2 },
  mealItems: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  dayCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 14,
  },
  dayTitle: { fontSize: 14, fontWeight: '800', fontFamily: FONT_DISPLAY, color: COLORS.ink, marginBottom: 8 },
  exRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  exName: { fontSize: 13, color: COLORS.ink, fontWeight: '500' },
  exDone: { textDecorationLine: 'line-through', color: COLORS.muted },
  exReps: { fontSize: 12, fontFamily: FONT_MONO, color: COLORS.muted },
});
