import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import { COLORS } from '../../theme';

function getRemainingText(endDate) {
  if (!endDate) return null;
  const diff = new Date(endDate).getTime() - Date.now();
  if (diff <= 0) return 'Expired — Please renew';
  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const m = Math.floor((diff / (1000 * 60)) % 60);
  const s = Math.floor((diff / 1000) % 60);
  return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s remaining`;
}

export default function MoreScreen() {
  const { user, logout } = useAuth();
  const [packages, setPackages] = useState([]);
  const [membership, setMembership] = useState(null);
  const [classes, setClasses] = useState([]);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [health, setHealth] = useState({ age: '26', heightCm: '175', weightKg: '78', goal: 'fat_loss' });
  const [selectedPkg, setSelectedPkg] = useState(null);
  const [proofImage, setProofImage] = useState('');
  const [remaining, setRemaining] = useState(null);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const uid = user?.id || user?._id;

  const loadData = async () => {
    try {
      const [pkgRes, clsRes, profRes, memRes] = await Promise.all([
        api.get('/packages'),
        api.get('/classes'),
        api.get('/health-profile'),
        api.get(`/memberships/${uid}`),
      ]);
      setPackages(pkgRes.data.packages || []);
      setClasses(clsRes.data.classes || []);
      setMembership(memRes.data.current);
      if (profRes.data.profile) {
        const p = profRes.data.profile;
        setHealth({
          age: String(p.age),
          heightCm: String(p.heightCm),
          weightKg: String(p.weightKg),
          goal: p.goal,
        });
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (uid) loadData();
  }, [uid]);

  useEffect(() => {
    if (!membership?.endDate) {
      setRemaining(null);
      return;
    }
    const tick = () => setRemaining(getRemainingText(membership.endDate));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [membership?.endDate]);

  const saveHealth = async () => {
    setMsg('');
    setErrMsg('');
    await api.post('/health-profile', {
      age: Number(health.age),
      gender: 'male',
      heightCm: Number(health.heightCm),
      weightKg: Number(health.weightKg),
      goal: health.goal,
      activityLevel: 'moderate',
    });
    setMsg('Health profile updated.');
  };

  const pickProofImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.6,
    });
    if (!res.canceled && res.assets?.[0]) {
      const asset = res.assets[0];
      const dataUri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
      setProofImage(dataUri);
    }
  };

  const submitPaymentProof = async () => {
    if (!selectedPkg) return;
    setMsg('');
    setErrMsg('');
    if (!proofImage) {
      setErrMsg('Please attach a transaction image first.');
      return;
    }
    try {
      const res = await api.post('/payments', {
        packageId: selectedPkg._id,
        amount: selectedPkg.price,
        method: 'bank_transfer',
        proofImage,
      });
      setMsg(`Submitted (${res.data.payment.receiptNumber}). Awaiting Admin verification.`);
      setSelectedPkg(null);
      setProofImage('');
      await loadData();
    } catch (err) {
      setErrMsg(err.response?.data?.message || 'Payment failed');
    }
  };

  const toggleClass = async (id) => {
    setErrMsg('');
    try {
      await api.post(`/classes/${id}/enroll`);
      await loadData();
    } catch (err) {
      setErrMsg(err.response?.data?.message || 'Unable to enroll');
    }
  };

  const askAssistant = async () => {
    if (!question.trim()) return;
    const res = await api.post('/ai/assistant', { question });
    setAnswer(res.data.answer);
    setQuestion('');
  };

  const activePkgId = membership?.packageId?._id || membership?.packageId || '';
  const hasActiveMem = membership && ['Active', 'Expiring Soon'].includes(membership.status);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {msg ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>{msg}</Text>
        </View>
      ) : null}
      {errMsg ? (
        <View style={styles.errNotice}>
          <Text style={styles.errText}>{errMsg}</Text>
        </View>
      ) : null}

      {/* My Membership Features & Live Countdown */}
      <Card
        title="My Membership"
        right={membership ? <Badge label={membership.status} /> : null}
      >
        {membership ? (
          <View style={{ gap: 6 }}>
            <Text style={styles.pkgTitle}>{membership.planType}</Text>
            {remaining ? <Text style={styles.countdown}>{remaining}</Text> : null}
            <Text style={styles.pkgSub}>
              Trainer: {membership.packageId?.includesTrainer ? 'Included' : 'Not Included (Basic)'}
            </Text>
            {(membership.packageId?.features || []).map((f, idx) => (
              <Text key={idx} style={styles.featureItem}>- {f}</Text>
            ))}
          </View>
        ) : (
          <Text style={styles.pkgSub}>No membership yet. Select a package below.</Text>
        )}
      </Card>

      {/* Payment Proof Attachment Modal/Card */}
      {selectedPkg ? (
        <Card title={`Attach Payment Proof: ${selectedPkg.name} ($${selectedPkg.price})`}>
          <TouchableOpacity style={styles.darkBtn} onPress={pickProofImage}>
            <Text style={[styles.btnText, { color: '#121214' }]}>{proofImage ? 'Change Transaction Image' : 'Attach Transaction Image'}</Text>
          </TouchableOpacity>
          {proofImage ? <Image source={{ uri: proofImage }} style={styles.preview} resizeMode="contain" /> : null}
          <View style={styles.rowGap}>
            <TouchableOpacity style={[styles.btn, { flex: 1 }]} onPress={submitPaymentProof}>
              <Text style={styles.btnText}>Submit for Verification</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => { setSelectedPkg(null); setProofImage(''); }}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Card>
      ) : null}

      <Card title="Membership Packages & Renewal">
        {packages.map((pkg) => (
          <View key={pkg._id} style={styles.pkgRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.pkgTitle}>{pkg.name} (${pkg.price})</Text>
              <Text style={styles.pkgSub}>
                {pkg.durationDays} days | {pkg.includesTrainer ? 'Trainer Included' : 'No Trainer'}
              </Text>
            </View>
            <TouchableOpacity style={styles.smallBtn} onPress={() => { setSelectedPkg(pkg); setErrMsg(''); setMsg(''); }}>
              <Text style={styles.smallBtnText}>Pay</Text>
            </TouchableOpacity>
          </View>
        ))}
      </Card>

      <Card title="Class Schedule (By Package)">
        {classes.map((cls) => {
          const enrolled = (cls.enrolledMemberIds || []).includes(uid);
          const allowedPkgs = cls.allowedPackageIds || [];
          const eligible =
            hasActiveMem &&
            (allowedPkgs.length === 0 || allowedPkgs.some((p) => (p._id || p) === activePkgId));

          return (
            <View key={cls._id} style={styles.pkgRow}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.pkgTitle}>{cls.title}</Text>
                <Text style={styles.pkgSub}>{cls.dayOfWeek} | {cls.startTime} - {cls.endTime}</Text>
                <Text style={styles.pkgSub}>
                  Packages: {allowedPkgs.length > 0 ? allowedPkgs.map((p) => p.name).join(', ') : 'All Active'}
                </Text>
              </View>
              <TouchableOpacity
                disabled={!enrolled && !eligible}
                style={[
                  styles.smallBtn,
                  enrolled && { backgroundColor: COLORS.surfaceMuted },
                  !enrolled && !eligible && { backgroundColor: COLORS.border },
                ]}
                onPress={() => toggleClass(cls._id)}
              >
                <Text style={[styles.smallBtnText, (enrolled || !eligible) && { color: COLORS.ink }]}>
                  {enrolled ? 'Leave' : eligible ? 'Enroll' : 'Locked'}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </Card>

      <Card title="Update Health Profile & BMI">
        <View style={styles.row3}>
          <View style={styles.col}>
            <Text style={styles.label}>Age</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={health.age} onChangeText={(v) => setHealth({ ...health, age: v })} />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Height (cm)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={health.heightCm} onChangeText={(v) => setHealth({ ...health, heightCm: v })} />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Weight (kg)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={health.weightKg} onChangeText={(v) => setHealth({ ...health, weightKg: v })} />
          </View>
        </View>
        <TouchableOpacity style={styles.btn} onPress={saveHealth}>
          <Text style={styles.btnText}>Save Health Metrics</Text>
        </TouchableOpacity>
      </Card>

      <Card title="AI Fitness Assistant">
        <TextInput
          style={styles.input}
          value={question}
          onChangeText={setQuestion}
          placeholder="Ask about calories, diet, or workouts..."
        />
        <TouchableOpacity style={styles.darkBtn} onPress={askAssistant}>
          <Text style={[styles.btnText, { color: '#121214' }]}>Ask Assistant</Text>
        </TouchableOpacity>
        {answer ? <Text style={styles.answer}>{answer}</Text> : null}
      </Card>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out ({user?.email})</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 32 },
  notice: { backgroundColor: COLORS.primaryLight, padding: 12, borderRadius: 8, marginBottom: 14 },
  noticeText: { color: COLORS.primary, fontSize: 12, fontWeight: '600' },
  errNotice: { backgroundColor: COLORS.dangerLight, padding: 12, borderRadius: 8, marginBottom: 14 },
  errText: { color: COLORS.danger, fontSize: 12, fontWeight: '600' },
  countdown: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  featureItem: { fontSize: 12, color: COLORS.ink },
  preview: { width: '100%', height: 150, marginTop: 10, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border },
  rowGap: { flexDirection: 'row', gap: 8, marginTop: 10 },
  cancelBtn: { paddingHorizontal: 14, justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: COLORS.borderStrong },
  cancelText: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  row3: { flexDirection: 'row', gap: 8 },
  col: { flex: 1 },
  label: { fontSize: 11, fontWeight: '600', color: COLORS.ink, marginBottom: 4 },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.ink,
    marginBottom: 10,
    backgroundColor: COLORS.bg,
  },
  btn: { backgroundColor: COLORS.primary, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  darkBtn: { backgroundColor: COLORS.ink, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  answer: { marginTop: 10, fontSize: 12, color: COLORS.ink, lineHeight: 18, backgroundColor: COLORS.bg, padding: 10, borderRadius: 6 },
  pkgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pkgTitle: { fontSize: 13, fontWeight: '600', color: COLORS.ink },
  pkgSub: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  smallBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 6 },
  smallBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  logoutBtn: {
    borderWidth: 1,
    borderColor: COLORS.danger,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 6,
  },
  logoutText: { color: COLORS.danger, fontSize: 13, fontWeight: '600' },
});
