import React, { useState, useContext, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, FlatList, useWindowDimensions, Platform, Modal, TextInput, DeviceEventEmitter, Animated, Easing, LayoutAnimation, UIManager } from 'react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppContext } from '../context/AppContext'; 
import { SCHEDULES, ALL_SUBJECTS, DEFAULT_SECTION, DEFAULT_SEMESTER_START } from '../config/schedules';
import { estimateDaysNeeded, formatDaysLabel } from '../utils/semesterUtils';

const DAY_BOX_WIDTH = 65; // Thinner day box
const DAY_BOX_MARGIN = 10;
const TOTAL_DAY_ITEM_WIDTH = DAY_BOX_WIDTH + DAY_BOX_MARGIN;

const HOLIDAY_EASTER_EGGS = [
  { text: "No classes! Go touch some grass 🌱", icon: "game-controller" },
  { text: "Bunking officially sanctioned today 🏖️", icon: "partly-sunny" },
  { text: "Your bed misses you. Go back to sleep 😴", icon: "bed" },
  { text: "Zero attendance required, 100% chill achieved 🎮", icon: "headset" },
  { text: "Error 404: Productivity Not Found 🚫", icon: "bug" },
  { text: "Time to binge watch that new series 🍿", icon: "tv" },
];


const ClassItem = React.memo(({ 
  item, index, classKey, currentSchedule, activeColor, theme, accentColor,
  customTimetable, subjectNotes, isMarked, projectedAttend, projectedBunk,
  weight, baseAttended, baseConducted,
  handleAbsent, handleAttend, handleUndo, onEditPress 
}) => {
  const [menuExpanded, setMenuExpanded] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const animateAndAct = (actionFunc, arg) => {
    if (Platform.OS !== 'web') {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
    }
    actionFunc(arg);
  };

  const toggleMenu = () => {
    const toValue = menuExpanded ? 0 : 1;
    Animated.timing(slideAnim, {
      toValue,
      duration: 250,
      useNativeDriver: true,
      easing: Easing.out(Easing.ease)
    }).start();
    setMenuExpanded(!menuExpanded);
  };

  const currentSubject = customTimetable[classKey] || item.subject;

  const menuTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [50, 0] 
  });

  return (
    <View style={styles.timelineRow}>
      <View style={styles.timeColumn}>
        <Text style={[styles.timeText, { color: theme.textDim }]}>{item.time.split(' - ')[0]}</Text>
        <Text style={[styles.timeText, { color: theme.textDim, marginTop: 4 }]}>{item.time.split(' - ')[1]}</Text>
        {index !== currentSchedule.length - 1 && <View style={[styles.line, { backgroundColor: theme.border }]} />}
      </View>
      <View style={styles.contentColumn}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.subjectText, { color: theme.text }]}>
              {currentSubject}
            </Text>
            {(() => {
              const existing = subjectNotes[classKey];
              const notesArray = Array.isArray(existing) ? existing : (existing ? [existing] : []);
              if (notesArray.length > 0) {
                return (
                  <Text style={{ color: accentColor, fontStyle: 'italic', marginBottom: 8, fontSize: 13 }}>
                    ✏️ {notesArray[notesArray.length - 1]}
                  </Text>
                );
              }
              return null;
            })()}
          </View>
          
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Animated.View
              pointerEvents={menuExpanded ? 'auto' : 'none'}
              style={{ 
                flexDirection: 'row', 
                opacity: slideAnim,
                transform: [{ translateX: menuTranslateX }],
                marginRight: 8
              }}
            >
              <TouchableOpacity 
                onPress={() => { toggleMenu(); onEditPress(classKey, 'swap'); }}
                style={{ padding: 8 }}
              >
                <Ionicons name="swap-horizontal" size={18} color={theme.textDim} />
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => { toggleMenu(); onEditPress(classKey, 'note'); }}
                style={{ padding: 8 }}
              >
                <Ionicons name="document-text" size={18} color={theme.textDim} />
              </TouchableOpacity>
            </Animated.View>

            <TouchableOpacity onPress={() => { toggleMenu(); }} style={{ padding: 8 }}>
              <Ionicons name="ellipsis-vertical" size={20} color={theme.textDim} />
            </TouchableOpacity>
          </View>
        </View>

        {!isMarked && (
          <View style={styles.impactContainer}>
            {weight > 1 && (
              <View style={[styles.impactBadge, { backgroundColor: 'rgba(255, 200, 0, 0.12)' }]}>
                <Text style={[styles.impactText, { color: '#ffcc00' }]}>LAB ×{weight}</Text>
              </View>
            )}
            <View style={{ flexDirection: 'row', width: '100%', gap: 8 }}>
              <View style={[styles.impactBadge, { flex: 1, backgroundColor: 'rgba(255, 51, 51, 0.1)' }]}>
                <Text style={[styles.impactText, { color: '#ff3333' }]}>
                  IF BUNK: {projectedBunk}%
                </Text>
              </View>
              <View style={[styles.impactBadge, { flex: 1, backgroundColor: 'rgba(0, 204, 102, 0.1)' }]}>
                <Text style={[styles.impactText, { color: '#00cc66' }]}>
                  IF ATTEND: {projectedAttend}%
                </Text>
              </View>
            </View>
          </View>
        )}
        <View style={styles.actionsRow}>
          {!isMarked ? (
            <>
              <TouchableOpacity style={[styles.actionBtn, { borderColor: 'rgba(255, 51, 51, 0.6)' }]} onPress={() => animateAndAct(handleAbsent, classKey)}>
                <Text style={[styles.btnText, { color: '#ff3333' }]}>✕ BUNK</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, { borderColor: 'rgba(0, 204, 102, 0.6)' }]} onPress={() => animateAndAct(handleAttend, classKey)}>
                <Text style={[styles.btnText, { color: '#00cc66' }]}>✓ ATTEND</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={[styles.actionBtn, { borderColor: theme.border, flex: 1 }]} onPress={() => animateAndAct(handleUndo, classKey)}>
              <Text style={[styles.btnText, { color: theme.textDim }]}>
                {isMarked === 'absent' ? '↩ UNDO BUNK' : '↩ UNDO ATTEND'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
});

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#000' }}>
          <Text style={{ color: 'red', fontSize: 18, fontWeight: 'bold' }}>ScheduleScreen Crashed!</Text>
          <Text style={{ color: 'white', marginTop: 10 }}>{this.state.error.toString()}</Text>
        </View>
      );
    }
    return this.props.children; 
  }
}

