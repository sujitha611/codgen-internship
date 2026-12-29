# CodGen Virtual Internship

CodGen Virtual Internship – Weekly tasks, projects and learning progress.

## Repository Structure

```text
codgen-internship/
├── week-1/
│   └── SplitEasy/      # Week 1: Group Expense Splitter (React + Vite + localStorage)
├── week-2/
│   └── SplitEasy/      # Week 2: Full-Stack SplitEasy (React + Express + MongoDB Atlas)
├── week-3/
│   └── SplitEasy/      # Week 3: Auth, JWT & Private Groups (React + Express + MongoDB Atlas)
└── week-4/             # Week 4: Upcoming internship tasks
```

## Weekly Progress

### Week 1 — SplitEasy (`week-1/SplitEasy/`)
- **Tech Stack:** React 18, Vite 5, JavaScript, CSS, Browser `localStorage`
- **Status:** Complete & functionally tested
- **Features:**
  - Group management for 2–6 members with duplicate and empty-name validation
  - Expense creation, listing, and deletion
  - Equal share, paid totals, net balances (`Paid − Equal Share`), and settlement transfers
  - Responsive desktop and mobile UI with `localStorage` persistence

#### Run Week 1 Locally
```bash
cd week-1/SplitEasy
npm install
npm run dev
```

#### Run Week 1 Tests & Build
```bash
cd week-1/SplitEasy
npm test
npm run build
```

#### Vercel Deployment (Week 1)
- Import `sujitha611/codgen-internship` on [Vercel](https://vercel.com)
- Set **Root Directory** to `week-1/SplitEasy`
- Framework Preset: **Vite** (`npm run build`, output directory `dist`)

### Week 2 — SplitEasy Full-Stack (`week-2/SplitEasy/`)
- **Tech Stack:** React 18, Vite 5, Node.js, Express 4, MongoDB Atlas, Mongoose 8
- **Status:** Complete & verified against live MongoDB Atlas
- **Features:**
  - `Person` (`name`) & `Expense` (`description`, `amount`, `paidBy`, `date`) Mongoose models
  - 7 REST API endpoints (`/api/people` & `/api/expenses`) with input validation & cascade delete
  - React UI connected to Express API with loading/error states, inline expense editing, and database persistence

### Week 3 — SplitEasy: Login & Groups (`week-3/SplitEasy/`)
- **Tech Stack:** React 18, Vite 5, Node.js, Express 4, MongoDB Atlas, Mongoose 8, `bcryptjs`, `jsonwebtoken`
- **Status:** Complete & verified against live MongoDB Atlas
- **Features:**
  - User registration and login with `bcryptjs` hashed passwords and JWT authentication (`Authorization: Bearer`)
  - Protected routes (`GET /api/auth/me`, `/api/groups`, `/api/groups/:groupId/expenses`) with strict per-user ownership isolation
  - Group dashboard (2–6 member names per group), per-group expense CRUD, and automatic logout on `401`

### Week 4 — Planned (`week-4/`)
- Upcoming tasks
