# MyArt Museum

Make your own online museum, put your art on the walls with a plaque under every piece, and share one link. Visitors walk your hall by swiping, then tap any piece to see it up close. Built phone-first, in a flat vector style with brown and green Filipino-inspired colors. Every part of the building and the gallery can be recolored.

**Stack:** React + Vite · Supabase (Auth, Postgres, Storage) · free hosting on Vercel or Netlify

---

## 1. Create your Supabase project (about 5 minutes)

1. Go to [supabase.com](https://supabase.com), sign in, and click **New project**. Pick a region close to your visitors (for the Philippines, **Southeast Asia (Singapore)**).
2. When it's ready, open **SQL Editor → New query**, paste in all of `supabase/schema.sql`, and click **Run**. This creates:
   - the `museums` and `artworks` tables
   - security rules (Row Level Security): anyone can view public museums, and only the owner can change one
   - an `artworks` storage bucket for images, where each user can only upload into their own folder
3. Open **Project Settings → API** (or **API Keys**) and copy:
   - the **Project URL**
   - the **anon** or **publishable** key (never the `service_role` / secret key)

### Email confirmation

By default Supabase emails a confirmation link when someone signs up. Under **Authentication → URL Configuration**, set **Site URL** to your live site (for example `https://myart-museum.vercel.app`) and add `http://localhost:5173/**` to **Redirect URLs** so the link sends people back to your app.

To skip email confirmation while testing, turn off **Confirm email** under **Authentication → Sign In / Providers → Email**.

## 2. Run it locally

```bash
npm install
cp .env.example .env.local     # then paste your URL and key into .env.local
npm run dev
```

Open http://localhost:5173. Create an account, make a museum, and add your first piece.

## 3. Deploy (free)

**Vercel:** push the project to GitHub → vercel.com → **Add New Project** → import the repo. Under **Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then click **Deploy**. `vercel.json` already makes links like `/m/stephens-museum` work.

**Netlify:** same idea. Build command `npm run build`, publish directory `dist`. `public/_redirects` handles the links.

Then update **Site URL** in Supabase (step 1) to your live address.

## 4. Keep it from going to sleep

Supabase pauses free projects after about a week with no activity. `.github/workflows/keep-alive.yml` runs a tiny query every 3 days to prevent this. Once the project is on GitHub, add two repository secrets (**Settings → Secrets and variables → Actions**): `SUPABASE_URL` and `SUPABASE_ANON_KEY`. You can test it from the **Actions** tab with **Run workflow**.

---

## How it works

| Page | Route | Notes |
|---|---|---|
| Home | `/` | Intro + the 24 newest **public** museums, each shown as its own colored building |
| Sign in | `/auth` | Email + password. New sign-ups are turned off, so only existing accounts can sign in |
| My museums | `/dashboard` | Your museums (signed-in users only) + **New museum** |
| A museum | `/m/:slug` | Entrance animation → swipeable hall → focus view. The owner also gets an **Add art** spot at the end of the hall, a **⋯** menu (Customize colors, Add art, Name & visibility, Copy share link), and **Move / Edit plaque / Delete** on each piece |

**Visibility:** *Public* museums are listed on the home page, *Unlisted* museums open only for people with the link, and *Private* museums are visible only to you.

**Colors:** each museum saves its own colors in `museums.colors`. **Building** parts: roof, roof inside, roof top, name band, columns, inner wall, door, stairs, stair sides and background. **Gallery** parts: wall, floor, frames, inside the frame, and plaques. There are four starting styles (Narra, Palay, Bahay Kubo, Kapis), and you can change them in `PRESETS` in `src/lib.js`. Text on the name band and plaques switches between dark and light automatically so it stays readable.

**Add to Home Screen:** the site includes a web app manifest and icons, so on a phone it can be added to the home screen and opens without the browser bar.

**Images** are resized in the browser (longest side 2000px) and saved as WebP before upload, which keeps storage small and swiping fast. The 1 GB free storage holds roughly 2,000–4,000 pieces.

### Project layout

```
supabase/schema.sql        database, security rules, storage bucket
src/supabase.js            Supabase client (reads .env.local)
src/lib.js                 color presets & parts, slugs, image compression, helpers
src/auth.jsx               sign-in state + RequireAuth
src/pages/                 Landing, Auth, Dashboard, Museum
src/components/Hall.jsx        the walkable hallway (scroll-snap + depth tilt)
src/components/FocusView.jsx   full-screen piece with plaque, zoom, swipe
src/components/Facade.jsx      the flat museum building (every part recolorable)
src/components/GalleryPreview.jsx  small gallery drawing for the color editor
src/components/Customize.jsx   the color editor
src/components/Entrance.jsx    doors open → zoom into the hall
src/components/ArtworkForm.jsx upload / edit plaque
src/components/MuseumForm.jsx  create museum / settings / delete
```

### Things to know

- Images in the bucket are public by URL (visitors need that). File names are random, so a private museum's images can't be found by guessing, but anyone who already has an image URL can open it.
- Changing a museum's link (slug) isn't offered after creation, because it would break links that were already shared.

### Ideas for next steps

- Share previews: an Open Graph image so pasted links show the museum name and cover (needs a small serverless function, or a switch to Next.js)
- Rooms/wings: group pieces into collections, each with its own hallway
- Guestbook and likes per piece
- A **Report** button and upload moderation before going fully public
- QR code for each museum
