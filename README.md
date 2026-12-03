# SplitEasy - Full-Stack MERN Group Expense Sharing App

Deployment Link: https://splitease-aryaa.vercel.app/

SplitEasy is an expense-sharing application built for the **CodGen Virtual Internship Program (MERN Full Stack Track)**.

* **Week 1:** React Frontend (Vite)
* **Week 2:** Full-Stack MERN Integration (Node.js, Express, MongoDB Atlas, Mongoose)
* **Week 3:** Secure Multi-User Authentication (JWT, bcryptjs) & Private Groups Isolation

---

## 🚀 What's New in Week 3

1. **User Authentication & Authorization:**
   * Registration & Login with **bcryptjs** (salt & hash, passwords never stored or returned in plain text).
   * **JSON Web Tokens (JWT)** generated on login/register with 7-day expiration.
   * `protect` middleware verifying `Authorization: Bearer <token>`.
   * Unauthenticated requests strictly return **`401 Unauthorized`**.

2. **Private Groups Architecture:**
   * Replaced the global person collection with a flexible **`Group`** model (`name`, `owner`, `members: [String]`, 2 to 6 members).
   * Expenses are now nested under groups: `/api/groups/:id/expenses`.
   * **Multi-Tenant Privacy:** Each user only sees their own groups.
   * **Security Protection:** Probing another user's group ID returns **`404 Not Found`** so users cannot confirm whether private groups exist.

3. **Modern React Experience:**
   * **Login & Registration Screens** with friendly validation messages and quick demo logins.
   * **My Groups Dashboard:** View existing groups, create new groups with custom members, and delete groups.
   * **Active Group Workspace:** Manage expenses, view real-time totals, per-person share, and balance breakdowns (`paid - share`).
   * **Full CRUD with Edit Modal (PUT):** Edit descriptions, amounts, and payers in real-time.
   * **Auto Logout:** Automatically clears session and redirects to login if the token expires or returns a 401.

---

## 📁 Repository Structure

```text
.
├── client/                     # React (Vite) frontend
│   ├── src/
│   │   ├── App.jsx             # Auth screens, Group dashboard & Expense workspace
│   │   ├── index.css           # Responsive styling
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js          # API proxy to Express backend (/api -> port 5001)
├── server/                     # Express REST API backend
│   ├── middleware/
│   │   └── auth.js             # JWT bearer verification middleware
│   ├── models/
│   │   ├── User.js             # User model with bcrypt password hashing
│   │   ├── Group.js            # Group model (owner, 2-6 members)
│   │   └── Expense.js          # Group-scoped expenses
│   ├── routes/
│   │   ├── auth.js             # Register, Login, Me
│   │   └── groups.js           # Groups & nested expenses CRUD
│   ├── .env.example            # Template including JWT_SECRET & MONGO_URI
│   ├── package.json
│   ├── server.js               # Express application entry point
│   ├── test-week3-api.js       # Automated test suite for all Week 3 endpoints
│   └── test-e2e.js             # Automated multi-tenant isolation & math test
├── package.json                # Root convenience scripts
└── README.md
```

---

## 🛠️ Getting Started

### 1. Prerequisites
* **Node.js** (v18+)
* **MongoDB** (MongoDB Atlas or local MongoDB)

---

### 2. Backend Setup (`server/`)

1. Open a terminal in `server/`:
   ```bash
   cd server
   npm install
   ```

2. Configure environment variables in `server/.env`:
   ```env
   PORT=5001
   MONGO_URI=mongodb+srv://<username>:<password>@cluster0.example.mongodb.net/spliteasy?retryWrites=true&w=majority
   JWT_SECRET=your_super_secret_jwt_key
   ```
   *(For local MongoDB: `mongodb://127.0.0.1:27017/spliteasy`)*

3. Start the server:
   ```bash
   npm run dev
   ```
   Server will run on **`http://localhost:5001`**.

---

### 3. Frontend Setup (`client/`)

1. Open a second terminal in `client/`:
   ```bash
   cd client
   npm install
   ```

2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   Open **`http://localhost:5173`** in your browser.

---

## 📡 Week 3 REST API Reference

All protected endpoints require the header:
```http
Authorization: Bearer <your_jwt_token>
```

### 🔐 Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description | Status Code |
| :--- | :--- | :---: | :--- | :--- |
| **POST** | `/api/auth/register` | No | Register new user `{ name, email, password }` | `201 Created` |
| **POST** | `/api/auth/login` | No | Log in `{ email, password }` | `200 OK` |
| **GET** | `/api/auth/me` | **Yes** | Return currently logged-in user profile | `200 OK` |

---

### 👥 Groups & Nested Expenses (`/api/groups`)

| Method | Endpoint | Auth | Description | Status Code |
| :--- | :--- | :---: | :--- | :--- |
| **GET** | `/api/groups` | **Yes** | List only logged-in user's groups | `200 OK` |
| **POST** | `/api/groups` | **Yes** | Create a group `{ name, members }` (2-6 members) | `201 Created` |
| **DELETE** | `/api/groups/:id` | **Yes** | Delete group and all its expenses | `200 OK` |
| **GET** | `/api/groups/:id/expenses` | **Yes** | List expenses for that group (newest first) | `200 OK` |
| **POST** | `/api/groups/:id/expenses` | **Yes** | Add an expense to group (`paidBy` must be a member) | `201 Created` |
| **PUT** | `/api/groups/:id/expenses/:expenseId` | **Yes** | Edit an expense *(Stretch Goal)* | `200 OK` |
| **DELETE** | `/api/groups/:id/expenses/:expenseId` | **Yes** | Delete an expense | `200 OK` |

---

## 🧪 Automated Testing

To run the full multi-user isolation and security test suite:
```bash
# Make sure server is running, then run:
node server/test-week3-api.js
```

Or run the complete end-to-end math and tenant verification:
```bash
node server/test-e2e.js
```
