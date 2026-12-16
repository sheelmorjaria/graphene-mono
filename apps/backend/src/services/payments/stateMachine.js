// Payment attempt state machine (Expanded Checkout plan §7).
//
//   NEW -> CREATING -> AWAITING_CUSTOMER -> APPROVED -> CAPTURING -> COMPLETED
//                           |               |           |
//                     ACTION_REQUIRED       |      PENDING / UNKNOWN
//                           |               |           |
//                           +---------------+-----------+
//                                      reconciliation
//
// Definitive non-payment outcomes: DECLINED, EXPIRED, CANCELLED.
// EXCEPTION_HOLD records real money that did not validate (mismatch) or a
// paid transition that could not complete; it is resolved by an operator.
// Refund, dispute and fulfilment states live on their own records.

export const PAYMENT_STATES = Object.freeze([
  'NEW', 'CREATING', 'AWAITING_CUSTOMER', 'ACTION_REQUIRED', 'APPROVED', 'CAPTURING',
  'COMPLETED', 'PENDING', 'UNKNOWN', 'DECLINED', 'EXPIRED', 'CANCELLED', 'EXCEPTION_HOLD'
]);

const TERMINAL = new Set(['COMPLETED', 'DECLINED', 'EXPIRED', 'CANCELLED', 'EXCEPTION_HOLD']);

// Payment state can never regress once money has been confirmed.
const TRANSITIONS = {
  NEW: ['CREATING', 'CANCELLED', 'EXPIRED'],
  CREATING: ['AWAITING_CUSTOMER', 'NEW', 'EXCEPTION_HOLD'],
  AWAITING_CUSTOMER: ['ACTION_REQUIRED', 'APPROVED', 'CANCELLED', 'EXPIRED'],
  ACTION_REQUIRED: ['APPROVED', 'AWAITING_CUSTOMER', 'CANCELLED', 'EXPIRED'],
  // APPROVED → COMPLETED directly: a completed capture is reality even if our
  // own capture call never got to record CAPTURING (webhook/reconciliation)
  APPROVED: ['CAPTURING', 'COMPLETED', 'CANCELLED', 'EXPIRED'],
  // ORDER_NOT_APPROVED from the provider returns the attempt to the customer
  CAPTURING: ['COMPLETED', 'PENDING', 'UNKNOWN', 'DECLINED', 'AWAITING_CUSTOMER', 'EXCEPTION_HOLD'],
  PENDING: ['COMPLETED', 'DECLINED', 'EXCEPTION_HOLD'],
  UNKNOWN: ['COMPLETED', 'DECLINED', 'PENDING', 'EXCEPTION_HOLD'],
  // An operator resolves a hold once the real payment has been dealt with
  EXCEPTION_HOLD: ['COMPLETED', 'DECLINED'],
  COMPLETED: [],
  DECLINED: [],
  EXPIRED: [],
  CANCELLED: []
};

export const canTransition = (from, to) => {
  if (!PAYMENT_STATES.includes(from) || !PAYMENT_STATES.includes(to)) return false;
  return TRANSITIONS[from].includes(to);
};

export const isTerminal = (state) => TERMINAL.has(state);

export const assertTransition = (from, to) => {
  if (!canTransition(from, to)) {
    throw new Error(`Illegal payment state transition ${from} → ${to}`);
  }
  return true;
};

/**
 * Transition an attempt document (or a plain object) and append to its
 * history. Throws on an illegal transition so a late event can never
 * regress a completed payment (PAY-11).
 */
export const transition = (attempt, to, source = 'api') => {
  assertTransition(attempt.state, to);
  attempt.state = to;
  attempt.history = [...(attempt.history || []), { state: to, at: new Date(), source }];
  return attempt;
};

/** Walk several legal steps in order (each one is asserted), appending history. */
export const transitionVia = (attempt, states, source = 'api') => {
  for (const to of states) transition(attempt, to, source);
  return attempt;
};

/** States from which a completed capture may still be applied. */
export const CAN_COMPLETE_FROM = Object.freeze(['APPROVED', 'CAPTURING', 'PENDING', 'UNKNOWN']);
export const RECONCILABLE = Object.freeze(['CAPTURING', 'PENDING', 'UNKNOWN']);
