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