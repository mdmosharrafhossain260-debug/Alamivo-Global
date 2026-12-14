# ALAMIVO Firestore Security Specification

## 1. Data Invariants
1. **Admin Authority**: Only verified administrators (`mdmosharrafhossain260@gmail.com` with `email_verified == true`, or UIDs in `/admins/{uid}`) may create, update, or delete editorial content, categories, breaking news alerts, ad slots, homepage sections, reporters, affiliate links, SEO logs, audit logs, or portal settings.
2. **Draft & Approval Queue Isolation**: Unauthenticated and non-admin readers may only read `articles` where `status == 'published'` and `approvalStatus == 'approved'` (or absent for legacy records), and `comments` where `status == 'approved'` (or their own comment by `authorUid`).
3. **Comment Ownership & Moderation**: Authenticated verified readers may submit a comment only with `authorUid == request.auth.uid` and initial `status == 'pending'`; they cannot self-approve comments or impersonate another `authorUid`.
4. **User Profile Isolation**: Reader bookmark profiles at `/user_profiles/{userId}` are readable and writable strictly by `request.auth.uid == userId` (or an admin).
5. **PII Isolation**: Public `reporters` documents do not expose private credentials or personal emails; staff authentication secrets are managed exclusively server-side.
6. **Strict Schema & ID Guards**: Every document ID on single-doc operations matches `^[a-zA-Z0-9_-]{1,128}$`, every string enforces `.size()` bounds, and shadow/ghost keys are rejected via `hasOnly(...)`.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated Article Write**: Anonymous POST to `/articles/art-hack` -> `PERMISSION_DENIED`.
2. **Non-Admin Draft Read**: Unauthenticated GET on `/articles/draft-01` where `status == 'draft'` -> `PERMISSION_DENIED`.
3. **Email Spoofing Admin Bypass**: Token with `email: 'mdmosharrafhossain260@gmail.com'` and `email_verified: false` attempting write to `/portal_settings/main` -> `PERMISSION_DENIED`.
4. **Comment Self-Approval**: Regular user creating `/comments/c-1` with `status: 'approved'` -> `PERMISSION_DENIED`.
5. **Comment Impersonation**: Regular user creating `/comments/c-2` with `authorUid: 'victim-uid'` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: Admin creating `/articles/art-x` with extra field `adminOverride: true` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating `/articles/bad..id/../../x` or 200-char ID -> `PERMISSION_DENIED`.
8. **Payload Bloat (Denial of Wallet)**: Creating comment with 10,000-char `content` -> `PERMISSION_DENIED`.
9. **Cross-User Bookmark Read**: User A reading `/user_profiles/userB` -> `PERMISSION_DENIED`.
10. **Self-Role Escalation**: User writing `/admins/{myUid}` -> `PERMISSION_DENIED`.
11. **Audit Log Tampering**: Non-admin creating or deleting `/audit_logs/log-1` -> `PERMISSION_DENIED`.
12. **Comment Content Mutation After Approval**: Non-admin user updating `/comments/c-1` to alter `status` or `articleId` -> `PERMISSION_DENIED`.
