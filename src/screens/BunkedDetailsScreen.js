import React, { useContext, useMemo } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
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
  'July', 'August', 'September', 'October', 'November', 'December'
];


export default function BunkedDetailsScreen() {
  const { theme, accentColor, themeMode, markedClasses, customTimetable, section, semesterStart, semesterEnd } = useContext(AppContext);
  const navigation = useNavigation();
  const userSchedule = SCHEDULES[section || DEFAULT_SECTION] || SCHEDULES.B;

  // Process data: filter absents, group by month, then by day
  const { totalBunked, groupedData } = useMemo(() => {
    let total = 0;
    const groups = {};

    Object.entries(markedClasses).forEach(([key, status]) => {
      if (status === 'absent') {
        // Key format: YYYY-MM-DD_classId
        const parts = key.split('_');
        const dateStr = parts[0];
        if (!isDateInSemester(dateStr, semesterStart, semesterEnd)) return;
        total++;
        const classId = parts.slice(1).join('_');
        
        const [year, month, day] = dateStr.split('-');
        const dateObj = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        const dayOfWeekNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const dayOfWeek = dayOfWeekNames[dateObj.getDay()];

        // Determine actual subject name
        let subject = classId;
        if (customTimetable && customTimetable[key]) {
          subject = customTimetable[key];
        } else {
          for (const dayKey in userSchedule) {
            const matchedClass = userSchedule[dayKey].find(c => c.id === classId);
            if (matchedClass) { subject = matchedClass.subject; break; }
          }
        }
        
        const monthName = MONTH_NAMES[dateObj.getMonth()];
        const groupKey = `${monthName} ${year}`;
        const sortKey = `${year}${month}`; // for sorting months

        if (!groups[groupKey]) {
          groups[groupKey] = {
            title: groupKey,
            sortKey: parseInt(sortKey),
            days: {},
            totalClasses: 0
          };
        }

        if (!groups[groupKey].days[dateStr]) {
          groups[groupKey].days[dateStr] = {
            dateStr,
            day: parseInt(day),
            dayOfWeek,
            timestamp: dateObj.getTime(),
            classes: []
          };
        }

        groups[groupKey].days[dateStr].classes.push(subject);
        groups[groupKey].totalClasses++;
      }
    });

    // Sort groups by date descending
    const sortedGroups = Object.values(groups).sort((a, b) => b.sortKey - a.sortKey).map(group => {
      // Convert days object to array and sort descending
      const sortedDays = Object.values(group.days).sort((a, b) => b.timestamp - a.timestamp);
      return {
        ...group,
        daysArray: sortedDays
      };
    });

    return { totalBunked: total, groupedData: sortedGroups };
  }, [markedClasses, customTimetable, semesterStart, semesterEnd]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} /> 
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={28} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Bunked Details</Text>
        <View style={{ width: 28 }} /> 
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        
        {/* Total Hero Section */}
        <View style={styles.heroSection}>
          <Text style={styles.heroLabel}>OVERALL BUNKED</Text>
          <Text style={[styles.heroText, { color: '#ff3333' }]}>
            {totalBunked}
          </Text>
          <Text style={[styles.heroSub, { color: theme.textDim }]}>
            CLASSES MISSED
          </Text>
        </View>

        {/* Grouped Data */}
        {groupedData.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="checkmark-circle-outline" size={64} color={accentColor} style={{ marginBottom: 16 }} />
            <Text style={[styles.emptyText, { color: theme.textDim }]}>You haven't bunked any classes!</Text>
          </View>
        ) : (
          groupedData.map((group, index) => (
            <View key={group.title} style={styles.monthGroup}>
              {/* Month Header Pill */}
              <View style={[styles.monthHeaderPill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={[styles.monthTitle, { color: theme.text }]}>{group.title}</Text>
                  <Text style={[styles.monthTitle, { color: '#ff3333', marginLeft: 12 }]}>{group.totalClasses}</Text>
                </View>
              </View>

              {/* Subset list of bunked days */}
              <View style={styles.listContainer}>
                {group.daysArray.map((dayItem, idx) => (
                  <View 
                    key={`${dayItem.dateStr}_${idx}`} 
                    style={[
                      styles.listItem, 
                      { borderBottomColor: theme.border },
                      idx === group.daysArray.length - 1 && { borderBottomWidth: 0 }
                    ]}
                  >
                    <View style={[styles.dateBox, { backgroundColor: theme.surface }]}>
                      <Text style={[styles.dateDay, { color: theme.text }]}>{dayItem.day}</Text>
                      <Text style={[styles.dateDayOfWeek, { color: theme.textDim }]}>{dayItem.dayOfWeek}</Text>
                    </View>
                    <View style={styles.subjectInfo}>
                      {dayItem.classes.map((subject, sIdx) => (
                        <View key={sIdx} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#ff3333', marginRight: 8 }} />
                          <Text style={[styles.subjectName, { color: theme.text, flex: 1 }]} numberOfLines={1}>
                            {subject}
                          </Text>
                        </View>
                      ))}
                    </View>
                    <View style={styles.rightStatsBox}>
                      <Text style={[styles.bigBunkCount, { color: '#ff3333' }]}>{dayItem.classes.length}</Text>
                      <Text style={[styles.bunkLabel, { color: theme.textDim }]}>CLASS{dayItem.classes.length > 1 ? 'ES' : ''}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    fontFamily: 'BebasNeue',
    fontSize: 28,
    letterSpacing: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  heroSection: {
    alignItems: 'center',
    marginVertical: 40,
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ff3333',
    letterSpacing: 1.5,
    marginBottom: -10,
  },
  heroText: {
    fontFamily: 'BebasNeue',
    fontSize: 100,
  },
  heroSub: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: -15,
  },
  monthGroup: {
    marginBottom: 32,
  },
  monthHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  monthTitle: {
    fontFamily: 'BebasNeue',
    fontSize: 24,
    letterSpacing: 1,
  },
  countBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  countText: {
    fontSize: 14,
    fontWeight: '900',
  },
  listContainer: {
    paddingLeft: 10,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  dateBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  dateDay: {
    fontSize: 24,
    fontWeight: '900',
    marginBottom: -4,
  },
  dateDayOfWeek: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  subjectInfo: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 8,
  },
  subjectName: {
    fontSize: 16,
    fontWeight: '800',
  },
  rightStatsBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 16,
  },
  bigBunkCount: {
    fontFamily: 'BebasNeue',
    fontSize: 32,
    lineHeight: 32,
  },
  bunkLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
