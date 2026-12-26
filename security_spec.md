# Security Specification — Digital Skills Classroom Game

## 1. Data Invariants
1. **Identity Integrity**: Every `GameSession`, `StageAnswer`, and `LeaderboardEntry` must carry an `ownerUid` matching `request.auth.uid` on creation, and `ownerUid` is immutable after creation.
2. **Email Verification**: All writes require `request.auth.token.email_verified == true`. Teacher admin privileges require either `request.auth.token.email == 'asab333asab@gmail.com' && request.auth.token.email_verified == true` or an entry in `/admins/{uid}`.
3. **Class Transfer Restriction**: Only the admin teacher may update `className` on a `GameSession` or `LeaderboardEntry`.
4. **Terminal State Locking**: Once a `GameSession` has `status == 'completed'`, the owning student cannot update the session or add/modify any stage answers.
5. **Stage Answer Immutability**: Each `/sessions/{sessionId}/answers/{stageId}` document may be created once while the parent session is `in_progress`, never updated by anyone, and deleted only by the admin teacher.
6. **Atomic Leaderboard Sync**: Any student creation or update to `/leaderboard/{sessionId}` must match the post-write state (`getAfter`) of `/sessions/{sessionId}` in the same batched transaction (`ownerUid`, `className`, `status`, `score`, `completedStagesCount`).
7. **ID & Payload Bounds**: All document IDs match `^[a-zA-Z0-9_\-]+$` (length <= 128). Every string and map enforces strict `.size()` caps.
8. **Zero PII Exposure**: No email addresses, phone numbers, or addresses are stored in `/sessions` or `/leaderboard`.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. Unauthenticated `create` to `/sessions/s1` with `{ displayName: "سارة" }`.
2. Student `create` to `/sessions/s1` with `ownerUid` set to another user's UID.
3. Student `create` to `/sessions/s1` with `status: "completed"` (skipping `in_progress`).
4. Student `create` to `/sessions/s1` with ghost field `{ isVerified: true }`.
5. Student `create` to `/sessions/s1` with invalid `className: "3م / أ"`.
6. Student `create` to `/sessions/s1` with client-forged `createdAt` not equal to `request.time`.
7. Student `update` to `/sessions/s1` changing `className` from `"2م / أ"` to `"2م / ب"`.
8. Student `update` to `/sessions/s1` after `existing().status == "completed"`.
9. Student `update` to `/sessions/s1/answers/stage_1` attempting to alter submitted answers.
10. Student `delete` to `/sessions/s1` (only teacher admin may delete students).
11. Student `create` to `/leaderboard/fake_id` with `score: 999` without matching `/sessions/fake_id` batch write.
12. Spoofed admin email `asab333asab@gmail.com` with `email_verified: false` attempting `delete` on `/sessions/s1` or `update` on `/settings/school`.
