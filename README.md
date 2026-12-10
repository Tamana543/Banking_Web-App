# Bankist Pro
 
A full-stack digital banking platform: accounts, PIN-protected money transfers, loans with admin approval, savings goals, analytics, PDF statements, and a complete admin panel.
 
**Live demo:** https://banking-web-app-psi.vercel.app
 
> **This is a demo project.** No real money or real banking services are involved. Please don't enter real financial details or a password you use elsewhere. The demo runs on free hosting, so the first load after a quiet period can take up to a minute while the server wakes up.
 
---
 
<!-- Add your screenshots to the img/ folder using these file names. -->
## Screenshots
 
<!--  
| | |
|---|---|
| ![Landing page](img/landing.png) <br> **Landing page** | ![Dashboard](img/dashboard.png) <br> **Dashboard** |
| ![Transfer receipt](img/transfer-receipt.png) <br> **Transfer with a PDF receipt and QR code** | ![Analytics and insights](img/analytics-insights.png) <br> **Analytics and monthly insights** |
| ![Admin overview](img/admin-overview.png) <br> **Admin overview** | ![Loan approval](img/admin-loans.png) <br> **Admin loan approval** |
| ![Mobile login](img/mobile-login.png) <br> **Responsive on phones** | |
  -->
  <table>
  <tr>
    <td width="50%"><img src="img/landing.png" alt="Landing page"><br><sub><b>Landing page</b></sub></td>
    <td width="50%"><img src="img/dashboard.png" alt="Dashboard"><br><sub><b>Dashboard</b></sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="img/transfer-receipt.png" alt="Transfer receipt"><br><sub><b>Transfer with a PDF receipt and QR code</b></sub></td>
    <td width="50%"><img src="img/analytics-insights.png" alt="Analytics and insights"><br><sub><b>Analytics and monthly insights</b></sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="img/admin-overview.png" alt="Admin overview"><br><sub><b>Admin overview</b></sub></td>
    <td width="50%"><img src="img/admin-loans.png" alt="Loan approval"><br><sub><b>Admin loan approval</b></sub></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="img/mobile-login.png" alt="Mobile login" width="600"><br><sub><b>Responsive on phones</b></sub></td>
  </tr>
</table>
---


 
## Features
 
### Accounts and security
- Registration and login with a strong password policy (12+ characters) and a 4-digit transaction PIN
- Account lock after repeated wrong passwords, and a PIN lock after repeated wrong PINs
- Sessions that end properly: logging out or changing your password invalidates old tokens on the server, and a suspended user is signed out within a minute
- Profile editing, profile photo upload, password and PIN change
- Delete account, with password, PIN and typed confirmation, and rules that protect money and open loans
### Everyday banking
- Deposits, withdrawals, and transfers between users
- Every money-out action needs the PIN
- Transfers produce a **PDF receipt with a QR code**
- Both sides of a transfer get a transaction record
### Loans
- Request a loan of up to twice your balance, one at a time
- Requests stay **pending until an administrator approves or rejects them**
- Flexible repayments in any amount, with no interest, until the loan is paid off
### Savings goals
- Create goals with targets and deadlines, track progress, get milestone messages
- Contributing needs the PIN and moves money out of your balance
### Transactions, exports and insights
- Search, filter, sort, and **tag** transactions
- **Export CSV** (protected against spreadsheet formula injection) and **PDF account statements** for any date range, with a print option
- Analytics charts: income vs expense, monthly cash flow, spending by category
- **Monthly insights and suggestions**: spending change vs last month, top spending tag, savings, loan progress, and simple rule-based tips
- Search, filter, sort, and **tag** transactions, plus **advanced filters** by date range, amount range, status and tag
### Currency
- Choose a **display currency** and see an approximate balance on the dashboard
- A currency converter page
- The ledger always stays in USD, and the rates are clearly labelled demo values
### Admin panel
- **Overview** with user, money, activity and loan statistics
- **Trends**: charts of signups, money moved, transaction mix and loan outcomes, in the viewer's own time zone
- **User management**: view accounts, suspend, reactivate, unlock, and open an account to see its details
- **Loan requests**: approve or reject, with the money credited in one safe database transaction
- **All transactions** with filters and pages
- **Activity log**: an append-only record of who did what and when
- **Messages and newsletter subscribers** from the landing page forms
### Landing page and polish
- Responsive landing page with FAQ, contact form, and newsletter signup
- Skeleton loaders, toasts, empty states, keyboard and screen-reader friendly components
- A friendly 404 page, and a message while the free server wakes up
---
 
