// Which way to book (owner rule, 27 December 2026; V5 brief section 04, architecture A4). A pure function, no storage.
//   direct = prior surgery recommendation OR (first visit with Dr. Maan AND no other eye doctor for the same concern)
// Urgent or post-operative comes first: "yes" or "unsure" gets urgent advice and no booking. Any other missing or
// unsure answer goes to a person ('human'). The same truth table as the booking service: eligibility-cases.json.

/** The questions in the order they are asked. */
export const QUESTIONS = ['urgentOrPostOp', 'priorSurgeryRecommendation', 'firstWithMaan', 'priorOtherSameConcern'];

const known = (v) => v === 'yes' || v === 'no';

/** Answers are 'yes' | 'no' | 'unsure' (or missing). Returns 'direct' | 'magrabi' | 'human' | 'urgent'. */
export function routeBooking({ urgentOrPostOp, priorSurgeryRecommendation, firstWithMaan, priorOtherSameConcern } = {}) {
  if (urgentOrPostOp === 'yes' || urgentOrPostOp === 'unsure') return 'urgent';
  if (urgentOrPostOp !== 'no' || !known(priorSurgeryRecommendation)) return 'human';
  if (priorSurgeryRecommendation === 'yes') return 'direct'; // Q2 and Q3 are not read
  if (firstWithMaan === 'no') return 'magrabi';
  if (firstWithMaan !== 'yes' || !known(priorOtherSameConcern)) return 'human';
  return priorOtherSameConcern === 'no' ? 'direct' : 'magrabi';
}

/** The next question to ask, or null when the answers given so far already decide the route. */
export function nextQuestion(answers) {
  const { urgentOrPostOp: u, priorSurgeryRecommendation: q1, firstWithMaan: q2, priorOtherSameConcern: q3 } = answers;
  if (u === undefined) return 'urgentOrPostOp';
  if (u !== 'no') return null;
  if (q1 === undefined) return 'priorSurgeryRecommendation';
  if (q1 !== 'no') return null;
  if (q2 === undefined) return 'firstWithMaan';
  if (q2 !== 'yes') return null;
  return q3 === undefined ? 'priorOtherSameConcern' : null;
}
