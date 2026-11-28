# SplitEasy - Full Stack MERN Expense Sharing App

Deployment Link: https://splitease-aryaa.vercel.app/

SplitEasy is an expense-sharing application built for the **CodGen Virtual Internship Program (MERN Full Stack Track)**. 

* **Week 1:** Responsive React Frontend (Vite)
* **Week 2:** Full-Stack MERN Integration (Node.js, Express, MongoDB Atlas, Mongoose)

All members and expenses are stored in **MongoDB** and persist across page refreshes.

---


## 📁 Repository Structure

```text
.
├── client/                 # React frontend (Vite)
│   ├── src/
│   │   ├── App.jsx         # Connected to Express API (CRUD + Stretch Goals)
│   │   ├── index.css       # Clean responsive styles
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js      # Configured with proxy to backend (/api -> port 5001)
├── server/                 # Express REST API backend
│   ├── models/
│   │   ├── Person.js       # Mongoose model for group members (unique names)
│   │   └── Expense.js      # Mongoose model for expenses (validation rules)
│   ├── routes/
│   │   ├── people.js       # Routes for people (GET, POST, DELETE with cascade)
│   │   └── expenses.js     # Routes for expenses (GET, POST, PUT, DELETE)
│   ├── .env.example        # Environment variable template
│   ├── package.json
│   ├── server.js           # Express app & MongoDB connection
│   └── test-api.js         # Automated test script for all 7 routes
├── test-e2e.js             # End-to-end data persistence test script
├── package.json            # Root convenience scripts
└── README.md
```

---

## 🚀 Getting Started

### 1. Prerequisites
* **Node.js** (v18+)
* **MongoDB** (A free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster or local MongoDB instance)

---

### 2. Backend Setup (`server/`)

1. Open a terminal in `server/`:
   ```bash
   cd server
   npm install
   ```

2. Configure environment variables:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your MongoDB connection string:
   ```env
   PORT=5001
   MONGO_URI=mongodb+srv://<username>:<password>@cluster0.example.mongodb.net/spliteasy?retryWrites=true&w=majority
   ```
   *(For local MongoDB, you can use `mongodb://127.0.0.1:27017/spliteasy`)*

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
   Open **`http://localhost:5173`** in your browser. All API requests (`/api/...`) are automatically proxied to the Express backend.

---

## 📡 REST API Reference

All routes are prefixed with `/api`.

### People Endpoints (`/api/people`)

| Method | Endpoint | Description | Status Code | Request Body / Example |
| :--- | :--- | :--- | :--- | :--- |
| **GET** | `/api/people` | List all people | `200 OK` | — |
| **POST** | `/api/people` | Add a person | `201 Created` | `{ "name": "Aman" }` |
| **DELETE** | `/api/people/:id` | Delete person & their expenses | `200 OK` | — |

* **Validation (400 Bad Request):** Rejects empty names and duplicate names.
* **Cascade Deletion:** Deleting a person automatically removes all expenses paid by them.

---

### Expenses Endpoints (`/api/expenses`)

| Method | Endpoint | Description | Status Code | Request Body / Example |
| :--- | :--- | :--- | :--- | :--- |
| **GET** | `/api/expenses` | List all expenses (newest first) | `200 OK` | — |
| **POST** | `/api/expenses` | Add an expense | `201 Created` | `{ "description": "Dinner", "amount": 900, "paidBy": "Aman" }` |
| **PUT** | `/api/expenses/:id` | Edit an expense *(Stretch Goal)* | `200 OK` | `{ "amount": 950 }` |
| **DELETE** | `/api/expenses/:id` | Delete an expense | `200 OK` | — |

* **Validation (400 Bad Request):**
  * Missing or empty description.
  * Amount $\le 0$ or non-numeric.
  * Payer (`paidBy`) is not registered in the `Person` database.
* **Not Found (404 Not Found):** Returned when an ID does not exist.

---

## 🧪 Testing the API

Run the automated test suite covering all 7 routes, edge-case validations, and cascade deletion:

```bash
# Make sure server is running, then run:
node server/test-api.js
```

Or test end-to-end data persistence:
```bash
node test-e2e.js
```

---

## ⭐ Stretch Goals Completed
* **Edit Expense (PUT):** Interactive modal in React allowing users to edit expense descriptions, amounts, and payers in real-time via `PUT /api/expenses/:id`.
* **Dates & Sorting:** Expenses are sorted newest first and show formatted creation dates.
* **Cascade Deletion:** Deleting a member removes both the person and all their expenses from MongoDB.
