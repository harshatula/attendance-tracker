import React, { useContext } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppContext } from '../context/AppContext';

export default function HomeScreen() {
  const { 
    userName, theme, accentColor, themeMode, 
    target, attended, conducted, overallAttendance, classesNeeded 
  } = useContext(AppContext);

  // --- SAFETY NETS ---
  // These guarantee we always have a real number, even if context is delayed
  const safeOverall = typeof overallAttendance === 'number' ? overallAttendance : 0;
  const safeConducted = typeof conducted === 'number' ? conducted : 0;
  const safeAttended = typeof attended === 'number' ? attended : 0;
  const safeTarget = typeof target === 'number' ? target : 75;
  const safeClassesNeeded = typeof classesNeeded === 'number' ? classesNeeded : 0;
  
  // Safe UI Variables
  const currentTheme = theme || { background: '#000000', surface: '#111111', text: '#ffffff', textDim: '#888888', border: '#222222', dangerBG: 'rgba(255, 51, 51, 0.1)' };
  const activeAccent = accentColor || '#ff3333';
  const displayName = userName || 'Student';

  let safeBunks = 0;
  if (safeConducted > 0 && safeOverall >= safeTarget) {
    safeBunks = Math.floor((safeAttended / (safeTarget / 100)) - safeConducted);
  }

  const isDanger = safeOverall < safeTarget;
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.background }]} edges={['top']}>
      <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} />
      
      <View style={styles.header}>
        <Text style={[styles.greeting, { color: currentTheme.textDim }]}>WELCOME BACK,</Text>
        <Text style={[styles.userName, { color: currentTheme.text }]} numberOfLines={1}>{displayName}.</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* HERO CARD */}
        <View style={[styles.heroCard, { backgroundColor: currentTheme.surface, borderColor: currentTheme.border }]}>
           <Text style={[styles.heroLabel, { color: currentTheme.textDim }]}>CURRENT ATTENDANCE</Text>
           <Text style={[styles.heroValue, { color: isDanger ? '#ff3333' : activeAccent }]}>
             {safeOverall.toFixed(1)}%
           </Text>
           <Text style={[styles.targetText, { color: currentTheme.text }]}>Target: {safeTarget}%</Text>
        </View>

        {/* ACTION PLAN BANNER */}
        <Text style={[styles.sectionTitle, { color: currentTheme.textDim }]}>YOUR ACTION PLAN</Text>
        
        {safeConducted === 0 ? (
          <View style={[styles.insightBanner, { backgroundColor: currentTheme.surface, borderColor: currentTheme.border }]}>
             <Text style={[styles.insightTitle, { color: currentTheme.text }]}>NO DATA YET</Text>
             <Text style={[styles.insightText, { color: currentTheme.textDim }]}>
               Attend your first class to generate your personalized action plan.
             </Text>
          </View>
        ) : isDanger ? (
          <View style={[styles.insightBanner, { backgroundColor: currentTheme.dangerBG, borderColor: '#ff3333' }]}>
             <Text style={[styles.insightTitle, { color: '#ff3333' }]}>⚠️ CRITICAL ZONE</Text>
             <Text style={[styles.insightText, { color: currentTheme.text }]}>
               You are falling behind. You must attend the next <Text style={{fontWeight: '900', color: '#ff3333'}}>{safeClassesNeeded}</Text> classes consecutively to safely reach your {safeTarget}% goal.
             </Text>
          </View>
        ) : (
          <View style={[styles.insightBanner, { backgroundColor: 'rgba(0, 204, 102, 0.1)', borderColor: '#00cc66' }]}>
             <Text style={[styles.insightTitle, { color: '#00cc66' }]}>✅ SAFE ZONE</Text>
             <Text style={[styles.insightText, { color: currentTheme.text }]}>
               You are maintaining your target! You currently have <Text style={{fontWeight: '900', color: '#00cc66'}}>{safeBunks}</Text> safe bunks available before you drop below {safeTarget}%.
             </Text>
          </View>
        )}

        {/* SYSTEM STATUS */}
        <Text style={[styles.sectionTitle, { color: currentTheme.textDim, marginTop: 20 }]}>SYSTEM STATUS</Text>
        
        <View style={[styles.statusCard, { backgroundColor: currentTheme.surface }]}>
            <View style={styles.statusRow}>
               <View style={[styles.statusDot, { backgroundColor: activeAccent }]} />
               <Text style={[styles.statusText, { color: currentTheme.text }]}>Cloud Sync Active</Text>
            </View>
            <View style={styles.statusRow}>
               <View style={[styles.statusDot, { backgroundColor: '#00cc66' }]} />
               <Text style={[styles.statusText, { color: currentTheme.text }]}>Database Connected</Text>
            </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 10 },
  greeting: { fontSize: 12, fontWeight: '900', letterSpacing: 2 },
  userName: { fontFamily: 'BebasNeue', fontSize: 48, letterSpacing: 1, marginTop: -5 },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 10 },
  heroCard: { padding: 30, borderRadius: 24, borderWidth: 1, alignItems: 'center', marginBottom: 40 },
  heroLabel: { fontSize: 12, fontWeight: '900', letterSpacing: 2, marginBottom: 5 },
  heroValue: { fontFamily: 'BebasNeue', fontSize: 72, letterSpacing: 2, lineHeight: 75 },
  targetText: { fontSize: 14, fontWeight: '700', marginTop: 5 },
  sectionTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 2, marginBottom: 12, marginLeft: 10 },
  insightBanner: { padding: 20, borderRadius: 20, borderWidth: 1, marginBottom: 20 },
  insightTitle: { fontFamily: 'BebasNeue', fontSize: 26, letterSpacing: 1, marginBottom: 8 },
  insightText: { fontSize: 15, fontWeight: '600', lineHeight: 22 },
  statusCard: { padding: 20, borderRadius: 20, gap: 12 },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },
  statusText: { fontSize: 14, fontWeight: '700' },
});