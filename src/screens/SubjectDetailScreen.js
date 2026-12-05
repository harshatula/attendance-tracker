import React, { useState, useContext } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'; 
import { AppContext } from '../context/AppContext'; 

export default function SubjectDetailScreen({ route, navigation }) {
  const { subjectName } = route.params || { subjectName: 'Subject' };
  
  // Now pulling the Live Theme and Colors!
  const { target, overallAttendance, attended, conducted, theme, accentColor } = useContext(AppContext);

  const [note, setNote] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  const weight = subjectName.toUpperCase().includes('LAB') ? 2 : 1;
  const pctIfBunked = conducted === 0 ? 0 : (attended / (conducted + weight)) * 100;
  const isSafeToBunk = pctIfBunked >= target;

  const statusColor = isSafeToBunk ? accentColor : '#ff3333';
  const statusMessage = isSafeToBunk ? 'SAFE TO BUNK' : 'ATTEND REQUIRED';

  const handleSave = () => {
    setIsSaved(true);
    setTimeout(() => { navigation.goBack(); }, 800);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={[styles.backBtn, { backgroundColor: theme.surface }]}>
          <Text style={[styles.backText, { color: theme.text }]}>← Back to Timetable</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.content}>
          <Text style={[styles.subjectTitle, { color: theme.text }]}>{subjectName}</Text>

          <View style={styles.statGrid}>
            <View style={[styles.statBox, { backgroundColor: theme.surface }]}>
              <Text style={[styles.statLabel, { color: theme.textDim }]}>GLOBAL IMPACT</Text>
              <Text style={[styles.statValue, { color: theme.text }]}>
                {overallAttendance}% 
                <Text style={{ color: theme.textDim, fontSize: 18, fontWeight: '600' }}> → {pctIfBunked.toFixed(2)}%</Text>
              </Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: isSafeToBunk ? theme.surface : theme.dangerBG }]}>
              <Text style={[styles.statLabel, { color: statusColor }]}>BUNK STATUS</Text>
              <Text style={[styles.warningText, { color: statusColor }]}>{statusMessage}</Text>
            </View>
          </View>

          <View style={styles.noteHeaderRow}>
            <Text style={[styles.noteHeader, { color: theme.textDim }]}>CLASS NOTES.</Text>
            <Text style={[styles.persistenceTag, { color: accentColor, backgroundColor: theme.surface }]}>📌 Pins for next 2 classes</Text> 
          </View>
          
          <View style={[styles.notepadContainer, { backgroundColor: theme.surface }]}>
            <TextInput
              style={[styles.notepadInput, { color: theme.text }]}
              multiline
              placeholder="Jot down assignments or upcoming tests..."
              placeholderTextColor={theme.textDim}
              value={note}
              onChangeText={setNote}
              textAlignVertical="top"
              autoCorrect={false}
            />
          </View>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={[styles.saveBtn, { backgroundColor: accentColor }, isSaved && { backgroundColor: theme.text }]} 
            onPress={handleSave}
            disabled={isSaved}
            activeOpacity={0.8}
          >
            <Text style={[styles.saveBtnText, { color: theme.background }]}>{isSaved ? 'PINNED ✓' : 'SAVE & PIN NOTE'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 24, paddingTop: 20, paddingBottom: 10 },
  backBtn: { alignSelf: 'flex-start', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20 },
  backText: { fontSize: 14, fontWeight: '800' },
  content: { flex: 1, paddingHorizontal: 24 },
  subjectTitle: { fontSize: 40, fontWeight: '900', letterSpacing: -1.5, marginBottom: 30, lineHeight: 42 },
  statGrid: { flexDirection: 'row', gap: 16, marginBottom: 30 },
  statBox: { flex: 1, padding: 20, borderRadius: 24 },
  statLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 2, marginBottom: 8 },
  statValue: { fontSize: 32, fontWeight: '900', letterSpacing: -1 },
  warningText: { fontSize: 14, fontWeight: '900', letterSpacing: -0.5, marginTop: 4, lineHeight: 20 },
  noteHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  noteHeader: { fontSize: 12, fontWeight: '900', letterSpacing: 3 },
  persistenceTag: { fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  notepadContainer: { flex: 1, borderRadius: 24, padding: 20, minHeight: 200, marginBottom: 20 },
  notepadInput: { flex: 1, fontSize: 18, fontWeight: '500', lineHeight: 28 },
  footer: { padding: 24, paddingBottom: Platform.OS === 'ios' ? 0 : 24 },
  saveBtn: { paddingVertical: 20, borderRadius: 100, alignItems: 'center' }, 
  saveBtnText: { fontSize: 16, fontWeight: '900', letterSpacing: 1 },
});