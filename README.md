# Angel Acharya: portfolio and admin panel

A dark, animated portfolio (intro loader, interactive design board, liquid glass controls, scroll effects, light/dark toggle, a page for each project) with an admin panel at `/admin/` for adding, editing, hiding, reordering and deleting everything on the site. It's plain HTML, CSS and JavaScript with no build step, so it runs on GitHub Pages like your current site. Content is stored in **Supabase** (free tier): a database, a login and image storage.

```
index.html               the home page
project.html             one page per project  →  project.html?id=…
admin/                   the admin panel  →  yoursite/admin/
assets/css/site.css      all site styles (colours and fonts are at the top)
assets/js/hero-art.js    the design board in the hero (tilt and the cursor demo)
assets/js/liquid.js      liquid glass motion and the water effect
assets/js/ui.js          cursor, reveals, theme toggle, lightbox
assets/js/config.js      ← your Supabase URL and key go here
assets/js/schema.js      the list of sections and fields (the admin forms are built from it)
assets/js/store.js       loading and saving data
assets/js/site.js        draws the public site
assets/data/seed.json    starter content copied from your old site
assets/fonts/            self-hosted fonts (Anek Latin, Mukta)
supabase/schema.sql      creates the database tables and access rules
supabase/update-2-redesign.sql  adds testimonials, stats and project images to an existing database
.github/workflows/       keeps the free Supabase project from pausing
CNAME                    your custom domain for GitHub Pages
```

---

## 1. Try it first (demo mode)

While `assets/js/config.js` has no Supabase keys, everything runs in **demo mode**. The site shows the content from `seed.json`, and the admin panel works fully, but changes are saved only in your own browser.

The site uses JavaScript modules, so open it through a local server rather than double-clicking `index.html`:

```bash
cd portfolio
python -m http.server 8000
```

Then open <http://localhost:8000> for the site and <http://localhost:8000/admin/> for the admin panel. (The VS Code "Live Server" extension works too.)

## 2. Create the Supabase project

1. Sign up at <https://supabase.com> and create a new project on the free plan. The Mumbai or Singapore region is closest to Nepal.
2. In the project, open **Project Settings → API Keys** (or **Connect**) and copy:
   - the **Project URL**, like `https://abcdefghijklm.supabase.co`
   - the **publishable key** (starts with `sb_publishable_`), or the legacy **anon public** key
3. Paste both into `assets/js/config.js`:

```js
export default {
  supabaseUrl: 'https://abcdefghijklm.supabase.co',
  supabaseKey: 'sb_publishable_xxxxxxxxxxxxxxxx',
  bucket: 'media'
};
```

The publishable/anon key is meant to be public, so it's fine in your GitHub repo. **Never** put the `service_role` or secret key in this file.

## 3. Create the database

1. Open `supabase/schema.sql` and change the email on the **last line** to the email you'll sign in with.
2. In Supabase, go to **SQL Editor → New query**, paste the whole file and select **Run**.

This creates the tables, the `media` storage bucket for uploads, and the access rules:
- Visitors can read published content and send contact messages.
- Only emails in the `admins` table can see hidden items, edit content, upload files or read messages.

To add another admin later, run `insert into public.admins (email) values ('someone@example.com');`

## 4. Create your login

1. **Authentication → Users → Add user → Create new user.** Enter the same email as in step 3 and a strong password, and tick **Auto Confirm User**.
2. **Authentication → Sign In / Providers:** turn off **Allow new users to sign up**. Strangers couldn't edit anything anyway, because only emails in `admins` can, but there's no reason to let them create accounts.
3. **Authentication → URL Configuration:** set **Site URL** to `https://angelacharya.info.np` and add `https://angelacharya.info.np/admin/` under **Redirect URLs**. The "Forgot your password?" link needs this.

## 5. Put it on GitHub Pages

1. In your site's GitHub repository, upload these files (keep the `CNAME` file so your domain keeps working).
2. **Keep your old `assets/img/` and `cv/` folders for now.** The starter content still points at those images and your CV. You can delete them after step 6.
3. Commit. GitHub Pages republishes in a minute or two.

