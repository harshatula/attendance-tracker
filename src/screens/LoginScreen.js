import React, { useState, useContext } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Switch,
  KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { DEFAULT_SECTION, DEFAULT_SEMESTER_START } from '../config/schedules';

export default function LoginScreen() {
  const { loginUser, registerUser, theme, themeMode, accentColor } = useContext(AppContext);
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // ─── Login state ────────────────────────────────────────────────────────────
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // ─── Signup state ───────────────────────────────────────────────────────────
  const [name, setName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [targetGoal, setTargetGoal] = useState(75);
  const [section] = useState(DEFAULT_SECTION);

  // Prior attendance (mid-semester switchers)
  const [hasPriorAttendance, setHasPriorAttendance] = useState(false);
  const [priorPct, setPriorPct] = useState('');
  const [semesterStartInput, setSemesterStartInput] = useState(DEFAULT_SEMESTER_START);

  // ─── Handlers ───────────────────────────────────────────────────────────────
  const formatUserId = (id) => {
    const trimmed = id.trim().toLowerCase();
    if (trimmed.includes('@')) return trimmed; // Already an email
    return `${trimmed}@attendify.app`; // Append dummy domain for Firebase
  };

  const handleLogin = async () => {
    setErrorMessage('');
    if (!email || !password) { setErrorMessage('Please enter your User ID and password.'); return; }
    setIsLoading(true);
    const firebaseEmail = formatUserId(email);
    const result = await loginUser(firebaseEmail, password);
    if (!result.success) {
      let msg = result.error || '';
      if (msg.includes('invalid-credential')) msg = 'Incorrect User ID or password.';
      if (msg.includes('invalid-email')) msg = 'Please enter a valid User ID.';
      setErrorMessage(msg);
      setIsLoading(false);
    }
  };

  const handleSignup = async () => {
    setErrorMessage('');
    if (!name) { setErrorMessage('Please enter your name.'); return; }
    if (!signupEmail) { setErrorMessage('Please create a User ID.'); return; }
    if (!signupPassword || signupPassword.length < 6) { setErrorMessage('Password must be at least 6 characters.'); return; }
    if (hasPriorAttendance) {
      const pctNum = Number(priorPct);
      if (!priorPct.trim() || isNaN(pctNum) || pctNum < 0 || pctNum > 100) {
        setErrorMessage('Please enter a valid current attendance % (0–100).');
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(semesterStartInput.trim())) {
        setErrorMessage('Please enter Semester Start Date in YYYY-MM-DD format.');
        return;
      }
    }
    setIsLoading(true);
    
    // Ensure the ID is valid for Firebase by adding a dummy domain if none is provided
    const firebaseSignupEmail = formatUserId(signupEmail);

    const result = await registerUser(
      firebaseSignupEmail, signupPassword, name, targetGoal.toString(), section,
      hasPriorAttendance ? Number(priorPct) : 0,
      hasPriorAttendance ? semesterStartInput : DEFAULT_SEMESTER_START
    );
    if (!result.success) {
      let msg = result.error || '';
      if (msg.includes('weak-password')) msg = 'Password should be at least 6 characters.';
      if (msg.includes('email-already-in-use')) msg = 'This User ID is already taken. Try another one.';
      if (msg.includes('invalid-email')) msg = 'Please enter a valid User ID (no spaces or special chars).';
      setErrorMessage(msg);
      setIsLoading(false);
    }
  };

  const switchToSignup = () => { setIsLoginMode(false); setErrorMessage(''); };
  const switchToLogin  = () => { setIsLoginMode(true);  setErrorMessage(''); };

  // ─── LOGIN SCREEN ────────────────────────────────────────────────────────────
  if (isLoginMode) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
        <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} />
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.loginScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

            {/* Branding */}
            <View style={styles.brandArea}>
              <View style={[styles.logoBox, { backgroundColor: accentColor + '22', borderColor: accentColor + '44' }]}>
                <Text style={styles.logoEmoji}>🎓</Text>
              </View>
              <Text style={[styles.appName, { color: theme.text }]}>ATTENDIFY</Text>
              <Text style={[styles.appTagline, { color: theme.textDim }]}>Your attendance, under control.</Text>
            </View>

            {/* Inputs */}
            <View style={styles.form}>
              <View style={[styles.inputRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Ionicons name="at-outline" size={18} color={theme.textDim} style={styles.inputIcon} />
                <TextInput
                  style={[styles.inputField, { color: theme.text }]}
                  placeholder="User ID (e.g. student123)"
                  placeholderTextColor={theme.textDim}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={[styles.inputRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Ionicons name="lock-closed-outline" size={18} color={theme.textDim} style={styles.inputIcon} />
                <TextInput
                  style={[styles.inputField, { color: theme.text }]}
                  placeholder="Password"
                  placeholderTextColor={theme.textDim}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  returnKeyType="go"
                  onSubmitEditing={handleLogin}
                />
                <TouchableOpacity onPress={() => setShowPassword(p => !p)} style={styles.eyeBtn}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={theme.textDim} />
                </TouchableOpacity>
              </View>

              {!!errorMessage && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: accentColor }]}
                onPress={handleLogin}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                {isLoading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.primaryBtnText}>LOG IN</Text>
                }
              </TouchableOpacity>
            </View>

            {/* Footer divider + create account */}
            <View style={styles.orRow}>
              <View style={[styles.divider, { backgroundColor: theme.border }]} />
              <Text style={[styles.orText, { color: theme.textDim }]}>or</Text>
              <View style={[styles.divider, { backgroundColor: theme.border }]} />
            </View>

            <TouchableOpacity
              style={[styles.secondaryBtn, { borderColor: theme.border }]}
              onPress={switchToSignup}
              activeOpacity={0.8}
            >
              <Text style={[styles.secondaryBtnText, { color: theme.text }]}>Create new account</Text>
            </TouchableOpacity>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ─── SIGNUP SCREEN ───────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
      <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView style={styles.signupScroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* Back */}
          <TouchableOpacity style={styles.backBtn} onPress={switchToLogin}>
            <Ionicons name="arrow-back" size={22} color={theme.text} />
          </TouchableOpacity>

          <Text style={[styles.signupTitle, { color: theme.text }]}>Create Account.</Text>
          <Text style={[styles.signupSub, { color: theme.textDim }]}>Set yourself up for the semester 👋</Text>

          {/* ── Name ── */}
          <Text style={[styles.label, { color: theme.textDim }]}>WHAT SHOULD WE CALL YOU?</Text>
          <View style={[styles.inputRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="happy-outline" size={18} color={theme.textDim} style={styles.inputIcon} />
            <TextInput
              style={[styles.inputField, { color: theme.text }]}
              placeholder="Your name"
              placeholderTextColor={theme.textDim}
              value={name}
              onChangeText={setName}
              autoCorrect={false}
            />
          </View>

          {/* ── User ID ── */}
          <Text style={[styles.label, { color: theme.textDim }]}>CREATE YOUR USER ID</Text>
          <View style={[styles.inputRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="at-outline" size={18} color={theme.textDim} style={styles.inputIcon} />
            <TextInput
              style={[styles.inputField, { color: theme.text }]}
              placeholder="e.g. student123"
              placeholderTextColor={theme.textDim}
              value={signupEmail}
              onChangeText={setSignupEmail}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
          <Text style={[styles.hint, { color: theme.textDim }]}>Choose a unique username to log in with.</Text>

          {/* ── Password ── */}
          <Text style={[styles.label, { color: theme.textDim }]}>SET A PASSWORD</Text>
          <View style={[styles.inputRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="lock-closed-outline" size={18} color={theme.textDim} style={styles.inputIcon} />
            <TextInput
              style={[styles.inputField, { color: theme.text }]}
              placeholder="Min. 6 characters"
              placeholderTextColor={theme.textDim}
              value={signupPassword}
              onChangeText={setSignupPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(p => !p)} style={styles.eyeBtn}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={theme.textDim} />
            </TouchableOpacity>
          </View>

          {/* ── Attendance Target ── */}
          <Text style={[styles.label, { color: theme.textDim }]}>ATTENDANCE TARGET</Text>
          <View style={[styles.targetRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <TouchableOpacity
              style={styles.targetBtn}
              onPress={() => setTargetGoal(v => Math.max(50, v - 5))}
            >
              <Ionicons name="remove" size={22} color={theme.textDim} />
            </TouchableOpacity>
            <Text style={[styles.targetValue, { color: accentColor }]}>{targetGoal}%</Text>
            <TouchableOpacity
              style={styles.targetBtn}
              onPress={() => setTargetGoal(v => Math.min(100, v + 5))}
            >
              <Ionicons name="add" size={22} color={theme.textDim} />
            </TouchableOpacity>
          </View>

          {/* ── Section ── */}
          <Text style={[styles.label, { color: theme.textDim }]}>YOUR CLASS SECTION</Text>
          <View style={styles.sectionRow}>
            <View
              style={[styles.sectionPill, {
                borderColor: accentColor,
                backgroundColor: accentColor,
              }]}
            >
              <Text style={[styles.sectionPillText, { color: '#fff' }]}>
                CSM - Section B (Sem VI)
              </Text>
            </View>
          </View>

          {/* ── Prior Attendance Toggle ── */}
          <View style={[styles.priorToggleRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.priorLabel, { color: theme.text }]}>Switching from another app?</Text>
              <Text style={[styles.priorSub, { color: theme.textDim }]}>Import your current attendance %</Text>
            </View>
            <Switch
              value={hasPriorAttendance}
              onValueChange={setHasPriorAttendance}
              trackColor={{ false: theme.border, true: accentColor }}
              thumbColor="#fff"
            />
          </View>

          {hasPriorAttendance && (
            <View style={[styles.priorCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.priorCardTitle, { color: theme.textDim }]}>📊 YOUR CURRENT ATTENDANCE</Text>

              {/* Only % — we auto-calculate the rest */}
              <View style={[styles.pctRow, { backgroundColor: theme.background, borderColor: accentColor }]}>
                <TextInput
                  style={[styles.pctInput, { color: theme.text }]}
                  placeholder="72"
                  placeholderTextColor={theme.textDim}
                  value={priorPct}
                  onChangeText={setPriorPct}
                  keyboardType="number-pad"
                  maxLength={3}
                />
                <Text style={[styles.pctSymbol, { color: accentColor }]}>%</Text>
              </View>
              <Text style={[styles.priorHint, { color: theme.textDim }]}>
                ✨ We'll auto-calculate from your timetable — no extra info needed!
              </Text>

              {/* Semester Start Date */}
              <View style={[styles.semDateRow, { borderTopColor: theme.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.semDateLabel, { color: theme.textDim }]}>📅 SEMESTER START DATE</Text>
                  <Text style={{ color: theme.textDim, fontSize: 10, marginTop: 2 }}>Default: 24 Nov 2026</Text>
                </View>
                <TextInput
                  style={[styles.semDateInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }]}
                  value={semesterStartInput}
                  onChangeText={setSemesterStartInput}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={theme.textDim}
                  autoCorrect={false}
                  maxLength={10}
                />
              </View>
            </View>
          )}

          {!!errorMessage && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: accentColor, marginTop: 16 }]}
            onPress={handleSignup}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.primaryBtnText}>CREATE ACCOUNT</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity style={styles.loginLink} onPress={switchToLogin}>
            <Text style={{ color: theme.textDim, fontWeight: '600', fontSize: 14 }}>
              Already have an account?{' '}
              <Text style={{ color: accentColor, fontWeight: '900' }}>Log In</Text>
            </Text>
          </TouchableOpacity>

          <View style={{ height: 50 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // ── LOGIN ──────────────────────────────────────────────────────────────────
  loginScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 48,
    minHeight: '100%',
  },
  brandArea: { alignItems: 'center', marginBottom: 52 },
  logoBox: {
    width: 88, height: 88, borderRadius: 28,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 20, borderWidth: 1,
  },
  logoEmoji: { fontSize: 44 },
  appName: {
    fontFamily: 'BebasNeue', fontSize: 40, letterSpacing: 3, marginBottom: 6,
  },
  appTagline: { fontSize: 14, fontWeight: '500', letterSpacing: 0.3 },
  form: { gap: 14 },
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderRadius: 16, paddingHorizontal: 16,
  },
  inputIcon: { marginRight: 10 },
  inputField: { flex: 1, fontSize: 16, fontWeight: '500', paddingVertical: 16 },
  eyeBtn: { padding: 8 },
  primaryBtn: { paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '900', letterSpacing: 1.5 },
  errorBox: {
    backgroundColor: 'rgba(255,51,51,0.1)', padding: 12, borderRadius: 12,
    borderWidth: 1, borderColor: 'rgba(255,51,51,0.3)',
  },
  errorText: { color: '#ff3333', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  orRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 28, gap: 12 },
  divider: { flex: 1, height: 1 },
  orText: { fontSize: 13, fontWeight: '700' },
  secondaryBtn: { paddingVertical: 16, borderRadius: 16, alignItems: 'center', borderWidth: 1 },
  secondaryBtnText: { fontSize: 15, fontWeight: '700' },

  // ── SIGNUP ─────────────────────────────────────────────────────────────────
  signupScroll: { flex: 1, paddingHorizontal: 24 },
  backBtn: { paddingVertical: 16, paddingRight: 16, alignSelf: 'flex-start' },
  signupTitle: { fontFamily: 'BebasNeue', fontSize: 52, letterSpacing: 1, marginBottom: 6 },
  signupSub: { fontSize: 14, fontWeight: '500', marginBottom: 28 },
  label: { fontSize: 11, fontWeight: '900', letterSpacing: 0.8, marginBottom: 6, marginTop: 14 },
  hint: { fontSize: 11, fontWeight: '500', marginTop: -2, marginBottom: 4, lineHeight: 16 },
  targetRow: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderRadius: 16, overflow: 'hidden',
  },
  targetBtn: { paddingVertical: 14, paddingHorizontal: 22 },
  targetValue: { flex: 1, textAlign: 'center', fontSize: 28, fontWeight: '900' },
  sectionRow: { flexDirection: 'row', gap: 12 },
  sectionPill: {
    flex: 1, paddingVertical: 14, borderRadius: 14,
    borderWidth: 1.5, alignItems: 'center',
  },
  sectionPillText: { fontWeight: '700', fontSize: 14 },
  priorToggleRow: {
    flexDirection: 'row', alignItems: 'center',
    padding: 16, borderRadius: 16, borderWidth: 1, marginTop: 14,
  },
  priorLabel: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  priorSub: { fontSize: 12, fontWeight: '500' },
  priorCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10, marginTop: 2 },
  priorCardTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  pctRow: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 20,
  },
  pctInput: { flex: 1, fontSize: 52, fontWeight: '900', textAlign: 'center', paddingVertical: 8 },
  pctSymbol: { fontSize: 24, fontWeight: '900' },
  priorHint: { fontSize: 12, fontWeight: '500', textAlign: 'center', lineHeight: 18 },
  semDateRow: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: 8, paddingTop: 14, borderTopWidth: 1, gap: 12,
  },
  semDateLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  semDateInput: {
    borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
    fontSize: 13, fontWeight: '700', width: 110, textAlign: 'center',
  },
  loginLink: { alignItems: 'center', paddingVertical: 20 },
});