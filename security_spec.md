# Interseva Firestore Security Specification

## 1. Data Invariants

1. **Identity Ownership**: Every `profiles/{userId}`, `userDomainProfiles/{profileId}`, and `attempts/{attemptId}` document is owned strictly by `request.auth.uid`. Cross-user reads, queries (`list`), creates, updates, and deletes are rejected.
2. **Anonymous Guest Continuity**: Signed-in anonymous guests (`request.auth != null`) share the exact same ownership boundaries as email/password users. Upgrading via `linkWithCredential` keeps the same `uid`.
3. **Catalog & Shared Question Integrity**: `domains` and `questions` are readable by any signed-in user, immutable once created (`allow update, delete: if false`), and `domains` only permits creation of the 7 canonical domain slugs when absent.
4. **Strict Keys & Schema Boundaries**: Every write enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, string size bounds, enum allowlists, whole-number score bounds (`0 <= score <= 100`), and bounded `topicTags` arrays (`1..8` items).
5. **Temporal & Relational Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update. `userDomainProfiles` requires an existing `domains/{domainSlug}`; `attempts` requires an existing `questions/{questionId}`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated read on `domains` or `questions`**: `request.auth == null` -> `PERMISSION_DENIED`.
2. **Cross-user profile read**: User A calls `get(/profiles/userB)` -> `PERMISSION_DENIED`.
3. **Blanket `list` on `profiles`**: User calls `getDocs(collection(db, 'profiles'))` -> `PERMISSION_DENIED`.
4. **Shadow/ghost field injection on profile create**: `{ displayName: 'Ada', isAdmin: true, createdAt: serverTimestamp() }` -> `PERMISSION_DENIED` (`hasOnly` check).
5. **Identity spoofing on `attempts` create**: User A submits `{ userId: 'userB', ... }` -> `PERMISSION_DENIED`.
6. **Non-integer or out-of-range score on `attempts`**: `{ score: 105 }` or `{ score: 82.5 }` or `{ score: -1 }` -> `PERMISSION_DENIED`.
7. **Missing or extra keys in nested `feedbackDetail`**: `{ strengths: 'x', gaps: 'y' }` (missing `improvedAnswer` / `followUpQuestion`) or `{ ..., overrideScore: 100 }` -> `PERMISSION_DENIED`.
8. **Client-forged timestamp on create**: `{ ..., createdAt: new Date('2020-01-01') }` (`!= request.time`) -> `PERMISSION_DENIED`.
9. **Immutable `createdAt` or `userId` mutation on `userDomainProfiles` update**: Changing `userId` or `domainSlug` or `createdAt` -> `PERMISSION_DENIED`.
10. **Orphaned `attempts` write**: `questionId` pointing to a nonexistent question document -> `PERMISSION_DENIED` (`exists()` check).
11. **Oversized/ID-poisoned document ID or unbounded array**: `id` > 128 chars or containing `/` / `$`, or `topicTags` with 9 items -> `PERMISSION_DENIED`.
12. **Unfiltered `list` query on `attempts` or `userDomainProfiles`**: Querying without `where('userId', '==', auth.uid)` -> `PERMISSION_DENIED` (enforced by `resource.data.userId == request.auth.uid`).
