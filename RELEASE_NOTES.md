# Dairy Farm Management System — Release Notes

**Status:** v0.1.0 MVP scaffolded  
**Product:** Green Pastures Dairy — farm operations & finance  
**Repo:** `D:\dairy-farm` (separate from portfolio)  
**Date:** 2026-03-08

---

## 1. Product goal

Native mobile app to track animals, milk, feed/toori, stock, payments, and P&L with automatic daily averages and monthly finance reports.

---

## 2. Frameworks (locked)

| Layer | Choice | Why |
|---|---|---|
| Mobile (native) | **React Native + Expo SDK 58** | True native Android/iOS; Expo tooling; no Flutter |
| Navigation | React Navigation (bottom tabs) | Desk / Milk / Feed / Finance |
| Backend API | **Python FastAPI** | Fast reporting endpoints; matches `requirements.txt` |
| Database | **SQLite** (MVP) | Zero-ops local start; PostgreSQL-ready later |
| ORM | SQLAlchemy 2 | Typed models |

### Not used

- Flutter (client requested React Native)

---

## 3. Features delivered in v0.1.0

### Daily / animal metrics (auto)

- Feed consumption per animal per day  
- Average milk per animal per day  
- Toori (wheat straw) month total + per-animal average  

### Feed & stock

- Feed stock + valuation  
- Feed consumption + cost  
- Pending payments of feed items  

### Income & expenses

- Total milk sales + other income  
- Labour, electricity/utilities, veterinary & other  
- Total operating expenses  

### Profitability

- Gross profit (milk sales − feed consumption cost)  
- Net operating profit/loss  
- Cost per litre / profit per litre  
- Profit/loss trends over months  

---

## 4. Formulas

```
avg_milk_per_animal_day = milk_produced_day / active_animals
feed_per_animal_day     = feed_kg_day / active_animals
toori_per_animal_month  = toori_kg_month / active_animals
total_income            = milk_sales + other_income
total_opex              = feed_cost + labour + utilities + vet + other
gross_profit            = milk_sales - feed_consumption_cost
net_operating_profit    = total_income - total_opex
cost_per_litre          = total_opex / litres_sold (fallback: produced)
profit_per_litre        = net_operating_profit / litres_sold (fallback: produced)
stock_valuation         = Σ (qty_on_hand × unit_cost)
```

---

## 5. Repo layout

```
dairy-farm/
├── RELEASE_NOTES.md
├── REQUIREMENTS.md
├── requirements.txt
├── backend/app/          # FastAPI
└── mobile/               # Expo React Native
```

---

## Changelog

### v0.2.0 — 2026-03-11

- Upgraded mobile app from Expo SDK 54 → **SDK 58** (`expo@^58`, React Native `0.88.2`, React `19.3.0`)  
- `npx expo-doctor` passes (20/20)  

### v0.1.0 — 2026-03-08

- React Native (Expo) app with Desk, Milk, Feed, Finance tabs  
- FastAPI backend with seed data and full report endpoints  
- SQLite persistence under `data/dairy_farm.db`  
- Requirements & PRD aligned to client WhatsApp scope  
