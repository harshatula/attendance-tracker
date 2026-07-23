import React, { createContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { auth, db } from '../config/firebaseConfig';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export const AppContext = createContext();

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
  
  const [markedClasses, setMarkedClasses] = useState({});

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
            setMarkedClasses(data.markedClasses || {});
          } else {
            await setDoc(docRef, { name: 'Student', target: 75, attended: 0, conducted: 0, markedClasses: {}, themeMode: 'dark', accentColor: '#ff3333', saturdaySchedule: 'Holiday' }, { merge: true });
          }
          setIsFirstLaunch(false);
        } catch (error) {
          console.error("🔥 Error fetching user data:", error);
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

  const registerUser = async (email, password, name, targetGoal) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        name: name || 'Student', target: Number(targetGoal) || 75,
        attended: 0, conducted: 0, markedClasses: {},
        themeMode: 'dark', accentColor: '#ff3333', saturdaySchedule: 'Holiday'
      }, { merge: true });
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

  const logout = async () => {
    await signOut(auth);
    setUserName('Student'); setAttended(0); setConducted(0); setMarkedClasses({});
  };

  const syncToCloud = async (updates) => {
    if (userAuth) {
      try {
        await setDoc(doc(db, 'users', userAuth.uid), updates, { merge: true });
      } catch (error) {
        console.error("🔥 Cloud Sync Failed", error);
      }
    }
  };

  const safeAttended = attended || 0;
  const safeConducted = conducted || 0;
  const safeTarget = target || 75;

  const overallAttendance = safeConducted === 0 ? 0 : parseFloat(((safeAttended / safeConducted) * 100).toFixed(2));
  const tMath = safeTarget / 100;
  let classesNeeded = 0;
  if (overallAttendance < safeTarget) {
    classesNeeded = Math.ceil((tMath * safeConducted - safeAttended) / (1 - tMath));
  }

  const markAttendance = () => { 
    setAttended(prev => { const n = (prev || 0) + 1; syncToCloud({ attended: n }); return n; }); 
    setConducted(prev => { const n = (prev || 0) + 1; syncToCloud({ conducted: n }); return n; }); 
  };
  const undoAttendance = () => { 
    setAttended(prev => { const n = Math.max(0, (prev || 1) - 1); syncToCloud({ attended: n }); return n; }); 
    setConducted(prev => { const n = Math.max(0, (prev || 1) - 1); syncToCloud({ conducted: n }); return n; }); 
  };
  const markAbsent = () => { 
    setConducted(prev => { const n = (prev || 0) + 1; syncToCloud({ conducted: n }); return n; }); 
  }; 
  const undoAbsent = () => { 
    setConducted(prev => { const n = Math.max(0, (prev || 1) - 1); syncToCloud({ conducted: n }); return n; }); 
  };

  const updateMarkedClasses = (newMarks) => {
    setMarkedClasses(newMarks);
    syncToCloud({ markedClasses: newMarks });
  };

  const updateTheme = (mode) => { setThemeMode(mode); syncToCloud({ themeMode: mode }); };
  const updateAccent = (color) => { setAccentColor(color); syncToCloud({ accentColor: color }); };
  const updateUserName = (name) => { setUserName(name); syncToCloud({ name: name }); };
  const updateSaturdaySchedule = (day) => { setSaturdaySchedule(day); syncToCloud({ saturdaySchedule: day }); };
  
  // 👉 YOUR NEW TARGET UPDATE FUNCTION 👈
  const updateTarget = (newTarget) => { setTarget(newTarget); syncToCloud({ target: newTarget }); };

  return (
    <AppContext.Provider value={{ 
      isLoading, isFirstLaunch, logout, registerUser, loginUser, 
      userName, updateUserName, themeMode, updateTheme, accentColor, updateAccent, theme,
      // 👉 WIRED INTO THE PROVIDER HERE 👈
      target, updateTarget, attended: safeAttended, conducted: safeConducted, overallAttendance, classesNeeded, 
      markAttendance, undoAttendance, markAbsent, undoAbsent, 
      saturdaySchedule, updateSaturdaySchedule,
      markedClasses, updateMarkedClasses
    }}>
      {children}
    </AppContext.Provider>
  );
};