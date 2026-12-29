# Joseph's Birthday GP setup

The site is designed for Joseph's next birthday week: **January 1–7, 2027**, in the Asia/Kuala_Lumpur timezone. Daily notes become readable only on their date. The three quiz answers are kept out of the public database view and checked by a database function.

## 1. Create the private editor login, database and media storage

1. Create a Supabase project and an Auth user for yourself (email + password). Keep public sign-up disabled.
2. In Supabase **SQL Editor**, open `supabase-setup.sql`, replace every occurrence of `OWNER_EMAIL` with your Auth email, then run the script.
3. In Supabase **Project Settings → API**, copy the Project URL and the `anon`/publishable key.
4. Put those two values in `config.js` as `supabaseUrl` and `supabaseAnonKey`. The anon key is intended for the browser; the row-level security policies in the SQL script protect owner edits and future notes.
5. In Supabase **Authentication → URL Configuration**, add the deployed website URL to the allowed redirect/site URLs.
6. In Supabase **SQL Editor**, open `supabase-media-setup.sql`, replace `OWNER_EMAIL` with the same Auth email, then run the whole script. This creates a public media bucket with owner-only upload/delete access. If the editor login and original SQL are already set up, you only need to run this new media script.

Then open `admin.html` at your deployed site and sign in. The **Preview Full Unlock** button opens a no-save preview with every stage and the birthday ending unlocked; it does not change the actual progress on your device. Daily letters are shown on a scrapbook-style paper card, alongside the main portrait or first album photo when available. The **Birthday Celebration** section lets you upload one main photo, album photos, and an MP3 (up to 8 MB per image and 20 MB for the song). These files are public and can be accessed by anyone; the 11-car unlock only hides the celebration on the page and is not photo privacy protection. Only upload items you have permission to share. Joseph can start or pause the song by tapping the celebration button; browsers block automatic music playback.

The birthday celebration appears on the same browser/device after all 11 cars are unlocked. Race progress is stored locally in that browser; it does not transfer between devices. The private editor still saves notes and quiz answers to Supabase, and the public link picks up saved content on refresh. Future day notes are blocked by database policy until their release dates. The final questions appear on January 7, and accepted answers are only checked server-side.

## 2. Publish the website with GitHub Pages

The included workflow deploys the root website files to GitHub Pages when changes are pushed to `main`. In the repository, open **Settings → Pages**, choose **GitHub Actions** as the build and deployment source, then push/merge the workflow to `main`. GitHub will show the resulting public URL in the Pages settings.

## How the experience works

- Joseph's public link never needs an account. His check-ins and earned cars are saved in that browser/device.
- The camera is requested only after tapping **Start camera check-in**. Hand tracking runs in the browser; the video is not uploaded or recorded. **Use tap instead** is always available.
- Days 1–4 unlock one car each; days 5–6 unlock two each; the three correct final answers unlock the last three cars.
- The public site is shareable, so published quotes and letters are visible to anyone with its link. Keep anything you want private out of those fields.
