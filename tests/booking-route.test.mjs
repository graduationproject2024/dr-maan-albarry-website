// The booking routing rule (src/booking/route.js). Run: npm run test:booking
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { routeBooking, nextQuestion, QUESTIONS } from '../src/booking/route.js';

const answers = (u, q1, q2, q3) => ({ urgentOrPostOp: u, priorSurgeryRecommendation: q1, firstWithMaan: q2, priorOtherSameConcern: q3 });
const yn = ['yes', 'no'];
const all = ['yes', 'no', 'unsure', undefined];

test('all eight Boolean combinations follow q1 OR (q2 AND NOT q3)', () => {
  let n = 0;
  for (const q1 of yn) for (const q2 of yn) for (const q3 of yn) {
    const direct = q1 === 'yes' || (q2 === 'yes' && q3 === 'no');
    assert.equal(routeBooking(answers('no', q1, q2, q3)), direct ? 'direct' : 'magrabi', `${q1} ${q2} ${q3}`);
    n++;
  }
  assert.equal(n, 8);
});

test('regressions from the brief: q1 alone is direct; q1 no, q2 yes, q3 yes is Magrabi', () => {
  assert.equal(routeBooking({ urgentOrPostOp: 'no', priorSurgeryRecommendation: 'yes' }), 'direct');
  assert.equal(routeBooking(answers('no', 'no', 'yes', 'yes')), 'magrabi');
});

test('urgent comes first, for yes and for unsure, whatever the other answers are', () => {
  for (const u of ['yes', 'unsure']) for (const q1 of all) for (const q2 of all) for (const q3 of all) {
    assert.equal(routeBooking(answers(u, q1, q2, q3)), 'urgent');
  }
});

test('a missing or unsure answer that matters goes to a person', () => {
  assert.equal(routeBooking(), 'human');
  assert.equal(routeBooking(answers(undefined, 'yes', 'yes', 'no')), 'human');
  for (const q1 of ['unsure', undefined]) assert.equal(routeBooking(answers('no', q1, 'yes', 'no')), 'human');
  for (const q2 of ['unsure', undefined]) assert.equal(routeBooking(answers('no', 'no', q2, 'no')), 'human');
  for (const q3 of ['unsure', undefined]) assert.equal(routeBooking(answers('no', 'no', 'yes', q3)), 'human');
});

test('the shared truth table of the booking service (its "help" is "human" here)', () => {
  const { cases } = JSON.parse(fs.readFileSync(new URL('../src/booking/eligibility-cases.json', import.meta.url), 'utf8'));
  assert.ok(cases.length >= 19);
  for (const c of cases) {
    const got = routeBooking(answers(...[c.u, c.q1, c.q2, c.q3].map(v => v ?? undefined)));
    assert.equal(got, c.route === 'help' ? 'human' : c.route, JSON.stringify(c));
  }
});

test('questions are asked in order and stop as soon as the route is decided', () => {
  assert.equal(nextQuestion({}), QUESTIONS[0]);
  assert.equal(nextQuestion({ urgentOrPostOp: 'no' }), QUESTIONS[1]);
  assert.equal(nextQuestion({ urgentOrPostOp: 'yes' }), null);
  assert.equal(nextQuestion({ urgentOrPostOp: 'no', priorSurgeryRecommendation: 'yes' }), null);
  assert.equal(nextQuestion({ urgentOrPostOp: 'no', priorSurgeryRecommendation: 'no' }), QUESTIONS[2]);
  assert.equal(nextQuestion({ urgentOrPostOp: 'no', priorSurgeryRecommendation: 'no', firstWithMaan: 'no' }), null);
  assert.equal(nextQuestion({ urgentOrPostOp: 'no', priorSurgeryRecommendation: 'no', firstWithMaan: 'yes' }), QUESTIONS[3]);
});
