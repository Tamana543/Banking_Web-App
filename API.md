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

| POST | `/deposit` | no | `amount` | Add money. Returns `{ balance, transaction }` |
| POST | `/withdraw` | yes | `amount`, `pin` | Take money out. `400` if the balance is too low |
| POST | `/transfer` | yes | `recipientEmail`, `amount`, `pin` | Send money to another user. Returns `{ balance, receipt }`. Cannot send to yourself. Both users get a transaction record |
| POST | `/loan` | yes | `amount`, `purpose`, `pin` | Request a loan up to 2x your balance. Purpose up to 500 characters. Creates a **pending** request and moves no money. `409` if you already have a pending or unpaid loan |
| POST | `/loan/repay` | yes | `amount`, `pin` | Repay any amount up to what is owed, with no interest. The loan is marked repaid when the balance reaches zero |
| POST | `/savings-contribution` | yes | `goalId`, `amount`, `pin` | Move money from the balance into a savings goal |
| PATCH | `/:id/tags` | no | `tags` | Set the tags on one of your own transactions. At most 5 tags, each up to 20 characters, using letters, numbers, spaces, `-` and `_` |
 
Notes:
 
- Amounts must be positive numbers. Every money operation runs inside a MongoDB transaction, so the balance and the history stay consistent.
- Transaction `type` is one of `deposit`, `withdrawal`, `transfer`, `loan`. Transaction `status` is one of `pending`, `completed`, `failed`, `approved`, `rejected`.
- A transfer's receipt looks like `{ transactionId, recipient, amount, status, date }`.
---
 
## Savings goals
 
Base path: `/api/savings-goals`. All routes need a token.
 
| Method | Path | Body | Description |
|---|---|---|---|
| GET | `/` | none | The user's goals, as `{ savingsGoals }` |
| POST | `/` | `name`, `targetAmount`, `deadline` (optional) | Create a goal. The deadline can't be in the past |
| DELETE | `/:id` | none | Delete a goal. Money already saved is refunded to the balance |
 
To add money to a goal, use `POST /api/transactions/savings-contribution`, which needs the PIN.
 
---
 
## Currency
 
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/currency/rates` | token | `{ base, note, currencies }`, where each currency has `name`, `rate` (units per 1 USD) and `decimals` |
 
The rates are demo values. The ledger is always in USD, and the display currency is an approximate view.
 
---
 
## Public
 
Base path: `/api/public`. No token needed.
 
| Method | Path | Body | Description |
|---|---|---|---|
| POST | `/contact` | `name`, `email`, `message` | Save a message from the landing page. Name up to 80 characters, message up to 1000 |
| POST | `/newsletter` | `email` | Save a subscriber. Subscribing twice gives the same response, so nobody can check who is on the list |
| GET | `/avatar/:key` | none | A profile photo, addressed by an unguessable key. Cached for a year, since a new upload gets a new key |
 
Both forms contain a hidden honeypot field named `website`. Real visitors leave it empty.
 
---

## Admin
 
Base path: `/api/admin`. Every route needs a token **and** the `admin` role (`403` otherwise). The role is read from the database on each request.
 
### Users
 
| Method | Path | Description |
|---|---|---|
| GET | `/users?page=&limit=` | Paged list of users (limit up to 100, default 20) |
| GET | `/users/:id` | One user with details, activity totals, recent transactions, loans and savings goals |
| PATCH | `/users/:id/suspend` | Suspend a normal user and end all their sessions. Admin accounts can't be suspended |
| PATCH | `/users/:id/reactivate` | Lift a suspension |
| PATCH | `/users/:id/unlock` | Clear login and PIN lockouts |
 
### Loans
 
| Method | Path | Description |
|---|---|---|
| GET | `/loans?status=` | Loan requests. `status` can be `pending`, `approved`, `rejected`, `outstanding` or `repaid` |
| PATCH | `/loans/:id/approve` | Approve a pending loan and credit the borrower in one database transaction. An admin can't review their own loan |
| PATCH | `/loans/:id/reject` | Reject a pending loan. No money moves |
 
### Reports
 
| Method | Path | Description |
|---|---|---|
| GET | `/transactions?page=&limit=&type=&status=` | Every transaction on the platform, with filters |
| GET | `/stats` | Totals: users, platform balance, this month's money moved, loans |
| GET | `/analytics?days=&tz=` | Daily series for charts. `days` is 7, 30 or 90, and `tz` is an IANA time zone such as `Asia/Dhaka` (defaults to UTC) |
| GET | `/audit-logs?page=&limit=&action=` | The admin activity log. Entries can be read but never edited or deleted |
 
### Messages and subscribers
 
| Method | Path | Description |
|---|---|---|
| GET | `/messages?page=&limit=` | Contact messages, with the unread count |
| PATCH | `/messages/:id/read` | Mark a message as read |
| GET | `/subscribers?page=&limit=` | Newsletter subscribers |
 
Audit log actions: `loan_approved`, `loan_rejected`, `user_suspended`, `user_reactivated`, `user_unlocked`.
 
---
 
## Rate limits
 
Limits are counted per client IP address.

 
| Endpoint group | Limit |
|---|---|
| `POST /api/auth/login` | 10 failed attempts per 15 minutes |
| `POST /api/auth/register` | 5 per hour |
| PIN-protected actions, including change PIN and delete account | 20 requests per 15 minutes |
| `PUT /api/auth/change-password` and `POST /api/auth/delete-account` | 5 failed attempts per 15 minutes |
| `POST /api/public/contact` | 5 per hour |
| `POST /api/public/newsletter` | 10 per hour |
 
When a limit is reached, the response is `429` with a `message`.