import React, { useContext, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, TextInput, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import ColorPicker from 'react-native-wheel-color-picker';
import { AppContext } from '../context/AppContext';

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
    saturdaySchedule,
    updateSaturdaySchedule 
  } = useContext(AppContext);

  // State to control the Color Picker Modal
  const [isColorModalVisible, setColorModalVisible] = useState(false);

  const isDarkMode = themeMode === 'dark';

  const handleThemeToggle = () => {
    updateTheme(isDarkMode ? 'light' : 'dark');
  };

  const SATURDAY_OPTIONS = ['Holiday', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const TARGET_SUGGESTIONS = [60, 65, 75, 80, 85, 90, 100];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} /> 
      
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Settings.</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* USER IDENTIFIER CARD */}
        <View style={[styles.userCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.userName, { color: theme.text }]} numberOfLines={1}>
            {userName}
          </Text>
        </View>

        {/* SETTINGS SECTION */}
        <Text style={[styles.sectionTitle, { color: theme.textDim }]}>PREFERENCES</Text>
        
        <View style={[styles.settingsBlock, { backgroundColor: theme.surface }]}>
          
          {/* DISPLAY NAME EDITOR */}
          <View style={[styles.settingRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <Text style={[styles.settingLabel, { color: theme.textDim }]}>Display Name</Text>
            <TextInput 
              style={[styles.nameInput, { color: theme.text }]}
              value={userName}
              onChangeText={updateUserName}
              placeholder="Enter name"
              placeholderTextColor={theme.textDim}
              returnKeyType="done"
              autoCorrect={false}
            />
          </View>

          {/* ATTENDANCE TARGET SELECTOR */}
          <View style={[styles.settingColumn, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
              <Text style={[styles.settingLabel, { color: theme.textDim }]}>Attendance Target (%)</Text>
              <TextInput 
                style={[styles.nameInput, { color: accentColor, minWidth: 60 }]}
                value={target ? target.toString() : ''}
                onChangeText={(text) => {
                  const num = parseInt(text.replace(/[^0-9]/g, ''), 10);
                  if (!isNaN(num) && num <= 100) updateTarget(num);
                  else if (text === '') updateTarget(0);
                }}
                keyboardType="number-pad"
                maxLength={3}
              />
            </View>
            
            <ScrollView 
              horizontal={true} 
              showsHorizontalScrollIndicator={false} 
              style={{ width: '100%' }}
              contentContainerStyle={styles.satScroll}
            >
              {TARGET_SUGGESTIONS.map((val) => {
                const isActive = target === val;
                return (
                  <TouchableOpacity
                    key={val}
                    style={[
                      styles.satPill,
                      { backgroundColor: isActive ? accentColor : theme.background, borderColor: theme.border }
                    ]}
                    onPress={() => updateTarget(val)}
                  >
                    <Text style={[
                      styles.satPillText,
                      { color: isActive ? theme.background : theme.text }
                    ]}>
                      {val}%
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* THEME TOGGLE */}
          <View style={[styles.settingRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <Text style={[styles.settingLabel, { color: theme.textDim }]}>Dark Mode</Text>
            <Switch 
              value={isDarkMode} 
              onValueChange={handleThemeToggle} 
              trackColor={{ false: theme.border, true: accentColor }}
              thumbColor={isDarkMode ? theme.background : theme.text}
            />
          </View>

          {/* SATURDAY MIRROR SELECTOR */}
          <View style={[styles.settingColumn, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <Text style={[styles.settingLabel, { color: theme.textDim, marginBottom: 15 }]}>Saturday Mirrors</Text>
            
            <ScrollView 
              horizontal={true} 
              showsHorizontalScrollIndicator={false} 
              style={{ width: '100%' }}
              contentContainerStyle={styles.satScroll}
            >
              {SATURDAY_OPTIONS.map((day) => {
                const isActive = saturdaySchedule === day;
                return (
                  <TouchableOpacity
                    key={day}
                    style={[
                      styles.satPill,
                      { backgroundColor: isActive ? accentColor : theme.background, borderColor: theme.border }
                    ]}
                    onPress={() => updateSaturdaySchedule(day)}
                  >
                    <Text style={[
                      styles.satPillText,
                      { color: isActive ? theme.background : theme.text }
                    ]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* APP ACCENT COLOR (MODAL TRIGGER) */}
          <View style={[styles.settingRow, { paddingVertical: 25 }]}>
            <Text style={[styles.settingLabel, { color: theme.textDim }]}>App Accent Color</Text>
            <TouchableOpacity 
              style={[styles.colorPreviewBtn, { backgroundColor: accentColor, borderColor: theme.border }]} 
              onPress={() => setColorModalVisible(true)}
            />
          </View>
        </View>

        {/* DANGER ZONE */}
        <Text style={[styles.sectionTitle, { color: theme.textDim, marginTop: 10 }]}>ACCOUNT</Text>
        
        <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.7}>
          <Text style={styles.logoutText}>LOG OUT</Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* --- THE NEW COLOR PICKER MODAL --- */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isColorModalVisible}
        onRequestClose={() => setColorModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Choose Accent Color</Text>
            
            <View style={styles.wheelWrapper}>
              <ColorPicker
                color={accentColor}
                onColorChangeComplete={(color) => updateAccent(color)} 
                thumbSize={30}
                sliderSize={20}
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

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, paddingBottom: 10, paddingTop: 10 },
  headerTitle: { fontFamily: 'BebasNeue', fontSize: 48, letterSpacing: 1 },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 10 },
  
  userCard: { padding: 30, borderRadius: 24, borderWidth: 1, marginBottom: 40, alignItems: 'center', justifyContent: 'center' },
  userName: { fontFamily: 'BebasNeue', fontSize: 48, letterSpacing: 1, marginBottom: 4, textAlign: 'center' },

  sectionTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 2, marginBottom: 12, marginLeft: 10 },
  settingsBlock: { borderRadius: 24, overflow: 'hidden', marginBottom: 40 },
  
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  settingLabel: { fontSize: 16, fontWeight: '700' },
  nameInput: { fontSize: 18, fontWeight: '800', textAlign: 'right', minWidth: 150, padding: 0 },
  
  settingColumn: { padding: 20, paddingTop: 20, paddingBottom: 25, width: '100%' },
  satScroll: { paddingRight: 40, paddingLeft: 2 },
  satPill: { paddingVertical: 12, paddingHorizontal: 22, borderRadius: 25, marginRight: 12, borderWidth: 1 },
  satPillText: { fontSize: 14, fontWeight: '800', textTransform: 'uppercase' },
  
  colorPreviewBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 5 },

  logoutBtn: { backgroundColor: '#ff3333', paddingVertical: 18, borderRadius: 16, alignItems: 'center', marginTop: 10 },
  logoutText: { color: '#ffffff', fontSize: 14, fontWeight: '900', letterSpacing: 2 },

  // MODAL STYLES
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { padding: 30, paddingBottom: 50, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderWidth: 1, borderBottomWidth: 0 },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 30, textAlign: 'center' },
  wheelWrapper: { height: 300, paddingHorizontal: 10, marginBottom: 30 },
  closeModalBtn: { paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  closeModalText: { color: '#ffffff', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
});