export default function ScheduleScreenWithErrorBoundary() {
  return (
    <ErrorBoundary>
      <ScheduleScreen />
    </ErrorBoundary>
  );
}

function ScheduleScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const { 
    target, overallAttendance, attended, conducted, classesNeeded, 
    theme, accentColor, themeMode,
    markedClasses, updateMarkedClasses,
    customTimetable, updateCustomTimetable,
    subjectNotes, updateSubjectNotes,
    dailyConfigs, updateDailyConfigs,
    saturdaySchedule,
    semesterStart, semesterEnd,
    section
  } = useContext(AppContext); 
  
  const [semesterDates, setSemesterDates] = useState([]);
  const [selectedDateIndex, setSelectedDateIndex] = useState(0);
  const [showSafeToBunk, setShowSafeToBunk] = useState(false);
  const [todayIndex, setTodayIndex] = useState(0);
  const [listHeight, setListHeight] = useState(0);

  const [modalVisible, setModalVisible] = useState(false);
  const [activeClassKey, setActiveClassKey] = useState(null);
  const [editMode, setEditMode] = useState(null); // 'swap' or 'note'
  const [tempSubject, setTempSubject] = useState('');
  const [originalSubject, setOriginalSubject] = useState('');
  const [tempNote, setTempNote] = useState('');

  const mainScrollRef = useRef(null);
  const bottomCalendarRef = useRef(null); 
  const currentIndexRef = useRef(0); 
  
  const getNextClassKey = useCallback((currentKey, subject) => {
    if (!currentKey || !semesterDates || semesterDates.length === 0) return null;
    const parts = currentKey.split('_');
    if (parts.length < 2) return null;
    const targetDateId = parts[0];
    
    const startIdx = semesterDates.findIndex(d => d.id === targetDateId);
    if (startIdx === -1) return null;

    // Check remaining classes on the SAME day first
    const todayObj = semesterDates[startIdx];
    let todayScheduleKey = todayObj.day;
    if (dailyConfigs[todayObj.id]) {
      todayScheduleKey = dailyConfigs[todayObj.id];
    } else if (todayScheduleKey === 'Sat') {
      todayScheduleKey = saturdaySchedule || 'Holiday';
    }
    const todaySchedule = (SCHEDULES[section || DEFAULT_SECTION] || SCHEDULES.B)[todayScheduleKey] || [];
    let foundCurrent = false;
    for (const item of todaySchedule) {
      if (foundCurrent) {
        const actualSub = customTimetable[`${todayObj.id}_${item.id}`] || item.subject;
        if (actualSub === subject) return `${todayObj.id}_${item.id}`;
      }
      if (`${todayObj.id}_${item.id}` === currentKey) {
        foundCurrent = true;
      }
    }
    
    for (let i = startIdx + 1; i < semesterDates.length; i++) {
      const dateObj = semesterDates[i];
      let scheduleKey = dateObj.day;
      if (dailyConfigs[dateObj.id]) {
        scheduleKey = dailyConfigs[dateObj.id];
      } else if (scheduleKey === 'Sat') {
        scheduleKey = saturdaySchedule || 'Holiday';
      }
      const schedule = (SCHEDULES[section || DEFAULT_SECTION] || SCHEDULES.B)[scheduleKey] || [];
      for (const item of schedule) {
        const actualSub = customTimetable[`${dateObj.id}_${item.id}`] || item.subject;
        if (actualSub === subject) {
          return `${dateObj.id}_${item.id}`;
        }
      }
    }
    return null;
  }, [semesterDates, dailyConfigs, saturdaySchedule, customTimetable, section]);

  // Helper to produce a stable YYYY-MM-DD local date key (timezone-safe)
  const toLocalDateId = (dateObj) => {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  useEffect(() => {
    const dates = [];
    const today = new Date();
    today.setHours(0,0,0,0);
    
    const parseLocal = (dateStr, endOfDay = false) => {
      const parts = dateStr.split('-').map(Number);
      if (parts.length === 3 && !parts.some(isNaN)) {
        const [y, m, d] = parts;
        return endOfDay ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d, 0, 0, 0, 0);
      }
      const dObj = new Date(dateStr);
      if (endOfDay) dObj.setHours(23, 59, 59, 999);
      else dObj.setHours(0, 0, 0, 0);
      return dObj;
    };

    // Start from semesterStart setting (default Nov 24, 2026)
    let curr = parseLocal(semesterStart || DEFAULT_SEMESTER_START);
    
    // End from semesterEnd setting or default to 6 months from start
    let end;
    if (semesterEnd) {
      end = parseLocal(semesterEnd, true);
    } else {
      end = new Date(curr.getFullYear(), curr.getMonth() + 6, 0, 23, 59, 59, 999);
    }
    
    let foundTodayIdx = 0;
    const sectionSchedule = SCHEDULES[section || DEFAULT_SECTION] || SCHEDULES.B;

    while (curr <= end) {
      const dayStr = curr.toLocaleDateString('en-US', { weekday: 'short' });
      const monthStr = curr.toLocaleDateString('en-US', { month: 'short' });
      
      // Include all days. Saturday will be dynamically handled in UI.
      if (sectionSchedule[dayStr] || dayStr === 'Sat') {
        dates.push({ 
          // Use a stable YYYY-MM-DD local date ID instead of toISOString()
          // toISOString() converts to UTC which shifts dates in IST (+5:30)
          id: toLocalDateId(curr), 
          day: dayStr, 
          month: monthStr,
          dateNum: curr.getDate().toString(),
        });

        if (curr.getTime() <= today.getTime()) {
          foundTodayIdx = dates.length - 1;
        }
      }
      curr.setDate(curr.getDate() + 1);
    }
    setSemesterDates(dates);
    setTodayIndex(foundTodayIdx);
    setSelectedDateIndex(foundTodayIdx);
    currentIndexRef.current = foundTodayIdx;
  }, [semesterStart, semesterEnd, section]);

  useEffect(() => {
    const listener = DeviceEventEmitter.addListener('scrollToToday', () => {
      if (todayIndex !== null) {
        setSelectedDateIndex(todayIndex);
        currentIndexRef.current = todayIndex;
        mainScrollRef.current?.scrollToIndex({ index: todayIndex, animated: true });
        bottomCalendarRef.current?.scrollToIndex({ index: todayIndex, animated: true, viewPosition: 0.5 });
      }
    });
    return () => listener.remove();
  }, [todayIndex]);

  const handleAttend = useCallback((classKey) => {
    updateMarkedClasses((prev) => {
      if (prev[classKey]) return prev;
      return { ...prev, [classKey]: 'attended' };
    });
  }, [updateMarkedClasses]);

  const handleAbsent = useCallback((classKey) => {
    updateMarkedClasses((prev) => {
      if (prev[classKey]) return prev;
      return { ...prev, [classKey]: 'absent' };
    });
  }, [updateMarkedClasses]);

  const handleUndo = useCallback((classKey) => {
    updateMarkedClasses((prev) => {
      if (!prev[classKey]) return prev;
      const newMarks = { ...prev };
      delete newMarks[classKey];
      return newMarks;
    });
  }, [updateMarkedClasses]);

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
    
    // Check saved configurations for holidays or Saturday mirrors
    if (dailyConfigs[dateObj.id]) {
      scheduleKey = dailyConfigs[dateObj.id];
    } else if (scheduleKey === 'Sat') {
      scheduleKey = saturdaySchedule || 'Holiday';
    }

    let currentSchedule = (SCHEDULES[section || DEFAULT_SECTION] || SCHEDULES.B)[scheduleKey] || [];
    
    let nextClassWeight = 1;
    for (const item of currentSchedule) {
      if (item.type !== 'Break' && item.type !== 'Activity' && !markedClasses[`${dateObj.id}_${item.id}`]) {
        nextClassWeight = item.type === 'Lab' ? 2 : 1;
        break;
      }
    }

    const pctIfBunkedToday = conducted === 0 ? 0 : (attended / (conducted + nextClassWeight)) * 100;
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
      <View
        style={[
          { width: width, overflow: 'hidden' },
          listHeight > 0 ? { height: listHeight } : { flex: 1, height: '100%' },
        ]}
      >
        <ScrollView
          style={[styles.timelineContainer, { height: '100%' }]}
          contentContainerStyle={{ paddingBottom: 260 }}
          showsVerticalScrollIndicator={Platform.OS === 'web'}
          nestedScrollEnabled={true}
        >
          
          {/* Daily Holiday Configuration Tool */}
          <View style={[styles.satConfigCard, { backgroundColor: theme.surface }]}>
              <View style={styles.satToggleRow}>
                  <View>
                      <Text style={[styles.satConfigTitle, { color: theme.text }]}>DECLARE HOLIDAY</Text>
                      <Text style={{ color: theme.textDim, fontSize: 11, marginTop: 4 }}>Tap switch to mark today as a Holiday</Text>
                  </View>
                  <Switch
                      value={scheduleKey === 'Holiday'}
                      onValueChange={(isHoliday) => {
                          updateDailyConfigs(prev => ({
                              ...prev,
                              [dateObj.id]: isHoliday
                                ? 'Holiday'
                                : (dateObj.day === 'Sat'
                                    ? (saturdaySchedule && saturdaySchedule !== 'Holiday' ? saturdaySchedule : 'Mon')
                                    : dateObj.day)
                          }));
                      }}
                      trackColor={{ false: theme.border, true: '#ffffff' }}
                      thumbColor={theme.background}
                  />
              </View>
              {dateObj.day === 'Sat' && scheduleKey !== 'Holiday' && (
                  <View style={styles.satDaySelector}>
                      <Text style={[styles.satSelectorLabel, { color: theme.textDim }]}>Select classes to conduct today:</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.satScroll}>
                          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(d => {
                              const isSelected = scheduleKey === d;
                              return (
                              <TouchableOpacity
                                  key={d}
                                  style={[
                                      styles.satDayBtn,
                                      { borderColor: theme.border },
                                      isSelected && { backgroundColor: accentColor, borderColor: accentColor }
                                  ]}
                                  onPress={() => updateDailyConfigs(prev => ({...prev, [dateObj.id]: d}))}
                              >
                                  <Text style={[
                                      styles.satDayBtnText,
                                      { color: theme.text },
                                      isSelected && { color: theme.background }
                                  ]}>{d}</Text>
                              </TouchableOpacity>
                          )})}
                      </ScrollView>
                  </View>
              )}
          </View>

          {showDangerBanner && (() => {
            const todayId = toLocalDateId(new Date());
            const fromDateId = dateObj.id >= todayId ? dateObj.id : todayId;
            const pageDaysNeeded = estimateDaysNeeded({
              classesNeeded,
              startDateStr: fromDateId,
              section,
              saturdaySchedule,
              dailyConfigs,
              markedClasses,
            });
            return (
              <View style={[styles.banner, { backgroundColor: theme.dangerBG, borderColor: '#ff3333' }]}>
                <Text style={[styles.bannerTitle, { color: '#ff3333' }]}>MANDATORY ATTENDANCE</Text>
                <Text style={[styles.bannerText, { color: theme.text }]}>
                  You must attend {classesNeeded} more {classesNeeded === 1 ? 'class' : 'classes'} ({formatDaysLabel(pageDaysNeeded)}) to safely reach your {target}% target.
                </Text>
              </View>
            );
          })()}
          {showSafeBanner && (
            <View style={[styles.banner, { backgroundColor: 'rgba(0, 204, 102, 0.1)', borderColor: '#00cc66' }]}>
              <Text style={[styles.bannerTitle, { color: '#00cc66' }]}>SAFE TO BUNK</Text>
              <Text style={[styles.bannerText, { color: theme.text }]}>
                Bunking drops you to {pctIfBunkedToday.toFixed(2)}%, keeping you safely above target!
              </Text>
            </View>
          )}

          {currentSchedule.length === 0 || scheduleKey === 'Holiday' ? (
            <View style={[styles.emptyState, { borderColor: theme.border, backgroundColor: theme.surface }]}>
              {(() => {
                const eggIndex = Array.from(dateObj.id).reduce((acc, char) => acc + char.charCodeAt(0), 0) % HOLIDAY_EASTER_EGGS.length;
                const egg = HOLIDAY_EASTER_EGGS[eggIndex];
                return (
                  <>
                    <Ionicons name={egg.icon} size={64} color={accentColor} style={{ marginBottom: 16, opacity: 0.8 }} />
                    <Text style={[styles.emptyText, { color: theme.text }]}>HOLIDAY MODE ACTIVATED</Text>
                    <Text style={[styles.emptySubText, { color: theme.textDim, marginTop: 8 }]}>
                        {egg.text}
                    </Text>
                  </>
                );
              })()}
            </View>
          ) : (
            currentSchedule.map((item, index) => {
              const classKey = `${dateObj.id}_${item.id}`;
              const isMarked = markedClasses[classKey];
              const weight = item.type === 'Lab' ? 2 : 1;

              // Compute a running base: attended/conducted already includes ALL marked classes
              // (from context). So projections are correct — this class is the *next* one
              // to decide on. The base already reflects everything marked so far.
              const baseAttended = attended;
              const baseConducted = conducted;

              const projectedAttend = baseConducted + weight === 0
                ? 100
                : (((baseAttended + weight) / (baseConducted + weight)) * 100).toFixed(1);
              const projectedBunk = baseConducted + weight === 0
                ? 0
                : ((baseAttended / (baseConducted + weight)) * 100).toFixed(1);
              
              if (item.type === 'Break' || item.type === 'Activity') {
                return (
                  <View key={classKey} style={styles.timelineRow}>
                    <View style={styles.timeColumn}>
                      <Text style={[styles.timeText, { color: theme.textDim }]}>{item.time.split(' - ')[0]}</Text>
                      <Text style={[styles.timeText, { color: theme.textDim, marginTop: 4 }]}>{item.time.split(' - ')[1]}</Text>
                      {index !== currentSchedule.length - 1 && <View style={[styles.line, { backgroundColor: theme.border }]} />}
                    </View>
                    <View style={[styles.contentColumn, { justifyContent: 'center', paddingBottom: 30 }]}>
                      <View style={{ backgroundColor: theme.surface, padding: 14, borderRadius: 16, alignItems: 'center' }}>
                        <Text style={[styles.subjectText, { color: theme.text, marginBottom: 0, fontSize: 14, letterSpacing: 1 }]}>
                          {item.type === 'Break' ? '🧀 LUNCH BREAK' : `🎯 ${item.subject}`}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              }

              return (
                <ClassItem
                  key={classKey}
                  item={item}
                  index={index}
                  classKey={classKey}
                  currentSchedule={currentSchedule}
                  activeColor={activeColor}
                  theme={theme}
                  accentColor={accentColor}
                  customTimetable={customTimetable}
                  subjectNotes={subjectNotes}
                  isMarked={isMarked}
                  projectedAttend={projectedAttend}
                  projectedBunk={projectedBunk}
                  weight={weight}
                  baseAttended={baseAttended}
                  baseConducted={baseConducted}
                  handleAbsent={handleAbsent}
                  handleAttend={handleAttend}
                  handleUndo={handleUndo}
                  onEditPress={(key, mode) => {
                    setActiveClassKey(key);
                    setEditMode(mode);
                    const currentSub = customTimetable[key] || item.subject;
                    setTempSubject(currentSub);
                    setOriginalSubject(currentSub);
                    // For notes, we start with an empty tempNote to append a new one
                    // The modal will display the existing notes history.
                    setTempNote('');
                    setModalVisible(true);
                  }}
                />
              );
            })
          )}
        </ScrollView>
      </View>
    );
  }, [width, listHeight, target, attended, conducted, classesNeeded, theme, accentColor, showSafeToBunk, markedClasses, dailyConfigs, updateDailyConfigs, saturdaySchedule, customTimetable, subjectNotes, section]);

  if (semesterDates.length === 0) return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Timetable.</Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: theme.textDim, fontSize: 16 }}>Loading schedule...</Text>
      </View>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} /> 
      <View style={[styles.header, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>TIMETABLE.</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 10, fontWeight: '800', letterSpacing: 0.5, color: theme.textDim }}>SAFE TO BUNK</Text>
          <Switch 
            value={showSafeToBunk} 
            onValueChange={setShowSafeToBunk} 
            trackColor={{ false: theme.border, true: '#ffffff' }}
            thumbColor={theme.background}
            style={{ transform: [{ scaleX: 0.7 }, { scaleY: 0.7 }] }}
          />
        </View>
      </View>
      <View
        style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}
        onLayout={(e) => {
          const h = Math.floor(e.nativeEvent.layout.height);
          if (h > 0 && h !== listHeight) setListHeight(h);
        }}
      >
        <FlatList
          ref={mainScrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={listHeight > 0 ? { height: listHeight } : { height: '100%' }}
          data={semesterDates}
          extraData={{ markedClasses, listHeight }}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          renderItem={renderDaySchedule}
          keyExtractor={(item) => item.id}
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          getItemLayout={(data, index) => ({ length: width, offset: width * index, index })}
          initialScrollIndex={todayIndex > 0 ? todayIndex : 0}
          initialNumToRender={5}
          maxToRenderPerBatch={5}
          windowSize={7}
          onScrollToIndexFailed={(info) => {
            const wait = new Promise(resolve => setTimeout(resolve, 200));
            wait.then(() => {
              mainScrollRef.current?.scrollToIndex({ index: info.index, animated: false });
            });
          }}
        />
      </View>
      <View style={[styles.bottomControls, { backgroundColor: theme.surface, flexDirection: 'row', alignItems: 'center' }]}>
        <TouchableOpacity
          onPress={() => handleBottomDateTap(Math.max(0, selectedDateIndex - 1))}
          disabled={selectedDateIndex <= 0}
          style={[styles.dayNavArrow, { opacity: selectedDateIndex <= 0 ? 0.3 : 1 }]}
        >
          <Ionicons name="chevron-back" size={20} color={theme.text} />
        </TouchableOpacity>
        <FlatList
          ref={bottomCalendarRef}
          style={{ flex: 1 }}
          data={semesterDates}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 8, paddingVertical: 6 }}
          keyExtractor={(item) => item.id}
          getItemLayout={(data, index) => ({ length: TOTAL_DAY_ITEM_WIDTH, offset: TOTAL_DAY_ITEM_WIDTH * index, index })}
          initialScrollIndex={todayIndex > 0 ? todayIndex : 0}
          initialNumToRender={20}
          maxToRenderPerBatch={20}
          windowSize={11}
          onScrollToIndexFailed={(info) => {
            const wait = new Promise(resolve => setTimeout(resolve, 300));
            wait.then(() => {
              bottomCalendarRef.current?.scrollToIndex({ index: info.index, animated: false, viewPosition: 0.5 });
            });
          }}
          renderItem={({ item, index }) => (
            <TouchableOpacity 
              style={[styles.dayBox, { backgroundColor: theme.surface }, selectedDateIndex === index && { backgroundColor: theme.text }]}
              onPress={() => handleBottomDateTap(index)}
            >
              <Text style={[styles.monthText, { color: theme.textDim }, selectedDateIndex === index && { color: theme.background }]}>{item.month}</Text>
              <Text style={[styles.dateNumber, { color: theme.textDim }, selectedDateIndex === index && { color: theme.background, fontWeight: '900' }]}>{item.dateNum}</Text>
              <Text style={[styles.dayText, { color: theme.textDim }, selectedDateIndex === index && { color: theme.background }]}>{item.day}</Text>
            </TouchableOpacity>
          )}
        />
        <TouchableOpacity
          onPress={() => handleBottomDateTap(Math.min(semesterDates.length - 1, selectedDateIndex + 1))}
          disabled={selectedDateIndex >= semesterDates.length - 1}
          style={[styles.dayNavArrow, { opacity: selectedDateIndex >= semesterDates.length - 1 ? 0.3 : 1 }]}
        >
          <Ionicons name="chevron-forward" size={20} color={theme.text} />
        </TouchableOpacity>
      </View>
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editMode === 'swap' ? 'SWAP SUBJECT' : 'EDIT NOTES'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={theme.textDim} />
              </TouchableOpacity>
            </View>
            
            {editMode === 'swap' ? (
              <>
                <Text style={[styles.inputLabel, { color: theme.textDim }]}>SELECT NEW SUBJECT</Text>
                <View style={{ maxHeight: 450, marginBottom: 20 }}>
                  <ScrollView style={{ maxHeight: 450, flexGrow: 0 }} showsVerticalScrollIndicator={Platform.OS === 'web'} contentContainerStyle={{ paddingBottom: 10 }}>
                    <View style={{ flexDirection: 'column' }}>
                      {ALL_SUBJECTS.map((sub, idx) => (
                        <TouchableOpacity 
                          key={idx}
                          style={{ 
                            width: '100%',
                            paddingVertical: 14, 
                            paddingHorizontal: 12,
                            marginVertical: 6,
                            borderWidth: 1.5,
                            borderColor: tempSubject === sub ? accentColor : (originalSubject === sub ? 'rgba(255,165,0,0.6)' : theme.border),
                            backgroundColor: tempSubject === sub ? 'rgba(244, 114, 182, 0.1)' : (originalSubject === sub ? 'rgba(255,165,0,0.07)' : theme.surface),
                            borderRadius: 12,
                            alignItems: 'center',
                            flexDirection: 'row',
                            justifyContent: 'center'
                          }}
                          onPress={() => setTempSubject(sub)}
                        >
                          <Text style={{ 
                            color: tempSubject === sub ? accentColor : (originalSubject === sub ? 'orange' : theme.text), 
                            fontSize: 16, 
                            fontWeight: tempSubject === sub ? '800' : (originalSubject === sub ? '800' : '600'),
                            textAlign: 'center',
                            flex: 1
                          }}>
                            {sub}
                          </Text>
                          {originalSubject === sub && (
                            <View style={{ backgroundColor: 'rgba(255,165,0,0.2)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginLeft: 8, borderWidth: 1, borderColor: 'orange' }}>
                              <Text style={{ color: 'orange', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 }}>CURRENT</Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              </>
            ) : (
              <>
                <Text style={[styles.inputLabel, { color: theme.textDim, marginBottom: 8 }]}>NOTES FOR {tempSubject}</Text>
                <View style={{ maxHeight: 200, marginBottom: 12 }}>
                  <ScrollView style={{ maxHeight: 200, flexGrow: 0 }} showsVerticalScrollIndicator={true} contentContainerStyle={{ paddingBottom: 10 }}>
                    {(() => {
                      const existing = subjectNotes[activeClassKey];
                      const notesArray = Array.isArray(existing) ? existing : (existing ? [existing] : []);
                      if (notesArray.length === 0) {
                        return <Text style={{ color: theme.textDim, fontStyle: 'italic', padding: 8 }}>No notes yet.</Text>;
                      }
                      return notesArray.map((note, idx) => (
                        <View key={idx} style={{ 
                          backgroundColor: theme.border, 
                          padding: 12, 
                          borderRadius: 12, 
                          marginBottom: 8,
                          alignSelf: 'flex-start',
                          maxWidth: '90%'
                        }}>
                          <Text style={{ color: theme.text, fontSize: 14 }}>{note}</Text>
                        </View>
                      ));
                    })()}
                  </ScrollView>
                </View>
                <TextInput
                  style={[styles.inputField, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background, height: 80, textAlignVertical: 'top' }]}
                  value={tempNote}
                  onChangeText={setTempNote}
                  placeholder="Add a new note..."
                  placeholderTextColor={theme.textDim}
                  multiline
                />
              </>
            )}

            <TouchableOpacity 
              style={[styles.saveBtn, { backgroundColor: accentColor }]}
              onPress={() => {
                if (activeClassKey) {
                  if (editMode === 'swap') {
                    updateCustomTimetable({ ...customTimetable, [activeClassKey]: tempSubject });
                  } else {
                    if (tempNote.trim().length > 0) {
                      const targetClassKey = getNextClassKey(activeClassKey, tempSubject) || activeClassKey;
                      const existing = subjectNotes[targetClassKey];
                      const notesArray = Array.isArray(existing) ? existing : (existing ? [existing] : []);
                      updateSubjectNotes({ ...subjectNotes, [targetClassKey]: [...notesArray, tempNote.trim()] });
                    }
                  }
                }
                setModalVisible(false);
              }}
            >
              <Text style={styles.saveBtnText}>SAVE CHANGES</Text>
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
  
  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '92%', borderRadius: 28, padding: 24, elevation: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontFamily: 'BebasNeue', fontSize: 32, letterSpacing: 1 },
  inputLabel: { fontSize: 12, fontWeight: '800', marginBottom: 8, letterSpacing: 0.5 },
  inputField: { borderWidth: 1, borderRadius: 12, padding: 16, fontSize: 16, fontWeight: '600', marginBottom: 20 },
  saveBtn: { paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 1 },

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
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 40, paddingHorizontal: 20, paddingVertical: 40, borderRadius: 24, borderWidth: 1 },
  emptyText: { fontFamily: 'BebasNeue', fontSize: 28, letterSpacing: 1, textAlign: 'center' },
  emptySubText: { fontSize: 14, fontWeight: '600', textAlign: 'center', lineHeight: 22 },
  timeColumn: { width: 85, alignItems: 'center' },
  timeText: { fontSize: 14, fontWeight: '900' },
  endTimeText: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  line: { width: 2, flex: 1, marginTop: 12, marginBottom: 12 },
  contentColumn: { flex: 1, paddingLeft: 15, paddingBottom: 30 },
  subjectText: { fontSize: 22, fontFamily: 'BebasNeue', letterSpacing: 1, marginBottom: 4 },
  locationText: { fontSize: 14, fontWeight: '600' },
  impactContainer: { flexDirection: 'row', marginBottom: 12, alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  impactBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  impactText: { fontSize: 11, fontWeight: '900', letterSpacing: 0.3, textAlign: 'center' },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actionBtn: { flex: 1, borderWidth: 1, paddingVertical: 12, borderRadius: 24, alignItems: 'center' },
  btnText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  bottomControls: { position: 'absolute', bottom: 90, left: 16, right: 16, borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(150,150,150,0.1)', zIndex: 10, elevation: 10 },
  dayNavArrow: { paddingHorizontal: 10, paddingVertical: 18, justifyContent: 'center', alignItems: 'center' },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 8 },
  toggleText: { fontSize: 13, fontWeight: '800' },
  dayBox: { width: DAY_BOX_WIDTH, marginRight: DAY_BOX_MARGIN, paddingVertical: 10, borderRadius: 24, alignItems: 'center' },
  monthText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', marginBottom: 4 },
  dateNumber: { fontSize: 20, fontWeight: '900', marginBottom: 2 },
  dayText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
});