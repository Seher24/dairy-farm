# گوالا (Gawala) — Mobile Design Pack

**Brand (desi):** گوالا / **Gawala**  
**Meaning:** Traditional herdsman / milkman — familiar for Pakistani dairy users  
**Based on:** [REQUIREMENTS.md](../REQUIREMENTS.md)  
**Format:** Screen mockups (JPG) + interactive HTML artboards + tokens for Figma

---

## Files

| File | Purpose |
|------|---------|
| `gawala-mobile-design.html` | Open in Chrome — Figma-style artboards of all MVP screens |
| `gawala-home.jpg` | Home / dashboard mockup |
| `gawala-milk.jpg` | Milk logging mockup |
| `gawala-feed.jpg` | Feed / toori / stock mockup |
| `gawala-money.jpg` | Money / payables / expenses mockup |
| `tokens.json` | Colors, type, spacing for Figma variables |

---

## Import into Figma

1. Open **Figma** → New design file  
2. Drag the `.jpg` files onto the canvas (each becomes a frame/image)  
3. Or: open `gawala-mobile-design.html` in the browser → screenshot each phone → place in Figma  
4. Create variables from `tokens.json` (Color styles + text styles)  
5. Rename file to **گوالا Mobile MVP**

---

## Screens mapped to requirements

| Screen | Requirements covered |
|--------|----------------------|
| Home | FR-06 P&L, per litre, trends, daily averages |
| Milk | FR-02 production, sales, avg milk/animal (shown on Home) |
| Feed | FR-03 stock, consumption, toori, valuation |
| Money | FR-04/05 income, labour, utilities, vet; pending feed payments |
| Animals (in HTML) | FR-01 active herd for per-animal math |

---

## Visual direction

- Soft pastoral greens + milk white (not purple / neon)  
- Urdu brand mark + English UI for ops clarity  
- Large tap targets for field use  
- Cards only for KPIs, forms, lists  
