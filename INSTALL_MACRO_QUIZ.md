# Plateful — Macro Quiz persistence update

These changes were prepared against the ZIP uploaded on November 5, 2026.
The ZIP contains **only the changed files** with their existing `src/` and `supabase/` paths.

## Install — IMPORTANT ORDER

1. In your Supabase project, open **SQL Editor**, create a new query, paste **`supabase/macro_quiz_results.sql`**, and click **Run**.
   - Run the SQL **before** deploying the updated website, because the app now fetches a quiz record at sign-in.
   - The SQL is safe to rerun and does not erase existing profiles, foods, meals, or entries.
   - If you already created `macro_quiz_results` from our earlier conversation, this script still works.
2. Make a backup or Git commit of your project.
3. Extract this ZIP in a temporary folder. Copy the `src/` files into your project's `src/` folder and the `supabase/` files into your project's `supabase/` folder, replacing matching files. Do not delete other files.
4. In your Plateful VS Code terminal, run:

   npm run test
   npm run build

5. Start the application and test it. Sign in, open **Profile → Nutrition Guide → Find my macro goals**, complete the quiz, navigate away, and return. The previous result should still appear. Click **Use these goals** and confirm the values update Profile. Try **Change my answers** to retake without losing saved progress unless you submit a new result.

## What changed

- `macro_quiz_results`: one latest result per user, with input answers, calculated result, calculation timestamp, and optional applied timestamp; protected by Supabase RLS.
- Both storage backends now implement get/save/mark-applied operations via the repository contract.
- `AppDataProvider` loads a user's last quiz result on sign-in and exposes the new actions to the quiz UI.
- The quiz now persists its result on completion and displays it on return, rather than restarting. `Goals saved` is based on a comparison with the user's actual current Profile goals.
- Valid answers from the old browser-only `quiz-answers` flag are imported on the same device if no database result exists. Existing saved cloud results are preferred.
- `recomp` (Lose fat & build muscle) is supported by the existing calculator; goal selection validation is strengthened.
- New/updated tests cover local migration, user ownership, saving and restoring, and recomposition calculations.

## Data safety

- Local mode keeps the existing `plateful:db:v1` key and database version. The new quiz array is added to old records in place, without reseeding.
- The cloud query uses RLS and filters by authenticated user ID. Quiz records are deleted on account deletion through the `auth.users` cascade.
- The old local browser quiz key is read only for one-time migration, not used to save new quizzes.
- These changes do not require .env modifications and do not include any credentials.

## Limitations and checks

- Run the database SQL before deploying. Without the new table, cloud users will see a load error on sign-in.
- Cloud mode saves quiz data to Supabase; local mode saves it to the browser, so only cloud accounts sync across devices.
- If someone's existing quiz recommendation is imported from browser storage, the original applied date is unknown. The UI uses the active Profile goals to decide whether to say `Goals saved`.
- Syntax checks and isolated runtime tests passed. A complete `npm run build` was **not run** here because npm dependencies are unavailable to this environment; run it on your machine.
- No live Supabase connection was made and no real database migration was run by the assistant.
