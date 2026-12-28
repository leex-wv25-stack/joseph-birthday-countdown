# Joseph's Birthday GP setup

The site is designed for Joseph's next birthday week: **January 1–7, 2027**, in the Asia/Kuala_Lumpur timezone. Daily notes become readable only on their date. The three quiz answers are kept out of the public database view and checked by a database function.

## 1. Create the private editor login and database

1. Create a Supabase project and an Auth user for yourself (email + password). Keep public sign-up disabled.
2. In Supabase **SQL Editor**, open `supabase-setup.sql`, replace every occurrence of `OWNER_EMAIL` with your Auth email, then run the script.
3. In Supabase **Project Settings → API**, copy the Project URL and the `anon`/publishable key.
4. Put those two values in `config.js` as `supabaseUrl` and `supabaseAnonKey`. The anon key is intended for the browser; the row-level security policies in the SQL script protect owner edits and future notes.
5. In Supabase **Authentication → URL Configuration**, add the deployed website URL to the allowed redirect/site URLs.

Then open `admin.html` at your deployed site, sign in, fill in quotes, letters, questions and accepted answers, and click **Save & Publish Updates**. Your private editor saves to Supabase; the public link picks up saved changes on refresh. Future day notes are blocked by database policy until their release dates. The final questions appear on January 7, and accepted answers are only checked server-side.

## 2. Publish the website with GitHub Pages

The included workflow deploys the root website files to GitHub Pages when changes are pushed to `main`. In the repository, open **Settings → Pages**, choose **GitHub Actions** as the build and deployment source, then push/merge the workflow to `main`. GitHub will show the resulting public URL in the Pages settings.

## How the experience works

- Joseph's public link never needs an account. His check-ins and earned cars are saved in that browser/device.
- The camera is requested only after tapping **Start camera check-in**. Hand tracking runs in the browser; the video is not uploaded or recorded. **Use tap instead** is always available.
- Days 1–4 unlock one car each; days 5–6 unlock two each; the three correct final answers unlock the last three cars.
- The public site is shareable, so published quotes and letters are visible to anyone with its link. Keep anything you want private out of those fields.
