# Dairy Farm Management — Product Requirements Document (PRD)

**Version:** 0.1.0  
**Audience:** Development kickoff  
**Source:** Client dairy operations requirements, 2026-03-08

---

## 1. Problem

Farm owner needs one place to record milk, feed/toori, stock, payments, and costs so daily averages and monthly profit figures are calculated automatically instead of in spreadsheets.

---

## 2. Users

| Role | Needs |
|---|---|
| Owner | Dashboard: income, expenses, net P&L, trends, per-litre metrics |
| Farm manager | Daily milk, feed consumption, animal headcount, toori intake |
| Accountant / clerk | Expenses, pending feed payments, stock valuation |

---

## 3. Functional requirements

### FR-01 Animals

- Create / update / deactivate animals (or herd groups if individual IDs are optional)
- System uses **active animal count** for all “per animal” averages

### FR-02 Milk

- Log daily milk production (litres)
- Log milk sales (litres + amount)
- Auto: **average milk per animal per day**
- Report: **total milk sales**

### FR-03 Feed & wheat straw (toori)

- Log feed purchases (qty, rate, supplier, payment status)
- Log feed consumption (qty per day / batch)
- Log toori received (qty, date)
- Auto: feed consumption **per animal per day**
- Auto: toori **per animal average** and **month total**
- Show **feed consumption cost**
- Show **pending payments** for feed items
- Show **feed stock** and **stock valuation**

### FR-04 Income

- Milk sales income
- Other income entries
- Aggregate: **total income**

### FR-05 Operating expenses

- Labour cost
- Electricity & utilities
- Veterinary & other expenses
- Aggregate: **total operating expenses** / **total expenses**

### FR-06 Profitability

- Net profit / loss
- Gross profit (definition confirmed with client)
- Net operating profit / loss
- Cost per litre
- Profit per litre
- Profit/loss trends over selectable periods (week / month / year)

### FR-07 Auth (P3)

- Login with role-based access
- Secure API tokens

---

## 4. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-01 | Mobile-first native app (Android priority; iOS secondary) |
| NFR-02 | Works with intermittent connectivity (queue entries offline) |
| NFR-03 | Separate git repository from portfolio / other client work |
| NFR-04 | Reports compute server-side for consistent totals |
| NFR-05 | Dates/currency configurable (PKR default) |

---

## 5. Tech stack (locked)

See `RELEASE_NOTES.md` §2.

- **Client:** React Native (Expo 58) + React Navigation  
- **API:** FastAPI (Python) — pinned in `requirements.txt`  
- **DB:** SQLite for MVP (PostgreSQL later)

---

## 6. Acceptance criteria (MVP)

1. Manager can enter daily milk + feed; averages update without manual math  
2. Owner sees total income, total expenses, net P&L for a selected month  
3. Feed pending payments list shows unpaid purchase lines  
4. Stock screen shows qty on hand and valuation  
5. Dashboard shows cost/profit per litre and a simple P&L trend chart  
6. Toori monthly total and per-animal average match entered receipts  

---

## 7. Client confirmation checklist

- [ ] Track animals individually or by herd headcount only?  
- [ ] Gross profit = milk sales − feed cost only, or another formula?  
- [ ] Cost per litre uses litres **sold** or litres **produced**?  
- [ ] Stock costing: weighted average or FIFO?  
- [ ] Android only for v1, or Android + iOS?  
- [ ] Need Urdu UI in v1?  
