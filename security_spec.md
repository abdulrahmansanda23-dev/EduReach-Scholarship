# EduReach Firestore Security Specification

## 1. Data Invariants
1. A `StudentProfile` at `/users/{userId}` can only be read, created, or updated by the authenticated user whose `request.auth.uid == userId` (or a verified admin), and `uid` inside the document must strictly equal `userId`.
2. A `SavedScholarship` at `/users/{userId}/savedScholarships/{scholarshipId}` requires `userId == request.auth.uid` and `scholarshipId` matching the document ID.
3. A `LearningProgress` record at `/users/{userId}/learningProgress/{resourceId}` requires `userId == request.auth.uid`, `progressPercent` bounded between `0` and `100`, and `completedLessonIds` bounded to at most 30 string items.
4. A `StudentNotification` at `/users/{userId}/notifications/{notificationId}` can only be read or marked read by `request.auth.uid == userId`; `userId` and `createdAt` remain immutable.
5. Catalog collections (`/scholarships/{scholarshipId}` and `/learningResources/{resourceId}`) allow `get` and `list` for signed-in users, and allow writes strictly for verified admins (`email_verified == true`).
6. No unauthenticated writes or blanket reads of `/users` are permitted.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/student-1` -> DENIED (Master Gate).
2. Unauthenticated write to `/users/student-1/savedScholarships/sch-1` -> DENIED.
3. Cross-user PII read: Student B (`uid=userB`) reading `/users/userA` -> DENIED (PII Isolation).
4. Identity spoofing on create: User A creating `/users/userA` with `uid: "userB"` -> DENIED (`data.uid == userId`).
5. Shadow field injection on profile create: User A creating `/users/userA` with extra `isAdmin: true` -> DENIED (`hasOnly`).
6. Value poisoning on profile update: User A setting `fullName` to a 500-character string -> DENIED (`size() <= 100`).
7. Immutable field mutation: User A updating `createdAt` or `uid` on `/users/userA` -> DENIED (`affectedKeys().hasOnly(...)` + immutability check).
8. ID poisoning: Writing `/users/userA/savedScholarships/bad$id` -> DENIED (`isValidId`).
9. Unbounded array exhaustion: Writing `completedLessonIds` with 100 elements -> DENIED (`size() <= 30`).
10. Progress out-of-range: Writing `progressPercent: 150` -> DENIED (`0 <= progressPercent <= 100`).
11. Unverified admin spoof: Claiming admin email with `email_verified: false` to write `/scholarships/sch-1` -> DENIED (`email_verified == true`).
12. Cross-user list query scraping: User B listing `/users/userA/notifications` -> DENIED (`isOwner(userId)`).
