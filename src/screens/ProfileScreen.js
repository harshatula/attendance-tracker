import React, { useContext, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, TextInput, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import ColorPicker from 'react-native-wheel-color-picker';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { AppContext } from '../context/AppContext';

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
    section,
    updateSection,
    initialAttended,
    initialConducted,
    updateInitialAttendance,
  } = useContext(AppContext);

  const [isColorModalVisible, setColorModalVisible] = useState(false);
  const [isPasswordModalVisible, setPasswordModalVisible] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  // Prior attendance modal
  const [isPriorModalVisible, setPriorModalVisible] = useState(false);
  const [priorPctInput, setPriorPctInput] = useState('');

  const openPriorModal = () => {
    const existingPct = initialConducted > 0
      ? Math.round((initialAttended / initialConducted) * 100).toString()
      : '';
    setPriorPctInput(existingPct);
    setPriorModalVisible(true);
  };

  const savePriorAttendance = () => {
    const pct = Number(priorPctInput);
    if (pct >= 0 && pct <= 100) {
      updateInitialAttendance(pct);
    }
    setPriorModalVisible(false);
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
                value={userName}
                onChangeText={updateUserName}
                placeholder="Enter name"
                placeholderTextColor={theme.textDim}
                returnKeyType="done"
                autoCorrect={false}
              />
            </SettingRow>

            <SettingRow icon="flag-outline" label="Target (%)" borderBottom={true} theme={theme}>
              <TextInput 
                style={[styles.textInput, { color: accentColor, fontWeight: '900' }]}
                value={target ? target.toString() : ''}
                onChangeText={(text) => {
                  const num = parseInt(text.replace(/[^0-9]/g, ''), 10);
                  if (!isNaN(num) && num <= 100) updateTarget(num);
                  else if (text === '') updateTarget(0);
                }}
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

            <SettingRow icon="calendar-outline" label="Saturday Mirrors" borderBottom={false} theme={theme}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 5 }}>
                {SATURDAY_OPTIONS.map((day) => {
                  const isActive = saturdaySchedule === day;
                  return (
                    <TouchableOpacity
                      key={day}
                      style={[
                        styles.satPill,
                        { backgroundColor: isActive ? accentColor : 'transparent' }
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
              </ScrollView>
            </SettingRow>

          </View>

          {/* SEMESTER DETAILS SECTION */}
          <Text style={[styles.sectionTitle, { color: accentColor }]}>Semester Schedule</Text>
          <View style={[styles.settingsBlock, { backgroundColor: theme.surface }]}>
            
            <SettingRow icon="school-outline" label="Semester Name" borderBottom={true} theme={theme}>
              <TextInput 
                style={[styles.textInput, { color: theme.text }]}
                value={semesterName}
                onChangeText={updateSemesterName}
                placeholder="e.g. Semester VI"
                placeholderTextColor={theme.textDim}
                returnKeyType="done"
                autoCorrect={false}
              />
            </SettingRow>

            <SettingRow icon="play-circle-outline" label="Start Date" borderBottom={true} theme={theme}>
              <TouchableOpacity onPress={() => setShowStartPicker(true)}>
                <Text style={[styles.textInput, { color: semesterStart ? theme.text : theme.textDim, marginTop: 4 }]}>
                  {semesterStart || 'Select Date'}
                </Text>
              </TouchableOpacity>
              {showStartPicker && (
                <DateTimePicker
                  value={semesterStart ? new Date(semesterStart) : new Date()}
                  mode="date"
                  display="default"
                  onChange={(event, selectedDate) => {
                    setShowStartPicker(Platform.OS === 'ios'); // keep open on iOS if needed, but default dismisses on Android
                    if (event.type === 'set' || event.type === 'dismissed') {
                        setShowStartPicker(false);
                    }
                    if (selectedDate && event.type === 'set') {
                      updateSemesterStart(selectedDate.toISOString().split('T')[0]);
                    }
                  }}
                />
              )}
            </SettingRow>

            <SettingRow icon="stop-circle-outline" label="End Date" borderBottom={false} theme={theme}>
              <TouchableOpacity onPress={() => setShowEndPicker(true)}>
                <Text style={[styles.textInput, { color: semesterEnd ? theme.text : theme.textDim, marginTop: 4 }]}>
                  {semesterEnd || 'Optional'}
                </Text>
              </TouchableOpacity>
              {showEndPicker && (
                <DateTimePicker
                  value={semesterEnd ? new Date(semesterEnd) : new Date()}
                  mode="date"
                  display="default"
                  onChange={(event, selectedDate) => {
                    setShowEndPicker(Platform.OS === 'ios');
                    if (event.type === 'set' || event.type === 'dismissed') {
                        setShowEndPicker(false);
                    }
                    if (selectedDate && event.type === 'set') {
                      updateSemesterEnd(selectedDate.toISOString().split('T')[0]);
                    }
                  }}
                />
              )}
            </SettingRow>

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
              onPress={() => setPasswordModalVisible(true)}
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

            <TouchableOpacity 
              style={[styles.closeModalBtn, { backgroundColor: accentColor }]} 
              onPress={async () => {
                if (newPassword.length < 6) {
                  alert('Password must be at least 6 characters.');
                  return;
                }
                const res = await changeUserPassword(newPassword);
                if (res.success) {
                  alert('Password updated successfully!');
                  setPasswordModalVisible(false);
                  setNewPassword('');
                } else {
                  alert(res.error || 'Failed to update password. You may need to log out and log back in.');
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
                onChangeText={setPriorPctInput}
              />
              <Text style={{ color: accentColor, fontSize: 36, fontWeight: '900' }}>%</Text>
            </View>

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
  settingLabelContainer: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  settingIcon: { marginRight: 14 },
  settingLabel: { fontSize: 16, fontWeight: '500' },
  settingContent: { flex: 1, alignItems: 'flex-end', justifyContent: 'center' },
  
  textInput: { fontSize: 16, textAlign: 'right', padding: 0, minWidth: 100, paddingVertical: 4 },
  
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
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 30, textAlign: 'center' },
  wheelWrapper: { height: 300, paddingHorizontal: 10, marginBottom: 30 },
  closeModalBtn: { paddingVertical: 16, borderRadius: 24, alignItems: 'center' },
  closeModalText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
});