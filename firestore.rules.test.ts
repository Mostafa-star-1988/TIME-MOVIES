/**
 * Security rules specification test suite for TIME MOVIES.
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Create',
    path: '/users/alice/watchlist/sintel',
    operation: 'create',
    auth: null,
    payload: { userId: 'alice', titleId: 'sintel', title: 'Sintel', mediaType: 'movie' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    path: '/users/alice',
    operation: 'create',
    auth: { uid: 'alice', email_verified: false },
    payload: { uid: 'alice', displayName: 'Alice', email: 'alice@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User Read (PII Leak)',
    path: '/users/alice',
    operation: 'get',
    auth: { uid: 'bob', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User List',
    path: '/users/alice/watchlist',
    operation: 'list',
    auth: { uid: 'bob', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity Spoofing',
    path: '/users/bob/watchlist/sintel',
    operation: 'create',
    auth: { uid: 'bob', email_verified: true },
    payload: { userId: 'alice', titleId: 'sintel', title: 'Sintel', mediaType: 'movie' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Path-Payload Mismatch',
    path: '/users/alice/watchlist/sintel',
    operation: 'create',
    auth: { uid: 'alice', email_verified: true },
    payload: { userId: 'alice', titleId: 'tears_of_steel', title: 'Sintel', mediaType: 'movie' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow Field Injection',
    path: '/users/alice',
    operation: 'create',
    auth: { uid: 'alice', email_verified: true },
    payload: { uid: 'alice', displayName: 'Alice', email: 'alice@example.com', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'ID Poisoning',
    path: '/users/alice/watchlist/invalid$title',
    operation: 'create',
    auth: { uid: 'alice', email_verified: true },
    payload: { userId: 'alice', titleId: 'invalid$title', title: 'Bad', mediaType: 'movie' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Spoofing',
    path: '/users/alice/watchProgress/sintel',
    operation: 'create',
    auth: { uid: 'alice', email_verified: true },
    payload: {
      userId: 'alice',
      titleId: 'sintel',
      episodeId: '',
      progressSeconds: 120,
      durationSeconds: 888,
      completed: false,
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Value Poisoning on Update',
    path: '/users/alice/watchProgress/sintel',
    operation: 'update',
    auth: { uid: 'alice', email_verified: true },
    payload: { progressSeconds: -50 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Immutable Field Mutation',
    path: '/users/alice',
    operation: 'update',
    auth: { uid: 'alice', email_verified: true },
    payload: { uid: 'bob' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned Subcollection Write',
    path: '/users/alice/watchlist/sintel',
    operation: 'create',
    auth: { uid: 'alice', email_verified: true },
    payload: { userId: 'alice', titleId: 'sintel', title: 'Sintel', mediaType: 'movie' },
    expected: 'PERMISSION_DENIED',
  },
];