## Tech stack
 
| Area | Technology |
|---|---|
| Frontend | React 19, Vite, React Router 7, Recharts, Lucide icons, jsPDF, qrcode |
| Backend | Node.js 20+, Express 5 |
| Database | MongoDB Atlas with Mongoose 9 |
| Auth and security | JSON Web Tokens, bcryptjs, helmet, express-rate-limit, CORS allowlist, multer |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas (database), all on free plans |
 
---
 
## Architecture
 
```mermaid
flowchart LR
    B["Browser<br/>React single-page app"] -- "HTTPS + Bearer token" --> A["Express API<br/>(Render)"]
    A --> D[("MongoDB Atlas")]
    V["Vercel<br/>static hosting"] -. "serves the app" .-> B
```
 
The backend follows an MVC-style layout. A request passes through:
 
```
route  ->  middleware  ->  controller  ->  model  ->  MongoDB
          (rate limit, auth, role, PIN)
```
 
### Data model
 
| Collection | Purpose |
|---|---|
| `User` | Profile, hashed password and PIN, balance, role, lock and suspension state, display currency, avatar |
| `Transaction` | Deposits, withdrawals, transfers and loans, with status, tags, and loan repayment fields |
| `SavingsGoal` | A user's savings targets and progress |
| `AuditLog` | Append-only record of admin actions |
| `ContactMessage` | Messages sent from the landing page |
| `Subscriber` | Newsletter signups |
 

### Key design decisions
 
- **Money moves inside MongoDB transactions.** A transfer debits one account, credits another and writes both history records, or does none of it. Two requests arriving at once can't both spend the same balance.
- **Loans are admin-gated.** Requesting a loan creates a pending record and moves no money. Approval credits the balance in a single transaction, and approving twice is impossible.
- **One active loan per user** is enforced by a unique partial index in the database, not only in code.
- **Roles are read from the database on every request,** not from the token, so demoting or suspending someone takes effect immediately.
- **Sessions are revocable.** Each token carries a session version, and logging out, changing a password, or being suspended bumps it.
- **Display-only currency.** Amounts are stored in USD; other currencies are an approximate view. Letting users type amounts in another currency would risk rounding and confusion in the ledger.
- **Avatars live in MongoDB,** served from a public route with an unguessable key. Only JPEG, PNG and WebP are accepted, checked by file content, and SVG is refused on purpose.

- **One shared source for transactions.** A `TransactionContext` loads the user's transactions once and shares them with every page, the same way `AuthContext` shares the session. Pages show cached data instantly and refresh quietly in the background, only after the user's own actions or when the data is more than 30 seconds old. Answers that arrive late are ignored, and the store is wiped on logout, so one user's data never shows for another.
---

### Frontend structure

The React app is organised so that each kind of code has one home:

- **`api/`**: one small module per backend area. Pages never call `fetch` directly.
- **`context/`**: state shared across pages, in three providers: authentication and session handling, toast notifications, and transactions.
- **`hooks/`**: reusable logic such as API actions with loading state and exchange rates.
- **`routes/`**: the route table and guards for logged-in and admin-only pages.
- **`util/`**: pure helpers for validation, CSV and PDF export, and the insights engine, kept free of React so they are easy to reason about.
- **`components/`**: reusable pieces grouped by area, shared by several pages.

Heavy libraries (`jspdf`, `qrcode`) are loaded only when someone clicks a download button, and every media query lives in one `responsive.css`.
 
## Security
 
- Passwords and PINs are stored hashed with bcrypt
- JWTs expire, and the server checks a session version on every request
- Rate limits on login, registration, PIN-protected actions, password changes, and the public forms
- PIN lockout after 5 wrong attempts (15 minutes) and account lockout after repeated wrong passwords
- Strict input validation on every endpoint, including defences against NoSQL operator injection
- Resource ownership checks, so one user can't read or change another user's data
- Admin routes protected by a role check on the server
- `helmet` security headers, a CORS allowlist read from the environment, and a 10kb JSON body limit
- A central error handler, so clients never see stack traces
- CSV export neutralises spreadsheet formulas
- Public forms use a hidden honeypot field and answer duplicate signups identically
- Every admin decision is written to the audit log

<!-- ### Honest limitations
 
