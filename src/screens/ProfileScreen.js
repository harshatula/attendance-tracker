import React, { useContext, useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, TextInput, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import ColorPicker from 'react-native-wheel-color-picker';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { AppContext } from '../context/AppContext';

const ACCENT_PRESETS = [
  '#ff3333', '#f43f5e', '#ec4899',
  '#a855f7', '#6366f1', '#3b82f6',
  '#06b6d4', '#10b981', '#f59e0b',
];

const formatLocalDate = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const parseLocalDateValue = (dateStr) => {
  if (!dateStr) return new Date();
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && !parts.some(isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

const SettingRow = ({ icon, label, children, borderBottom, theme }) => (
  <View style={[styles.settingRow, borderBottom && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
    <View style={styles.settingLabelContainer}>
      <Ionicons name={icon} size={22} color={theme.textDim} style={styles.settingIcon} />
      <Text style={[styles.settingLabel, { color: theme.text }]}>{label}</Text>
    </View>
    <View style={styles.settingContent}>
      {children}
    </View>
  </View>
);

export default function ProfileScreen() {
  const {
    userName,
    updateUserName,
    target,
    updateTarget,
    theme,
    themeMode,
    updateTheme,
    accentColor,
    updateAccent,
    logout,
    changeUserPassword,
    saturdaySchedule,
    updateSaturdaySchedule,
    semesterName,
    updateSemesterName,
    semesterStart,
    updateSemesterStart,
    semesterEnd,
    updateSemesterEnd,
    resetSemesterData,
    section,
    updateSection,
    initialAttended,
    initialConducted,
    updateInitialAttendance,
  } = useContext(AppContext);

  const [isColorModalVisible, setColorModalVisible] = useState(false);
  const [isPasswordModalVisible, setPasswordModalVisible] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [passwordFeedback, setPasswordFeedback] = useState({ type: '', text: '' });

  const [nameInput, setNameInput] = useState(userName || '');
  const [targetInput, setTargetInput] = useState(target ? target.toString() : '75');
  const [semesterNameInput, setSemesterNameInput] = useState(semesterName || '');

  useEffect(() => { setNameInput(userName || ''); }, [userName]);
  useEffect(() => { setTargetInput(target ? target.toString() : ''); }, [target]);
  useEffect(() => { setSemesterNameInput(semesterName || ''); }, [semesterName]);

  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  // Prior attendance modal
  const [isPriorModalVisible, setPriorModalVisible] = useState(false);
  const [priorPctInput, setPriorPctInput] = useState('');
  const [priorError, setPriorError] = useState('');
  const [isResetModalVisible, setResetModalVisible] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const openPriorModal = () => {
    const existingPct = initialConducted > 0
      ? Math.round((initialAttended / initialConducted) * 100).toString()
      : '';
    setPriorPctInput(existingPct);
    setPriorError('');
    setPriorModalVisible(true);
  };

  const savePriorAttendance = () => {
    const trimmed = priorPctInput.trim();
    const pct = Number(trimmed);
    if (!trimmed || isNaN(pct) || pct < 0 || pct > 100) {
      setPriorError('Enter a valid percentage between 0 and 100.');
      return;
    }
    setPriorError('');
    updateInitialAttendance(pct);
    setPriorModalVisible(false);
  };

  const commitName = () => {
    const trimmed = nameInput.trim() || 'Student';
    setNameInput(trimmed);
    if (trimmed !== userName) updateUserName(trimmed);
  };

  const commitTarget = () => {
    const num = parseInt(targetInput.replace(/[^0-9]/g, ''), 10);
    const clamped = isNaN(num) ? 75 : Math.min(100, Math.max(1, num));
    setTargetInput(clamped.toString());
    if (clamped !== target) updateTarget(clamped);
  };

  const commitSemesterName = () => {
    const trimmed = semesterNameInput.trim();
    if (trimmed && trimmed !== semesterName) updateSemesterName(trimmed);
  };

  const isDarkMode = themeMode === 'dark';

  const handleThemeToggle = () => {
    updateTheme(isDarkMode ? 'light' : 'dark');
  };

  const SATURDAY_OPTIONS = ['Holiday', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} />

      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Settings</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>

          {/* USER CARD PIXEL STYLE */}
          <View style={styles.userCard}>
            <View style={[styles.avatar, { backgroundColor: accentColor }]}>
              <Text style={styles.avatarText}>{userName ? userName.charAt(0).toUpperCase() : 'S'}</Text>
            </View>
            <Text style={[styles.userName, { color: theme.text }]}>{userName}</Text>
          </View>

          {/* PREFERENCES SECTION */}
          <Text style={[styles.sectionTitle, { color: accentColor }]}>Preferences</Text>
          <View style={[styles.settingsBlock, { backgroundColor: theme.surface }]}>

            <SettingRow icon="person-outline" label="Display Name" borderBottom={true} theme={theme}>
              <TextInput
                style={[styles.textInput, { color: theme.text }]}
                value={nameInput}
                onChangeText={setNameInput}
                onBlur={commitName}
                onSubmitEditing={commitName}
                placeholder="Enter name"
                placeholderTextColor={theme.textDim}
                returnKeyType="done"
                autoCorrect={false}
              />
            </SettingRow>

            <SettingRow icon="flag-outline" label="Target (%)" borderBottom={true} theme={theme}>
              <TextInput
                style={[styles.textInput, { color: accentColor, fontWeight: '900' }]}
                value={targetInput}
                onChangeText={(text) => {
                  const cleaned = text.replace(/[^0-9]/g, '');
                  if (cleaned === '' || parseInt(cleaned, 10) <= 100) {
                    setTargetInput(cleaned);
                  }
                }}
                onBlur={commitTarget}
                onSubmitEditing={commitTarget}
                keyboardType="number-pad"
                maxLength={3}
              />
            </SettingRow>

            <SettingRow icon="people-outline" label="Class Section" borderBottom={true} theme={theme}>
              <View style={[styles.satPill, { backgroundColor: accentColor, paddingHorizontal: 16 }]}>
                <Text style={[styles.satPillText, { color: '#fff' }]}>CSM B</Text>
              </View>
            </SettingRow>

            {/* Prior Attendance */}
            <SettingRow icon="stats-chart-outline" label="Prior Attendance" borderBottom={true} theme={theme}>
              <TouchableOpacity onPress={openPriorModal} style={{ alignItems: 'flex-end' }}>
                {initialConducted > 0 ? (
                  <>
                    <Text style={{ color: accentColor, fontWeight: '900', fontSize: 16 }}>
                      {Math.round((initialAttended / initialConducted) * 100)}%
                    </Text>
                    <Text style={{ color: theme.textDim, fontSize: 11, fontWeight: '600' }}>
                      {initialAttended}/{initialConducted} classes
                    </Text>
                  </>
                ) : (
                  <Text style={{ color: theme.textDim, fontWeight: '600', fontSize: 13 }}>Not set  ›</Text>
                )}
              </TouchableOpacity>
            </SettingRow>

            <View style={styles.saturdayRow}>
              <View style={styles.settingLabelContainer}>
                <Ionicons name="calendar-outline" size={22} color={theme.textDim} style={styles.settingIcon} />
                <Text style={[styles.settingLabel, { color: theme.text }]}>Saturday Mirrors</Text>
              </View>
              <View style={styles.saturdayPillsWrap}>
                {SATURDAY_OPTIONS.map((day) => {
                  const isActive = saturdaySchedule === day;
                  return (
                    <TouchableOpacity
                      key={day}
                      style={[
                        styles.satPill,
                        { marginLeft: 0, backgroundColor: isActive ? accentColor : theme.background }
                      ]}
                      onPress={() => updateSaturdaySchedule(day)}
                    >
                      <Text style={[
                        styles.satPillText,
                        { color: isActive ? '#fff' : theme.textDim }
                      ]}>
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

          </View>

          {/* SEMESTER DETAILS SECTION */}
          <Text style={[styles.sectionTitle, { color: accentColor }]}>Semester Schedule</Text>
          <View style={[styles.settingsBlock, { backgroundColor: theme.surface }]}>

            <SettingRow icon="school-outline" label="Semester Name" borderBottom={true} theme={theme}>
              <TextInput
                style={[styles.textInput, { color: theme.text }]}
                value={semesterNameInput}
                onChangeText={setSemesterNameInput}
                onBlur={commitSemesterName}
                onSubmitEditing={commitSemesterName}
                placeholder="e.g. Semester VI"
                placeholderTextColor={theme.textDim}
                returnKeyType="done"
                autoCorrect={false}
              />
            </SettingRow>

            <SettingRow icon="play-circle-outline" label="Start Date" borderBottom={true} theme={theme}>
              {Platform.OS === 'web' ? (
                <input
                  type="date"
                  value={semesterStart || ''}
                  onChange={(e) => {
                    if (e.target.value) updateSemesterStart(e.target.value);
                  }}
                  style={{
                    backgroundColor: 'transparent',
                    color: theme.text,
                    border: 'none',
                    outline: 'none',
                    fontSize: 15,
                    fontFamily: 'inherit',
                    textAlign: 'right',
                    cursor: 'pointer',
                    colorScheme: themeMode === 'light' ? 'light' : 'dark',
                  }}
                />
              ) : (
                <>
                  <TouchableOpacity onPress={() => setShowStartPicker(true)}>
                    <Text style={[styles.textInput, { color: semesterStart ? theme.text : theme.textDim, marginTop: 4 }]}>
                      {semesterStart || 'Select Date'}
                    </Text>
                  </TouchableOpacity>
                  {showStartPicker && (
                    <DateTimePicker
                      value={parseLocalDateValue(semesterStart)}
                      mode="date"
                      display="default"
                      onChange={(event, selectedDate) => {
                        setShowStartPicker(Platform.OS === 'ios');
                        if (event.type === 'set' || event.type === 'dismissed') {
                          setShowStartPicker(false);
                        }
                        if (selectedDate && event.type === 'set') {
                          updateSemesterStart(formatLocalDate(selectedDate));
                        }
                      }}
                    />
                  )}
                </>
              )}
            </SettingRow>

            <SettingRow icon="stop-circle-outline" label="End Date" borderBottom={true} theme={theme}>
              {Platform.OS === 'web' ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <input
                    type="date"
                    value={semesterEnd || ''}
                    onChange={(e) => updateSemesterEnd(e.target.value || '')}
                    style={{
                      backgroundColor: 'transparent',
                      color: semesterEnd ? theme.text : theme.textDim,
                      border: 'none',
                      outline: 'none',
                      fontSize: 15,
                      fontFamily: 'inherit',
                      textAlign: 'right',
                      cursor: 'pointer',
                      colorScheme: themeMode === 'light' ? 'light' : 'dark',
                    }}
                  />
                  {!!semesterEnd && (
                    <TouchableOpacity onPress={() => updateSemesterEnd('')} style={{ padding: 4 }}>
                      <Ionicons name="close-circle" size={18} color={theme.textDim} />
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                <>
                  <TouchableOpacity onPress={() => setShowEndPicker(true)}>
                    <Text style={[styles.textInput, { color: semesterEnd ? theme.text : theme.textDim, marginTop: 4 }]}>
                      {semesterEnd || 'Optional'}
                    </Text>
                  </TouchableOpacity>
                  {showEndPicker && (
                    <DateTimePicker
                      value={parseLocalDateValue(semesterEnd)}
                      mode="date"
                      display="default"
                      onChange={(event, selectedDate) => {
                        setShowEndPicker(Platform.OS === 'ios');
                        if (event.type === 'set' || event.type === 'dismissed') {
                          setShowEndPicker(false);
                        }
                        if (selectedDate && event.type === 'set') {
                          updateSemesterEnd(formatLocalDate(selectedDate));
                        }
                      }}
                    />
                  )}
                </>
              )}
            </SettingRow>

            <TouchableOpacity
              style={[styles.settingRow, { paddingVertical: 16 }]}
              onPress={() => setResetModalVisible(true)}
            >
              <View style={styles.settingLabelContainer}>
                <Ionicons name="refresh-outline" size={22} color="#ff3333" style={styles.settingIcon} />
                <Text style={[styles.settingLabel, { color: '#ff3333', fontWeight: '700' }]}>Start Fresh (Reset Semester)</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#ff3333" />
            </TouchableOpacity>

          </View>

          {/* THEMES SECTION */}
          <Text style={[styles.sectionTitle, { color: accentColor }]}>Appearance</Text>
          <View style={[styles.settingsBlock, { backgroundColor: theme.surface }]}>

            <SettingRow icon="moon-outline" label="Dark Mode" borderBottom={true} theme={theme}>
              <Switch
                value={isDarkMode}
                onValueChange={handleThemeToggle}
                trackColor={{ false: theme.border, true: accentColor }}
                thumbColor={isDarkMode ? theme.background : theme.text}
              />
            </SettingRow>

            <SettingRow icon="color-palette-outline" label="App Accent Color" borderBottom={false} theme={theme}>
              <TouchableOpacity
                style={[styles.colorPreviewBtn, { backgroundColor: accentColor, borderColor: theme.border }]}
                onPress={() => setColorModalVisible(true)}
              />
            </SettingRow>

          </View>

          {/* ACCOUNT SECTION */}
          <Text style={[styles.sectionTitle, { color: accentColor }]}>Account & Security</Text>
          <View style={[styles.settingsBlock, { backgroundColor: theme.surface }]}>

            <TouchableOpacity
              style={[styles.settingRow, { paddingVertical: 18 }]}
              onPress={() => {
                setPasswordFeedback({ type: '', text: '' });
                setNewPassword('');
                setPasswordModalVisible(true);
              }}
            >
              <View style={styles.settingLabelContainer}>
                <Ionicons name="key-outline" size={22} color={theme.textDim} style={styles.settingIcon} />
                <Text style={[styles.settingLabel, { color: theme.text }]}>Change Password</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={theme.textDim} />
            </TouchableOpacity>

          </View>

          <TouchableOpacity style={[styles.logoutBtn, { borderColor: theme.border }]} onPress={logout} activeOpacity={0.7}>
            <Ionicons name="log-out-outline" size={22} color="#ff3333" style={{ marginRight: 8 }} />
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>

          <View style={{ height: 100 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* --- THE NEW COLOR PICKER MODAL --- */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isColorModalVisible}
        onRequestClose={() => setColorModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Pick Accent Color</Text>

            <View style={styles.swatchRow}>
              {ACCENT_PRESETS.map((c) => {
                const selected = accentColor?.toLowerCase() === c.toLowerCase();
                return (
                  <TouchableOpacity
                    key={c}
                    onPress={() => updateAccent(c)}
                    style={[
                      styles.swatchCircle,
                      { backgroundColor: c },
                      selected && { borderWidth: 3, borderColor: theme.text }
                    ]}
                  />
                );
              })}
            </View>

            <View style={styles.wheelWrapper}>
              <ColorPicker
                color={accentColor}
                onColorChangeComplete={(color) => updateAccent(color)}
                thumbSize={30}
                sliderSize={30}
                noSnap={true}
                row={false}
              />
            </View>

            <TouchableOpacity
              style={[styles.closeModalBtn, { backgroundColor: accentColor }]}
              onPress={() => setColorModalVisible(false)}
            >
              <Text style={styles.closeModalText}>DONE</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- CHANGE PASSWORD MODAL --- */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isPasswordModalVisible}
        onRequestClose={() => setPasswordModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Change Password</Text>

            <TextInput
              style={[
                styles.nameInput,
                { color: theme.text, borderColor: theme.border, borderWidth: 1, padding: 15, borderRadius: 12, marginBottom: 20, textAlign: 'left', minWidth: '100%' }
              ]}
              placeholder="Enter new password"
              placeholderTextColor={theme.textDim}
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />

            {!!passwordFeedback.text && (
              <Text style={{
                color: passwordFeedback.type === 'success' ? '#00cc66' : '#ff3333',
                fontSize: 13,
                fontWeight: '700',
                textAlign: 'center',
                marginBottom: 14,
              }}>
                {passwordFeedback.text}
              </Text>
            )}

            <TouchableOpacity
              style={[styles.closeModalBtn, { backgroundColor: accentColor }]}
              onPress={async () => {
                if (newPassword.length < 6) {
                  setPasswordFeedback({ type: 'error', text: 'Password must be at least 6 characters.' });
                  return;
                }
                const res = await changeUserPassword(newPassword);
                if (res.success) {
                  setPasswordFeedback({ type: 'success', text: 'Password updated successfully!' });
                  setNewPassword('');
                  setTimeout(() => {
                    setPasswordModalVisible(false);
                    setPasswordFeedback({ type: '', text: '' });
                  }, 900);
                } else {
                  setPasswordFeedback({
                    type: 'error',
                    text: res.error || 'Failed to update password. You may need to log out and log back in.',
                  });
                }
              }}
            >
              <Text style={styles.closeModalText}>UPDATE PASSWORD</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ marginTop: 20, alignItems: 'center' }}
              onPress={() => setPasswordModalVisible(false)}
            >
              <Text style={{ color: theme.textDim, fontWeight: '700' }}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- PRIOR ATTENDANCE MODAL --- */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isPriorModalVisible}
        onRequestClose={() => setPriorModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>📊 Prior Attendance</Text>
            <Text style={{ color: theme.textDim, fontSize: 13, fontWeight: '600', textAlign: 'center', marginTop: -20, marginBottom: 24, lineHeight: 20 }}>
              Switching from another app? Enter your current attendance % — we'll auto-calculate the rest from your timetable.
            </Text>

            {/* Single large % input */}
            <Text style={{ color: theme.textDim, fontSize: 11, fontWeight: '800', letterSpacing: 0.4, marginBottom: 10, textAlign: 'center' }}>YOUR CURRENT ATTENDANCE</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12 }}>
              <TextInput
                style={[styles.nameInput, { color: theme.text, borderColor: accentColor, borderWidth: 1.5, padding: 14, borderRadius: 14, textAlign: 'center', fontSize: 52, fontWeight: '900', minWidth: 140 }]}
                placeholder="72"
                placeholderTextColor={theme.textDim}
                keyboardType="number-pad"
                maxLength={3}
                value={priorPctInput}
                onChangeText={(text) => {
                  setPriorPctInput(text.replace(/[^0-9]/g, ''));
                  if (priorError) setPriorError('');
                }}
              />
              <Text style={{ color: accentColor, fontSize: 36, fontWeight: '900' }}>%</Text>
            </View>

            {!!priorError && (
              <Text style={{ color: '#ff3333', fontSize: 12, fontWeight: '700', textAlign: 'center', marginBottom: 12 }}>
                {priorError}
              </Text>
            )}

            <View style={{ backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 12, marginBottom: 20, alignItems: 'center' }}>
              <Text style={{ color: theme.textDim, fontWeight: '700', fontSize: 12 }}>
                ✨ We'll calculate the class count from your timetable automatically.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.closeModalBtn, { backgroundColor: accentColor }]}
              onPress={savePriorAttendance}
            >
              <Text style={styles.closeModalText}>SAVE</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ marginTop: 16, alignItems: 'center' }}
              onPress={() => {
                updateInitialAttendance(0);
                setPriorModalVisible(false);
              }}
            >
              <Text style={{ color: '#ff3333', fontWeight: '700', fontSize: 13 }}>Reset to 0 (start fresh)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ marginTop: 16, alignItems: 'center' }}
              onPress={() => setPriorModalVisible(false)}
            >
              <Text style={{ color: theme.textDim, fontWeight: '700' }}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- START FRESH / RESET SEMESTER MODAL --- */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isResetModalVisible}
        onRequestClose={() => !isResetting && setResetModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: '#ff3333' }]}>Start Fresh Semester?</Text>
            <Text style={{ color: theme.textDim, fontSize: 14, fontWeight: '600', textAlign: 'center', marginTop: -12, marginBottom: 24, lineHeight: 21 }}>
              This clears all marked attendance, prior % offset, subject swaps, notes, and holiday overrides so you start fresh from {semesterStart || '2026-11-24'}.
            </Text>

            <TouchableOpacity
              style={[styles.closeModalBtn, { backgroundColor: '#ff3333', opacity: isResetting ? 0.6 : 1 }]}
              disabled={isResetting}
              onPress={async () => {
                setIsResetting(true);
                try {
                  await resetSemesterData(semesterStart);
                  setResetModalVisible(false);
                } finally {
                  setIsResetting(false);
                }
              }}
            >
              <Text style={styles.closeModalText}>{isResetting ? 'RESETTING...' : 'RESET & START FRESH'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ marginTop: 18, alignItems: 'center' }}
              disabled={isResetting}
              onPress={() => setResetModalVisible(false)}
            >
              <Text style={{ color: theme.textDim, fontWeight: '700' }}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, paddingBottom: 20, paddingTop: 10 },
  headerTitle: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  content: { flex: 1, paddingHorizontal: 20 },

  userCard: { alignItems: 'center', justifyContent: 'center', marginBottom: 35, marginTop: 10 },
  avatar: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { fontSize: 36, fontWeight: '900', color: '#fff' },
  userName: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },

  sectionTitle: { fontSize: 14, fontWeight: '700', letterSpacing: 0.5, marginBottom: 8, marginLeft: 16 },
  settingsBlock: { borderRadius: 24, overflow: 'hidden', marginBottom: 32 },

  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 },
  settingLabelContainer: { flexDirection: 'row', alignItems: 'center', flexShrink: 0, marginRight: 12 },
  settingIcon: { marginRight: 14 },
  settingLabel: { fontSize: 16, fontWeight: '500' },
  settingContent: { flex: 1, minWidth: 0, alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden' },
  saturdayRow: { paddingVertical: 14, paddingHorizontal: 16 },
  saturdayPillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },

  textInput: { fontSize: 16, textAlign: 'right', padding: 0, width: '100%', paddingVertical: 4 },

  satPill: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, marginLeft: 8 },
  satPillText: { fontSize: 13, fontWeight: '600' },

  colorPreviewBtn: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 3 },

  logoutBtn: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    paddingVertical: 16,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 1,
  },
  logoutText: { color: '#ff3333', fontSize: 16, fontWeight: '700' },

  // MODAL STYLES
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { padding: 30, paddingBottom: 50, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderWidth: 1, borderBottomWidth: 0 },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 20, textAlign: 'center' },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginBottom: 16 },
  swatchCircle: { width: 32, height: 32, borderRadius: 16 },
  wheelWrapper: { height: 280, paddingHorizontal: 10, marginBottom: 24 },
  closeModalBtn: { paddingVertical: 16, borderRadius: 24, alignItems: 'center' },
  closeModalText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
});