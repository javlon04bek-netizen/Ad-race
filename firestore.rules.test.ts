/**
 * AD RACE - Firestore Security Rules Test Matrix (Phase 0 TDD)
 * Verifies that all "Dirty Dozen" adversarial payloads are rejected (PERMISSION_DENIED)
 * and legitimate user/admin workflows succeed.
 */

export interface DirtyDozenCase {
  id: string;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  payload: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    name: 'Role Escalation on Signup',
    collection: 'users/attacker_uid',
    operation: 'create',
    payload: { uid: 'attacker_uid', role: 'admin', status: 'active' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: "incoming().role == 'user' && incoming().status == 'active'",
  },
  {
    id: 'DD-02',
    name: 'Unverified Email Write',
    collection: 'advertisements/ad_1',
    operation: 'create',
    payload: { id: 'ad_1', ownerId: 'unverified_uid', status: 'pending_review' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedUser() requires request.auth.token.email_verified == true',
  },
  {
    id: 'DD-03',
    name: 'Self-Approving Advertisement',
    collection: 'advertisements/ad_1',
    operation: 'update',
    payload: { status: 'approved', verified: true },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: "isAdOwnerContentEdit() restricts status to ['draft', 'pending_review']",
  },
  {
    id: 'DD-04',
    name: 'Score Tampering on Content Edit',
    collection: 'advertisements/ad_1',
    operation: 'update',
    payload: { title: 'Updated', bidScore: 50, totalScore: 100 },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'affectedKeys().hasOnly(...) blocks score fields during content edits',
  },
  {
    id: 'DD-05',
    name: 'Shadow Ghost Field Injection',
    collection: 'advertisements/ad_1',
    operation: 'create',
    payload: { id: 'ad_1', isFeaturedOverride: true },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'data.keys().hasOnly(...) rejects unknown shadow fields',
  },
  {
    id: 'DD-06',
    name: 'Bidding on Another User Ad',
    collection: 'bids/bid_99',
    operation: 'create',
    payload: { id: 'bid_99', adId: 'victim_ad', bidderId: 'attacker_uid', amount: 500000 },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'get(/advertisements/adId).data.ownerId == request.auth.uid',
  },
  {
    id: 'DD-07',
    name: 'Under-Increment Auction Hijack',
    collection: 'auctions/round_1',
    operation: 'update',
    payload: { highestBid: 105000, bidCount: 2 },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().highestBid >= existing().highestBid + existing().minBidIncrement',
  },
  {
    id: 'DD-08',
    name: 'Wallet Balance Inflation',
    collection: 'wallets/attacker_uid',
    operation: 'update',
    payload: { availableBalance: 999999999, reservedBalance: 0 },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isWalletBidReserve() enforces conservation of total wallet funds',
  },
  {
    id: 'DD-09',
    name: 'Mission Point Spoofing',
    collection: 'mission_completions/attacker_m1_2026',
    operation: 'create',
    payload: { missionId: 'm1', pointsAwarded: 5000 },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().pointsAwarded == get(/missions/missionId).data.rewardPoints',
  },
  {
    id: 'DD-10',
    name: 'PII Blanket Read on Users',
    collection: 'users',
    operation: 'list',
    payload: {},
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list: if isAdmin()',
  },
  {
    id: 'DD-11',
    name: 'ID Poisoning (Oversized ID)',
    collection: `bids/${'x'.repeat(300)}`,
    operation: 'create',
    payload: { id: 'x'.repeat(300) },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(id) enforces id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\\\-]+$')",
  },
  {
    id: 'DD-12',
    name: 'Audit Log Deletion',
    collection: 'audit_logs/log_1',
    operation: 'delete',
    payload: {},
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'allow update, delete: if false',
  },
];
