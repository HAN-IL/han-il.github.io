# Security Specification & Threat Model

## 1. Data Invariants
1. Every `/users/{userId}` document belongs exclusively to the authenticated, email-verified user whose `request.auth.uid == userId`, and `userId` inside the document is immutable and equals `request.auth.uid`.
2. No PII (`email`, `phone`, `address`, `displayName`) is stored in `/users/{userId}` or `/users/{userId}/glucoseLogs/{logId}`.
3. Every `/users/{userId}/glucoseLogs/{logId}` record requires an existing parent `/users/{userId}` document (Master Gate), and `userId` in the log must match `userId` in the path and `request.auth.uid`.
4. All numeric blood glucose values are strictly bounded (`20 <= value <= 600`), contexts belong to the strict allowlist, dates/times match `YYYY-MM-DD` / `HH:MM`, and `note` is bounded to `<= 200` chars.
5. `createdAt` is immutable after creation (`incoming().createdAt == existing().createdAt`) and timestamps are strictly validated against `request.time`.
6. Unauthenticated users and other authenticated users cannot read, list, create, update, or delete another user's profile or glucose logs.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Read/List**: User B queries `/users/USER_A/glucoseLogs` -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Create**: User B creates `/users/USER_A/glucoseLogs/log1` with `userId: "USER_A"` -> `PERMISSION_DENIED`.
3. **Body UID Mismatch**: User A creates `/users/USER_A/glucoseLogs/log1` with `userId: "USER_B"` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: User A creates a log with extra field `isAdmin: true` or `verified: true` -> `PERMISSION_DENIED` (blocked by `hasOnly`).
5. **Unverified Email Write**: User A with `email_verified: false` attempts to create a log -> `PERMISSION_DENIED`.
6. **Out-of-Range Glucose Value**: User A submits `value: 9999` or `value: -5` or `value: "120"` -> `PERMISSION_DENIED`.
7. **Invalid Context Enum**: User A submits `context: "unknown_mode"` -> `PERMISSION_DENIED`.
8. **Resource Exhaustion / Long Note**: User A submits `note` with 5,000 characters -> `PERMISSION_DENIED`.
9. **Path ID Poisoning**: User A writes to `/users/USER_A/glucoseLogs/invalid$id!` or 500-char ID -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: User A creates a log with `createdAt` set to a backdated client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
11. **Immortal Field Mutation**: User A updates a log and tries to mutate `createdAt` or `userId` -> `PERMISSION_DENIED`.
12. **Orphaned Subcollection Write**: User A attempts to write `/users/USER_A/glucoseLogs/log1` when `/users/USER_A` parent document does not exist -> `PERMISSION_DENIED`.
