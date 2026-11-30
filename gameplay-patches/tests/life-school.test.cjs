'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Life = require('../ShahrakZendegi_2.5.1_LifeSchool_Module.js');

test('new life profile starts at six with two scheduled parent NPCs and a teacher', () => {
  const profile = Life.createProfile({ playerId: 1, ageYears: 6, parents: [{ name: 'مریم', job: 'معلم' }, { name: 'رضا', job: 'کارمند بانک' }] });
  assert.equal(profile.ageYears, 6);
  assert.equal(profile.adultTransitioned, false);
  assert.equal(profile.parents.length, 2);
  assert.ok(profile.parents.every(parent => parent.alive && parent.appearance && parent.schedule.length >= 4));
  assert.ok(profile.school.teacher && profile.school.teacher.appearance);
});

test('legacy save migration preserves an existing adult age and does not reset progress', () => {
  const saved = Life.createProfile({ playerId: 1, ageYears: 26 });
  saved.school.enrolled = true;
  saved.school.grade = 12;
  saved.school.average = 84;
  const migrated = Life.migrateProfile(saved, { playerId: 1, ageYears: 26 });
  assert.equal(migrated.ageYears, 26);
  assert.equal(migrated.school.grade, 12);
  assert.equal(migrated.school.average, 84);
  assert.equal(migrated.adultTransitioned, true);
});

test('adult needs remain locked at age eighteen until explicit transition acceptance', () => {
  const profile = Life.createProfile({ ageYears: 18 });
  profile.adultTransitioned = false;
  profile.transitionPending = true;
  assert.equal(Life.isAdultNeedsEnabled(profile, 18), false);
  assert.equal(Life.acceptAdultTransition(profile), true);
  assert.equal(Life.isAdultNeedsEnabled(profile, 18), true);
  assert.equal(Life.acceptAdultTransition(profile), false);
});

test('Iranian school week and five class periods are deterministic', () => {
  assert.equal(Life.isSchoolDay(1), true);
  assert.equal(Life.isSchoolDay(6), true);
  assert.equal(Life.isSchoolDay(7), false);
  assert.equal(Life.getCurrentPeriod(1, 480).subject, Life.subjectFor(1, 0));
  assert.equal(Life.getCurrentPeriod(7, 480), null);
  assert.equal(Life.PERIODS.length, 5);
});

test('attendance records punctuality, late arrival and absence exactly once', () => {
  const profile = Life.createProfile({ ageYears: 6 });
  profile.school.enrolled = true;
  const onTime = Life.recordAttendance(profile, 1, 0, 455);
  assert.equal(onTime.ok, true);
  assert.equal(onTime.late, false);
  assert.equal(Life.recordAttendance(profile, 1, 0, 460).reason, 'already-attended');
  assert.equal(Life.markAbsence(profile, 1, 0), false);
  const late = Life.recordAttendance(profile, 1, 1, 525);
  assert.equal(late.ok, true);
  assert.equal(late.late, true);
  assert.equal(profile.school.attendanceCount, 2);
  assert.equal(profile.school.lateCount, 1);
  assert.equal(Life.markAbsence(profile, 1, 2), true);
  assert.equal(Life.markAbsence(profile, 1, 2), false);
  assert.equal(profile.school.absences, 1);
});

test('registration creates homework and completing it changes grades and skills', () => {
  const profile = Life.createProfile({ ageYears: 6 });
  profile.school.enrolled = true;
  profile.school.attendanceCount = 4;
  profile.school.absences = 1;
  const assignments = Life.ensureWeeklyAssignments(profile, 1);
  assert.equal(assignments.length, 3);
  const result = Life.completeHomework(profile, assignments[0].id, 3);
  assert.equal(result.ok, true);
  assert.ok(result.score >= 50 && result.score <= 100);
  assert.equal(profile.school.average, result.score);
  assert.ok(profile.school.skills[assignments[0].subject] > 0);
  assert.equal(Life.completeHomework(profile, assignments[0].id, 3).reason, 'already-completed');
});

test('school promotion requires sufficient attendance and average grade', () => {
  const profile = Life.createProfile({ ageYears: 7 });
  Object.assign(profile.school, { enrolled: true, grade: 2, daysInGrade: 149, attendanceCount: 80, absences: 20, average: 75 });
  const promoted = Life.advanceSchoolDay(profile, 1);
  assert.equal(promoted.promoted, true);
  assert.equal(profile.school.grade, 3);
  Object.assign(profile.school, { daysInGrade: 149, attendanceCount: 20, absences: 80, average: 75 });
  const repeated = Life.advanceSchoolDay(profile, 2);
  assert.equal(repeated.repeated, true);
  assert.equal(profile.school.grade, 3);
});
