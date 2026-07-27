# Deferred Step 4 Security Work

## AUTH-001 — Protected API route rollout

Apply server-side principal, role, and workspace ownership guards to every `/api/v1` resource handler as each handler is introduced.

## AUTH-002 — Security middleware hardening

Add distributed rate limiting, CSRF validation for cookie-authenticated mutations, request correlation, and security-event logging.

## AUTH-003 — Authentication UI flows

Implement verified production UI flows for sign-in, sign-up, password reset, and email verification.

## AUTH-004 — Auth integration suite

Run database-backed session, permission, ownership, and protected-route integration tests after PostgreSQL is available.