- The JWT is kept in `localStorage`, which is common for single-page apps but exposed if the site ever has an XSS bug. An httpOnly-cookie setup would be the next hardening step.
- There is no email service yet, so **password reset and email verification are not implemented**, and the newsletter only stores addresses.
- Currency rates are demo values, not live prices.
- Savings contributions appear as withdrawals in the history.
- Security checks were done by hand (Postman and browser tests). There is no automated test suite yet.
- On the free hosting plan the server sleeps when idle, so the first request can take up to a minute.
--- -->
 
## Getting started
 
### Prerequisites
 
- Node.js 20 or newer
- A MongoDB database that supports transactions. **MongoDB Atlas (the free tier) works.** A plain local standalone `mongod` does not, because transactions need a replica set.

### 1. Clone and install
 
```bash
git clone https://github.com/Tamana543/Banking_Web-App.git
cd Banking_Web-App
 
cd backend && npm install
cd ../frontend && npm install
```
 
### 2. Configure the environment
 
Create `backend/.env`:
 
```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/bankistpro?retryWrites=true&w=majority
JWT_SECRET=<a long random string>
CLIENT_URL=http://localhost:5173
```
 
Generate a secret with:
 
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
 
Create `frontend/.env`:
 
```env
VITE_API_URL=http://localhost:5000
```
 
| Variable | Where | Meaning |
|---|---|---|
| `PORT` | backend | Port for the API (Render sets this itself) |
| `MONGO_URI` | backend | MongoDB connection string, including the database name |
| `JWT_SECRET` | backend | Secret used to sign tokens. Use a different one in production |
| `CLIENT_URL` | backend | Allowed frontend origin(s), comma separated, no trailing slash |
| `NODE_ENV` | backend | Set to `production` when deployed |
| `VITE_API_URL` | frontend | Address of the API, no trailing slash. Built into the site |
 
**Never commit `.env` files.** They are listed in `.gitignore`.
 
### 3. Run it
 
In two terminals:
 
```bash
# backend
cd backend
npm run dev
 
# frontend
cd frontend
npm run dev
```
 
The app opens at http://localhost:5173 and the API at http://localhost:5000.
 
### 4. Create an admin
 
Admin accounts can't be created from the app, on purpose. Register a normal account, then in your database set that user's `role` field to `admin`, and log in again.
 
---
 
## Deployment
 
| Part | Service | Setup |
|---|---|---|
| Database | MongoDB Atlas | A separate production database and a limited database user. Allow network access for the host |
| Backend | Render (free web service) | Root directory `backend`, build `npm install`, start `npm start`, health check path `/`. Set `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` |
| Frontend | Vercel | Root directory `frontend`, framework Vite, environment variable `VITE_API_URL`. `vercel.json` rewrites every path to `index.html` so refreshing a page works |
 
After the first deploy, set `CLIENT_URL` on the backend to the exact frontend address and redeploy, or the browser will block the requests.
 
---
 
## Project structure
 
```
Banking_Web-App/
├── backend/
│   ├── config/          database connection
│   ├── controllers/     auth, transactions, savings goals, admin, public forms, currency
│   ├── middleware/      auth, admin role, PIN check, rate limiters, file upload
│   ├── models/          User, Transaction, SavingsGoal, AuditLog, ContactMessage, Subscriber
│   ├── routes/          route definitions
│   ├── utils/           validation, token generation, password policy, currency table
│   └── server.js
├── frontend/
│   ├── vercel.json
│   └── src/
│       ├── api/         one small module per backend area
│       ├── components/  auth, common, dashboard, landing
│       ├── context/     authentication, toast and shared transaction state
│       ├── hooks/       API actions, exchange rates
│       ├── pages/       user pages, plus admin/ for the admin panel
│       ├── routes/      route table and route guards
│       ├── styles/      global, page and responsive styles
│       └── util/        validation, CSV and PDF export, insights, formatting
├── docs/
│   └── API.md           endpoint reference
└── img/                 screenshots
```
 
---
 
## API
 
The full endpoint reference is in [docs/API.md](docs/API.md).
 
---
 
## Roadmap
 
- Password reset and email verification, once an email service is added
- Scheduled and recurring transfers
- Real-time balance and notification updates with WebSockets
- Automated tests
- httpOnly-cookie sessions
---
 
## Author
 
Built by **Tamana Farzami**. [GitHub](https://github.com/Tamana543)
 
