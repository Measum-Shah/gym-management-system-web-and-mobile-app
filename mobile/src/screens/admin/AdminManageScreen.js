import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import { COLORS } from '../../theme';

export default function AdminManageScreen() {
  const { user, logout } = useAuth();
  const [packages, setPackages] = useState([]);
  const [members, setMembers] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/packages'), api.get('/users?role=member')]).then(([pkgRes, memRes]) => {
      setPackages(pkgRes.data.packages || []);
      setMembers(memRes.data.users || []);
    });
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card title="Membership Packages">
        {packages.map((p) => (
          <View key={p._id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{p.name} (${p.price})</Text>
              <Text style={styles.sub}>
                {p.durationDays} days | Trainer: {p.includesTrainer ? 'ON' : 'OFF'}
              </Text>
            </View>
          </View>
        ))}
      </Card>

      <Card title="Members Directory">
        {members.map((m) => (
          <View key={m._id} style={styles.memberRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{m.name}</Text>
              <Text style={styles.sub}>{m.memberCode} | {m.membership?.planType || 'No Plan'}</Text>
            </View>
            <Badge label={m.membership?.status || 'Pending'} />
          </View>
        ))}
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
  row: { paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  memberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  name: { fontSize: 13, fontWeight: '600', color: COLORS.ink },
  sub: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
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
