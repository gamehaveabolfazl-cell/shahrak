(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShahrakLifeSchool = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = 1;
  const SCHOOL_START = 450;
  const SCHOOL_END = 735;
  const DAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
  const SUBJECTS = ['فارسی', 'ریاضی', 'علوم', 'مطالعات اجتماعی', 'هنر', 'ورزش'];
  const PERIODS = [
    { index: 0, start: 450, end: 495, label: 'زنگ اول' },
    { index: 1, start: 505, end: 550, label: 'زنگ دوم' },
    { index: 2, start: 565, end: 610, label: 'زنگ سوم' },
    { index: 3, start: 625, end: 670, label: 'زنگ چهارم' },
    { index: 4, start: 685, end: 730, label: 'زنگ پنجم' }
  ];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, Number(value) || 0));
  }

  function dayIndex(day) {
    return Math.max(0, (Math.floor(Number(day) || 1) - 1) % 7);
  }

  function isSchoolDay(day) {
    return dayIndex(day) < 6;
  }

  function subjectFor(day, periodIndex) {
    const d = dayIndex(day);
    return SUBJECTS[(d * 2 + periodIndex) % SUBJECTS.length];
  }

  function getCurrentPeriod(day, minute) {
    if (!isSchoolDay(day)) return null;
    const m = Number(minute);
    if (!Number.isFinite(m)) return null;
    const period = PERIODS.find(item => m >= item.start && m <= item.end);
    return period ? { ...period, subject: subjectFor(day, period.index), dayName: DAYS[dayIndex(day)] } : null;
  }

  function defaultParent(role, name, job, index, playerId) {
    return {
      id: `family-${playerId || 1}-${role}`,
      familyRole: role,
      role: role === 'mother' ? 'مادر' : 'پدر',
      name: name || (role === 'mother' ? 'مریم' : 'رضا'),
      job: job || (role === 'mother' ? 'معلم' : 'کارمند بانک'),
      ageYears: role === 'mother' ? 34 : 36,
      alive: true,
      trust: 75,
      relationship: 70,
      schedule: [
        { from: 360, to: 450, activity: 'آماده‌کردن صبحانه', place: 'home' },
        { from: 450, to: 480, activity: 'آماده‌کردن برای مدرسه', place: 'home' },
        { from: 480, to: 900, activity: 'کار', place: index === 0 ? 'school' : 'bank' },
        { from: 900, to: 1080, activity: 'خرید و کارهای روزانه', place: 'market' },
        { from: 1080, to: 1320, activity: 'وقت خانوادگی', place: 'home' },
        { from: 1320, to: 1440, activity: 'استراحت', place: 'home' },
        { from: 0, to: 360, activity: 'خواب', place: 'home' }
      ],
      position: { x: 0, y: 0 },
      homePosition: { x: 0, y: 0 },
      workPosition: { x: 0, y: 0 },
      appearance: {
        hairStyle: index === 0 ? 'بلند' : 'کوتاه',
        hairColor: index === 0 ? '#30251f' : '#292b30',
        skin: '#e8b995',
        outfit: 'روزمره',
        outfitColor: index === 0 ? '#a75d78' : '#477d91',
        pantsColor: '#33465a',
        shoeColor: '#e4dfd1',
        hat: 'ندارد',
        accessory: 'ندارد'
      }
    };
  }

  function createProfile(options = {}) {
    const playerId = Math.max(1, Math.floor(Number(options.playerId) || 1));
    const ageYears = clamp(options.ageYears == null ? 6 : options.ageYears, 6, 120);
    const parentInput = Array.isArray(options.parents) ? options.parents : [];
    const mother = defaultParent('mother', parentInput[0]?.name, parentInput[0]?.job, 0, playerId);
    const father = defaultParent('father', parentInput[1]?.name, parentInput[1]?.job, 1, playerId);
    const teacher = {
      id: `school-teacher-${playerId}`,
      familyRole: 'teacher',
      role: 'معلم کلاس',
      name: 'خانم نادری',
      job: 'معلم پایهٔ ابتدایی',
      ageYears: 42,
      position: { x: 0, y: 0 },
      appearance: {
        hairStyle: 'جمع‌شده', hairColor: '#30251f', skin: '#e8b995',
        outfit: 'رسمی', outfitColor: '#557b82', pantsColor: '#354657',
        shoeColor: '#3b3430', hat: 'ندارد', accessory: 'عینک'
      },
      schedule: [{ from: SCHOOL_START, to: SCHOOL_END, activity: 'تدریس', place: 'school' }]
    };
    return {
      version: VERSION,
      householdId: `kerman-family-${playerId}`,
      playerId,
      ageYears,
      ageDays: 0,
      adultTransitioned: ageYears >= 18,
      transitionPending: false,
      familyHomeId: 'home',
      homePosition: { x: 0, y: 0 },
      childCare: { food: 100, rest: 100, supervision: 100, comfort: 100, lastCareDay: 0 },
      parents: [mother, father],
      school: {
        enrolled: false,
        registeredDay: null,
        grade: 1,
        daysInGrade: 0,
        attendanceCount: 0,
        absences: 0,
        lateCount: 0,
        attendanceByDay: {},
        assignments: [],
        average: 0,
        skills: {},
        parentHelp: 0,
        repeatCount: 0,
        graduated: false,
        teacher
      }
    };
  }

  function migrateProfile(saved, options = {}) {
    if (!saved || typeof saved !== 'object') {
      const age = options.newGame ? 6 : clamp(options.ageYears == null ? 18 : options.ageYears, 6, 120);
      const fresh = createProfile({ ...options, ageYears: age });
      if (!options.newGame && age >= 18) fresh.adultTransitioned = true;
      return fresh;
    }
    const profile = createProfile({
      playerId: options.playerId || saved.playerId,
      ageYears: options.ageYears == null ? saved.ageYears : options.ageYears,
      parents: options.parents || saved.parents
    });
    Object.assign(profile, saved);
    profile.version = VERSION;
    profile.ageYears = clamp(options.ageYears == null ? saved.ageYears : options.ageYears, 6, 120);
    profile.ageDays = clamp(saved.ageDays, 0, 364);
    profile.adultTransitioned = !!saved.adultTransitioned;
    profile.transitionPending = !!saved.transitionPending;
    profile.parents = Array.isArray(saved.parents) && saved.parents.length >= 2
      ? saved.parents.slice(0, 2).map((parent, index) => ({ ...profile.parents[index], ...parent }))
      : profile.parents;
    profile.childCare = { ...profile.childCare, ...(saved.childCare || {}) };
    profile.school = { ...profile.school, ...(saved.school || {}) };
    profile.school.attendanceByDay = profile.school.attendanceByDay && typeof profile.school.attendanceByDay === 'object' ? profile.school.attendanceByDay : {};
    profile.school.assignments = Array.isArray(profile.school.assignments) ? profile.school.assignments : [];
    profile.school.skills = profile.school.skills && typeof profile.school.skills === 'object' ? profile.school.skills : {};
    if (profile.ageYears >= 18 && !profile.adultTransitioned) profile.transitionPending = true;
    return profile;
  }

  function isAdultNeedsEnabled(profile, ageYears) {
    const age = Number(ageYears == null ? profile?.ageYears : ageYears);
    return !!profile && age >= 18 && profile.adultTransitioned === true;
  }

  function acceptAdultTransition(profile) {
    if (!profile || profile.ageYears < 18 || profile.adultTransitioned) return false;
    profile.adultTransitioned = true;
    profile.transitionPending = false;
    return true;
  }

  function getAttendanceRate(school) {
    if (!school) return 0;
    const attended = Math.max(0, Number(school.attendanceCount) || 0);
    const absent = Math.max(0, Number(school.absences) || 0);
    const total = attended + absent;
    return total ? attended / total : 0;
  }

  function dayRecord(school, day) {
    const key = String(Math.floor(Number(day) || 1));
    if (!school.attendanceByDay[key]) school.attendanceByDay[key] = { attended: [], late: [], absent: [] };
    return school.attendanceByDay[key];
  }

  function recordAttendance(profile, day, periodIndex, minute) {
    const school = profile?.school;
    const period = PERIODS.find(item => item.index === Number(periodIndex));
    if (!school?.enrolled || !period || !isSchoolDay(day)) return { ok: false, reason: 'not-enrolled-or-school-day' };
    const current = getCurrentPeriod(day, minute);
    if (!current || current.index !== period.index) return { ok: false, reason: 'outside-class-time' };
    const record = dayRecord(school, day);
    if (record.attended.includes(period.index)) return { ok: false, reason: 'already-attended' };
    if (record.absent.includes(period.index)) return { ok: false, reason: 'period-already-missed' };
    record.attended.push(period.index);
    const late = Number(minute) > period.start + 10;
    if (late) {
      record.late.push(period.index);
      school.lateCount = (Number(school.lateCount) || 0) + 1;
    }
    school.attendanceCount = (Number(school.attendanceCount) || 0) + 1;
    return { ok: true, late, subject: current.subject, period: current };
  }

  function markAbsence(profile, day, periodIndex) {
    const school = profile?.school;
    const period = PERIODS.find(item => item.index === Number(periodIndex));
    if (!school?.enrolled || !period || !isSchoolDay(day)) return false;
    const record = dayRecord(school, day);
    if (record.attended.includes(period.index) || record.absent.includes(period.index)) return false;
    record.absent.push(period.index);
    school.absences = (Number(school.absences) || 0) + 1;
    return true;
  }

  function ensureWeeklyAssignments(profile, day) {
    const school = profile?.school;
    if (!school?.enrolled) return [];
    const week = Math.floor((Math.max(1, Number(day) || 1) - 1) / 7);
    const existing = school.assignments.filter(item => item.week === week);
    if (existing.length) return existing;
    const subjects = ['فارسی', 'ریاضی', 'علوم'];
    const created = subjects.map((subject, index) => ({
      id: `hw-${profile.playerId}-${week}-${index + 1}`,
      subject,
      title: `تمرین هفتگی ${subject}`,
      description: `تمرین کوتاه ${subject} برای پایهٔ ${school.grade}`,
      week,
      dueDay: week * 7 + 6,
      completed: false,
      score: null
    }));
    school.assignments.push(...created);
    school.assignments = school.assignments.slice(-36);
    return created;
  }

  function completeHomework(profile, assignmentId, playerSkill = 0) {
    const school = profile?.school;
    if (!school?.enrolled) return { ok: false, reason: 'not-enrolled' };
    const assignment = school.assignments.find(item => item.id === assignmentId);
    if (!assignment) return { ok: false, reason: 'assignment-not-found' };
    if (assignment.completed) return { ok: false, reason: 'already-completed' };
    const score = Math.round(clamp(68 + getAttendanceRate(school) * 18 + clamp(playerSkill, 0, 20) * 0.7, 50, 100));
    assignment.completed = true;
    assignment.score = score;
    const completed = school.assignments.filter(item => item.completed && Number.isFinite(item.score));
    school.average = completed.length ? Math.round(completed.reduce((sum, item) => sum + item.score, 0) / completed.length) : score;
    school.skills[assignment.subject] = (Number(school.skills[assignment.subject]) || 0) + Math.max(1, Math.floor(score / 25));
    return { ok: true, score, subject: assignment.subject };
  }

  function advanceSchoolDay(profile, day) {
    const school = profile?.school;
    if (!school?.enrolled || !isSchoolDay(day) || school.graduated) return { advanced: false };
    school.daysInGrade = (Number(school.daysInGrade) || 0) + 1;
    ensureWeeklyAssignments(profile, day);
    if (school.daysInGrade < 150) return { advanced: true, promoted: false };
    const passed = getAttendanceRate(school) >= 0.72 && (Number(school.average) || 0) >= 60;
    school.daysInGrade = 0;
    if (passed) {
      if (school.grade >= 12) {
        school.graduated = true;
        return { advanced: true, promoted: false, graduated: true };
      }
      school.grade += 1;
      return { advanced: true, promoted: true, grade: school.grade };
    }
    school.repeatCount = (Number(school.repeatCount) || 0) + 1;
    return { advanced: true, promoted: false, repeated: true, grade: school.grade };
  }

  return {
    VERSION, DAYS, SUBJECTS, PERIODS, SCHOOL_START, SCHOOL_END,
    dayIndex, isSchoolDay, subjectFor, getCurrentPeriod, createProfile, migrateProfile,
    isAdultNeedsEnabled, acceptAdultTransition, getAttendanceRate, recordAttendance,
    markAbsence, ensureWeeklyAssignments, completeHomework, advanceSchoolDay
  };
});
