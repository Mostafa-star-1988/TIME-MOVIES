# TIME MOVIES Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`watchlist`, `watchProgress`) is strictly private to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. A `WatchlistItem` or `WatchProgress` document cannot exist without an existing parent `/users/{userId}` profile document (`exists(...)` Master Gate).
3. `uid` / `userId` and `titleId` fields in document payloads must exactly match their path variables and `request.auth.uid`.
4. All timestamp fields (`createdAt`, `updatedAt`, `addedAt`) must equal `request.time` (serverTimestamp) on creation/update, and `createdAt` / `uid` / `userId` / `titleId` are immutable after creation.
5. Unrecognized "shadow" fields are rejected on both create and update via strict `keys().hasAll(...) && keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Create**: Create `/users/alice/watchlist/sintel` with `request.auth == null`. -> `PERMISSION_DENIED`
2. **Unverified Email Write**: Create `/users/alice` with `request.auth.token.email_verified == false`. -> `PERMISSION_DENIED`
3. **Cross-User Read (PII Leak)**: `bob` reads `/users/alice`. -> `PERMISSION_DENIED`
4. **Cross-User List**: `bob` lists `/users/alice/watchlist`. -> `PERMISSION_DENIED`
5. **Identity Spoofing**: `bob` creates `/users/bob/watchlist/sintel` with `userId: "alice"`. -> `PERMISSION_DENIED`
6. **Path-Payload Mismatch**: `alice` creates `/users/alice/watchlist/sintel` with `titleId: "other_movie"`. -> `PERMISSION_DENIED`
7. **Shadow Field Injection**: `alice` creates `/users/alice` with extra field `isAdmin: true`. -> `PERMISSION_DENIED`
8. **ID Poisoning**: `alice` creates `/users/alice/watchlist/bad$id/..` with invalid characters or length > 64. -> `PERMISSION_DENIED`
9. **Client Timestamp Spoofing**: `alice` creates `/users/alice/watchProgress/sintel` with a backdated client `updatedAt` instead of `request.time`. -> `PERMISSION_DENIED`
10. **Value Poisoning on Update**: `alice` updates `/users/alice/watchProgress/sintel` setting `progressSeconds: -50` or `progressSeconds: "100"`. -> `PERMISSION_DENIED`
11. **Immutable Field Mutation**: `alice` updates `/users/alice` attempting to change `createdAt` or `uid`. -> `PERMISSION_DENIED`
12. **Orphaned Subcollection Write**: `alice` creates `/users/alice/watchlist/sintel` before `/users/alice` profile document exists. -> `PERMISSION_DENIED`
