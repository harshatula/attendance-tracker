export const DEFAULT_SECTION = 'B';
export const DEFAULT_SEMESTER_NAME = 'Semester VI';
export const DEFAULT_SEMESTER_START = '2026-11-24';

// B.Tech (R24), VI Semester Time Table (AY: 2026-27) - CSE-AIML (CSM) Section B
export const SCHEDULES = {
  B: {
    Mon: [
      { id: 'm1_b', time: '09:15 AM - 10:15 AM', subject: 'SPA', type: 'Class', pct: 0 },
      { id: 'm2_b', time: '10:15 AM - 12:15 PM', subject: 'ES/BA LAB', type: 'Lab', pct: 0 },
      { id: 'm_lunch_b', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', type: 'Break', pct: 0 },
      { id: 'm3_b', time: '01:00 PM - 02:00 PM', subject: 'WT', type: 'Class', pct: 0 },
      { id: 'm4_b', time: '02:00 PM - 03:00 PM', subject: 'QPST', type: 'Class', pct: 0 },
      { id: 'm_act_b', time: '03:00 PM - 04:00 PM', subject: 'STUDENT ACTIVITIES', type: 'Activity', pct: 0 },
    ],
    Tue: [
      { id: 't1_b', time: '09:15 AM - 10:15 AM', subject: 'SPA', type: 'Class', pct: 0 },
      { id: 't2_b', time: '10:15 AM - 11:15 AM', subject: 'OOADP', type: 'Class', pct: 0 },
      { id: 't3_b', time: '11:15 AM - 12:15 PM', subject: 'ML', type: 'Class', pct: 0 },
      { id: 't_lunch_b', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', type: 'Break', pct: 0 },
      { id: 't4_b', time: '01:00 PM - 02:00 PM', subject: 'MPI', type: 'Class', pct: 0 },
      { id: 't5_b', time: '02:00 PM - 03:00 PM', subject: 'ES/BA', type: 'Class', pct: 0 },
      { id: 't_act_b', time: '03:00 PM - 04:00 PM', subject: 'STUDENT ACTIVITIES', type: 'Activity', pct: 0 },
    ],
    Wed: [
      { id: 'w1_b', time: '09:15 AM - 10:15 AM', subject: 'MPI', type: 'Class', pct: 0 },
      { id: 'w2_b', time: '10:15 AM - 11:15 AM', subject: 'OOADP', type: 'Class', pct: 0 },
      { id: 'w3_b', time: '11:15 AM - 12:15 PM', subject: 'QPST', type: 'Class', pct: 0 },
      { id: 'w_lunch_b', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', type: 'Break', pct: 0 },
      { id: 'w4_b', time: '01:00 PM - 02:00 PM', subject: 'SPA', type: 'Class', pct: 0 },
      { id: 'w5_b', time: '02:00 PM - 03:00 PM', subject: 'WT', type: 'Class', pct: 0 },
      { id: 'w_act_b', time: '03:00 PM - 04:00 PM', subject: 'STUDENT ACTIVITIES', type: 'Activity', pct: 0 },
    ],
    Thu: [
      { id: 'th1_b', time: '09:15 AM - 10:15 AM', subject: 'ML', type: 'Class', pct: 0 },
      { id: 'th2_b', time: '10:15 AM - 12:15 PM', subject: 'WT LAB', type: 'Lab', pct: 0 },
      { id: 'th_lunch_b', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', type: 'Break', pct: 0 },
      { id: 'th3_b', time: '01:00 PM - 02:00 PM', subject: 'OOADP', type: 'Class', pct: 0 },
      { id: 'th4_b', time: '02:00 PM - 03:00 PM', subject: 'ES/BA', type: 'Class', pct: 0 },
      { id: 'th_act_b', time: '03:00 PM - 04:00 PM', subject: 'STUDENT ACTIVITIES', type: 'Activity', pct: 0 },
    ],
    Fri: [
      { id: 'f1_b', time: '09:15 AM - 10:15 AM', subject: 'ES/BA', type: 'Class', pct: 0 },
      { id: 'f2_b', time: '10:15 AM - 11:15 AM', subject: 'WT', type: 'Class', pct: 0 },
      { id: 'f3_b', time: '11:15 AM - 12:15 PM', subject: 'MPI', type: 'Class', pct: 0 },
      { id: 'f_lunch_b', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', type: 'Break', pct: 0 },
      { id: 'f4_b', time: '01:00 PM - 02:00 PM', subject: 'ML', type: 'Class', pct: 0 },
      { id: 'f_act_b', time: '02:00 PM - 04:00 PM', subject: 'STUDENT ACTIVITIES', type: 'Activity', pct: 0 },
    ],
    Sat: [
      { id: 's1_b', time: '09:15 AM - 12:15 PM', subject: 'STUDENT CERTIFICATIONS / ACTIVITIES', type: 'Activity', pct: 0 },
      { id: 's_lunch_b', time: '12:15 PM - 01:00 PM', subject: 'LUNCH BREAK', type: 'Break', pct: 0 },
      { id: 's2_b', time: '01:00 PM - 04:00 PM', subject: 'STUDENT CERTIFICATIONS / ACTIVITIES', type: 'Activity', pct: 0 },
    ]
  }
};

const rawSubjects = Array.from(
  new Set(
    Object.values(SCHEDULES.B)
      .flat()
      .filter(item => item.type !== 'Break' && item.type !== 'Activity')
      .map(item => item.subject)
  )
);
export const ALL_SUBJECTS = rawSubjects.sort((a, b) => {
  const aIsBottom = a.includes('LAB');
  const bIsBottom = b.includes('LAB');
  
  if (aIsBottom && !bIsBottom) return 1;
  if (!aIsBottom && bIsBottom) return -1;
  
  return a.localeCompare(b);
});
