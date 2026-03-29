# 💳 ReimburseIQ — Reimbursement Management System

> Smart expense management with OCR, multi-currency, and sequential approval flows.

---

## ⚡ Run in 2 Minutes

### Prerequisites
- Node.js -v20.20.2 (LTS)
- npm

### Step 1 — Backend
```bash
cd backend
cp .env.example .env          
npm install
npm run dev                   
```

### Step 2 — Frontend (new terminal)
```bash
cd frontend
npm install
npm start                     
```

Open **http://localhost:3000** and create your company! 🎉

---

## 🚀 Features

| Feature | Details |
|---|---|
| **Auto Company Setup** | Signup creates Company + Admin in one step |
| **Smart Localization** | `restcountries.com` API sets base currency from country |
| **OCR Receipt Scanning** | Tesseract.js scans receipts and auto-fills amount + date |
| **Multi-Currency** | `exchangerate-api.com` converts any currency to base |
| **60% Approval Rule** | Expense advances only if ≥60% of voters approve |
| **Sequential Flow** | Manager → Finance → Director pipeline |
| **Role-based Access** | Admin / Manager / Finance / Director / Employee |
| **Analytics Dashboard** | Charts for spend by status, category, and top spenders |

---

## 🔑 Environment Variables

```env
# backend/.env
PORT=5000
JWT_SECRET=change-me-in-production

# Optional: get free key at https://www.exchangerate-api.com
EXCHANGE_API_KEY=your-key-here

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000
```

> Without an exchange rate key, the system falls back to `open.er-api.com` (free, no key needed).

---

## 🏗️ Architecture

```
reimbursement-system/
├── backend/
│   ├── server.js                  # Express entry point
│   ├── config/database.js         # SQLite init & schema
│   ├── middleware/auth.js         # JWT authentication
│   ├── controllers/
│   │   ├── authController.js      # Signup, login, me
│   │   ├── expenseController.js   # CRUD + currency conversion
│   │   ├── approvalController.js  # 60% rule voting logic
│   │   └── adminController.js     # User & company management
│   └── routes/index.js            # All API routes
│
└── frontend/src/
    ├── contexts/AuthContext.jsx   # Global auth + API client
    ├── pages/
    │   ├── AuthPage.jsx           # Login / Company signup
    │   ├── Dashboard.jsx          # Stats + charts
    │   ├── NewExpense.jsx         # OCR + form submission
    │   ├── ExpensesList.jsx       # Filterable expense list
    │   ├── ExpenseDetail.jsx      # Detail + voting UI
    │   ├── Approvals.jsx          # Approver queue
    │   ├── AdminUsers.jsx         # User management
    │   └── AdminStats.jsx         # Company analytics
    └── components/shared/
        └── Layout.jsx             # Sidebar navigation
```

---

## 🗺️ API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/signup` | — | Create company + admin |
| POST | `/api/auth/login` | — | Login |
| GET | `/api/auth/me` | ✅ | Current user |
| POST | `/api/expenses` | ✅ | Submit expense (multipart) |
| GET | `/api/expenses` | ✅ | List expenses (role-filtered) |
| GET | `/api/expenses/dashboard` | ✅ | Dashboard stats |
| GET | `/api/expenses/categories` | ✅ | Expense categories |
| GET | `/api/expenses/convert?amount=&from=&to=` | ✅ | Currency convert |
| GET | `/api/expenses/:id` | ✅ | Expense detail + votes |
| GET | `/api/approvals/pending` | ✅ | Pending items for role |
| POST | `/api/approvals/:id/vote` | ✅ | Cast approve/reject vote |
| GET | `/api/admin/users` | Admin | List all users |
| POST | `/api/admin/users` | Admin | Create user |
| PUT | `/api/admin/users/:id` | Admin | Update role/status |
| GET | `/api/admin/stats` | Admin | Company-wide analytics |

---

## 👥 User Roles & Flow

```
Employee ──submits──▶ [Expense: in_review]
                              │
                      ┌───────▼────────┐
                      │  Step 1:       │  ← managers vote
                      │  Manager Review│  60% approve → advance
                      └───────┬────────┘  >40% reject → rejected
                              │
                      ┌───────▼────────┐
                      │  Step 2:       │  ← finance team votes
                      │ Finance Review │
                      └───────┬────────┘
                              │
                      ┌───────▼────────┐
                      │  Step 3:       │  ← directors vote
                      │Director Approv.│
                      └───────┬────────┘
                              │
                    ✅ APPROVED / ❌ REJECTED
```

---

## 🔧 Tech Stack

- **Backend**: Node.js + Express + better-sqlite3
- **Frontend**: React 18 + Tailwind CSS + Recharts
- **Auth**: JWT (7-day tokens)
- **OCR**: Tesseract.js (runs in browser, no server needed)
- **Currency**: exchangerate-api.com + open.er-api.com fallback
- **Localization**: restcountries.com v3.1

---

## 🏆 Hackathon Demo Script

1. **Signup** → create "Acme Corp" in India → currency auto-sets to INR
2. **Admin creates users**: one Manager, one Finance, one Director, one Employee
3. **Login as Employee** → submit expense → upload receipt image → watch OCR auto-fill
4. **Login as Manager** → go to Approvals → approve
5. **Login as Finance** → approve
6. **Login as Director** → final approve → status becomes ✅ Approved
7. **Back to Admin** → show Analytics dashboard with charts
