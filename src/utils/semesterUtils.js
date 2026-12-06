import { SCHEDULES, DEFAULT_SECTION, DEFAULT_SEMESTER_START } from '../config/schedules';

export const toLocalDateId = (dateObj = new Date()) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Parse a YYYY-MM-DD date string in local time (avoiding UTC midnight shift).
 */
export const parseLocalDate = (dateStr, endOfDay = false) => {
  const raw = dateStr || DEFAULT_SEMESTER_START;
  const parts = raw.split('-').map(Number);
  if (parts.length === 3 && !parts.some(isNaN)) {
    const [y, m, d] = parts;
    return endOfDay
      ? new Date(y, m - 1, d, 23, 59, 59, 999)
      : new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  const fallback = new Date(raw);
  if (endOfDay) fallback.setHours(23, 59, 59, 999);
  else fallback.setHours(0, 0, 0, 0);
  return fallback;
};

/**
 * Returns true when a YYYY-MM-DD key date falls within [semesterStart, semesterEnd || today].
 */
export const isDateInSemester = (dateStr, semesterStart, semesterEnd) => {
  if (!dateStr) return false;
  const startObj = parseLocalDate(semesterStart || DEFAULT_SEMESTER_START);
  const endObj = semesterEnd ? parseLocalDate(semesterEnd, true) : new Date();
  endObj.setHours(23, 59, 59, 999);
  const classDate = parseLocalDate(dateStr);
  if (isNaN(classDate.getTime())) return false;
  return classDate >= startObj && classDate <= endObj;
};

/**
 * Removes any date-keyed entries strictly earlier than semesterStart.
 * Supports keys formatted as "YYYY-MM-DD" or "YYYY-MM-DD_itemId".
 */
export const pruneBeforeSemesterStart = (mapObj, semesterStart) => {
  const source = mapObj || {};
  const startObj = parseLocalDate(semesterStart || DEFAULT_SEMESTER_START);
  const cleaned = {};
  let changed = false;

  Object.entries(source).forEach(([key, value]) => {
    const dateStr = key.split('_')[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const entryDate = parseLocalDate(dateStr);
      if (!isNaN(entryDate.getTime()) && entryDate < startObj) {
        changed = true;
        return;
      }
    }
    cleaned[key] = value;
  });

  return { cleaned, changed };
};

/**
 * Estimates how many scheduled class days (starting from startDateStr) are needed
 * to accumulate `classesNeeded` unmarked attendance slots.
 */
export const estimateDaysNeeded = ({
  classesNeeded,
  startDateStr,
  section,
  saturdaySchedule,
  dailyConfigs,
  markedClasses,
}) => {
  if (!classesNeeded || classesNeeded <= 0) return 0;

  const sectionSchedule = SCHEDULES[section || DEFAULT_SECTION] || SCHEDULES.B;
  const curr = parseLocalDate(startDateStr || toLocalDateId(new Date()));
  let accumulated = 0;
  let daysCount = 0;

  for (let i = 0; i < 365; i++) {
    const dateId = toLocalDateId(curr);
    const dayStr = curr.toLocaleDateString('en-US', { weekday: 'short' });

    let scheduleKey = dayStr;
    if (dailyConfigs && dailyConfigs[dateId]) {
      scheduleKey = dailyConfigs[dateId];
    } else if (dayStr === 'Sat') {
      scheduleKey = saturdaySchedule || 'Holiday';
    }

    const daySchedule = sectionSchedule[scheduleKey] || [];
    let daySlots = 0;

    daySchedule.forEach((item) => {
      if (item.type === 'Break' || item.type === 'Activity') return;
      if (markedClasses && markedClasses[`${dateId}_${item.id}`]) return;
      daySlots += item.type === 'Lab' ? 2 : 1;
    });

    if (daySlots > 0) {
      daysCount += 1;
      accumulated += daySlots;
      if (accumulated >= classesNeeded) {
        return daysCount;
      }
    }

    curr.setDate(curr.getDate() + 1);
  }

  return Math.ceil(classesNeeded / 5);
};

export const formatDaysLabel = (days) => (days === 1 ? '1 day' : `${days} days`);
