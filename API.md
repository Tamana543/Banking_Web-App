# Bankist Pro API reference
 
Base URL (production): `https://bankist-pro-api.onrender.com`
Base URL (local): `http://localhost:5000`
 
All request and response bodies are JSON, except the avatar upload, which is `multipart/form-data`. The free hosting plan puts the server to sleep when idle, so the first request after a quiet period can take up to a minute.
 
- [Conventions](#conventions)
- [Auth](#auth)
- [Transactions](#transactions)
- [Savings goals](#savings-goals)
- [Currency](#currency)
- [Public](#public)
- [Admin](#admin)
- [Rate limits](#rate-limits)
---
 
## Conventions
 
### Authentication
 
Log in to get a token, then send it on every protected request:
 
```
Authorization: Bearer <token>
```
 
Tokens expire after 7 days. They also stop working immediately after logout, a password change, or an admin suspending the account.
 
### PIN-protected actions
 
Actions that move money need the user's 4-digit PIN in the request body as `pin`. A wrong PIN returns `401`. After 5 wrong attempts, PIN-protected actions are locked for 15 minutes (`403`).
 
### Errors
 
Errors are JSON with a `message` field:
 
```json
{ "message": "Insufficient balance." }
```
 
Some endpoints also include `"success": false`.
 
| Status | Meaning |
|---|---|
| 400 | Validation failed (bad or missing input) |
| 401 | Missing or invalid token, wrong password or PIN |
| 403 | Not allowed: admin only, account suspended or locked, PIN locked |
| 404 | Not found, or not yours |

| 409 | Conflict, such as an email already registered or an active loan |
| 413 | Request body too large (limit 10kb) |
| 429 | Rate limit reached |
| 500 | Server error (details are logged on the server, never sent to the client) |
 
### Health check
 
`GET /` returns plain text, `Bankist API Running...`. Unknown routes return `404` with `{ "message": "Route not found." }`.
 
### Example
 
```bash
# log in
curl -X POST https://bankist-pro-api.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"your-password"}'
 
# use the token
curl https://bankist-pro-api.onrender.com/api/auth/me \
  -H "Authorization: Bearer <token>"
```
 
---
 
## Auth
 
Base path: `/api/auth`
 
| Method | Path | Auth | Body | Description |
|---|---|---|---|---|
| POST | `/register` | none | `firstName`, `lastName`, `email`, `password`, `confirmPassword`, `pin` | Create an account. Password must be 12 to 72 bytes. PIN is exactly 4 digits. `409` if the email exists |
| POST | `/login` | none | `email`, `password` | Returns `{ token, user }`. The account locks after repeated wrong passwords |
| GET | `/me` | token | none | The current user (never includes password, PIN or avatar data) |
| POST | `/logout` | token | none | Invalidates every token for this user on the server |
| PUT | `/profile` | token | `firstName`, `lastName`, `email` | Update the profile. `409` if the new email is taken |
| POST | `/avatar` | token | form field `avatar` | JPEG, PNG or WebP up to 1MB. Returns `{ avatar }`, a path to the image |
| PUT | `/change-password` | token | `currentPassword`, `newPassword`, `confirmPassword` | Invalidates earlier tokens. Rate limited |
| PUT | `/change-pin` | token | `currentPin`, `newPin`, `confirmPin` | The current PIN is verified first |
| PUT | `/currency` | token | `currency` | Set the display currency. One of the codes from `GET /api/currency/rates` |
| POST | `/delete-account` | token | `password`, `pin` | Permanently deletes the account. Needs a $0 balance and no pending or unpaid loan. Admin accounts get `403` |
 
---
 
## Transactions
 
Base path: `/api/transactions`. All routes need a token.
 
| Method | Path | PIN | Body | Description |
|---|---|---|---|---|
| GET | `/` | no | none | The user's transactions, newest first |