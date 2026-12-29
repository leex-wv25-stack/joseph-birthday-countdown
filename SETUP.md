# Joseph's Birthday GP setup

The site is designed for Joseph's next birthday week: **January 1–7, 2027**, in the Asia/Kuala_Lumpur timezone. Daily notes and car gifts become readable only on their date. On the final day, any non-empty response to each of the three questions counts; no answer is marked right or wrong.

## 1. Create the private editor login, database and storage

1. Create a Supabase project and an Auth user for yourself (email + password). Keep public sign-up disabled.
2. In Supabase **SQL Editor**, open `supabase-setup.sql`, replace every occurrence of `OWNER_EMAIL` with your Auth email, then run the script.
3. In Supabase **Project Settings → API**, copy the Project URL and the `anon`/publishable key.
4. Put those two values in `config.js` as `supabaseUrl` and `supabaseAnonKey`. The anon key is intended for the browser; the row-level security policies in the SQL script protect owner edits and future notes.
5. In Supabase **Authentication → URL Configuration**, add the deployed website URL to the allowed redirect/site URLs.
6. In Supabase **SQL Editor**, open `supabase-media-setup.sql`, replace `OWNER_EMAIL` with the same Auth email, then run the whole script. This creates a public media bucket with owner-only management, plus a separate public birthday-photo bucket that allows anonymous uploads up to 8 MB (JPG, PNG or WebP). Anyone who can reach the public website can upload photos to that album; only enable this if that is what you want. If the editor login and original SQL are already set up, run this script to add the media features.
7. In Supabase **SQL Editor**, open `supabase-gifts-setup.sql`, replace `OWNER_EMAIL` with the same Auth email, then run it. This adds editable gifts and team-radio fields and removes the old correct-answer checker. If you already ran the original setup, run this script to update the gift table.

Then open `admin.html` at your deployed site and sign in. **Preview Full Unlock** shows all cars; **Preview Birthday Envelope** previews the birthday flow, both without changing real progress. The editor lets you write a gift title, reveal message, team-radio message and optional recorded MP3 for every car. Cars 1–3 unlock one per day; cars 4–11 unlock two per day from days 4–7. Mercedes is last. Each day's letter has its own scrapbook-paper style. Upload a hero photo to place it behind the home-page race car; upload the main portrait, album photos and birthday MP3 in the celebration section. Owner media is public, so only upload files you have permission to share.

On January 7 (Kuala Lumpur time), the public site opens a full-screen birthday envelope automatically, regardless of car progress. Opening it reveals the full-page celebration with the hand-drawn cake, birthday-photo upload, and memory album. The uploaded birthday photo is public, and anonymous uploads are open to anyone who can reach the site. Music only starts after someone taps its play button because browsers block automatic playback.

The birthday celebration also appears in the garage after all 11 cars are unlocked. Race progress, including quiz responses, is stored locally in that browser; it does not transfer between devices. The private editor saves notes, questions and car gifts to Supabase; the public link picks up saved content on refresh. Future day notes and gifts are blocked by database policy until their release dates. The final questions appear on January 7.

## 2. Publish the website with GitHub Pages

The included workflow deploys the root website files to GitHub Pages when changes are pushed to `main`. In the repository, open **Settings → Pages**, choose **GitHub Actions** as the build and deployment source, then push/merge the workflow to `main`. GitHub will show the resulting public URL in the Pages settings.

## How the experience works

- Joseph's public link never needs an account. His check-ins and earned cars are saved in that browser/device.
- The camera is requested only after tapping **Start camera check-in**. Hand tracking runs in the browser; the video is not uploaded or recorded. **Use tap instead** is always available.
- Days 1–3 unlock one car each; days 4–6 unlock two each; answering all three final questions unlocks the final two cars on day 7. Any non-empty response counts.
- The public site is shareable, so published quotes and letters are visible to anyone with its link. Keep anything you want private out of those fields.
