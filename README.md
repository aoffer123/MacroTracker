# Plateful

A mobile-first calorie and macro tracker built with Next.js, React, TypeScript and Tailwind CSS.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # nutrition math + backup tests
npm run build      # production build
```

Open it on your phone: run `npm run dev -- -H 0.0.0.0`, then visit `http://<your-computer's-IP>:3000` on the same Wi-Fi.

Two demo profiles are seeded on first launch: **Allison** (2,000 cal / 150P / 200C / 65F, with today and yesterday logged) and **Jordan** (empty diary). To reset demo data, clear the site's local storage.

## Features

- Profile sign-in / switch / log out, each profile fully separated
- Home dashboard: calorie ring (goal, eaten, remaining) with protein, carbs and fat bars
- Diary with Breakfast / Lunch / Dinner / Snacks, meal totals, previous / next day, jump to today
- Add food in a bottom sheet: pick meal → search (recent first) or create → quantity with live preview → Add
- Edit quantity or unit, move an entry to another meal, delete with Undo
- My Foods: search, log, edit, delete; calories auto-calculated from macros (4/4/9) unless entered
- Units: g, oz, ml, cup, tbsp, tsp, serving, piece, slice, plus custom units. g↔oz and ml↔cup↔tbsp↔tsp convert automatically
- Saved meals: create, edit, duplicate, delete, log in one tap to any section
- Copy a meal section or a whole day to another date (never automatic)
- Profile: calorie and macro goals, display name, weight, target weight
- Friendly inline validation, empty states, keyboard and screen reader friendly controls

## Beginner features

- **Learn tab:** Macros 101 (plain-English protein/carbs/fat, calorie math, common questions), a 2-minute **macro quiz** (Mifflin-St Jeor with gentle deficits, calorie floors and an adults-only check), and a **hand-portion guide** personalized to your goals
- **What's left, in real food:** remaining macros translated into foods ("1½ chicken breasts")
- **Food badges:** "Protein-rich", "Mostly carbs", "Mostly fat", "Protein + fat", "Mixed"
- **Close enough zones:** within 10% of a goal shows green; over is amber, never red
- **Encouragement:** logging streak, daily wins, and a first-week checklist
- **Food library:** 100+ everyday foods (typical USDA-based values), copied into My Foods when used
- **Barcode scanning:** live camera, a photo, or typing the number; looked up in Open Food Facts and opened in Create Food to double-check

## Project structure

```
src/
  app/                    routes: / (Home), /diary, /foods, /profile
  components/
    ui/                   Button, Card, Sheet, Field, Segmented, Progress, EmptyState…
    layout/               AppShell, Nav (bottom bar + desktop rail), SignIn, SheetHost, ToastHost
    dashboard/            NutritionSummary, QuickActions
    diary/                DateNavigator, MealSection, EntryRow, EditEntrySheet, CopySheet
    foods/                FoodForm, FoodPicker, QuantityEditor, AddFoodSheet, FoodFormSheet
    meals/                MealCard, AddMealSheet, MealFormSheet
  lib/
    types.ts              User, Food, FoodServing, Meal, MealItem, DiaryDay, DiaryEntry, MacroGoals
    nutrition.ts          all nutrition math (+ nutrition.test.ts)
    units.ts              unit list and conversions
    diary.ts              pure builders for entries, meal expansion, copying, recents
    validation.ts         form rules and messages
    backup.ts             export/import backup files
    storage/              Backend interfaces, Supabase backend, localStorage backend, seed data
  state/
    AppDataProvider.tsx   signed-in user + that user's data and actions
    UIProvider.tsx        open sheet + toasts
```

## Two ways to run

| Mode | When | Accounts | Where data lives |
| --- | --- | --- | --- |
| **Cloud** | `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set | Email + password | Supabase Postgres, synced to every device |
| **On-device** | No keys set | Pick a profile, no password | This browser only (localStorage) |

The switch happens in `src/lib/storage/index.ts`. Screens never talk to storage directly; they use `AppDataProvider`, which talks to a `Backend` (`src/lib/storage/repository.ts`).

### Cloud setup (Supabase + Vercel)

1. Create a Supabase project. In **SQL Editor**, run `supabase/schema.sql`.
2. Copy the project URL and publishable key into `.env.local` (see `.env.example`) for local runs, and into Vercel's Environment Variables for the hosted site.
3. In Supabase **Authentication → URL Configuration**, set the Site URL to your hosted address so password-reset links point there.
4. Deploy on Vercel (import the GitHub repo, add the two variables, deploy).

### How user data is kept separate

- Every food, meal and diary entry has a `user_id`.
- **Row-level security** in Postgres only lets a signed-in user read or write rows where `user_id = auth.uid()`. This is enforced by the database itself, so it holds even against a modified app.
- The app also filters by user id on every call, as a second layer.
- Deleting an account (Profile → Delete account) calls `delete_my_account()`, which removes the login and, through `on delete cascade`, every row it owned.

### Moving data between devices or modes

Profile → **Your data** → **Download** saves a JSON backup. **Import file** adds a backup to the signed-in account. Importing the same file twice doesn't create duplicates.

## Nutrition math

All in `src/lib/nutrition.ts`:

| Function | What it does |
| --- | --- |
| `calculateCaloriesFromMacros()` | protein × 4 + carbs × 4 + fat × 9 |
| `scaleNutritionByQuantity()` | food values × (quantity ÷ serving amount), converting compatible units first |
| `calculateMealTotals()` | sums a saved meal's items or a diary section's entries |
| `calculateDailyTotals()` | sums a day's entries |
| `calculateRemainingMacros()` | goal − consumed (negative = over) |

Diary entries store a snapshot of the food and the scaled totals, so editing or deleting a saved food never changes past days.
