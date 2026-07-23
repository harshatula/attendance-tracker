import React, { useState, useContext, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, FlatList, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppContext } from '../context/AppContext'; 

const { width } = Dimensions.get('window');
const DAY_BOX_WIDTH = 80; // Slightly widened to accommodate month text
const DAY_BOX_MARGIN = 10;
const TOTAL_DAY_ITEM_WIDTH = DAY_BOX_WIDTH + DAY_BOX_MARGIN;

const WEEKLY_SCHEDULE = {
  Mon: [
    { id: 'm1', time: '09:15 AM - 10:15 AM', subject: 'OS', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 'm2', time: '10:15 AM - 12:15 PM', subject: 'VI / DE LAB', location: 'RAMAN / NEWTON LAB', type: 'Lab', pct: 0 },
    { id: 'm_lunch', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', location: 'Campus', type: 'Break', pct: 0 },
    { id: 'm3', time: '01:00 PM - 03:00 PM', subject: 'AJP LAB', location: 'NEWTON LAB', type: 'Lab', pct: 0 },
  ],
  Tue: [
    { id: 't1', time: '09:15 AM - 10:15 AM', subject: 'AJP', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 't2', time: '10:15 AM - 11:15 AM', subject: 'ATCD', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 't3', time: '11:15 AM - 12:15 PM', subject: 'CN', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 't_lunch', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', location: 'Campus', type: 'Break', pct: 0 },
    { id: 't4', time: '01:00 PM - 02:00 PM', subject: 'DWDM', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 't5', time: '02:00 PM - 03:00 PM', subject: 'ENT / IIOT', location: 'DE 7 / DE 8', type: 'Class', pct: 0 },
  ],
  Wed: [
    { id: 'w1', time: '09:15 AM - 10:15 AM', subject: 'T&P', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 'w2', time: '10:15 AM - 11:15 AM', subject: 'DWDM', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 'w3', time: '11:15 AM - 12:15 PM', subject: 'AJP', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 'w_lunch', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', location: 'Campus', type: 'Break', pct: 0 },
    { id: 'w4', time: '01:00 PM - 03:00 PM', subject: 'CODING TRAINING', location: 'DE 8 / RAMAN LAB', type: 'Lab', pct: 0 },
  ],
  Thu: [
    { id: 'th1', time: '09:15 AM - 10:15 AM', subject: 'CN', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 'th2', time: '10:15 AM - 11:15 AM', subject: 'ATCD', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 'th3', time: '11:15 AM - 12:15 PM', subject: 'OS', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 'th_lunch', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', location: 'Campus', type: 'Break', pct: 0 },
    { id: 'th4', time: '01:00 PM - 02:00 PM', subject: 'AJP', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 'th5', time: '02:00 PM - 03:00 PM', subject: 'ENT / IIOT', location: 'DE 7 / DE 8', type: 'Class', pct: 0 },
  ],
  Fri: [
    { id: 'f1', time: '09:15 AM - 10:15 AM', subject: 'ENT / IIOT', location: 'DE 7 / DE 8', type: 'Class', pct: 0 },
    { id: 'f2', time: '10:15 AM - 11:15 AM', subject: 'ATCD', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 'f3', time: '11:15 AM - 12:15 PM', subject: 'DWDM', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 'f_lunch', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', location: 'Campus', type: 'Break', pct: 0 },
    { id: 'f4', time: '01:00 PM - 02:00 PM', subject: 'OS', location: 'DE 8', type: 'Class', pct: 0 },
    { id: 'f5', time: '02:00 PM - 03:00 PM', subject: 'CN', location: 'DE 8', type: 'Class', pct: 0 },
  ],
  Sat: [
    { id: 's1', time: '09:15 AM - 12:15 PM', subject: 'STUDENT CERTIFICATIONS', location: 'DE 8', type: 'Activity', pct: 0 },
    { id: 's_lunch', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', location: 'Campus', type: 'Break', pct: 0 },
    { id: 's2', time: '01:00 PM - 03:00 PM', subject: 'STUDENT CERTIFICATIONS', location: 'DE 8', type: 'Activity', pct: 0 },
  ]
};

export default function ScheduleScreen({ navigation }) {
  const { 
    target, overallAttendance, attended, conducted, classesNeeded, 
    markAttendance, undoAttendance, markAbsent, undoAbsent, 
    theme, accentColor, themeMode,
    markedClasses, updateMarkedClasses 
  } = useContext(AppContext); 
  
  const [semesterDates, setSemesterDates] = useState([]);
  const [selectedDateIndex, setSelectedDateIndex] = useState(0);
  const [showSafeToBunk, setShowSafeToBunk] = useState(false);
  const [todayIndex, setTodayIndex] = useState(0);
  
  // Tracks individual configurations for each Saturday instance
  const [saturdayConfigs, setSaturdayConfigs] = useState({});

  const mainScrollRef = useRef(null);
  const bottomCalendarRef = useRef(null); 
  const currentIndexRef = useRef(0); 

  useEffect(() => {
    const dates = [];
    const today = new Date();
    today.setHours(0,0,0,0);
    
    // Start exactly on June 22nd, 2026
    let curr = new Date(2026, 5, 22); 
    curr.setHours(0,0,0,0);
    
    let end = new Date(2026, 11, 31); 
    
    let foundTodayIdx = 0;

    while (curr <= end) {
      const dayStr = curr.toLocaleDateString('en-US', { weekday: 'short' });
      const monthStr = curr.toLocaleDateString('en-US', { month: 'short' });
      
      // Include all days. Saturday will be dynamically handled in UI.
      if (WEEKLY_SCHEDULE[dayStr] || dayStr === 'Sat') {
        dates.push({ 
          id: curr.toISOString(), 
          day: dayStr, 
          month: monthStr,
          dateNum: curr.getDate().toString(),
        });

        if (curr.getTime() === today.getTime()) {
          foundTodayIdx = dates.length - 1;
        }
      }
      curr.setDate(curr.getDate() + 1);
    }
    setSemesterDates(dates);
    setTodayIndex(foundTodayIdx);
    setSelectedDateIndex(foundTodayIdx);
    currentIndexRef.current = foundTodayIdx;
  }, []);

  const handleAttend = (classKey) => { 
    markAttendance(); 
    updateMarkedClasses({ ...markedClasses, [classKey]: 'attended' }); 
  };
  
  const handleAbsent = (classKey) => { 
    markAbsent(); 
    updateMarkedClasses({ ...markedClasses, [classKey]: 'absent' }); 
  };
  
  const handleUndo = (classKey) => {
    if (markedClasses[classKey] === 'attended') undoAttendance();
    else if (markedClasses[classKey] === 'absent') undoAbsent();
    
    const newMarks = { ...markedClasses };
    delete newMarks[classKey];
    updateMarkedClasses(newMarks);
  };

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;

  const onViewableItemsChanged = useCallback(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      const newIndex = viewableItems[0].index;
      if (newIndex !== null && newIndex !== currentIndexRef.current) {
        currentIndexRef.current = newIndex;
        setSelectedDateIndex(newIndex);
        bottomCalendarRef.current?.scrollToIndex({ index: newIndex, animated: true, viewPosition: 0.5 });
      }
    }
  }, []);

  const handleBottomDateTap = (index) => {
    if (index !== currentIndexRef.current) {
      currentIndexRef.current = index;
      setSelectedDateIndex(index);
      mainScrollRef.current?.scrollToIndex({ index, animated: true });
      bottomCalendarRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
    }
  };

  const renderDaySchedule = useCallback(({ item: dateObj }) => {
    let scheduleKey = dateObj.day;
    
    // Check local configurations for Saturdays
    if (scheduleKey === 'Sat') {
        scheduleKey = saturdayConfigs[dateObj.id] || 'Holiday';
    }

    let currentSchedule = WEEKLY_SCHEDULE[scheduleKey] || [];
    
    const pctIfBunkedToday = conducted === 0 ? 0 : (attended / (conducted + 1)) * 100;
    const isSafeToBunkToday = pctIfBunkedToday >= target; 
    
    let activeColor = accentColor;
    let showDangerBanner = false;
    let showSafeBanner = false;

    if (showSafeToBunk && currentSchedule.length > 0) {
      if (!isSafeToBunkToday) {
        activeColor = '#ff3333'; 
        showDangerBanner = true;
      } else {
        activeColor = '#00cc66'; 
        showSafeBanner = true;
      }
    }

    return (
      <View style={{ width: width }}>
        <ScrollView style={styles.timelineContainer} showsVerticalScrollIndicator={false}>
          
          {/* Saturday Interactive Configuration Tool */}
          {dateObj.day === 'Sat' && (
            <View style={[styles.satConfigCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.satToggleRow}>
                    <Text style={[styles.satConfigTitle, { color: theme.text }]}>Holiday Status</Text>
                    <Switch
                        value={saturdayConfigs[dateObj.id] === 'Holiday' || !saturdayConfigs[dateObj.id]}
                        onValueChange={(isHoliday) => {
                            setSaturdayConfigs(prev => ({
                                ...prev,
                                [dateObj.id]: isHoliday ? 'Holiday' : 'Mon' // Defaults to Mon when holiday turned off
                            }));
                        }}
                        trackColor={{ false: theme.border, true: '#ff3333' }}
                        thumbColor="#fff"
                    />
                </View>
                {saturdayConfigs[dateObj.id] && saturdayConfigs[dateObj.id] !== 'Holiday' && (
                    <View style={styles.satDaySelector}>
                        <Text style={[styles.satSelectorLabel, { color: theme.textDim }]}>Select classes to conduct today:</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.satScroll}>
                            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => {
                                const isSelected = saturdayConfigs[dateObj.id] === d;
                                return (
                                <TouchableOpacity
                                    key={d}
                                    style={[
                                        styles.satDayBtn,
                                        { borderColor: theme.border },
                                        isSelected && { backgroundColor: accentColor, borderColor: accentColor }
                                    ]}
                                    onPress={() => setSaturdayConfigs(prev => ({...prev, [dateObj.id]: d}))}
                                >
                                    <Text style={[
                                        styles.satDayBtnText,
                                        { color: theme.text },
                                        isSelected && { color: theme.background }
                                    ]}>{d === 'Sat' ? 'Certifications' : d}</Text>
                                </TouchableOpacity>
                            )})}
                        </ScrollView>
                    </View>
                )}
            </View>
          )}

          {showDangerBanner && (
            <View style={[styles.banner, { backgroundColor: theme.dangerBG, borderColor: '#ff3333' }]}>
              <Text style={[styles.bannerTitle, { color: '#ff3333' }]}>MANDATORY ATTENDANCE</Text>
              <Text style={[styles.bannerText, { color: theme.text }]}>
                You must attend {classesNeeded} more classes to safely reach your {target}% target.
              </Text>
            </View>
          )}
          {showSafeBanner && (
            <View style={[styles.banner, { backgroundColor: 'rgba(0, 204, 102, 0.1)', borderColor: '#00cc66' }]}>
              <Text style={[styles.bannerTitle, { color: '#00cc66' }]}>SAFE TO BUNK</Text>
              <Text style={[styles.bannerText, { color: theme.text }]}>
                Bunking drops you to {pctIfBunkedToday.toFixed(2)}%, keeping you safely above target!
              </Text>
            </View>
          )}

          {currentSchedule.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: theme.textDim }]}>
                  {dateObj.day === 'Sat' ? 'This Saturday is marked as a Holiday.' : 'No classes scheduled.'}
              </Text>
            </View>
          ) : (
            currentSchedule.map((item, index) => {
              const classKey = `${dateObj.id}_${item.id}`;
              const isMarked = markedClasses[classKey];
              const projectedAttend = (((attended + 1) / (conducted + 1)) * 100).toFixed(1);
              const projectedBunk = conducted === 0 ? 0 : ((attended / (conducted + 1)) * 100).toFixed(1);
              
              if (item.type === 'Break') {
                return (
                  <View key={classKey} style={styles.timelineRow}>
                    <View style={styles.timeColumn}>
                      <Text style={[styles.timeText, { color: theme.textDim }]}>{item.time.split(' - ')[0]}</Text>
                      <Text style={[styles.endTimeText, { color: theme.textDim }]}>{item.time.split(' - ')[1]}</Text>
                      {index !== currentSchedule.length - 1 && <View style={[styles.line, { backgroundColor: theme.border }]} />}
                    </View>
                    <View style={[styles.contentColumn, { justifyContent: 'center', paddingBottom: 30 }]}>
                      <View style={{ backgroundColor: theme.surface, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: theme.border, alignItems: 'center' }}>
                        <Text style={[styles.subjectText, { color: theme.text, marginBottom: 0 }]}>{item.subject}</Text>
                      </View>
                    </View>
                  </View>
                );
              }

              return (
                <View key={classKey} style={styles.timelineRow}>
                  <View style={styles.timeColumn}>
                    <Text style={[styles.timeText, { color: activeColor }]}>{item.time.split(' - ')[0]}</Text>
                    <Text style={[styles.endTimeText, { color: theme.textDim }]}>{item.time.split(' - ')[1]}</Text>
                    {index !== currentSchedule.length - 1 && <View style={[styles.line, { backgroundColor: theme.border }]} />}
                  </View>
                  <View style={styles.contentColumn}>
                    <Text style={[styles.subjectText, { color: theme.text }]}>{item.subject}</Text>
                    <Text style={[styles.locationText, { color: theme.textDim, marginBottom: 8 }]}>{item.location}</Text>
                    {!isMarked && (
                      <View style={styles.impactContainer}>
                        <View style={[styles.impactBadge, { backgroundColor: 'rgba(255, 51, 51, 0.1)' }]}>
                          <Text style={[styles.impactText, { color: '#ff3333' }]}>IF BUNK: {projectedBunk}%</Text>
                        </View>
                        <View style={[styles.impactBadge, { backgroundColor: 'rgba(0, 204, 102, 0.1)', marginLeft: 8 }]}>
                          <Text style={[styles.impactText, { color: '#00cc66' }]}>IF ATTEND: {projectedAttend}%</Text>
                        </View>
                      </View>
                    )}
                    <View style={styles.actionsRow}>
                      {!isMarked ? (
                        <>
                          <TouchableOpacity style={[styles.actionBtn, { borderColor: '#ff3333' }]} onPress={() => handleAbsent(classKey)}>
                            <Text style={[styles.btnText, { color: '#ff3333' }]}>❌ BUNK</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={[styles.actionBtn, { borderColor: activeColor, marginLeft: 8 }]} onPress={() => handleAttend(classKey)}>
                            <Text style={[styles.btnText, { color: activeColor }]}>✅ ATTEND</Text>
                          </TouchableOpacity>
                        </>
                      ) : (
                        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: theme.surface, borderColor: theme.border, flex: 1 }]} onPress={() => handleUndo(classKey)}>
                          <Text style={[styles.btnText, { color: theme.text }]}>
                            {markedClasses[classKey] === 'absent' ? '↩ UNDO BUNK' : '↩ UNDO ATTEND'}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>
              );
            })
          )}
          <View style={{ height: 100 }} />
        </ScrollView>
      </View>
    );
  }, [target, attended, conducted, classesNeeded, theme, accentColor, showSafeToBunk, markedClasses, saturdayConfigs]);

  if (semesterDates.length === 0) return null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} /> 
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Timetable.</Text>
      </View>
      <FlatList
        ref={mainScrollRef}
        data={semesterDates}
        initialScrollIndex={todayIndex}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        renderItem={renderDaySchedule}
        keyExtractor={(item) => item.id}
        viewabilityConfig={viewabilityConfig}
        onViewableItemsChanged={onViewableItemsChanged}
        getItemLayout={(data, index) => ({ length: width, offset: width * index, index })}
        initialNumToRender={2}
        maxToRenderPerBatch={3}
        windowSize={3}
        removeClippedSubviews={Platform.OS === 'android'}
      />
      <View style={[styles.bottomControls, { backgroundColor: theme.surface }]}>
        <View style={styles.toggleRow}>
          <Text style={[styles.toggleText, { color: theme.text }]}>Show "Safe to Bunk" Classes</Text>
          <Switch 
            value={showSafeToBunk} 
            onValueChange={setShowSafeToBunk} 
            trackColor={{ false: theme.border, true: accentColor }}
            thumbColor={showSafeToBunk ? theme.background : theme.text}
          />
        </View>
        <FlatList
          ref={bottomCalendarRef}
          data={semesterDates}
          initialScrollIndex={todayIndex}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 10 }}
          keyExtractor={(item) => item.id}
          getItemLayout={(data, index) => ({ length: TOTAL_DAY_ITEM_WIDTH, offset: TOTAL_DAY_ITEM_WIDTH * index, index })}
          renderItem={({ item, index }) => (
            <TouchableOpacity 
              style={[styles.dayBox, { backgroundColor: theme.background }, selectedDateIndex === index && { backgroundColor: accentColor }]}
              onPress={() => handleBottomDateTap(index)}
            >
              <Text style={[styles.monthText, { color: theme.textDim }, selectedDateIndex === index && { color: theme.background }]}>{item.month}</Text>
              <Text style={[styles.dateNumber, { color: theme.text }, selectedDateIndex === index && { color: theme.background }]}>{item.dateNum}</Text>
              <Text style={[styles.dayText, { color: theme.textDim }, selectedDateIndex === index && { color: theme.background }]}>{item.day}</Text>
            </TouchableOpacity>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, paddingBottom: 10, paddingTop: 10 },
  headerTitle: { fontFamily: 'BebasNeue', fontSize: 48, letterSpacing: 1 },
  
  // Saturday Configuration Styles
  satConfigCard: { padding: 16, borderRadius: 16, marginBottom: 24, borderWidth: 1 },
  satToggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  satConfigTitle: { fontFamily: 'BebasNeue', fontSize: 22, letterSpacing: 1 },
  satDaySelector: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(150,150,150,0.2)' },
  satSelectorLabel: { fontSize: 12, fontWeight: '700', marginBottom: 12, textTransform: 'uppercase' },
  satScroll: { paddingBottom: 4 },
  satDayBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, marginRight: 8 },
  satDayBtnText: { fontSize: 13, fontWeight: '800' },
  
  timelineContainer: { flex: 1, paddingHorizontal: 24, marginTop: 10 },
  banner: { padding: 16, borderRadius: 16, marginBottom: 24, borderWidth: 1 },
  bannerTitle: { fontFamily: 'BebasNeue', fontSize: 24, letterSpacing: 1, marginBottom: 4 },
  bannerText: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  timelineRow: { flexDirection: 'row', minHeight: 120 }, 
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 40, paddingHorizontal: 20, paddingVertical: 30, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(150,150,150,0.2)' },
  emptyText: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  timeColumn: { width: 85, alignItems: 'center' },
  timeText: { fontSize: 14, fontWeight: '900' },
  endTimeText: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  line: { width: 2, flex: 1, marginTop: 12, marginBottom: 12 },
  contentColumn: { flex: 1, paddingLeft: 15, paddingBottom: 30 },
  subjectText: { fontSize: 22, fontFamily: 'BebasNeue', letterSpacing: 1, marginBottom: 4 },
  locationText: { fontSize: 14, fontWeight: '600' },
  impactContainer: { flexDirection: 'row', marginBottom: 8 },
  impactBadge: { flex: 1, paddingVertical: 6, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  impactText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  actionsRow: { flexDirection: 'row', alignItems: 'center' },
  actionBtn: { flex: 1, borderWidth: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  btnText: { fontSize: 12, fontWeight: '900' },
  bottomControls: { borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 20, paddingBottom: 95, shadowColor: '#000', shadowOffset: { width: 0, height: -5 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 10 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, marginBottom: 20 },
  toggleText: { fontSize: 14, fontWeight: '800' },
  dayBox: { width: DAY_BOX_WIDTH, marginRight: DAY_BOX_MARGIN, paddingVertical: 12, borderRadius: 20, alignItems: 'center' },
  monthText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', marginBottom: 4 },
  dateNumber: { fontSize: 22, fontWeight: '900', marginBottom: 2 },
  dayText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
});