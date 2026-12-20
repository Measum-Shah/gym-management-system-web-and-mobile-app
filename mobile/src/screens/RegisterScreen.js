import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { COLORS, FONT_DISPLAY, FONT_MONO } from '../theme';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setError('');
    setLoading(true);
    try {
      await register({ name, email: email.trim(), phone, password });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Create Member Account</Text>
        <Text style={styles.sub}>Join SmartGym AI and get your personalized plan</Text>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Full Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Ali Raza" />

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          placeholder="ali@example.com"
        />

        <Text style={styles.label}>Phone</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="+92-300-0000000" />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          placeholder="Minimum 6 characters"
        />

        <TouchableOpacity
          style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
          onPress={handleRegister}
          disabled={loading}
        >
          <Text style={styles.primaryBtnText}>{loading ? 'Creating...' : 'Create Account'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.linkRow}>
          <Text style={styles.linkText}>
            Already registered? <Text style={styles.linkBold}>Sign in</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: COLORS.bg, justifyContent: 'center', padding: 20 },
  card: { backgroundColor: COLORS.surface, borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12, padding: 24 },
  title: { fontSize: 32, fontWeight: '800', fontFamily: FONT_DISPLAY, color: COLORS.ink, textTransform: 'uppercase', letterSpacing: 0.5 },
  sub: { fontSize: 11, fontFamily: FONT_MONO, color: COLORS.muted, marginBottom: 18, marginTop: 4, textTransform: 'uppercase' },
  errorBox: { backgroundColor: COLORS.dangerLight, padding: 10, borderRadius: 6, marginBottom: 12 },
  errorText: { fontSize: 12, color: COLORS.danger },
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
    marginBottom: 12,
  },
  primaryBtn: { backgroundColor: COLORS.primaryBright, paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginTop: 4 },
  primaryBtnText: { color: '#121214', fontSize: 14, fontWeight: '700' },
  linkRow: { marginTop: 16, alignItems: 'center' },
  linkText: { fontSize: 12, color: COLORS.muted },
  linkBold: { color: COLORS.primary, fontWeight: '600' },
});
