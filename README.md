# Bankist Pro
 
A full-stack digital banking platform: accounts, PIN-protected money transfers, loans with admin approval, savings goals, analytics, PDF statements, and a complete admin panel.
 
**Live demo:** https://banking-web-app-psi.vercel.app
 
> **This is a demo project.** No real money or real banking services are involved. Please don't enter real financial details or a password you use elsewhere. The demo runs on free hosting, so the first load after a quiet period can take up to a minute while the server wakes up.
 
---
 
## Screenshots
 
<!-- Add your screenshots to the img/ folder using these file names. -->
 
| | |
|---|---|
| ![Landing page](img/landing.png) <br> **Landing page** | ![Dashboard](img/dashboard.png) <br> **Dashboard** |
| ![Transfer receipt](img/transfer-receipt.png) <br> **Transfer with a PDF receipt and QR code** | ![Analytics and insights](img/analytics-insights.png) <br> **Analytics and monthly insights** |
| ![Admin overview](img/admin-overview.png) <br> **Admin overview** | ![Loan approval](img/admin-loans.png) <br> **Admin loan approval** |
| ![Mobile login](img/mobile-login.png) <br> **Responsive on phones** | |
 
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
