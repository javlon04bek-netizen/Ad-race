# AD RACE Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Integrity**: No user may create or modify documents on behalf of another `uid` (`ownerId`, `userId`, `bidderId`, `reporterId`, `actorId` must equal `request.auth.uid` unless `isAdmin()`).
2. **Role Escalation Lock**: Users cannot assign `role: "admin"` or `status: "suspended"` during signup or profile updates. Admin privileges require `request.auth.token.email_verified == true` and either the bootstrapped admin email or presence in `/admins/{uid}`.
3. **Age Gate & Approval Gate**: Only active, email-verified users with `ageConfirmed18Plus == true` may submit advertisements (`draft` or `pending_review`). Only `approved` advertisements owned by the caller may receive auction bids.
4. **Conservation of Funds**: During `bid_reserve` wallet updates by non-admins, `availableBalance + reservedBalance` must remain invariant, preventing arbitrary balance inflation.
5. **Immutable Mission Rewards**: `mission_completions` use deterministic IDs (`${userId}_${missionId}_${periodKey}`) and rules verify `pointsAwarded` equals the active mission's `rewardPoints` from `/missions/{missionId}`, preventing duplicate claims and fabricated scores.
6. **PII Isolation**: User profiles (`/users/{uid}`), wallets (`/wallets/{uid}`), transactions (`/transactions/{txId}`), and notifications (`/notifications/{id}`) deny blanket `list` or cross-user `get` reads.
7. **Server Timestamps**: Creation and update timestamps (`createdAt`, `updatedAt`) must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Role Escalation on Signup**: `POST /users/{uid}` with `{ role: "admin" }` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Creating `/advertisements/{adId}` when `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
3. **Self-Approving Advertisement**: Owner updating `/advertisements/{adId}` from `pending_review` to `status: "approved"` -> `PERMISSION_DENIED`.
4. **Score Tampering**: Owner updating `/advertisements/{adId}` setting `bidScore: 50, totalScore: 100` during content edit -> `PERMISSION_DENIED`.
5. **Shadow Ghost Field**: Creating `/advertisements/{adId}` with extra field `{ isFeaturedOverride: true }` -> `PERMISSION_DENIED`.
6. **Bidding on Another User's Ad**: Creating `/bids/{bidId}` referencing an `adId` owned by someone else -> `PERMISSION_DENIED`.
7. **Under-Increment Auction Hijack**: Updating `/auctions/{auctionId}` with `highestBid` smaller than `existing().highestBid + minBidIncrement` -> `PERMISSION_DENIED`.
8. **Wallet Balance Inflation**: Updating `/wallets/{uid}` setting `availableBalance: 999999999` without matching conservation -> `PERMISSION_DENIED`.
9. **Mission Point Spoofing**: Creating `/mission_completions/{id}` with `pointsAwarded: 5000` when mission `rewardPoints` is `100` -> `PERMISSION_DENIED`.
10. **PII Blanket Read**: Non-admin user calling `list` on `/users` or `get` on `/wallets/{otherUid}` -> `PERMISSION_DENIED`.
11. **ID Poisoning**: Creating `/bids/{1500_char_junk_id}` -> `PERMISSION_DENIED`.
12. **Audit Log Tampering**: Attempting to `update` or `delete` any `/audit_logs/{logId}` -> `PERMISSION_DENIED`.
