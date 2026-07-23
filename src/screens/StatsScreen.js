import React, { useContext, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppContext } from '../context/AppContext';

const { width } = Dimensions.get('window');

// The new V Semester Timetable Data embedded to map specific class IDs to Subject Names
const WEEKLY_SCHEDULE = {
  Mon: [
    { id: 'm1', subject: 'OS' }, { id: 'm2', subject: 'VI / DE LAB' }, { id: 'm3', subject: 'AJP LAB' }, { id: 'm4', subject: 'STUDENT ACTIVITIES' }
  ],
  Tue: [
    { id: 't1', subject: 'AJP' }, { id: 't2', subject: 'ATCD' }, { id: 't3', subject: 'CN' }, { id: 't4', subject: 'DWDM' }, { id: 't5', subject: 'ENT / IIOT' }, { id: 't6', subject: 'STUDENT ACTIVITIES' }
  ],
  Wed: [
    { id: 'w1', subject: 'T&P' }, { id: 'w2', subject: 'DWDM' }, { id: 'w3', subject: 'AJP' }, { id: 'w4', subject: 'CODING TRAINING' }, { id: 'w5', subject: 'STUDENT ACTIVITIES' }
  ],
  Thu: [
    { id: 'th1', subject: 'CN' }, { id: 'th2', subject: 'ATCD' }, { id: 'th3', subject: 'OS' }, { id: 'th4', subject: 'AJP' }, { id: 'th5', subject: 'ENT / IIOT' }, { id: 'th6', subject: 'STUDENT ACTIVITIES' }
  ],
  Fri: [
    { id: 'f1', subject: 'ENT / IIOT' }, { id: 'f2', subject: 'ATCD' }, { id: 'f3', subject: 'DWDM' }, { id: 'f4', subject: 'OS' }, { id: 'f5', subject: 'CN' }, { id: 'f6', subject: 'STUDENT ACTIVITIES' }
  ],
  Sat: [
    { id: 's1', subject: 'STUDENT CERTIFICATIONS / ACTIVITIES' }, { id: 's2', subject: 'STUDENT CERTIFICATIONS / ACTIVITIES' }
  ]
};

