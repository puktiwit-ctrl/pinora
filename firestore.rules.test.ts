/**
 * Pinora Firestore Security Rules Specification Tests (Dirty Dozen Verification)
 * Describes the 12 adversarial payloads that firestore.rules must reject with PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Identity spoofing on board create',
    operation: 'create',
    path: '/boards/board_spoof_1',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userB', title: 'Spoofed Board' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Shadow ghost field injection on create',
    operation: 'create',
    path: '/boards/board_ghost_1',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', title: 'Ghost', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Unverified email write attempt',
    operation: 'create',
    path: '/boards/board_unverified_1',
    auth: { uid: 'userA', email_verified: false },
    payload: { ownerId: 'userA', title: 'Unverified' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Cross-user profile PII read',
    operation: 'get',
    path: '/users/userB',
    auth: { uid: 'userA', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Unscoped board list query scraping private boards',
    operation: 'list',
    path: '/boards',
    auth: { uid: 'userA', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Orphaned item write to non-existent board',
    operation: 'create',
    path: '/boards/missing_board/items/item_1',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', boardId: 'missing_board', type: 'link', title: 'Orphan', tags: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Cross-owner item write inside another user public board',
    operation: 'create',
    path: '/boards/public_board_A/items/hijack_1',
    auth: { uid: 'userB', email_verified: true },
    payload: { ownerId: 'userB', boardId: 'public_board_A', type: 'link', title: 'Hijack', tags: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Immutable ownerId mutation on board update',
    operation: 'update',
    path: '/boards/board_A',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Client-forged createdAt timestamp',
    operation: 'create',
    path: '/boards/board_time_1',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', title: 'Forged Time', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Tags array overflow (>10 elements) and non-string element',
    operation: 'create',
    path: '/boards/board_A/items/item_overflow',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      ownerId: 'userA',
      boardId: 'board_A',
      type: 'note',
      title: 'Overflow',
      tags: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Value poisoning on whitelisted title field (>120 chars)',
    operation: 'update',
    path: '/boards/board_A',
    auth: { uid: 'userA', email_verified: true },
    payload: { title: 'A'.repeat(160) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Path variable ID poisoning with invalid characters',
    operation: 'create',
    path: '/boards/bad$$id..poison',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', title: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
];
