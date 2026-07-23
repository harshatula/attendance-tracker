import React, { useContext } from 'react';
import { StyleSheet, View, ActivityIndicator, Text, Dimensions } from 'react-native';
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

const { width } = Dimensions.get('window');

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TAB_CONFIG = {
  Home:      { active: 'home',      inactive: 'home-outline'      },
  Timetable: { active: 'calendar',  inactive: 'calendar-outline'  },
  Analysis:  { active: 'pie-chart', inactive: 'pie-chart-outline' },
  Settings:  { active: 'settings',  inactive: 'settings-outline'  },
};

function TabIcon({ routeName, focused, color }) {
  const iconName = focused ? TAB_CONFIG[routeName].active : TAB_CONFIG[routeName].inactive;

  return (
    <View style={styles.iconContainer}>
      <Ionicons name={iconName} size={22} color={color} />
      
      <Text style={[styles.label, { color }]} numberOfLines={1}>
        {routeName}
      </Text>
      
      <View style={[styles.underline, { opacity: focused ? 1 : 0 }]} />
    </View>
  );
}

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: '#F472B6', 
        tabBarInactiveTintColor: '#94A3B8', 
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.tabBarItem,
        tabBarIcon: ({ focused, color }) => (
          <TabIcon routeName={route.name} focused={focused} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Home"      component={HomeScreen}     />
      <Tab.Screen name="Timetable" component={ScheduleScreen} />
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
        <Stack.Screen name="Main" component={TabNavigator} />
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
  tabBar: {
    position: 'absolute',
    bottom: 30,
    left: (width - 260) / 2,   
    right: (width - 260) / 2,
    height: 58,
    backgroundColor: '#1A1A22',
    borderRadius: 30,
    borderTopWidth: 0,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 18,
    paddingBottom: 0,
    paddingTop: 0,
  },
  tabBarItem: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,   
    paddingTop: 12,
  },
  label: {
    fontSize: 10, 
    marginTop: 3,
    fontWeight: '600',
    letterSpacing: 0.3, 
  },
  underline: {
    marginTop: 5, 
    width: 18,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#F472B6',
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