export default function StatsScreen() {
  const { 
    theme, 
    accentColor, 
    themeMode,
    markedClasses,
    target 
  } = useContext(AppContext);

  const [selectedMonths, setSelectedMonths] = useState([]);

  // 1. Get unique months
  const availableMonths = useMemo(() => {
    const months = new Set();
    Object.keys(markedClasses).forEach((key) => {
      const dateStr = key.split('_')[0];
      const date = new Date(dateStr);
      if (!isNaN(date)) {
        months.add(`${date.toLocaleString('default', { month: 'short' })} ${date.getFullYear()}`);
      }
    });
    return Array.from(months).sort((a, b) => new Date(a) - new Date(b)).reverse();
  }, [markedClasses]);

  // 2. Toggle month
  const toggleMonth = (month) => {
    setSelectedMonths(prev => 
      prev.includes(month) ? prev.filter(m => m !== month) : [...prev, month]
    );
  };

  // 3. Overall Stats & Subject-Specific Stats Logic
  const { stats, subjectStats } = useMemo(() => {
    const isFiltered = selectedMonths.length > 0;
    let attended = 0;
    let conducted = 0;
    const subStats = {};

    Object.entries(markedClasses).forEach(([key, status]) => {
      const dateStr = key.split('_')[0];
      const itemId = key.split('_')[1];
      const date = new Date(dateStr);
      const monthYear = `${date.toLocaleString('default', { month: 'short' })} ${date.getFullYear()}`;

      if (!isFiltered || selectedMonths.includes(monthYear)) {
        conducted++;
        if (status === 'attended') attended++;

        // Map the ID to the specific Subject from the new timetable
        let subjectName = 'General Class';
        for (const day in WEEKLY_SCHEDULE) {
          const session = WEEKLY_SCHEDULE[day].find(s => s.id === itemId);
          if (session) {
            subjectName = session.subject;
            break;
          }
        }

        if (!subStats[subjectName]) subStats[subjectName] = { attended: 0, conducted: 0 };
        subStats[subjectName].conducted++;
        if (status === 'attended') subStats[subjectName].attended++;
      }
    });

    const percentage = conducted === 0 ? 0 : ((attended / conducted) * 100);
    
    // Calculate Classes Needed
    let classesNeeded = 0;
    if (percentage < target) {
      const t = target / 100;
      classesNeeded = Math.max(0, Math.ceil((t * conducted - attended) / (1 - t)));
    }

    // Convert subject stats to a sorted array
    const subjectArray = Object.keys(subStats).map(sub => {
      const data = subStats[sub];
      return { 
        subject: sub, 
        ...data, 
        percentage: data.conducted === 0 ? 0 : (data.attended / data.conducted) * 100 
      };
    }).sort((a, b) => b.percentage - a.percentage); // Sort highest to lowest

    return { 
      stats: { attended, conducted, missed: conducted - attended, percentage, classesNeeded },
      subjectStats: subjectArray
    };
  }, [markedClasses, selectedMonths, target]);

  const isDanger = stats.percentage < target && stats.conducted > 0;
  const progressWidth = stats.conducted === 0 ? 0 : (Math.min(stats.percentage, 100) / 100) * (width - 48);
  const targetLinePosition = (target / 100) * (width - 48);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} /> 
      
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Analytics.</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        
        <Text style={[styles.sectionTitle, { color: theme.textDim, marginBottom: 15 }]}>FILTER BY MONTH</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.monthScroll}>
          {availableMonths.map(month => (
            <TouchableOpacity 
              key={month}
              style={[
                styles.monthPill, 
                { backgroundColor: selectedMonths.includes(month) ? accentColor : theme.surface, borderColor: theme.border }
              ]}
              onPress={() => toggleMonth(month)}
            >
              <Text style={[styles.monthText, { color: selectedMonths.includes(month) ? '#fff' : theme.text }]}>
                {month}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.heroSection}>
          <Text style={[styles.heroText, { color: isDanger ? '#ff3333' : accentColor }]}>
            {stats.percentage.toFixed(1)}%
          </Text>
          <Text style={[styles.heroSub, { color: theme.textDim }]}>
            {selectedMonths.length > 0 ? 'SELECTED PERIOD' : 'OVERALL ATTENDANCE'}
          </Text>
        </View>

        <View style={styles.barContainer}>
          <View style={[styles.track, { backgroundColor: theme.surface }]}>
            <View 
              style={[
                styles.fill, 
                { width: progressWidth, backgroundColor: isDanger ? '#ff3333' : accentColor }
              ]} 
            />
            <View style={[styles.targetLine, { left: targetLinePosition }]} />
          </View>
          <View style={styles.barLabels}>
            <Text style={[styles.label, { color: theme.textDim }]}>0%</Text>
            <Text style={[styles.label, { color: theme.text, fontWeight: '900' }]}>TARGET: {target}%</Text>
            <Text style={[styles.label, { color: theme.textDim }]}>100%</Text>
          </View>
        </View>

        <View style={styles.grid}>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Text style={[styles.cardValue, { color: theme.text }]}>{stats.conducted}</Text>
            <Text style={[styles.cardLabel, { color: theme.textDim }]}>TOTAL CLASSES</Text>
          </View>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Text style={[styles.cardValue, { color: accentColor }]}>{stats.attended}</Text>
            <Text style={[styles.cardLabel, { color: theme.textDim }]}>ATTENDED</Text>
          </View>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Text style={[styles.cardValue, { color: '#ff3333' }]}>{stats.missed}</Text>
            <Text style={[styles.cardLabel, { color: theme.textDim }]}>BUNKED</Text>
          </View>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Text style={[styles.cardValue, { color: isDanger ? '#ff3333' : theme.text }]}>
              {isDanger ? stats.classesNeeded : '0'}
            </Text>
            <Text style={[styles.cardLabel, { color: theme.textDim }]}>REQ. TO TARGET</Text>
          </View>
        </View>

        <View style={[styles.statusBanner, { backgroundColor: isDanger ? theme.dangerBG : theme.surface, borderColor: isDanger ? '#ff3333' : theme.border }]}>
          <Text style={[styles.statusTitle, { color: isDanger ? '#ff3333' : accentColor }]}>
            {isDanger ? 'STATUS: CRITICAL' : 'STATUS: SAFE'}
          </Text>
          <Text style={[styles.statusText, { color: theme.text }]}>
            {isDanger 
              ? `You are currently dropping below your ${target}% threshold. You must attend the next ${stats.classesNeeded} classes consecutively to recover.` 
              : `You are maintaining your target well for this period. Keep up the momentum!`}
          </Text>
        </View>

        {/* New Subject Breakdown Section based on the updated V Semester Timetable */}
        {subjectStats.length > 0 && (
          <View style={styles.subjectBreakdownContainer}>
            <Text style={[styles.sectionTitle, { color: theme.textDim, marginBottom: 15 }]}>SUBJECT BREAKDOWN</Text>
            {subjectStats.map((item, index) => {
              const isSubDanger = item.percentage < target;
              return (
                <View key={index} style={[styles.subjectCard, { backgroundColor: 'rgba(255, 255, 255, 0.05)', borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                  <View style={styles.subjectRow}>
                    <Text style={[styles.subjectName, { color: theme.text }]}>{item.subject}</Text>
                    <Text style={[styles.subjectPct, { color: isSubDanger ? '#ff3333' : accentColor }]}>
                      {item.percentage.toFixed(0)}%
                    </Text>
                  </View>
                  <Text style={[styles.subjectSubtext, { color: theme.textDim }]}>
                    Attended {item.attended} of {item.conducted} classes
                  </Text>
                  <View style={[styles.miniTrack, { backgroundColor: theme.background }]}>
                    <View style={[styles.miniFill, { width: `${item.percentage}%`, backgroundColor: isSubDanger ? '#ff3333' : accentColor }]} />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, paddingBottom: 10, paddingTop: 10 },
  headerTitle: { fontFamily: 'BebasNeue', fontSize: 48, letterSpacing: 1 },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  sectionTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  monthScroll: { marginBottom: 30, flexGrow: 0 },
  monthPill: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 20, marginRight: 10, borderWidth: 1 },
  monthText: { fontWeight: '800', fontSize: 12 },
  heroSection: { alignItems: 'center', marginBottom: 40 },
  heroText: { fontFamily: 'BebasNeue', fontSize: 96, letterSpacing: 2, lineHeight: 100 },
  heroSub: { fontSize: 14, fontWeight: '800', letterSpacing: 2, marginTop: -5 },
  barContainer: { marginBottom: 40 },
  track: { height: 24, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  fill: { height: '100%', borderRadius: 12 },
  targetLine: { position: 'absolute', top: -5, bottom: -5, width: 4, backgroundColor: '#ffffff', borderRadius: 2, zIndex: 10 },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  label: { fontSize: 12, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 40 },
  card: { width: '47%', padding: 20, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  cardValue: { fontFamily: 'BebasNeue', fontSize: 42, marginBottom: 4 },
  cardLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  statusBanner: { padding: 24, borderRadius: 24, borderWidth: 1, marginBottom: 40 },
  statusTitle: { fontFamily: 'BebasNeue', fontSize: 28, letterSpacing: 1, marginBottom: 8 },
  statusText: { fontSize: 14, fontWeight: '600', lineHeight: 22 },
  
  // New Subject Breakdown Styles
  subjectBreakdownContainer: { marginBottom: 20 },
  subjectCard: { padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 12 },
  subjectRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  subjectName: { fontSize: 16, fontWeight: 'bold' },
  subjectPct: { fontSize: 18, fontWeight: '900', fontFamily: 'BebasNeue', letterSpacing: 1 },
  subjectSubtext: { fontSize: 12, marginBottom: 12 },
  miniTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  miniFill: { height: '100%', borderRadius: 3 }
});