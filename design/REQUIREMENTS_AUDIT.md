# Requirements audit — گوالا (Gawala)

**Date:** 2026-03-11  
**Sources:** `REQUIREMENTS.md`, mobile + FastAPI codebase

## Functional requirements

| ID | Requirement | Status | Notes |
|----|-------------|--------|-------|
| FR-01 | Animals create / update / deactivate; active count for averages | **Met** | Herd tab; `POST` + `PATCH`; reports use active count |
| FR-02 | Milk production, sales, avg/animal/day, total milk sales | **Met** | Milk tab + Home KPIs / summary |
| FR-03 | Purchases, consumption, toori, cost, pending, stock valuation | **Met** | Feed tab (purchase/consume/toori/stock/purchases list) + Money pending |
| FR-04 | Milk sales + other income → total income | **Met** | Summary + Money |
| FR-05 | Labour, electricity/utilities, vet/other → opex | **Met** | Money chips + summary |
| FR-06 | Gross/net P&L, cost & profit per litre, trends, periods | **Met** | Home week/month/year + trend + breakdown |
| FR-07 | Auth / roles / JWT | **Deferred (P3)** | Explicitly phase 3 in PRD |

## Non-functional

| ID | Requirement | Status | Notes |
|----|-------------|--------|-------|
| NFR-01 | Mobile-first native (Android priority) | **Met** | Expo SDK 58 |
| NFR-02 | Intermittent connectivity | **Met** | Offline POST queue + flush on Home |
| NFR-03 | Separate repository | **Met** | `D:\dairy-farm` |
| NFR-04 | Server-side reports | **Met** | FastAPI `/reports/*` |
| NFR-05 | Dates/currency configurable (PKR default) | **Partial** | PKR (`Rs`) default; no multi-currency settings UI |

## Acceptance criteria (MVP)

1. Daily milk + feed → averages auto — **Pass**  
2. Income, expenses, net P&L for period — **Pass** (week/month/year)  
3. Pending feed payments — **Pass**  
4. Stock qty + valuation — **Pass**  
5. Cost/profit per litre + P&L trend — **Pass**  
6. Toori month total + per-animal avg — **Pass**  

## UI / bilingual CLS (fixed)

**Cause:** language toggle flipped RTL via `I18nManager`, changed text alignment, and resized the toggle/fonts.

**Fix:** LTR chrome only; fixed header heights; segmented `EN | اردو` control with constant 108×36 size; no RTL flip on toggle.

## Remaining intentional gaps

- FR-07 Auth (P3)  
- NFR-05 multi-currency settings UI  
- Full animal field edit form (name/breed) — create + activate/deactivate covered; inline edit optional later  
