import React, { useContext, useEffect, useRef } from 'react';
import { StyleSheet, View, ActivityIndicator, Text, Dimensions, DeviceEventEmitter, TouchableOpacity } from 'react-native';
import { BlurView } from 'expo-blur';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue';

import { AppProvider, AppContext } from './src/context/AppContext';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/DashboardScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import StatsScreen from './src/screens/StatsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import BunkedDetailsScreen from './src/screens/BunkedDetailsScreen';
import AttendanceHistoryScreen from './src/screens/AttendanceHistoryScreen';

const { width } = Dimensions.get('window');

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TAB_CONFIG = {
  Home:      { active: 'home',      inactive: 'home-outline'      },
  Timetable: { active: 'calendar',  inactive: 'calendar-outline'  },
  Analysis:  { active: 'pie-chart', inactive: 'pie-chart-outline' },
  Settings:  { active: 'settings',  inactive: 'settings-outline'  },
};

function CustomTabBar({ state, descriptors, navigation, theme, accentColor, themeMode }) {
  const renderTab = (route, index) => {
    const isFocused = state.index === index;
    const { options } = descriptors[route.key];
    
    const onPress = () => {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(route.name);
      }
    };

    const color = isFocused ? accentColor : theme.textDim;
    const iconName = isFocused ? TAB_CONFIG[route.name].active : TAB_CONFIG[route.name].inactive;

    return (
      <TouchableOpacity 
        key={route.key} 
        onPress={onPress} 
        style={styles.pillTabBtn}
        activeOpacity={0.7}
      >
        <View style={styles.tabInner}>
          {isFocused && (
            <BlurView 
              intensity={50} 
              tint={themeMode === 'light' ? 'light' : 'dark'} 
              style={[StyleSheet.absoluteFill, { borderRadius: 30 }]} 
            />
          )}
          {isFocused && (
            <View style={[
              StyleSheet.absoluteFill, 
              { 
                backgroundColor: accentColor, 
                opacity: 0.15, 
                borderRadius: 30,
              }
            ]} />
          )}
          {isFocused && (
            <View style={[
              StyleSheet.absoluteFill, 
              { 
                borderRadius: 30,
                borderWidth: 1,
                borderColor: themeMode === 'light' ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.15)', 
              }
            ]} />
          )}
          <Ionicons name={iconName} size={22} color={color} />
          <Text style={[styles.label, { color }]} numberOfLines={1}>
            {route.name}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.customTabBarContainer} pointerEvents="box-none">
      <View style={styles.shadowWrapper}>
        <BlurView intensity={80} tint={themeMode === 'light' ? 'light' : 'dark'} style={styles.mainPill}>
          {state.routes.map((route, index) => renderTab(route, index))}
        </BlurView>
      </View>
    </View>
  );
}

function TabNavigator() {
  const { theme, accentColor, themeMode } = useContext(AppContext);
  const navRef = useRef(null);

  // Listen for widget deep-link tab events emitted from MainActivity
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('widgetTabPress', (event) => {
      const tab = event?.tab;
      if (tab && navRef.current) {
        navRef.current.navigate(tab);
      }
    });
    return () => sub.remove();
  }, []);

  return (
    <Tab.Navigator
      ref={navRef}
      tabBar={(props) => <CustomTabBar {...props} theme={theme} accentColor={accentColor} themeMode={themeMode} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Home"      component={HomeScreen}     />
      <Tab.Screen 
        name="Timetable" 
        component={ScheduleScreen} 
        listeners={{
          tabPress: (e) => {
            DeviceEventEmitter.emit('scrollToToday');
          },
        }}
      />
      <Tab.Screen name="Analysis"  component={StatsScreen}    />
      <Tab.Screen name="Settings"  component={ProfileScreen}  />
    </Tab.Navigator>
  );
}

function AppRouter() {
  const { isFirstLaunch, isLoading } = useContext(AppContext);

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#F472B6" />
        <Text style={styles.loaderText}>CONNECTING...</Text>
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isFirstLaunch ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        <>
          <Stack.Screen name="Main" component={TabNavigator} />
          <Stack.Screen name="BunkedDetails" component={BunkedDetailsScreen} />
          <Stack.Screen name="AttendanceHistory" component={AttendanceHistoryScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ BebasNeue: BebasNeue_400Regular });
  if (!fontsLoaded) return null;

  return (
    <AppProvider>
      <NavigationContainer>
        <AppRouter />
      </NavigationContainer>
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  customTabBarContainer: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 0,
  },
  shadowWrapper: {
    alignSelf: 'center',
    height: 70,
    borderRadius: 35,
    elevation: 15,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
  },
  mainPill: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 35,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(150,150,150,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  pillTabBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 30,
    minWidth: 70,
  },
  label: {
    fontSize: 11,
    marginTop: 4,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  loader: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderText: {
    color: '#888',
    marginTop: 20,
    fontWeight: 'bold',
  },
});