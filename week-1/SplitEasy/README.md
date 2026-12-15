# SplitEasy

A clean, responsive group expense-sharing web application built with **React**, **Vite**, **JavaScript**, **CSS**, and browser **`localStorage`** for the **CodGen MERN Full Stack Internship — Week 1**.

## Features

1. **Group Management (2–6 Members)**
   - Add 2 to 6 members to a shared expense group.
   - Prevents empty or duplicate names (case-insensitive) and enforces the 6-member limit.
   - Clear member chips displaying initials and total amount paid.

2. **Expense Management**
   - Add expenses with a description, amount (₹), and payer selection.
   - Full input validation with inline error messages and empty-state guidance.
   - View the full expense list and delete any expense with instant recalculation.

3. **Real-Time Split Calculations & Settlement Plan**
   - Total group expenses and equal share per person.
   - Individual paid amounts and net balance (`Paid − Equal Share`).
   - Clear breakdown of who should receive money, who should pay, and suggested transfers (`From → To`).

4. **Browser Persistence**
   - Automatically persists group members and expenses in `localStorage` across page reloads.

## Tech Stack

- **Frontend:** React 18, Vite 5
- **Language:** JavaScript (ES Modules)
- **Styling:** Responsive Vanilla CSS
- **Persistence:** Browser `localStorage`

## Project Structure

```text
SplitEasy/
├── index.html
├── package.json
├── vercel.json
├── vite.config.js
├── tests/
│   └── calculations.test.js
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── index.css
    ├── utils/
    │   ├── calculations.js
    │   └── storage.js
    └── components/
        ├── Header.jsx
        ├── SummaryCards.jsx
        ├── MemberManager.jsx
        ├── ExpenseForm.jsx
        ├── ExpenseList.jsx
        └── SettlementSummary.jsx
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Local Setup

```bash
cd SplitEasy
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

### Run Tests & Production Build

```bash
npm test
npm run build
npm run preview
```

## Verification Scenario

With members **Aman**, **Riya**, and **Karan**:
- **Aman** pays `₹900`
- **Riya** pays `₹300`
- **Karan** pays `₹0`

Calculated output:
- **Total Expenses:** `₹1,200`
- **Equal Share:** `₹400`
- **Aman Balance:** `+₹500` (Should receive `₹500`)
- **Riya Balance:** `-₹100` (Should pay `₹100`)
- **Karan Balance:** `-₹400` (Should pay `₹400`)
- **Suggested Transfers:** `Karan → Aman: ₹400`, `Riya → Aman: ₹100`

## GitHub & Vercel Deployment

### Push to GitHub

```bash
cd SplitEasy
git init
git add .
git commit -m "Build SplitEasy Week 1 React Vite application"
git branch -M main
git remote add origin https://github.com/<your-username>/splitease-jayasujitha.git
git push -u origin main
```

### Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) and import your `splitease-jayasujitha` GitHub repository.
2. Vercel auto-detects **Vite** (configured in `vercel.json` with `npm run build` and `dist` output directory).
3. Click **Deploy**.
