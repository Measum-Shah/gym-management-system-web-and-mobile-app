import React, { useEffect } from 'react';
import { ActivityIndicator, View, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  Home,
  ClipboardList,
  QrCode,
  TrendingUp,
  Menu,
  Users,
  BarChart3,
  CreditCard,
  ScanLine,
} from 'lucide-react-native';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { COLORS } from './src/theme';

import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';

import HomeScreen from './src/screens/member/HomeScreen';
import PlansScreen from './src/screens/member/PlansScreen';
import PassScreen from './src/screens/member/PassScreen';
import ProgressScreen from './src/screens/member/ProgressScreen';
import MoreScreen from './src/screens/member/MoreScreen';

import TrainerMembersScreen from './src/screens/trainer/TrainerMembersScreen';
import TrainerPlansScreen from './src/screens/trainer/TrainerPlansScreen';

import AdminHomeScreen from './src/screens/admin/AdminHomeScreen';
import AdminVerifyScreen from './src/screens/admin/AdminVerifyScreen';
import AdminScanScreen from './src/screens/admin/AdminScanScreen';
import AdminManageScreen from './src/screens/admin/AdminManageScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const tabScreenOptions = {
  headerStyle: { backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  headerTintColor: COLORS.ink,
  headerTitleStyle: { fontWeight: '700', fontSize: 15, letterSpacing: 0.4 },
  tabBarActiveTintColor: COLORS.primaryBright,
  tabBarInactiveTintColor: COLORS.muted,
  tabBarStyle: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
    height: 62,
    paddingBottom: 8,
    paddingTop: 6,
  },
};

function MemberTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Home', tabBarIcon: ({ color, size }) => <Home color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Plans"
        component={PlansScreen}
        options={{ title: 'AI Plans', tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Pass"
        component={PassScreen}
        options={{ title: 'QR Pass', tabBarIcon: ({ color, size }) => <QrCode color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Progress"
        component={ProgressScreen}
        options={{ title: 'Progress', tabBarIcon: ({ color, size }) => <TrendingUp color={color} size={size} /> }}
      />
      <Tab.Screen
        name="More"
        component={MoreScreen}
        options={{ title: 'More', tabBarIcon: ({ color, size }) => <Menu color={color} size={size} /> }}
      />
    </Tab.Navigator>
  );
}

function TrainerTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen
        name="Members"
        component={TrainerMembersScreen}
        options={{ title: 'Assigned Members', tabBarIcon: ({ color, size }) => <Users color={color} size={size} /> }}
      />
      <Tab.Screen
        name="ReviewPlans"
        component={TrainerPlansScreen}
        options={{ title: 'Review Plans', tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} /> }}
      />
    </Tab.Navigator>
  );
}

function AdminTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen
        name="AdminHome"
        component={AdminHomeScreen}
        options={{ title: 'Overview', tabBarIcon: ({ color, size }) => <BarChart3 color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Verify"
        component={AdminVerifyScreen}
        options={{ title: 'Verify', tabBarIcon: ({ color, size }) => <CreditCard color={color} size={size} /> }}
      />
      <Tab.Screen
        name="GateQR"
        component={AdminScanScreen}
        options={{ title: 'Gate QR', tabBarIcon: ({ color, size }) => <ScanLine color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Manage"
        component={AdminManageScreen}
        options={{ title: 'Manage', tabBarIcon: ({ color, size }) => <Menu color={color} size={size} /> }}
      />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!user ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </Stack.Navigator>
      ) : user.role === 'admin' ? (
        <AdminTabs />
      ) : user.role === 'trainer' ? (
        <TrainerTabs />
      ) : (
        <MemberTabs />
      )}
    </NavigationContainer>
  );
}

export default function App() {
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const id = 'smartgym-google-fonts';
      if (!document.getElementById(id)) {
        const link = document.createElement('link');
        link.id = id;
        link.rel = 'stylesheet';
        link.href =
          'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap';
        document.head.appendChild(link);
      }
    }
  }, []);

  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
