# SplitEasy — Week 3 (Login, JWT Auth & Private Groups)

Week 3 upgrades **SplitEasy** inside `week-3/SplitEasy/` with **User Authentication (Register/Login/JWT)**, **Multi-Group Management (2–6 members per group)**, and **strict per-user data isolation** backed by **Express + Mongoose + MongoDB Atlas**.

## Project Structure

```text
week-3/SplitEasy/
├── .env.example
├── .gitignore
├── README.md
├── client/                         # React + Vite frontend
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js              # Proxies /api to http://localhost:5000
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   ├── main.jsx
│   │   ├── components/
│   │   │   ├── AuthPage.jsx        # Login & Register views
│   │   │   ├── ExpenseForm.jsx
│   │   │   ├── ExpenseList.jsx     # Add/Edit/Delete group expenses
│   │   │   ├── GroupDashboard.jsx  # Group list & Create Group (2–6 members)
│   │   │   ├── GroupDetail.jsx     # Open group expenses & balances
│   │   │   ├── Header.jsx          # User badge + Logout button
│   │   │   ├── SettlementSummary.jsx
│   │   │   └── SummaryCards.jsx
│   │   └── utils/
│   │       ├── api.js              # JWT Bearer auth & auto-logout on 401
│   │       └── calculations.js
│   └── tests/
│       └── calculations.test.js
└── server/                         # Node.js + Express + Mongoose API
    ├── package.json
    ├── src/
    │   ├── app.js
    │   ├── server.js
    │   ├── config/
    │   │   ├── db.js
    │   │   └── env.js
    │   ├── middleware/
    │   │   ├── authMiddleware.js   # Authorization: Bearer <JWT>
    │   │   └── errorHandler.js
    │   ├── models/
    │   │   ├── Expense.js          # group, owner, description, amount, paidBy, date
    │   │   ├── Group.js            # name, owner, members (2–6 names)
    │   │   └── User.js             # name, unique lowercase email, hashed password
    │   ├── routes/
    │   │   ├── authRoutes.js
    │   │   ├── expenseRoutes.js
    │   │   └── groupRoutes.js
    │   └── utils/
    │       └── validators.js
    └── tests/
        ├── api.test.js
        └── atlas.integration.test.js
```

## Technologies

- **Frontend:** React 18, Vite 5, Vanilla CSS, Fetch API
- **Backend:** Node.js, Express 4, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`
- **Database:** MongoDB Atlas with Mongoose 8
- **Testing:** Node built-in test runner (`node --test`), Supertest

## Installation

```bash
cd week-3/SplitEasy/server
npm install

cd ../client
npm install
```

## Environment Variables

Copy `.env.example` to `week-3/SplitEasy/server/.env` (excluded by `.gitignore`) and configure:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/spliteasy?retryWrites=true&w=majority&appName=Cluster0
JWT_SECRET=replace-with-a-long-random-secret-key
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
VITE_API_BASE_URL=http://localhost:5000/api
```

> Never commit `.env`, `MONGO_URI` passwords, or `JWT_SECRET` to GitHub.

## Run Client & Server

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd week-3/SplitEasy/server
npm run dev
```

**Terminal 2 — React Frontend (`http://localhost:5173`):**
```bash
cd week-3/SplitEasy/client
npm run dev
```

## API Endpoints (10 Required + Expense Edit + Health)

### Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register user with bcrypt-hashed password; returns JWT & user |
| `POST` | `/api/auth/login` | Public | Verify credentials; returns JWT & user (`401` on bad credentials) |
| `GET` | `/api/auth/me` | Bearer JWT | Return currently authenticated user |

### Groups (Protected — Owner-Isolated)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/groups` | Bearer JWT | List groups owned by the logged-in user |
| `POST` | `/api/groups` | Bearer JWT | Create group (`name`, 2–6 unique `members`) |
| `GET` | `/api/groups/:id` | Bearer JWT | Get owned group (`404` if missing or owned by another user) |
| `DELETE` | `/api/groups/:id` | Bearer JWT | Delete owned group & cascade-delete its expenses (`404` if not owner) |

### Group Expenses (Protected — Owner & Group-Isolated)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/groups/:groupId/expenses` | Bearer JWT | List expenses in an owned group |
| `POST` | `/api/groups/:groupId/expenses` | Bearer JWT | Add expense (`paidBy` must be a member of the group) |
| `DELETE` | `/api/groups/:groupId/expenses/:expenseId` | Bearer JWT | Delete expense inside an owned group |
| `PUT` | `/api/groups/:groupId/expenses/:expenseId` | Bearer JWT | Edit expense inside an owned group |

### System
- `GET /api/health` — Server & MongoDB connection check

## Testing

```bash
# Backend unit/route suite (auth, bcrypt, JWT expiry, 2-user isolation, 404 guessed IDs, all 10 routes)
cd week-3/SplitEasy/server
npm test

# Live MongoDB Atlas integration suite (requires server/.env)
npm run test:atlas

# Frontend calculation tests & production build
cd ../client
npm test
npm run build
```
