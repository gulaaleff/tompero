<p align="center">
  <img src="public/icons/logo.svg" width="88" alt="Tômpero icon: a wooden spoon shaped like the letter T">
</p>

<h1 align="center">Tômpero</h1>

<p align="center">
  A recipe notebook that scales servings and builds your shopping list.<br>
  <a href="https://gulaaleff.github.io/tompero/"><strong>Open the app → gulaaleff.github.io/tompero</strong></a>
</p>

---

## What it is

Tômpero keeps in one place the recipes you have cooked, the ones you want to try, and what you need to buy to make them. Tell it how many people are eating and whether it is a regular meal or a party, and it adjusts the quantities and generates the shopping list. For an event with several dishes, the list is merged: the onion in the salsa and the onion in the farofa become a single item.

It runs in the browser and can be installed on a phone as an app, working offline for everything already saved.

The interface is in Brazilian Portuguese.

## Features

| Area | What it does |
| --- | --- |
| **Explore** | Find recipes by dish type, country or ingredient. Searches the app's own collection first and, if nothing is found, TheMealDB, translating the recipe and converting measurements on import. |
| **Notebook** | Save recipes, mark them as cooked with a rating and notes, edit everything, and add your own. |
| **Favorites** | Organize favorites into collections (Christmas, Barbecue, Quick meals…). |
| **Recipe page** | Your own photos (or a credited sample photo), plus a step-by-step cooking mode that keeps the screen awake. |
| **Servings** | Rescale a recipe for a number of adults and children, taking the type of meal into account. |
| **Events** | Plan the menu for a gathering and get one combined shopping list. |
| **Shopping list** | Grouped by store section, with checked items and an "already have it" option. |
| **Sharing** | Send a recipe or list as WhatsApp-ready text, or as a read-only link that opens without an account. |
| **Account** | Email and password account, created once and used on every device. Includes password reset by email, password change, data export and account deletion. |

## How servings are calculated

```
factor = (adults + 0.5 × children) × context factor ÷ recipe yield
```

The context factor reduces the portion when a dish shares the table with other food:

| Context | Main | Side | Starter | Dessert | Snack |
| --- | --- | --- | --- | --- | --- |
| This dish only | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 |
| With side dishes | 0.8 | 0.5 | 0.4 | 1.0 | 0.5 |
| Party with 1 to 3 other dishes | 0.6 | 0.4 | 0.3 | 0.6 | 0.5 |
| Party with 4 or more | 0.4 | 0.3 | 0.25 | 0.5 | 0.35 |

All values can be changed in the app (Profile › Serving settings). On the shopping list, counted items (eggs, cans) are rounded up, grams and milliliters are rounded to multiples of 10, and volume is never converted to weight.

**Example:** a moqueca that serves 4, cooked for 12 adults and 4 children at a party with 3 other dishes → (12 + 0.5 × 4) × 0.6 ÷ 4 = **2.1**. One kilo of fish becomes 2.1 kg.

## Where recipes come from

1. **Your notebook**
2. **Tômpero collection:** recipes written for the project, in Portuguese, with metric measurements
3. **[TheMealDB](https://www.themealdb.com/):** only when nothing is found above. The recipe is translated (via [MyMemory](https://mymemory.translated.net/)), measurements are converted, and it joins the collection for future searches.

Recipes without your own photo show a sample from [Wikimedia Commons](https://commons.wikimedia.org/), credited to its author.

## Privacy

- Passwords must have at least 8 characters with letters and numbers. They are stored hashed by Supabase Auth and never by the app.
- Creating an account requires accepting the privacy notice (in Portuguese, under Profile and at `#/privacidade`). The date and version of the acceptance are saved with the account.
- Each account can only see its own data (row-level security in the database).
- Shared links are read-only and can be turned off in your profile.
- No tracking or analytics.
- You can export a full backup and delete your account with all its data.

## Tech stack

| Part | Choice |
| --- | --- |
| UI | [Preact](https://preactjs.com/) + TypeScript, bundled with [Vite](https://vite.dev/) |
| On-device data | IndexedDB via [Dexie](https://dexie.org/), for offline use |
| Accounts, database, photos | [Supabase](https://supabase.com/) (free tier) |
| Install and offline | Service worker via [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) |
| Hosting | GitHub Actions → [GitHub Pages](https://gulaaleff.github.io/tompero/) |
| Tests | [Vitest](https://vitest.dev/), covering serving math and measurement conversion |

## Running locally

Requires Node.js 22.

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # tests
npm run build   # production build in dist/
```

By default the app uses Tômpero's Supabase project. To point it at another project, copy `.env.example` to `.env.local` and fill in the URL and publishable key. To run with local data only, set `VITE_SEM_NUVEM=1`.

## Deployment

Every push to `main` runs the tests, builds the app and publishes it to GitHub Pages (`.github/workflows/deploy.yml`).

**Setting up a new environment from scratch:**

1. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor.
2. Under *Authentication › URL Configuration*, set the site address as *Site URL* and add it to *Redirect URLs* (ending in `**`).
3. Under *Authentication › Sign In / Providers › Email*, set the minimum password length to 8 and the requirement to *Letters and digits*.
4. Under *Authentication › Emails › SMTP Settings*, connect an SMTP provider. Supabase's built-in sender only delivers to the project's team, so account confirmation and password reset need it.
5. On GitHub, under *Settings › Pages*, set the source to *GitHub Actions*.
6. If using a different Supabase project, add the `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` variables under *Settings › Secrets and variables › Actions › Variables*.

Accounts use email and password. Supabase sends two emails through the SMTP provider: the sign-up confirmation (if *Confirm email* is on) and the password reset link, which opens the app on the *Create a new password* screen.

## Project structure

```
src/
  lib/porcoes.ts      serving factor, rounding, unit conversion, merged shopping list
  lib/medidas.ts      converts TheMealDB measurements (cup, tbsp, oz…) to metric
  lib/catalogo.ts     layered search, import and sample photos
  lib/sync.ts         sync between the device and Supabase
  screens/            app screens
public/data/receitas.json   Tômpero recipe collection
supabase/schema.sql         tables, access rules and photo storage
```

## Credits

- Imported recipes: [TheMealDB](https://www.themealdb.com/), with a link to the source on each recipe.
- Sample photos: [Wikimedia Commons](https://commons.wikimedia.org/), with author and license shown on the photo.
- The name plays on how chef Érick Jacquin pronounces *tempero* (Portuguese for "seasoning"). The project is not affiliated with him or with MasterChef.
