# Security Specification - Aura Health

## 1. Data Invariants
- A `UserProfile` can only be created by the owner (UID match).
- `dailyCalorieTarget` must be a positive number.
- `DailyLog` entries must belong to the authenticated user.
- Users cannot modify their own `uid` or `email` after creation in the profile.
- Admin flags (if added later) cannot be self-assigned.

## 2. The Dirty Dozen Payloads (Rejection Targets)

1. **Identity Spoofing**: Create `users/attacker` with `uid: "victim"`.
2. **Admin Escalation**: Create profile with `isAdmin: true` (system-only field).
3. **Ghost Field Injection**: Update profile with `untrackedField: "malicious"`.
4. **ID Poisoning**: Request `users/` with a 2KB junk string as document ID.
5. **Orphaned Log**: Create a `DailyLog` for a user that doesn't exist.
6. **Cross-User Leak**: Authenticated User A tries to `list` logs for User B.
7. **Negative Nutrition**: Log a meal with `-500` calories.
8. **Resource Exhaustion**: Log a meal with a 1MB string as the `name`.
9. **Timestamp Manipulation**: Set `createdAt` to a date in 2030 instead of `request.time`.
10. **State Shortcutting**: Change a log entry from `draft` to `verified` without valid logic.
11. **PII Blanket Read**: Authenticated user tries to `get` the private profile of another user.
12. **Immutable Field Change**: Try to update `userId` on an existing `DailyLog`.

## 3. Test Runner Concept (Verifying Denials)
All above payloads must return `PERMISSION_DENIED`.
