# Plateful

A mobile-first calorie and macro tracker built with Next.js, React, TypeScript and Tailwind CSS.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # nutrition math tests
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
    storage/              DataRepository interface, localStorage adapter, seed data
  state/
    AppDataProvider.tsx   signed-in user + that user's data and actions
    UIProvider.tsx        open sheet + toasts
```

## How user data is separated

- Every `Food`, `Meal` and `DiaryEntry` has a `userId`.
- `AppDataProvider` loads only the signed-in user's records and passes that `userId` on every write.
- The repository filters reads by `userId` and rejects writes to records owned by someone else (`OwnershipError`).
- "Signing in" just stores `currentUserId`. Logging out clears it.

## Adding real auth and a database later

1. Write a new class that implements `DataRepository` (`src/lib/storage/repository.ts`) and calls your API.
2. Return it from `getRepository()` in `src/lib/storage/index.ts`.
3. On the server, take the user id from the auth session (NextAuth, Clerk, Supabase…) instead of trusting the client.
4. Replace `SignIn.tsx` with your auth provider's sign-in screen.

No component changes are needed; they only talk to `AppDataProvider`.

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
