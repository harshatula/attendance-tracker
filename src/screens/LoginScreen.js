import React, { useState, useContext } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppContext } from '../context/AppContext';

export default function LoginScreen() {
  const { loginUser, registerUser, theme, accentColor, themeMode } = useContext(AppContext);

  // Screen State
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  // Input State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [targetGoal, setTargetGoal] = useState('75'); // Default target

  const handleAuth = async () => {
    if (!email || !password) {
      Alert.alert('Missing Fields', 'Please enter both your email and password.');
      return;
    }

    setIsLoading(true);
    let result;

    if (isLoginMode) {
      // --- LOGIN SEQUENCE ---
      result = await loginUser(email, password);
    } else {
      // --- SIGNUP SEQUENCE ---
      if (!name) {
        Alert.alert('Missing Name', 'Please tell us what to call you.');
        setIsLoading(false);
        return;
      }
      result = await registerUser(email, password, name, targetGoal);
    }

    // If it fails, stop loading and show the error.
    if (!result.success) {
      Alert.alert('Authentication Failed', result.error);
      setIsLoading(false);
    } 
    // IF IT SUCCEEDS: Do absolutely nothing! 
    // The AppContext will instantly detect the login and teleport you to the Dashboard automatically.
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
      <StatusBar style={themeMode === 'light' ? 'dark' : 'light'} />
      
      <KeyboardAvoidingView 
        style={styles.keyboardView} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.headerContainer}>
          <Text style={[styles.title, { color: theme.text }]}>
            {isLoginMode ? 'LOGIN.' : 'CREATE ACCOUNT.'}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textDim }]}>
            {isLoginMode ? 'Welcome back to your dashboard.' : 'Start dominating your attendance.'}
          </Text>
        </View>

        <View style={styles.formContainer}>
          {/* Only show Name and Target fields if creating a new account */}
          {!isLoginMode && (
            <>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Display Name"
                placeholderTextColor={theme.textDim}
                value={name}
                onChangeText={setName}
                autoCorrect={false}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Target Attendance % (e.g. 75)"
                placeholderTextColor={theme.textDim}
                value={targetGoal}
                onChangeText={setTargetGoal}
                keyboardType="number-pad"
                maxLength={3}
              />
            </>
          )}

          <TextInput
            style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
            placeholder="Email Address"
            placeholderTextColor={theme.textDim}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          
          <TextInput
            style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
            placeholder="Password"
            placeholderTextColor={theme.textDim}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          {/* MAIN ACTION BUTTON */}
          <TouchableOpacity 
            style={[styles.mainButton, { backgroundColor: accentColor }]} 
            onPress={handleAuth}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator color={theme.background} size="small" />
            ) : (
              <Text style={[styles.mainButtonText, { color: theme.background }]}>
                {isLoginMode ? 'ENTER SYSTEM' : 'INITIALIZE PROFILE'}
              </Text>
            )}
          </TouchableOpacity>

          {/* TOGGLE LOGIN/SIGNUP MODE */}
          <TouchableOpacity 
            style={styles.toggleButton} 
            onPress={() => {
              setIsLoginMode(!isLoginMode);
              setIsLoading(false); // Reset loading state if they switch tabs
            }}
          >
            <Text style={[styles.toggleText, { color: theme.textDim }]}>
              {isLoginMode ? "Don't have an account? " : "Already established? "}
              <Text style={{ color: accentColor, fontWeight: '800' }}>
                {isLoginMode ? 'Sign Up' : 'Log In'}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  headerContainer: {
    marginBottom: 40,
  },
  title: {
    fontFamily: 'BebasNeue',
    fontSize: 64,
    letterSpacing: 2,
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  formContainer: {
    gap: 15,
  },
  input: {
    height: 60,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 20,
    fontSize: 16,
    fontWeight: '600',
  },
  mainButton: {
    height: 60,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  mainButtonText: {
    fontFamily: 'BebasNeue',
    fontSize: 24,
    letterSpacing: 2,
  },
  toggleButton: {
    marginTop: 20,
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '600',
  },
});