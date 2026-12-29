# Joseph's Birthday GP setup

The site is designed for Joseph's next birthday week: **January 1–7, 2027**, in the Asia/Kuala_Lumpur timezone. Daily notes and car gifts become readable only on their date. On the final day, any non-empty response to each of the three questions counts; no answer is marked right or wrong.

## 1. Create the private editor login, database and storage

1. Create a Supabase project and an Auth user for yourself (email + password). Keep public sign-up disabled.
2. In Supabase **SQL Editor**, open `supabase-setup.sql`, replace every occurrence of `OWNER_EMAIL` with your Auth email, then run the script.
3. In Supabase **Project Settings → API**, copy the Project URL and the `anon`/publishable key.
4. Put those two values in `config.js` as `supabaseUrl` and `supabaseAnonKey`. The anon key is intended for the browser; the row-level security policies in the SQL script protect owner edits and future notes.
5. In Supabase **Authentication → URL Configuration**, add the deployed website URL to the allowed redirect/site URLs.
6. In Supabase **SQL Editor**, open `supabase-media-setup.sql`, replace `OWNER_EMAIL` with the same Auth email, then run the whole script. This creates a public media bucket with owner-only upload/delete access. If the editor login and original SQL are already set up, you only need to run this new media script.
7. In Supabase **SQL Editor**, open `supabase-gifts-setup.sql`, replace `OWNER_EMAIL` with the same Auth email, then run it. This adds the owner-editable gift descriptions and removes the old correct-answer checker. If you already ran the original setup, this gifts script is the only database update needed for car gifts.

Then open `admin.html` at your deployed site and sign in. The **Preview Full Unlock** button opens a no-save preview with every stage and the birthday ending unlocked; it does not change the actual progress on your device. The owner editor lets you write a gift title and reveal message for each car. Cars 1–3 unlock one per day; cars 4–11 unlock two per day from days 4–7. Tapping an unlocked car opens its gift. Mercedes is the last car. Daily letters use a scrapbook-style paper card with the main portrait or first album photo when available. The **Birthday Celebration** section lets you upload one main photo, album photos, and an MP3 (up to 8 MB per image and 20 MB for the song). These files are public and can be accessed by anyone; the 11-car unlock only hides the celebration on the page and is not photo privacy protection. Only upload items you have permission to share. Joseph can start or pause the song by tapping the celebration button; browsers block automatic music playback.

The birthday celebration appears on the same browser/device after all 11 cars are unlocked. Race progress, including quiz responses, is stored locally in that browser; it does not transfer between devices. The private editor saves notes, questions and car gifts to Supabase; the public link picks up saved content on refresh. Future day notes and gifts are blocked by database policy until their release dates. The final questions appear on January 7.

## 2. Publish the website with GitHub Pages

The included workflow deploys the root website files to GitHub Pages when changes are pushed to `main`. In the repository, open **Settings → Pages**, choose **GitHub Actions** as the build and deployment source, then push/merge the workflow to `main`. GitHub will show the resulting public URL in the Pages settings.

## How the experience works

- Joseph's public link never needs an account. His check-ins and earned cars are saved in that browser/device.
- The camera is requested only after tapping **Start camera check-in**. Hand tracking runs in the browser; the video is not uploaded or recorded. **Use tap instead** is always available.
- Days 1–3 unlock one car each; days 4–6 unlock two each; answering all three final questions unlocks the final two cars on day 7. Any non-empty response counts.
- The public site is shareable, so published quotes and letters are visible to anyone with its link. Keep anything you want private out of those fields.
