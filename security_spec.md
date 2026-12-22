# Pinora Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership**: A user can only create, update, or delete boards, items, and tasks where `ownerId == request.auth.uid` and `request.auth.token.email_verified == true`.
2. **Parent Existence & Master Gate**: Every `BoardItem` under `/boards/{boardId}/items/{itemId}` and every `BoardTask` under `/boards/{boardId}/tasks/{taskId}` must belong to an existing parent board `/boards/{boardId}` whose `ownerId` matches `request.auth.uid` for writes, and whose `isPublic == true` or `ownerId == request.auth.uid` for reads.
3. **PII & Profile Isolation**: `/users/{userId}` can only be read or modified by `request.auth.uid == userId`. No blanket `list` is permitted on `/users`.
4. **Scoped Queries**: `allow list` on `/boards` strictly requires `resource.data.ownerId == request.auth.uid` so unauthenticated or other users cannot scrape boards.
5. **Immutability & Temporal Integrity**: `ownerId`, `boardId`, `uid`, and `createdAt` are immutable after creation; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. **Bounded Payloads**: All IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), all strings enforce explicit `.size()` limits, and `tags` is strictly bounded to `<= 10` string entries.

## 2. The "Dirty Dozen" Attack Payloads
1. **Identity Spoofing on Board Create**: User A attempts to create `/boards/b1` with `ownerId: "userB"`.
2. **Shadow Field Injection on Create**: User A includes an undocumented `isAdmin: true` ghost key in `/boards/b1`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create a board.
4. **Cross-User Profile Read (PII Leak)**: User A attempts `get` on `/users/userB`.
5. **Blanket Board Listing**: User A runs an unfiltered `list` query on `/boards` containing User B's private boards.
6. **Orphaned Item Write**: User A creates `/boards/nonexistent/items/i1` pointing to a missing parent board.
7. **Cross-Owner Subcollection Hijack**: User B attempts to create an item inside User A's public board `/boards/publicBoardA/items/i99`.
8. **Immutable Field Tampering**: User A attempts to change `ownerId` or `createdAt` during a board update.
9. **Client Timestamp Forgery**: User A creates a board with a backdated `createdAt` timestamp not equal to `request.time`.
10. **Array Exhaustion (Denial of Wallet)**: User A writes an item with 15 tags (`tags.size() > 10`) or a non-string first element (`tags: [123]`).
11. **Value Poisoning on Update**: User A updates a whitelisted field (`title`) with a 200-character string exceeding `maxLength: 120`.
12. **ID Poisoning**: User A writes to `/boards/invalid$$id!!with..dots` or an ID exceeding 128 characters.
