import React, { useContext, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useNavigation } from '@react-navigation/native';
import { AppContext } from '../context/AppContext';
import { SCHEDULES, DEFAULT_SECTION } from '../config/schedules';
import { isDateInSemester } from '../utils/semesterUtils';

const { width } = Dimensions.get('window');

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const TAB_CONFIG = {
  Home:      { active: 'home',      inactive: 'home-outline',      label: 'Home'      },
  Timetable: { active: 'calendar',  inactive: 'calendar-outline',  label: 'Timetable' },
  Analysis:  { active: 'pie-chart', inactive: 'pie-chart-outline', label: 'Analysis'  },
  Settings:  { active: 'settings',  inactive: 'settings-outline',  label: 'Settings'  },
};

// Lightweight clone of App.js CustomTabBar, used inside stack screens
function HistoryTabBar({ theme, accentColor, themeMode, onTabPress }) {
  const TABS = ['Home', 'Timetable', 'Analysis', 'Settings'];
  return (
    <View style={styles.tabBarContainer} pointerEvents="box-none">
      <View style={styles.shadowWrapper}>
        <BlurView
          intensity={80}
          tint={themeMode === 'light' ? 'light' : 'dark'}
          style={styles.mainPill}
        >
          {TABS.map(name => {
            const isActive = name === 'Analysis';
            const color = isActive ? accentColor : theme.textDim;
            const iconName = isActive ? TAB_CONFIG[name].active : TAB_CONFIG[name].inactive;
            return (
              <TouchableOpacity
                key={name}
                style={styles.pillTabBtn}
                onPress={() => onTabPress(name)}
                activeOpacity={0.7}
              >
                <View style={styles.tabInner}>
                  {isActive && (
                    <BlurView
                      intensity={50}
                      tint={themeMode === 'light' ? 'light' : 'dark'}
                      style={[StyleSheet.absoluteFill, { borderRadius: 30 }]}
                    />
                  )}
                  {isActive && (
                    <View style={[
                      StyleSheet.absoluteFill,
                      { backgroundColor: accentColor, opacity: 0.15, borderRadius: 30 },
                    ]} />
                  )}
                  {isActive && (
                    <View style={[
                      StyleSheet.absoluteFill,
                      {
                        borderRadius: 30, borderWidth: 1,
                        borderColor: themeMode === 'light'
                          ? 'rgba(255,255,255,0.6)'
                          : 'rgba(255,255,255,0.15)',
                      },
                    ]} />
                  )}
                  <Ionicons name={iconName} size={22} color={color} />
                  <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
                    {name}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </BlurView>
      </View>
    </View>
  );
}

export default function AttendanceHistoryScreen() {
  const {
    theme, accentColor, themeMode,
    markedClasses, customTimetable, section, target,
    semesterStart, semesterEnd,
  } = useContext(AppContext);
  const navigation = useNavigation();
  const [filter, setFilter] = useState('all');

  // Navigate back to the main tab navigator, switching to the right tab
  const handleTabPress = (tabName) => {
    navigation.navigate('Main', { screen: tabName });
  };

  const { groupedData, totalAttended, totalAbsent } = useMemo(() => {
    const groups = {};
    let tAttended = 0;
    let tAbsent = 0;

    Object.entries(markedClasses).forEach(([key, status]) => {
      const parts = key.split('_');
      const dateStr = parts[0];
      if (!isDateInSemester(dateStr, semesterStart, semesterEnd)) return;

      if (status === 'attended') tAttended++;
      else if (status === 'absent') tAbsent++;

      if (filter !== 'all' && status !== filter) return;

      const itemId = parts.slice(1).join('_');
      const [year, month, day] = dateStr.split('-');
      if (!year || !month || !day) return;

      const dateObj = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      const dayOfWeek = DAY_NAMES[dateObj.getDay()];

      let subject = itemId;
      if (customTimetable?.[key]) {
        subject = customTimetable[key];
      } else {
        const userSchedule = SCHEDULES[section || DEFAULT_SECTION] || SCHEDULES.B;
        if (userSchedule) {
          for (const dayKey in userSchedule) {
            const session = userSchedule[dayKey].find(s => s.id === itemId);
            if (session) { subject = session.subject; break; }
          }
        }
      }

      const monthName = MONTH_NAMES[dateObj.getMonth()];
      const groupKey = `${monthName} ${year}`;
      const sortKey = parseInt(`${year}${month}`);

      if (!groups[groupKey]) {
        groups[groupKey] = { title: groupKey, sortKey, days: {}, attended: 0, absent: 0 };
      }
      if (!groups[groupKey].days[dateStr]) {
        groups[groupKey].days[dateStr] = {
          dateStr, day: parseInt(day), dayOfWeek,
          timestamp: dateObj.getTime(), classes: [],
        };
      }
      groups[groupKey].days[dateStr].classes.push({ subject, status });
      if (status === 'attended') groups[groupKey].attended++;
      else groups[groupKey].absent++;
    });

    const sortedGroups = Object.values(groups)
      .sort((a, b) => b.sortKey - a.sortKey)
      .map(group => ({
        ...group,
        daysArray: Object.values(group.days).sort((a, b) => b.timestamp - a.timestamp),
      }));

    return { groupedData: sortedGroups, totalAttended: tAttended, totalAbsent: tAbsent };
  }, [markedClasses, customTimetable, section, filter, semesterStart, semesterEnd]);

  const total = totalAttended + totalAbsent;
  const pct = total === 0 ? 0 : ((totalAttended / total) * 100).toFixed(1);
  const safeTarget = target || 75;
  const isDanger = parseFloat(pct) < safeTarget && total > 0;
  const progressWidth = total === 0 ? 0 : (Math.min(parseFloat(pct), 100) / 100) * (width - 48);
  const targetLinePosition = (safeTarget / 100) * (width - 48);

  const filterBtns = [
    { key: 'all',      label: 'ALL',     icon: 'list-outline' },
    { key: 'attended', label: 'PRESENT', icon: 'checkmark-circle-outline' },
    { key: 'absent',   label: 'ABSENT',  icon: 'close-circle-outline' },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={28} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>History.</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 140 }}
      >
        {/* ── Hero % ── */}
        <View style={styles.heroSection}>
          <Text style={[styles.heroText, { color: isDanger ? '#ff3333' : accentColor }]}>
            {pct}%
          </Text>
          <Text style={[styles.heroSub, { color: theme.textDim }]}>OVERALL ATTENDANCE</Text>
        </View>

        {/* ── Progress bar ── */}
        <View style={styles.barContainer}>
          <View style={[styles.track, { backgroundColor: theme.surface }]}>
            <View style={[styles.fill, { width: progressWidth, backgroundColor: isDanger ? '#ff3333' : accentColor }]} />
            <View style={[styles.targetLine, { left: targetLinePosition }]} />
          </View>
          <View style={styles.barLabels}>
            <Text style={[styles.label, { color: theme.textDim }]}>0%</Text>
            <Text style={[styles.label, { color: theme.text, fontWeight: '900' }]}>TARGET: {safeTarget}%</Text>
            <Text style={[styles.label, { color: theme.textDim }]}>100%</Text>
          </View>
        </View>

        {/* ── Stat grid ── */}
        <View style={styles.grid}>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Text style={[styles.cardValue, { color: theme.text }]}>{total}</Text>
            <Text style={[styles.cardLabel, { color: theme.textDim }]}>TOTAL MARKED</Text>
          </View>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Text style={[styles.cardValue, { color: '#00cc66' }]}>{totalAttended}</Text>
            <Text style={[styles.cardLabel, { color: theme.textDim }]}>PRESENT</Text>
          </View>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Text style={[styles.cardValue, { color: '#ff3333' }]}>{totalAbsent}</Text>
            <Text style={[styles.cardLabel, { color: theme.textDim }]}>ABSENT</Text>
          </View>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Text style={[styles.cardValue, { color: isDanger ? '#ff3333' : accentColor }]}>
              {groupedData.length}
            </Text>
            <Text style={[styles.cardLabel, { color: theme.textDim }]}>MONTHS</Text>
          </View>
        </View>

        {/* ── Filter chips ── */}
        <Text style={[styles.sectionTitle, { color: theme.textDim, marginBottom: 14 }]}>FILTER RECORDS</Text>
        <View style={styles.filterRow}>
          {filterBtns.map(btn => {
            const isActive = filter === btn.key;
            const chipColor = btn.key === 'absent' ? '#ff3333'
              : btn.key === 'attended' ? '#00cc66'
              : accentColor;
            return (
              <TouchableOpacity
                key={btn.key}
                style={[
                  styles.filterChip,
                  { backgroundColor: isActive ? chipColor : theme.surface, borderColor: isActive ? chipColor : theme.border },
                ]}
                onPress={() => setFilter(btn.key)}
                activeOpacity={0.8}
              >
                <Ionicons name={btn.icon} size={15} color={isActive ? '#fff' : theme.textDim} style={{ marginRight: 6 }} />
                <Text style={[styles.filterLabel, { color: isActive ? '#fff' : theme.textDim }]}>{btn.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── Record list ── */}
        {groupedData.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={72} color={accentColor} style={{ opacity: 0.4, marginBottom: 16 }} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>NO RECORDS FOUND</Text>
            <Text style={[styles.emptySubtext, { color: theme.textDim }]}>
              {filter === 'all'
                ? "You haven't marked any classes yet.\nHead to the Timetable tab and start tracking!"
                : `No ${filter === 'attended' ? 'attended' : 'absent'} classes found for this filter.`}
            </Text>
          </View>
        ) : (
          groupedData.map(group => {
            const groupTotal = group.attended + group.absent;
            const groupPct = groupTotal === 0 ? 0 : ((group.attended / groupTotal) * 100).toFixed(0);
            const groupDanger = parseFloat(groupPct) < safeTarget && groupTotal > 0;
            return (
              <View key={group.title} style={styles.monthGroup}>
                <View style={[styles.monthHeader, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <Text style={[styles.monthTitle, { color: theme.text }]}>{group.title}</Text>
                  <View style={styles.monthStats}>
                    <Text style={[styles.monthStat, { color: '#00cc66' }]}>✓ {group.attended}</Text>
                    <Text style={[styles.monthStat, { color: '#ff3333', marginLeft: 14 }]}>✕ {group.absent}</Text>
                    {filter === 'all' && (
                      <Text style={[styles.monthPct, { color: groupDanger ? '#ff3333' : accentColor, marginLeft: 12 }]}>
                        {groupPct}%
                      </Text>
                    )}
                  </View>
                </View>

                <View style={[styles.dayCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  {group.daysArray.map((dayItem, idx) => (
                    <View
                      key={`${dayItem.dateStr}_${idx}`}
                      style={[
                        styles.dayRow,
                        { borderBottomColor: theme.border },
                        idx === group.daysArray.length - 1 && { borderBottomWidth: 0 },
                      ]}
                    >
                      <View style={[styles.dateBox, { backgroundColor: theme.background }]}>
                        <Text style={[styles.dateNum, { color: theme.text }]}>{dayItem.day}</Text>
                        <Text style={[styles.dateDow, { color: theme.textDim }]}>{dayItem.dayOfWeek}</Text>
                      </View>
                      <View style={styles.classesList}>
                        {dayItem.classes.map((cls, cIdx) => (
                          <View key={cIdx} style={styles.classChip}>
                            <View style={[styles.statusDot, { backgroundColor: cls.status === 'attended' ? '#00cc66' : '#ff3333' }]} />
                            <Text style={[styles.className, { color: theme.text }]} numberOfLines={1}>
                              {cls.subject}
                            </Text>
                            <View style={[styles.statusPill, {
                              backgroundColor: cls.status === 'attended'
                                ? 'rgba(0,204,102,0.12)' : 'rgba(255,51,51,0.12)',
                            }]}>
                              <Text style={[styles.statusPillText, {
                                color: cls.status === 'attended' ? '#00cc66' : '#ff3333',
                              }]}>
                                {cls.status === 'attended' ? '✓ P' : '✕ A'}
                              </Text>
                            </View>
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* ── Bottom tab bar (Analysis highlighted, fully functional) ── */}
      <HistoryTabBar
        theme={theme}
        accentColor={accentColor}
        themeMode={themeMode}
        onTabPress={handleTabPress}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    paddingHorizontal: 24, paddingBottom: 10, paddingTop: 10,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  backBtn: { padding: 4, marginLeft: -4 },
  headerTitle: { fontFamily: 'BebasNeue', fontSize: 48, letterSpacing: 1 },

  content: { flex: 1, paddingHorizontal: 24, paddingTop: 10 },

  heroSection: { alignItems: 'center', marginBottom: 40 },
  heroText: { fontFamily: 'BebasNeue', fontSize: 96, letterSpacing: 2, lineHeight: 100 },
  heroSub: { fontSize: 14, fontWeight: '800', letterSpacing: 2, marginTop: -5 },

  barContainer: { marginBottom: 40 },
  track: { height: 24, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  fill: { height: '100%', borderRadius: 12 },
  targetLine: {
    position: 'absolute', top: -5, bottom: -5,
    width: 4, backgroundColor: '#ffffff', borderRadius: 2, zIndex: 10,
  },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  label: { fontSize: 12, fontWeight: '700' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 40 },
  card: { width: '47%', padding: 20, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  cardValue: { fontFamily: 'BebasNeue', fontSize: 42, marginBottom: 4 },
  cardLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },

  sectionTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },

  filterRow: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  filterChip: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 11, paddingHorizontal: 10, borderRadius: 20, borderWidth: 1,
  },
  filterLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },

  emptyState: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { fontFamily: 'BebasNeue', fontSize: 28, letterSpacing: 1, marginBottom: 12 },
  emptySubtext: { fontSize: 14, fontWeight: '600', textAlign: 'center', lineHeight: 22, opacity: 0.7 },

  monthGroup: { marginBottom: 32 },
  monthHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, paddingHorizontal: 20,
    borderRadius: 20, borderWidth: 1, marginBottom: 12,
  },
  monthTitle: { fontFamily: 'BebasNeue', fontSize: 22, letterSpacing: 1 },
  monthStats: { flexDirection: 'row', alignItems: 'center' },
  monthStat: { fontSize: 14, fontWeight: '900' },
  monthPct: { fontFamily: 'BebasNeue', fontSize: 22, letterSpacing: 1 },

  dayCard: { borderRadius: 20, borderWidth: 1, overflow: 'hidden', paddingHorizontal: 16 },
  dayRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 14, borderBottomWidth: 1 },
  dateBox: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 14, flexShrink: 0 },
  dateNum: { fontSize: 22, fontWeight: '900', lineHeight: 24 },
  dateDow: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },

  classesList: { flex: 1, gap: 8 },
  classChip: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
  className: { flex: 1, fontSize: 15, fontWeight: '700' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, flexShrink: 0 },
  statusPillText: { fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },

  // ── Bottom tab bar ──
  tabBarContainer: {
    position: 'absolute', bottom: 30, left: 20, right: 20,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
  },
  shadowWrapper: {
    alignSelf: 'center', height: 70, borderRadius: 35,
    elevation: 15,
    shadowColor: '#000', shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 10 }, shadowRadius: 20,
  },
  mainPill: {
    flex: 1, flexDirection: 'row', borderRadius: 35, overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(150,150,150,0.3)',
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8,
  },
  pillTabBtn: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tabInner: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, paddingHorizontal: 16,
    borderRadius: 30, minWidth: 70,
  },
  tabLabel: { fontSize: 11, marginTop: 4, fontWeight: '800', letterSpacing: 0.3 },
});
