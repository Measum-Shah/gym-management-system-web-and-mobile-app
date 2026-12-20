import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Dumbbell } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { COLORS, FONT_DISPLAY, FONT_MONO } from '../theme';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <View style={styles.brandBlock}>
            <View style={styles.brandTop}>
              <View style={styles.logoBox}>
                <Dumbbell size={20} color="#121214" />
              </View>
              <View style={styles.tagPill}>
                <Text style={styles.tagText}>MOBILE WORKSPACE</Text>
              </View>
            </View>
            <View style={styles.titleRow}>
              <Text style={styles.brandTitle}>SMARTGYM</Text>
              <View style={styles.aiPill}>
                <Text style={styles.aiPillText}>AI</Text>
              </View>
            </View>
            <Text style={styles.brandSub}>MEMBER · TRAINER · ADMIN</Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="member@smartgym.ai"
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholder="Enter password"
            placeholderTextColor="#94A3B8"
          />

          <TouchableOpacity
            style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.primaryBtnText}>{loading ? 'Signing In...' : 'Sign In'}</Text>
          </TouchableOpacity>

          <View style={styles.demoSection}>
            <Text style={styles.demoLabel}>Quick Demo Accounts</Text>
            <View style={styles.demoRow}>
              <TouchableOpacity
                style={styles.demoBtn}
                onPress={() => {
                  setEmail('member@smartgym.ai');
                  setPassword('Member123!');
                }}
              >
                <Text style={styles.demoBtnText}>Member</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoBtn}
                onPress={() => {
                  setEmail('trainer@smartgym.ai');
                  setPassword('Trainer123!');
                }}
              >
                <Text style={styles.demoBtnText}>Trainer</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoBtn}
                onPress={() => {
                  setEmail('admin@smartgym.ai');
                  setPassword('Admin123!');
                }}
              >
                <Text style={styles.demoBtnText}>Admin</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.linkRow}>
            <Text style={styles.linkText}>
              New member? <Text style={styles.linkBold}>Create an account</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 24,
  },
  brandBlock: { marginBottom: 22, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  brandTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  logoBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: COLORS.primaryBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tagText: { fontSize: 10, fontFamily: FONT_MONO, fontWeight: '700', color: COLORS.muted, letterSpacing: 0.6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandTitle: { fontSize: 38, fontWeight: '800', fontFamily: FONT_DISPLAY, color: COLORS.ink, letterSpacing: 0.5 },
  aiPill: { backgroundColor: COLORS.primaryBright, paddingHorizontal: 10, paddingVertical: 2, borderRadius: 6 },
  aiPillText: { fontSize: 28, fontWeight: '800', fontFamily: FONT_DISPLAY, color: '#121214' },
  brandSub: { fontSize: 11, fontFamily: FONT_MONO, color: COLORS.muted, letterSpacing: 0.8, marginTop: 4 },
  errorBox: {
    backgroundColor: COLORS.dangerLight,
    padding: 10,
    borderRadius: 6,
    marginBottom: 14,
  },
  errorText: { fontSize: 12, color: COLORS.danger, fontWeight: '600' },
  label: { fontSize: 11, fontWeight: '700', color: COLORS.muted, textTransform: 'uppercase', marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
    marginBottom: 14,
  },
  primaryBtn: {
    backgroundColor: COLORS.primaryBright,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#121214', fontSize: 14, fontWeight: '700' },
  demoSection: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  demoLabel: { fontSize: 12, color: COLORS.muted, marginBottom: 8 },
  demoRow: { flexDirection: 'row', gap: 10 },
  demoBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  demoBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  linkRow: { marginTop: 18, alignItems: 'center' },
  linkText: { fontSize: 12, color: COLORS.muted },
  linkBold: { color: COLORS.primary, fontWeight: '600' },
});
