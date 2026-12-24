# Bru Baabaa Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny:** Any path outside `/item_photos/{itemKey}` and `/admins/{uid}` is unconditionally denied (`allow read, write: if false`).
2. **Public Catalog Read Only (Zero PII):** `/item_photos/{itemKey}` stores strictly non-PII menu photo metadata (`section`, `categoryId`, `itemName`, `imageUrl`, `imageAlt`, `imageFit`, `updatedAt`, `updatedBy`). Public `get` (with valid ID) and bounded `list` (`request.query.limit <= 200`) are permitted so customers see updated photos.
3. **Verified Admin Only Writes:** Creating, updating, or deleting `/item_photos/{itemKey}` requires `request.auth != null`, `request.auth.token.email_verified == true`, AND either the bootstrapped owner email (`hannanshaikh429@gmail.com`) or existence of `/admins/$(request.auth.uid)`.
4. **No Self-Assigned Roles:** `/admins/{uid}` forbids all client writes (`allow write: if false`). A signed-in user may only `get` their own `/admins/{uid}` marker (`request.auth.uid == uid`).
5. **Strict Key & URL Integrity:** `create` requires exact 8 keys (`hasAll` + `hasOnly`). `update` requires `isValidItemPhoto(incoming())`, immutable `section`, `categoryId`, `itemName`, and `affectedKeys().hasOnly(['imageUrl', 'imageAlt', 'imageFit', 'updatedAt', 'updatedBy'])`. `imageUrl` must match `^(https://|/(src/)?assets/).+$`.
6. **Temporal & Identity Integrity:** `updatedAt == request.time` and `updatedBy == request.auth.uid` on both `create` and `update`.
7. **ID Poisoning Guard:** All single-document operations validate `isValidId(itemKey)` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Write:** `setDoc(item_photos/dark-knight__latte)` with `auth = null` -> `PERMISSION_DENIED`.
2. **Non-Admin Signed-In Write:** `setDoc` by `attacker@example.com` (`email_verified: true`) -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof:** `setDoc` by `hannanshaikh429@gmail.com` with `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection (Create):** Payload containing extra `isApproved: true` key -> `PERMISSION_DENIED` (`hasOnly` rejects).
5. **Shadow Field Injection (Update):** Payload adding `featured: true` -> `PERMISSION_DENIED` (`affectedKeys().hasOnly` rejects).
6. **XSS / Unsafe URL Scheme:** `imageUrl: "javascript:alert(1)"` -> `PERMISSION_DENIED` (regex rejects).
7. **Base64 Blob Injection:** `imageUrl: "data:image/png;base64,iVBOR..."` -> `PERMISSION_DENIED` (regex & length reject).
8. **Plain HTTP Downgrade:** `imageUrl: "http://example.com/photo.jpg"` -> `PERMISSION_DENIED` (regex requires `https://` or local `/assets/` / `/src/assets/`).
9. **Identity Spoofing:** `updatedBy: "some-other-uid"` -> `PERMISSION_DENIED` (`updatedBy == request.auth.uid` rejects).
10. **Client Timestamp Tampering:** `updatedAt: Timestamp.fromDate(new Date('2020-01-01'))` -> `PERMISSION_DENIED` (`updatedAt == request.time` rejects).
11. **Value Poisoning (Oversized String):** `imageAlt: "a".repeat(500)` or `itemName: "x".repeat(200)` -> `PERMISSION_DENIED`.
12. **Privilege Escalation (`/admins`):** Any signed-in user attempting `setDoc(admins/{uid}, { role: 'admin' })` -> `PERMISSION_DENIED`.
13. **Immutable Key Rewrite (Update):** Admin changing `section`, `categoryId`, or `itemName` on update -> `PERMISSION_DENIED`.
14. **ID Poisoning:** Document ID containing `../` or length `> 128` -> `PERMISSION_DENIED`.
15. **Unbounded List Scrape:** `getDocs(collection(db, 'item_photos'))` with no limit or `limit(1000)` -> `PERMISSION_DENIED` (`request.query.limit <= 200` enforces bounded reads).
