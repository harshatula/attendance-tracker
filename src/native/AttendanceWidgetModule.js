import { NativeModules, Platform } from 'react-native';

const { AttendanceWidget } = NativeModules;

/**
 * Pushes attendance data into Android SharedPreferences so the home screen
 * widget can read it. Also triggers an immediate widget refresh.
 *
 * This is a no-op on iOS or web (AttendanceWidget won't exist).
 *
 * @param {object} data
 * @param {number} data.attended       - Total classes attended (semester)
 * @param {number} data.conducted      - Total classes conducted (semester)
 * @param {number} data.target         - Attendance target % (e.g. 75)
 * @param {string} data.nextClass      - Next class subject name (or "" if none)
 * @param {string} data.nextTime       - Next class time string (or "")
 * @param {string} data.nextClassKey   - Next class unique key (dateId_itemId)
 * @param {number} data.nextClassWeight - 2 for Lab, 1 for Class
 * @param {object} data.markedClasses  - Current markedClasses map
 */
export async function updateAttendanceWidget(data) {
  if (Platform.OS !== 'android' || !AttendanceWidget) return;
  try {
    await AttendanceWidget.updateWidget(data);
  } catch (e) {
    // Silently fail — widget is a bonus feature, not critical
    console.warn('[AttendanceWidget] updateWidget failed:', e);
  }
}

/**
 * Checks if the widget marked any classes while the app was closed.
 * Returns { hasPending, classKey, status } or null if no pending sync.
 *
 * Call this on app startup (e.g., in AppContext useEffect).
 */
export async function consumePendingWidgetSync() {
  if (Platform.OS !== 'android' || !AttendanceWidget) return null;
  try {
    const result = await AttendanceWidget.getPendingWidgetSync();
    return result;
  } catch (e) {
    console.warn('[AttendanceWidget] getPendingWidgetSync failed:', e);
    return null;
  }
}
