import { DEFAULT_SEMESTER_START } from '../config/schedules';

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