## 6. First sign-in

Go to `https://angelacharya.info.np/admin/` and sign in, then on the **Overview** page:

1. Select **Add starter content**. This copies everything from your old site into the database.
2. Select **Optimize images**. Your current images add up to about 10 MB (one is 8643 × 8643 px). This makes small WebP copies, at most 1600 px, stores them in Supabase and updates the site to use them.
3. In **Profile**, upload your CV again under **CV (PDF)**, so it's stored in Supabase too.
4. Add a cover image to each project. Project screenshots or Figma mockups work well.

After that you can delete the old `assets/img/` and `cv/` folders and the old theme files (`assets/css/style.css`, `bootstrap.min.css`, `assets/js/jquery-1.12.4.min.js` and so on) from the repo. Keep `assets/img/favicon.svg` and `assets/img/og-image.jpg`, which belong to the new site.

## Using the admin panel

| Section | What it controls |
|---|---|
| Profile | Name, greeting, role, intro, photo, about text, contact details, CV, Google description |
| Projects | UI/UX case studies. Each gets its own page with a cover, case study text and "Project page images" |
| Gallery | Graphic design work. Categories become the filter buttons on the site |
| Services, Skills, Experience, Education, Community, Social links | The matching parts of the site |
| Testimonials | Real quotes from clients. The section stays hidden until you add one |
| Stats | The big numbers that count up on the home page |
| Messages | Everything sent through the contact form |

- **Add**, **edit** (pencil) and **delete** (bin) items. Deleting asks you to confirm first.
- The **Shown/Hidden** switch takes an item off the site without deleting it.
- The **arrows** change the order. New items appear at the top.
- Uploaded images are resized and converted to WebP automatically before upload.
- **Download backup** on the Overview page saves all content as one file. Do this now and then. The free Supabase plan doesn't include automatic backups.

Sections with nothing in them are hidden from the site and the menu automatically.

## Good to know

- **Free-plan pausing.** Supabase pauses free projects after about a week with no database activity. Visitors to your site count as activity, and the included GitHub Action (`.github/workflows/keep-supabase-awake.yml`) also reads one row every 3 days. It reads your URL and key from `config.js`, so it needs no setup. GitHub turns off scheduled actions in repos with no commits for 60 days. If that happens, re-enable it under the repo's **Actions** tab.
- **If Supabase is unreachable**, visitors see the last content their browser loaded, or the content in `seed.json`. The site never shows a blank page.
- **Link previews.** `index.html` has the title, description and preview image (`assets/img/og-image.jpg`) used by Facebook, LinkedIn and WhatsApp. Edit them there if your role changes, because these tags have to be in the HTML for those sites to read them.
- **Colours and fonts** are defined at the top of `assets/css/site.css`.
- **Editing the code?** Browsers cache the CSS and JavaScript files. After changing one, bump the number in every `?v=3` (for example to `?v=4`) (in the three HTML files and the `import` lines of the `.js` files) so visitors get the new version straight away.
- **Adding a new field** (for example a Behance link on projects): add the field to `assets/js/schema.js`, then add a matching column in Supabase (`alter table public.projects add column behance_url text;`). The admin form picks it up automatically. To show it on the site, add it in `assets/js/site.js`.

## Troubleshooting

| You see | Fix |
|---|---|
| "Your content couldn't be loaded" in the admin panel | Check the URL and key in `config.js`, and that `schema.sql` ran without errors. |
| "… isn't on the admin list" | The email you signed in with isn't in the `admins` table. Run the insert from step 3 with the right email. |
| Upload fails with "row-level security" | Same cause: your email isn't in `admins`. |
| Contact form says the message wasn't sent | Check that the `messages` table exists (re-running `schema.sql` is safe). |
| Changes don't show on the site | Hard-refresh the page (Ctrl+Shift+R). Check the item's switch says **Shown**. |
| The site shows old content in demo mode | Demo changes live in your browser only. Add your Supabase keys to go live. |
