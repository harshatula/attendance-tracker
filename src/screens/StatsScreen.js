import React, { useContext, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import { AppContext } from '../context/AppContext';
import { SCHEDULES, DEFAULT_SECTION } from '../config/schedules';
import { parseLocalDate, isDateInSemester, estimateDaysNeeded, formatDaysLabel, toLocalDateId } from '../utils/semesterUtils';

const { width } = Dimensions.get('window');

export default function StatsScreen() {
  const { 
    theme, 
    accentColor, 
    themeMode,
    markedClasses,
    target,
    semesterName,
    semesterStart,
    semesterEnd,
    section,
    saturdaySchedule,
    dailyConfigs,
    initialAttended,
    initialConducted,
  } = useContext(AppContext);
  const navigation = useNavigation();

  const [selectedMonths, setSelectedMonths] = useState([]);

  // 1. Get unique months within the active semester
  const availableMonths = useMemo(() => {
    const monthsMap = new Map();
    Object.keys(markedClasses).forEach((key) => {
      const dateStr = key.split('_')[0];
      if (!isDateInSemester(dateStr, semesterStart, semesterEnd)) return;
      const date = parseLocalDate(dateStr);
      if (!isNaN(date.getTime())) {
        const label = `${date.toLocaleString('en-US', { month: 'short' })} ${date.getFullYear()}`;
        const sortKey = date.getFullYear() * 100 + date.getMonth();
        monthsMap.set(label, sortKey);
      }
    });
    return Array.from(monthsMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([label]) => label);
  }, [markedClasses, semesterStart, semesterEnd]);

  // 2. Toggle month
  const toggleMonth = (month) => {
    setSelectedMonths(prev => 
      prev.includes(month) ? prev.filter(m => m !== month) : [...prev, month]
    );
  };

  const { stats, subjectStats, currentStreak } = useMemo(() => {
    const isFiltered = selectedMonths.length > 0;
    let attended = 0;
    let conducted = 0;
    const subStats = {};

    Object.entries(markedClasses).forEach(([key, status]) => {
      const parts = key.split('_');
      const dateStr = parts[0];
      if (!isDateInSemester(dateStr, semesterStart, semesterEnd)) return;
      const itemId = parts.slice(1).join('_');
      const date = parseLocalDate(dateStr);
      const monthYear = `${date.toLocaleString('en-US', { month: 'short' })} ${date.getFullYear()}`;

      if (!isFiltered || selectedMonths.includes(monthYear)) {
        let weight = 1;
        let subjectName = 'General Class';
        
        const userSchedule = SCHEDULES[section || DEFAULT_SECTION] || SCHEDULES.B;
        if (userSchedule) {
          for (const day in userSchedule) {
            const session = userSchedule[day].find(s => s.id === itemId);
            if (session) {
              subjectName = session.subject;
              weight = session.type === 'Lab' ? 2 : 1;
              break;
            }
          }
        }

        conducted += weight;
        if (status === 'attended') attended += weight;

        if (!subStats[subjectName]) subStats[subjectName] = { attended: 0, conducted: 0 };
        subStats[subjectName].conducted += weight;
        if (status === 'attended') subStats[subjectName].attended += weight;
      }
    });

    // Add prior attendance offset ONLY when:
    //  - No month filter is active (showing the full semester overview), AND
    //  - The user actually entered prior attendance (initialConducted > 0)
    const hasPrior = !isFiltered && (initialConducted || 0) > 0;
    const finalAttended = hasPrior ? attended + initialAttended : attended;
    const finalConducted = hasPrior ? conducted + initialConducted : conducted;

    const percentage = finalConducted === 0 ? 0 : ((finalAttended / finalConducted) * 100);
    
    // Calculate Classes Needed
    let classesNeeded = 0;
    if (percentage < target) {
      const t = target / 100;
      classesNeeded = Math.max(0, Math.ceil((t * finalConducted - finalAttended) / (1 - t)));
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

    // 4. Calculate Current Streak (within current semester)
    const classesByDate = {};
    Object.entries(markedClasses).forEach(([key, status]) => {
      const dateStr = key.split('_')[0];
      if (!isDateInSemester(dateStr, semesterStart, semesterEnd)) return;
      if (!classesByDate[dateStr]) classesByDate[dateStr] = [];
      classesByDate[dateStr].push(status);
    });

    // Sort dates descending (most recent first)
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    const sortedDates = Object.keys(classesByDate)
      .filter(date => parseLocalDate(date) <= todayEnd)
      .sort((a, b) => parseLocalDate(b) - parseLocalDate(a));

    let currentStreak = 0;
    for (const date of sortedDates) {
      const statuses = classesByDate[date];
      if (statuses.includes('absent')) {
        break; // Streak broken
      }
      if (statuses.includes('attended')) {
        currentStreak++;
      }
    }

    return { 
      stats: { attended: finalAttended, conducted: finalConducted, missed: finalConducted - finalAttended, percentage, classesNeeded },
      subjectStats: subjectArray,
      currentStreak
    };
  }, [markedClasses, selectedMonths, target, section, initialAttended, initialConducted, semesterStart, semesterEnd]);

  const statsDaysNeeded = useMemo(
    () =>
      estimateDaysNeeded({
        classesNeeded: stats.classesNeeded,
        startDateStr: toLocalDateId(new Date()),
        section,
        saturdaySchedule,
        dailyConfigs,
        markedClasses,
      }),
    [stats.classesNeeded, section, saturdaySchedule, dailyConfigs, markedClasses]
  );

  const isDanger = stats.percentage < target && stats.conducted > 0;

  let safeBunks = 0;
  if (stats.conducted > 0 && stats.percentage >= target) {
    safeBunks = Math.floor((stats.attended / (target / 100)) - stats.conducted);
  }

  const progressWidth = stats.conducted === 0 ? 0 : (Math.min(stats.percentage, 100) / 100) * (width - 48);
  const targetLinePosition = (target / 100) * (width - 48);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} /> 
      
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Analytics.</Text>
        <View style={[styles.streakBadge, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={styles.streakEmoji}>🔥</Text>
          <Text style={[styles.streakText, { color: theme.text }]}>
            {stats.conducted === 0 ? 0 : currentStreak} Day Streak
          </Text>
        </View>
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
            {selectedMonths.length > 0 ? 'SELECTED PERIOD' : `${(semesterName || 'OVERALL').toUpperCase()} ATTENDANCE`}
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
          <TouchableOpacity 
            style={[styles.card, { backgroundColor: theme.surface }]}
            onPress={() => navigation.navigate('BunkedDetails')}
            activeOpacity={0.7}
          >
            <Text style={[styles.cardValue, { color: '#ff3333' }]}>{stats.missed}</Text>
            <Text style={[styles.cardLabel, { color: theme.textDim }]}>BUNKED</Text>
          </TouchableOpacity>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Text style={[styles.cardValue, { color: isDanger ? '#ff3333' : theme.text }]}>
              {isDanger ? (
                <>
                  {stats.classesNeeded}{' '}
                  <Text style={{ fontSize: 20, color: theme.textDim }}>
                    ({formatDaysLabel(statsDaysNeeded)})
                  </Text>
                </>
              ) : '0'}
            </Text>
            <Text style={[styles.cardLabel, { color: theme.textDim }]}>REQ. TO TARGET</Text>
          </View>
        </View>

        <View style={[styles.statusBanner, { backgroundColor: isDanger ? theme.dangerBG : 'rgba(0, 204, 102, 0.05)', borderColor: isDanger ? '#ff3333' : '#00cc66' }]}>
          <Text style={[styles.statusTitle, { color: isDanger ? '#ff3333' : '#00cc66' }]}>
            {isDanger ? '⚠️ CRITICAL ZONE' : '🏦 BUNKING BANK'}
          </Text>
          {isDanger ? (
            <Text style={[styles.statusText, { color: theme.text }]}>
              You are currently dropping below your {target}% threshold. You must attend the next <Text style={{fontWeight: '900', color: '#ff3333'}}>{stats.classesNeeded} {stats.classesNeeded === 1 ? 'class' : 'classes'} ({formatDaysLabel(statsDaysNeeded)})</Text> consecutively to recover.
            </Text>
          ) : (
            <View>
              <Text style={{ fontFamily: 'BebasNeue', fontSize: 32, color: '#00cc66', marginBottom: 12, marginTop: -4 }}>
                {safeBunks} <Text style={{ fontSize: 14, fontFamily: 'System', fontWeight: '800', color: theme.text, letterSpacing: 1 }}>AVAILABLE CLASSES</Text>
              </Text>
              <Text style={[styles.statusText, { color: theme.text }]}>
                You have a surplus! You can safely bunk {safeBunks} consecutive classes right now without falling below {target}%.
              </Text>
            </View>
          )}
        </View>

        {/* Subject Breakdown Section based on the Sem VI CSM-B Timetable */}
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

        {/* History Button */}
        <TouchableOpacity
          style={[
            styles.historyBtn,
            { borderColor: accentColor, backgroundColor: `${accentColor}12` }
          ]}
          onPress={() => navigation.navigate('AttendanceHistory')}
          activeOpacity={0.75}
        >
          <View style={styles.historyBtnInner}>
            <View>
              <Text style={[styles.historyBtnTitle, { color: accentColor }]}>📋  DAY-BY-DAY HISTORY</Text>
              <Text style={[styles.historyBtnSub, { color: theme.textDim }]}>View all past attendance records</Text>
            </View>
            <Text style={{ color: accentColor, fontSize: 22 }}>›</Text>
          </View>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    paddingHorizontal: 24, 
    paddingBottom: 10, 
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  headerTitle: { fontFamily: 'BebasNeue', fontSize: 48, letterSpacing: 1 },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  streakEmoji: { fontSize: 16 },
  streakText: { fontSize: 13, fontWeight: '800' },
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
  miniFill: { height: '100%', borderRadius: 3 },

  historyBtn: {
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
    overflow: 'hidden',
  },
  historyBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    paddingHorizontal: 22,
  },
  historyBtnTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  historyBtnSub: {
    fontSize: 12,
    fontWeight: '600',
  },
});