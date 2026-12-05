import React, { createContext, useState, useEffect, useRef } from 'react';
import { useColorScheme } from 'react-native';
import { auth, db } from '../config/firebaseConfig';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, updatePassword } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { SCHEDULES, DEFAULT_SECTION, DEFAULT_SEMESTER_NAME, DEFAULT_SEMESTER_START } from '../config/schedules';
import { updateAttendanceWidget, consumePendingWidgetSync } from '../native/AttendanceWidgetModule';

export const AppContext = createContext();

const parseLocalDate = (dateStr, endOfDay = false) => {
  const parts = (dateStr || DEFAULT_SEMESTER_START).split('-').map(Number);
  if (parts.length === 3 && !parts.some(isNaN)) {
    const [y, m, d] = parts;
    return endOfDay ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  const fallback = new Date(dateStr || DEFAULT_SEMESTER_START);
  if (endOfDay) fallback.setHours(23, 59, 59, 999);
  else fallback.setHours(0, 0, 0, 0);
  return fallback;
};

/**
 * Estimates total class slots held from a given start date to today,
 * based on the actual SCHEDULES timetable for a given section.
 * Counts Lab as 2 slots, Class as 1 slot, skips Breaks.
 */
const estimateClassesHeld = (semStart, section) => {
  try {
    const start = parseLocalDate(semStart || DEFAULT_SEMESTER_START);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const sectionSchedule = SCHEDULES[section || DEFAULT_SECTION] || SCHEDULES.B;
    if (!sectionSchedule) return 50;
    let total = 0;
    let curr = new Date(start);
    while (curr <= today) {
      const dayStr = curr.toLocaleDateString('en-US', { weekday: 'short' });
      const daySchedule = sectionSchedule[dayStr] || [];
      daySchedule.forEach(item => {
        if (item.type !== 'Break' && item.type !== 'Activity') {
          total += item.type === 'Lab' ? 2 : 1;
        }
      });
      curr.setDate(curr.getDate() + 1);
    }
    return Math.max(1, total);
  } catch {
    return 50;
  }
};

export const AppProvider = ({ children }) => {
  console.log("🚀 AppProvider is starting up...");

  const [isLoading, setIsLoading] = useState(true);
  const [isFirstLaunch, setIsFirstLaunch] = useState(true);
  
  const [userAuth, setUserAuth] = useState(null);

  const [userName, setUserName] = useState('Student');
  const [target, setTarget] = useState(75);
  const [attended, setAttended] = useState(0);
  const [conducted, setConducted] = useState(0);
  const [saturdaySchedule, setSaturdaySchedule] = useState('Holiday');
  
  // Prior attendance offset — for users switching mid-semester
  const [initialAttended, setInitialAttended] = useState(0);
  const [initialConducted, setInitialConducted] = useState(0);

  const [markedClasses, setMarkedClasses] = useState({});
  const markedClassesRef = useRef({});
  useEffect(() => {
    markedClassesRef.current = markedClasses;
  }, [markedClasses]);

  const [dailyConfigs, setDailyConfigs] = useState({});
  const dailyConfigsRef = useRef({});
  useEffect(() => {
    dailyConfigsRef.current = dailyConfigs;
  }, [dailyConfigs]);
  const [customTimetable, setCustomTimetable] = useState({});
  const [subjectNotes, setSubjectNotes] = useState({});

  const [semesterName, setSemesterName] = useState(DEFAULT_SEMESTER_NAME);
  const [semesterStart, setSemesterStart] = useState(DEFAULT_SEMESTER_START);
  const [semesterEnd, setSemesterEnd] = useState('');
  const [section, setSection] = useState(DEFAULT_SECTION);

  const [themeMode, setThemeMode] = useState('dark'); 
  const [accentColor, setAccentColor] = useState('#ff3333'); 

  const systemColorScheme = useColorScheme();
  const activeTheme = themeMode === 'system' ? (systemColorScheme || 'dark') : themeMode;

  const themes = {
    dark: { background: '#000000', surface: '#111111', text: '#ffffff', textDim: '#888888', border: '#222222', dangerBG: 'rgba(255, 51, 51, 0.1)' },
    light: { background: '#f8fafc', surface: '#ffffff', text: '#0f172a', textDim: '#64748b', border: '#e2e8f0', dangerBG: '#fee2e2' }
  };
  const theme = themes[activeTheme] || themes.dark;

  useEffect(() => {
    if (!auth || !db) {
      console.error("🚨 CRITICAL ERROR: Firebase 'auth' or 'db' is undefined!");
      setIsLoading(false);
      return;
    }

    console.log("✅ Firebase Auth is connected. Checking user state...");
    
    const failSafeTimer = setTimeout(() => {
      console.warn("⚠️ Firebase took too long. Forcing app to wake up!");
      setIsLoading(false);
    }, 4000);

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      clearTimeout(failSafeTimer); 

      if (user) {
        console.log("👤 User found:", user.uid);
        setUserAuth(user);
        try {
          const docRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserName(data.name || 'Student');
            setTarget(data.target || 75);
            setAttended(data.attended || 0);
            setConducted(data.conducted || 0);
            setThemeMode(data.themeMode || 'dark');
            setAccentColor(data.accentColor || '#ff3333');
            setSaturdaySchedule(data.saturdaySchedule || 'Holiday');
            setCustomTimetable(data.customTimetable || {});
            setSubjectNotes(data.subjectNotes || {});
            setDailyConfigs(data.dailyConfigs || {});
            const isLegacySemV = data.semesterName === 'Semester V' || data.semesterStart === '2026-06-22';
            const resolvedSemName = isLegacySemV ? DEFAULT_SEMESTER_NAME : (data.semesterName || DEFAULT_SEMESTER_NAME);
            const resolvedSemStart = isLegacySemV ? DEFAULT_SEMESTER_START : (data.semesterStart || DEFAULT_SEMESTER_START);
            const resolvedInitAttended = isLegacySemV ? 0 : (data.initialAttended || 0);
            const resolvedInitConducted = isLegacySemV ? 0 : (data.initialConducted || 0);

            setSemesterName(resolvedSemName);
            setSemesterStart(resolvedSemStart);
            setSemesterEnd(isLegacySemV ? '' : (data.semesterEnd || ''));
            setSection(DEFAULT_SECTION);
            setInitialAttended(resolvedInitAttended);
            setInitialConducted(resolvedInitConducted);
            setIsFirstLaunch(false);

            if (isLegacySemV || data.section !== DEFAULT_SECTION) {
              await setDoc(doc(db, 'users', user.uid), {
                section: DEFAULT_SECTION,
                semesterName: resolvedSemName,
                semesterStart: resolvedSemStart,
                semesterEnd: isLegacySemV ? '' : (data.semesterEnd || ''),
                initialAttended: resolvedInitAttended,
                initialConducted: resolvedInitConducted,
              }, { merge: true });
            }

            // ── One-Time Migration: Fix UTC ISO date keys → YYYY-MM-DD local keys ──
            // Old keys used curr.toISOString() which converted local midnight to UTC,
            // shifting dates back 5:30 hours in IST. e.g., "2026-09-19T18:30:00.000Z_p1"
            // New keys use stable local YYYY-MM-DD format. e.g., "2026-09-20_p1"
            const rawMarks = data.markedClasses || {};
            const OLD_KEY_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z_/;
            const needsMigration = Object.keys(rawMarks).some(k => OLD_KEY_REGEX.test(k));
            
            if (needsMigration) {
              console.log('🔄 Migrating old attendance keys to new YYYY-MM-DD format...');
              const migratedMarks = {};
              Object.entries(rawMarks).forEach(([oldKey, status]) => {
                if (OLD_KEY_REGEX.test(oldKey)) {
                  // Old format: "2026-09-19T18:30:00.000Z_itemId"
                  // Split only on the first underscore after the ISO date segment
                  const isoEnd = oldKey.indexOf('Z_');
                  if (isoEnd !== -1) {
                    const isoStr = oldKey.substring(0, isoEnd + 1); // includes the 'Z'
                    const itemId = oldKey.substring(isoEnd + 2);    // after "Z_"
                    // Parse ISO string and use LOCAL date methods to recover correct date
                    // e.g., "2026-09-19T18:30:00.000Z" in IST → Sep 20 locally
                    const localDate = new Date(isoStr);
                    const y = localDate.getFullYear();
                    const m = String(localDate.getMonth() + 1).padStart(2, '0');
                    const d = String(localDate.getDate()).padStart(2, '0');
                    const newKey = `${y}-${m}-${d}_${itemId}`;
                    migratedMarks[newKey] = status;
                  } else {
                    migratedMarks[oldKey] = status; // fallback: keep as-is
                  }
                } else {
                  migratedMarks[oldKey] = status; // already new format, keep
                }
              });
              setMarkedClasses(migratedMarks);
              // Persist migrated keys back to Firestore
              await setDoc(doc(db, 'users', user.uid), { markedClasses: migratedMarks }, { merge: true });
              console.log(`✅ Migration complete. Converted ${Object.keys(rawMarks).length} attendance records.`);
            } else {
              setMarkedClasses(rawMarks);
            }
            // ─────────────────────────────────────────────────────────────────────

            // Check if widget marked any classes while app was closed
            try {
              const pendingSync = await consumePendingWidgetSync();
              if (pendingSync && pendingSync.hasPending && pendingSync.classKey) {
                const existingMarks = data.markedClasses || {};
                const newMarks = { ...existingMarks, [pendingSync.classKey]: pendingSync.status };
                setMarkedClasses(newMarks);
                await setDoc(doc(db, 'users', user.uid), { markedClasses: newMarks }, { merge: true });
                console.log('📱 Widget sync applied:', pendingSync.classKey, pendingSync.status);
              }
            } catch (syncErr) {
              console.warn('Widget sync check failed (non-critical):', syncErr);
            }
          } else {
            // It's a brand new user, but registerUser is currently writing their doc!
            // We just set first launch to false so they get teleported.
            setIsFirstLaunch(false);
          }
        } catch (error) {
          console.error("🔥 Error fetching user data:", error);
          setIsFirstLaunch(false); // Teleport them even if DB fails
        }
      } else {
        console.log("👋 No user logged in.");
        setUserAuth(null);
        setIsFirstLaunch(true);
      }
      
      setIsLoading(false);
    });

    return () => {
      clearTimeout(failSafeTimer);
      unsubscribe();
    };
  }, []);

  const registerUser = async (email, password, name, targetGoal, selectedSection = DEFAULT_SECTION, priorPct = 0, semStart = DEFAULT_SEMESTER_START) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);

      const hasPrior = Number(priorPct) > 0;
      const resolvedSemStart = semStart || DEFAULT_SEMESTER_START;
      const resolvedSection = DEFAULT_SECTION;

      // Auto-estimate conducted from timetable — no need to ask the user
      const initialConductedVal = hasPrior
        ? estimateClassesHeld(resolvedSemStart, resolvedSection)
        : 0;
      const initialAttendedVal = hasPrior
        ? Math.round((Number(priorPct) / 100) * initialConductedVal)
        : 0;

      const defaultData = {
        name: name || 'Student',
        target: Number(targetGoal) || 75,
        section: resolvedSection,
        attended: 0, conducted: 0, markedClasses: {},
        customTimetable: {}, subjectNotes: {}, dailyConfigs: {},
        themeMode: 'dark', accentColor: '#ff3333', saturdaySchedule: 'Holiday',
        initialAttended: initialAttendedVal,
        initialConducted: initialConductedVal,
        semesterStart: resolvedSemStart,
        semesterName: DEFAULT_SEMESTER_NAME,
      };

      await setDoc(doc(db, 'users', userCredential.user.uid), defaultData, { merge: true });

      setUserName(defaultData.name);
      setTarget(defaultData.target);
      setSection(defaultData.section);
      setInitialAttended(defaultData.initialAttended);
      setInitialConducted(defaultData.initialConducted);
      setSemesterStart(defaultData.semesterStart);
      setIsFirstLaunch(false);

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const loginUser = async (email, password) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const changeUserPassword = async (newPassword) => {
    try {
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, newPassword);
        return { success: true };
      }
      return { success: false, error: "No user logged in." };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setUserName('Student'); setAttended(0); setConducted(0); setMarkedClasses({}); setCustomTimetable({}); setSubjectNotes({}); setDailyConfigs({});
      setSemesterName(DEFAULT_SEMESTER_NAME); setSemesterStart(DEFAULT_SEMESTER_START); setSemesterEnd(''); setSection(DEFAULT_SECTION);
      setInitialAttended(0); setInitialConducted(0);
    } catch (error) {
      console.error("Logout error", error);
    }
  };

  const syncToCloud = async (updates) => {
    // Use auth.currentUser (always live) instead of userAuth state
    // which can be stale during login/logout transitions
    const currentUser = auth.currentUser;
    if (currentUser) {
      try {
        await setDoc(doc(db, 'users', currentUser.uid), updates, { merge: true });
      } catch (error) {
        console.error("🔥 Cloud Sync Failed", error);
      }
    }
  };

  const updateSection = async (newSection) => {
    setSection(newSection);
    await syncToCloud({ section: newSection });
  };

  // Dynamic Calculation of Attendance
  const semesterStats = React.useMemo(() => {
    let dynAttended = 0;
    let dynConducted = 0;
    
    const startObj = parseLocalDate(semesterStart);
    const endObj = semesterEnd ? parseLocalDate(semesterEnd, true) : new Date();
    endObj.setHours(23,59,59,999);

    Object.entries(markedClasses).forEach(([key, status]) => {
      const parts = key.split('_');
      const dateStr = parts[0];
      const itemId = parts.slice(1).join('_');
      const classDate = parseLocalDate(dateStr);
      
      if (classDate >= startObj && classDate <= endObj) {
         let weight = 1;
         const userSchedule = SCHEDULES[section || DEFAULT_SECTION] || SCHEDULES.B;
         if (userSchedule) {
           for (const day in userSchedule) {
             const session = userSchedule[day].find(s => s.id === itemId);
             if (session) {
               weight = session.type === 'Lab' ? 2 : 1;
               break;
             }
           }
         }
         
         dynConducted += weight;
         if (status === 'attended') dynAttended += weight;
      }
    });
    // Add prior attendance offset (for mid-semester switchers)
    return {
      attended: dynAttended + initialAttended,
      conducted: dynConducted + initialConducted,
    };
  }, [markedClasses, semesterStart, semesterEnd, section, initialAttended, initialConducted]);

  const safeAttended = semesterStats.attended;
  const safeConducted = semesterStats.conducted;

  // ── Widget Sync ──────────────────────────────────────────────────────────
  // Whenever attendance data or markedClasses changes, push updated data to
  // the Android home screen widget via SharedPreferences.
  useEffect(() => {
    const today = new Date();
    const dayStr = today.toLocaleDateString('en-US', { weekday: 'short' });
    const schedule = (SCHEDULES[section || DEFAULT_SECTION] || SCHEDULES.B)[dayStr] || [];
    // Use stable YYYY-MM-DD local date key (same format as ScheduleScreen)
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    const todayId = `${y}-${m}-${d}`;
    const nowMinutes = today.getHours() * 60 + today.getMinutes();

    // Find the next unmarked, non-break class from today's schedule
    let nextClass = '';
    let nextTime = '';
    let nextClassKey = '';
    let nextClassWeight = 1;

    for (const item of schedule) {
      if (item.type === 'Break' || item.type === 'Activity') continue;
      const key = `${todayId}_${item.id}`;
      if (markedClasses[key]) continue; // already marked
      // Parse start time
      const startStr = item.time.split(' - ')[0];
      const [timePart, meridiem] = startStr.split(' ');
      let [h, m] = timePart.split(':').map(Number);
      if (meridiem === 'PM' && h !== 12) h += 12;
      if (meridiem === 'AM' && h === 12) h = 0;
      const classMinutes = h * 60 + m;
      if (classMinutes >= nowMinutes - 60) { // Show class even if started up to 60min ago
        nextClass = customTimetable[key] || item.subject;
        nextTime = item.time;
        nextClassKey = key;
        nextClassWeight = item.type === 'Lab' ? 2 : 1;
        break;
      }
    }

    updateAttendanceWidget({
      attended: safeAttended,
      conducted: safeConducted,
      target: target || 75,
      nextClass,
      nextTime,
      nextClassKey,
      nextClassWeight,
      markedClasses,
    });
  }, [safeAttended, safeConducted, markedClasses, section, target, customTimetable]);
  // ─────────────────────────────────────────────────────────────────────────
  const safeTarget = target || 75;

  const overallAttendance = safeConducted === 0 ? 0 : parseFloat(((safeAttended / safeConducted) * 100).toFixed(2));
  const tMath = safeTarget / 100;
  let classesNeeded = 0;
  if (overallAttendance < safeTarget) {
    classesNeeded = Math.ceil((tMath * safeConducted - safeAttended) / (1 - tMath));
  }


  const updateMarkedClasses = (updater) => {
    const newMarks = typeof updater === 'function' ? updater(markedClassesRef.current) : updater;
    markedClassesRef.current = newMarks;
    setMarkedClasses(newMarks);
    syncToCloud({ markedClasses: newMarks });
  };

  const updateTheme = (mode) => { setThemeMode(mode); syncToCloud({ themeMode: mode }); };
  const updateAccent = (color) => { setAccentColor(color); syncToCloud({ accentColor: color }); };
  const updateUserName = (name) => { setUserName(name); syncToCloud({ name: name }); };
  const updateSaturdaySchedule = (day) => { setSaturdaySchedule(day); syncToCloud({ saturdaySchedule: day }); };
  
  const updateTarget = (newTarget) => { setTarget(newTarget); syncToCloud({ target: newTarget }); };

  /**
   * Update prior attendance offset from a percentage only.
   * Estimates the total classes conducted from semesterStart to today
   * using the real SCHEDULES data — no need to ask the user for total classes.
   */
  const updateInitialAttendance = (pct) => {
    const conducted = estimateClassesHeld(semesterStart, section);
    const attended = Math.round((Number(pct) / 100) * conducted);
    setInitialAttended(attended);
    setInitialConducted(conducted);
    syncToCloud({ initialAttended: attended, initialConducted: conducted });
  };

  const updateCustomTimetable = (newCustomTT) => { setCustomTimetable(newCustomTT); syncToCloud({ customTimetable: newCustomTT }); };
  const updateSubjectNotes = (newSubjectNotes) => { setSubjectNotes(newSubjectNotes); syncToCloud({ subjectNotes: newSubjectNotes }); };
  const updateDailyConfigs = (updater) => {
    const nextConfigs = typeof updater === 'function' ? updater(dailyConfigsRef.current) : updater;
    dailyConfigsRef.current = nextConfigs;
    setDailyConfigs(nextConfigs);
    syncToCloud({ dailyConfigs: nextConfigs });
  };

  const updateSemesterName = (name) => { setSemesterName(name); syncToCloud({ semesterName: name }); };
  const updateSemesterStart = (date) => { setSemesterStart(date); syncToCloud({ semesterStart: date }); };
  const updateSemesterEnd = (date) => { setSemesterEnd(date); syncToCloud({ semesterEnd: date }); };

  const isDanger = safeConducted > 0 && overallAttendance < safeTarget;
  const effectiveAccentColor = isDanger ? '#ff3333' : accentColor;

  return (
    <AppContext.Provider value={{ 
      userAuth, isLoading, isFirstLaunch, 
      loginUser, registerUser, logout, changeUserPassword,
      userName, updateUserName, themeMode, updateTheme, accentColor: effectiveAccentColor, updateAccent, theme,
      // 👉 WIRED INTO THE PROVIDER HERE 👈
      target, updateTarget, attended: safeAttended, conducted: safeConducted, overallAttendance, classesNeeded,
      initialAttended, initialConducted, updateInitialAttendance,
      saturdaySchedule, updateSaturdaySchedule,
      markedClasses, updateMarkedClasses,
      customTimetable, updateCustomTimetable,
      subjectNotes, updateSubjectNotes,
      dailyConfigs, updateDailyConfigs,
      semesterName, updateSemesterName,
      semesterStart, updateSemesterStart,
      semesterEnd, updateSemesterEnd,
      section, updateSection
    }}>
      {children}
    </AppContext.Provider>
  );
};