# SplitEasy — Full-Stack MERN Group Expense Splitter

SplitEasy is a full-stack MERN application built for the **CodGen Virtual Internship Program (MERN Full Stack Track)**. It lets registered users create private groups, log shared expenses (with equal or custom splits), view real-time balances, and calculate the minimal set of **Settle Up** payments showing exactly who pays whom.

---

## 🌐 Live Links

* **Live App (Vercel):** https://splitease-aryaa.vercel.app
* **Backend Health Check (Render):** https://splitease-aryaa.onrender.com/api/health

> [!NOTE]
> **Render Free Tier Cold Start:** The backend is hosted on Render's free plan, which spins down after inactivity. The very first request after a break may take **30–60 seconds** while the server wakes up.

---

## 📸 Screenshots (Add Before Final Submission)

* Login / Register Screen: `<!-- Add screenshot image link here -->`
* My Private Groups Dashboard: `<!-- Add screenshot image link here -->`
* Group Expense & Settle Up View: `<!-- Add screenshot image link here -->`

---

## ✨ Features Across All 4 Weeks

* **Authentication & Private Groups:** Register/Login with `bcryptjs` hashed passwords and 7-day JWT authentication (`Authorization: Bearer <token>`). Each user's groups are strictly isolated (accessing another user's group returns `404`).
* **Expense Management:** Add, edit (`PUT`), and delete expenses inside a group with validation and formatted dates.
* **Custom Splits (Stretch Goal):** Split expenses equally across the whole group or choose specific members (`sharedBy`).
* **Smart Settle-Up Engine:** Pure function `calculateSettlements(members, expenses)` matches biggest debtors and creditors using greedy minimization (at most `N - 1` payments), rounded safely to 2 decimal places (`>= 0.01`).
* **Mark as Paid (Stretch Goal):** Toggle individual settlement payments as paid/unpaid with persistence in MongoDB.
* **Mobile-Friendly UI:** Responsive layout with loading indicators, inline error states, and automatic redirect to login on `401`.

---

## 📁 Repository Structure

```text
.
├── client/                         # React (Vite) frontend
│   ├── src/
│   │   ├── App.jsx                 # Auth, Groups, Expenses & Settle Up UI
│   │   ├── index.css               # Responsive styles
│   │   └── main.jsx
│   ├── .env.example                # Frontend env template (VITE_API_URL)
│   ├── package.json
│   └── vite.config.js
├── server/                         # Express REST API backend
│   ├── middleware/
│   │   └── auth.js                 # JWT verification middleware
│   ├── models/
│   │   ├── User.js                 # User schema + bcrypt hashing
│   │   ├── Group.js                # Group schema (owner, 2-6 members, settledPayments)
│   │   └── Expense.js              # Group-scoped expense schema
│   ├── routes/
│   │   ├── auth.js                 # POST /register, POST /login, GET /me
│   │   └── groups.js               # Groups, nested expenses & /settlements routes
│   ├── utils/
│   │   └── settlements.js          # Pure calculateSettlements() & balance helpers
│   ├── tests/
│   │   └── settlements.test.js     # Automated unit tests (node --test)
│   ├── .env.example                # Backend env template (PORT, MONGO_URI, JWT_SECRET, CLIENT_URL)
│   ├── package.json
│   └── server.js                   # Express app, CORS (CLIENT_URL), MongoDB connection
├── package.json
└── README.md
```

---

## 🛠️ Running Locally

### 1. Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env
# Edit server/.env with your MONGO_URI, JWT_SECRET, and CLIENT_URL=http://localhost:5173
npm run dev
```
Runs at `http://localhost:5001`.

### 2. Frontend (`client/`)
```bash
cd client
npm install
# Optional: cp .env.example .env (Vite proxy handles /api -> localhost:5001 automatically in dev)
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🧪 Automated Tests

### Unit Tests for `calculateSettlements` (Node built-in test runner)
Tests 3-person split, 4-person split, already-even balances, empty expenses, floating-point rounding, and custom splits:
```bash
cd server
npm test
```

### Live API & Multi-Tenant Isolation Tests
With `server` running on port `5001`:
```bash
node server/test-week3-api.js
node server/test-e2e.js
```

---

## 📡 API Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | No | Server & database health check |
| `POST` | `/api/auth/register` | No | Register `{ name, email, password }` |
| `POST` | `/api/auth/login` | No | Login `{ email, password }` |
| `GET` | `/api/auth/me` | Yes | Get logged-in user profile |
| `GET` | `/api/groups` | Yes | List logged-in user's groups |
| `POST` | `/api/groups` | Yes | Create group `{ name, members }` |
| `DELETE` | `/api/groups/:id` | Yes | Delete group and its expenses |
| `GET` | `/api/groups/:id/expenses` | Yes | List group expenses (newest first) |
| `POST` | `/api/groups/:id/expenses` | Yes | Add expense `{ description, amount, paidBy, sharedBy? }` |
| `PUT` | `/api/groups/:id/expenses/:expenseId` | Yes | Edit an expense |
| `DELETE` | `/api/groups/:id/expenses/:expenseId` | Yes | Delete an expense |
| `GET` | `/api/groups/:id/settlements` | Yes | Get `total`, `sharePerPerson`, `balances`, and `payments` |
| `POST` | `/api/groups/:id/settlements/mark-paid` | Yes | Toggle "Mark as paid" status for a payment |

---

## 🚀 Deploying to Render & Vercel

1. **MongoDB Atlas:** Under **Network Access**, allow access from anywhere (`0.0.0.0/0`).
2. **Backend on Render:**
   * Create a **Web Service** pointing to your repo with **Root Directory** = `server`.
   * **Build Command:** `npm install`
   * **Start Command:** `npm start`
   * **Environment Variables:** `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (set after deploying Vercel).
   * Verify `https://your-backend.onrender.com/api/health`.
3. **Frontend on Vercel:**
   * Import your repo with **Root Directory** = `client`.
   * **Environment Variable:** `VITE_API_URL` = your Render backend URL (no trailing slash). Redeploy if changed.
   * Copy your Vercel URL (no trailing slash) into `CLIENT_URL` on Render so CORS allows your frontend.
