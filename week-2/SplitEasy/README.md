# SplitEasy — Week 2 (Full-Stack MERN Integration)

Week 2 upgrades **SplitEasy** from Week 1's `localStorage`-only prototype to a full-stack **React + Express + MongoDB Atlas (Mongoose)** application inside `week-2/SplitEasy/`.

## Project Structure

```text
week-2/SplitEasy/
├── .env.example
├── .gitignore
├── README.md
├── client/                     # React + Vite frontend
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js          # Proxies /api to http://localhost:5000
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   ├── main.jsx
│   │   ├── components/
│   │   │   ├── ExpenseForm.jsx
│   │   │   ├── ExpenseList.jsx
│   │   │   ├── Header.jsx
│   │   │   ├── MemberManager.jsx
│   │   │   ├── SettlementSummary.jsx
│   │   │   └── SummaryCards.jsx
│   │   └── utils/
│   │       ├── api.js          # Fetch wrapper for Express API
│   │       └── calculations.js
│   └── tests/
│       └── calculations.test.js
└── server/                     # Node.js + Express + Mongoose API
    ├── package.json
    ├── src/
    │   ├── app.js
    │   ├── server.js
    │   ├── config/
    │   │   └── db.js
    │   ├── middleware/
    │   │   └── errorHandler.js
    │   ├── models/
    │   │   ├── Expense.js
    │   │   └── Person.js
    │   └── routes/
    │       ├── expenseRoutes.js
    │       └── peopleRoutes.js
    └── tests/
        └── api.test.js
```

## Technologies

- **Frontend:** React 18, Vite 5, Vanilla CSS, Fetch API
- **Backend:** Node.js, Express 4, CORS, dotenv
- **Database:** MongoDB Atlas with Mongoose 8
- **Testing:** Node built-in test runner (`node --test`), Supertest

## Installation

Install dependencies for both `server` and `client`:

```bash
cd week-2/SplitEasy/server
npm install

cd ../client
npm install
```

## Environment Variables

Copy `.env.example` into `week-2/SplitEasy/server/.env` (or `week-2/SplitEasy/.env`) and replace the placeholders with your own MongoDB Atlas connection string (`MONGO_URI` or `MONGODB_URI` are both supported):

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/spliteasy?retryWrites=true&w=majority&appName=SplitEasy
CLIENT_ORIGIN=http://localhost:5173
VITE_API_BASE_URL=http://localhost:5000/api
```

> Never commit `.env` files or real MongoDB credentials to GitHub.

## How to Run Client and Server

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd week-2/SplitEasy/server
npm run dev
```

**Terminal 2 — React Frontend (`http://localhost:5173`):**
```bash
cd week-2/SplitEasy/client
npm run dev
```

Vite automatically proxies `/api/*` requests to `http://localhost:5000`.

## API Endpoints

| Method | Endpoint | Description | Success Status |
|---|---|---|---|
| `GET` | `/api/health` | Check server & MongoDB connection state | `200` |
| `GET` | `/api/people` | List all group members | `200` |
| `POST` | `/api/people` | Add a member (`{ "name": "Aman" }`) | `201` |
| `DELETE` | `/api/people/:id` | Delete a member and cascade-delete their expenses | `200` |
| `GET` | `/api/expenses` | List all expenses (newest first) | `200` |
| `POST` | `/api/expenses` | Add an expense (`{ "description", "amount", "paidBy", "date?" }`) | `201` |
| `PUT` | `/api/expenses/:id` | Update an existing expense | `200` |
| `DELETE` | `/api/expenses/:id` | Delete an expense | `200` |

### Validation & Error Handling
- Rejects missing/empty descriptions (`400`)
- Rejects amounts `<= 0` or non-numeric (`400`)
- Rejects unknown `paidBy` person IDs (`400`)
- Rejects duplicate person names case-insensitively (`400`)
- Rejects invalid MongoDB ObjectIds (`400`)
- Returns `404` when a person or expense ID does not exist
- Deleting a person removes all expenses paid by that person

## Testing Instructions

**Backend API Route & Validation Tests (all 7 endpoints):**
```bash
cd week-2/SplitEasy/server
npm test
```

**Verify Live MongoDB Atlas Connection (requires `server/.env`):**
```bash
cd week-2/SplitEasy/server
npm run test:atlas
```

**Frontend Calculation Tests & Production Build:**
```bash
cd week-2/SplitEasy/client
npm test
npm run build
```

**Manual Postman Testing:**
1. Start the server (`npm run dev` in `server/`) with your `MONGO_URI` configured in `server/.env`.
2. Verify `GET http://localhost:5000/api/health` returns `database: "connected"`.
3. Create `Aman`, `Riya`, and `Karan` via `POST /api/people`.
4. Add expenses (`₹900` by Aman, `₹300` by Riya) via `POST /api/expenses`.
5. Test `PUT /api/expenses/:id`, `DELETE /api/expenses/:id`, and cascade delete via `DELETE /api/people/:id`.
