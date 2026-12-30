# Shop Shopping List

A shared shopping list for the shop. Anyone on the team adds what has run out from their phone, everyone sees it straight away, and the owner ticks items off while shopping.

It is not a stock or inventory system.

The app has two sections: **Shopping List** and **Temperature Records**.

### Shopping List

- Add an item by typing it and tapping **Add** (or pressing Enter)
- Every item has a category (Grocery unless changed), and the list can be filtered by category
- Live updates on every phone
- The same item can't be on the pending list twice, ignoring capitals and extra spaces
- Staff and the owner can edit or delete an item that hasn't been bought yet
- The owner marks items as bought, and can undo it
- Purchase history shows who added each item and when it was bought
- Installs on the home screen, and shows the last loaded list when there is no signal

### Temperature Records

- Morning and evening temperatures in °C for the Freezer, Dairy, Soft Drinks and Cakes
- Today's checks show as Pending or Completed, with the time and the person's name
- Mistakes are fixed with a correction and a reason; the original reading is always kept
- Past records can be viewed by date
- The owner sets limits for each section, and readings outside them are highlighted

## Technology

React, TypeScript, Vite and Tailwind CSS, with Supabase (PostgreSQL, Auth, Realtime), hosted on Vercel. There is no separate server.

| Path | Purpose |
| --- | --- |
| `src/App.tsx` | Decides between sign-in and the list |
| `src/components/` | Screens and UI pieces |
| `src/lib/useShoppingList.ts` | Loads, saves and live-updates the list |
| `src/lib/temperature.ts` | Monitored sections, time zone and temperature formatting |
| `src/lib/useTemperatures.ts` | Loads, saves and live-updates temperature records |
| `src/lib/categories.ts` | Category names and badge colours |
| `supabase/migrations/` | Database table, rules and permissions |
| `supabase/assign_roles.sql` | Gives the two logins their roles |
| `public/` | PWA manifest, icons and service worker |

## How access works

There are two shared logins, each with its own passcode. Each person enters their name and a passcode once per phone.

| Login | View list and history | Add items | Edit / delete pending items | Mark bought / undo |
| --- | --- | --- | --- | --- |
| Staff | Yes | Yes | Yes | No |
| Owner | Yes | Yes | Yes | Yes |

| Login | View temperature records | Add readings | Correct readings | Set limits |
| --- | --- | --- | --- | --- |
| Staff | Yes | Yes | Today's only | No |
| Owner | Yes | Yes | Any day | Yes |

Give the owner passcode to anyone who is allowed to mark items as bought.

The database enforces these rules, so they can't be bypassed from the browser. "Added by" is the name the person typed at sign-in, so treat it as a label and not as proof of identity.

## Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. **Create the table.** Open **SQL Editor** and run each file in `supabase/migrations/` once, in this order:
   1. `20261229000000_shopping_items.sql` creates the table and its rules
   2. `20261230000000_edit_items.sql` allows editing item names
   3. `20261230000100_delete_items.sql` allows deleting pending items
   4. `20261230000200_categories.sql` adds categories, and puts existing items in Grocery
   5. `20261230000300_crisps_category.sql` adds the Crisps category
   6. `20261230000400_temperature_records.sql` adds temperature readings and limits
3. **Create the two logins.** In **Authentication > Users**, choose **Add user > Create new user**, and turn on **Auto Confirm User**:
   - `staff@shop.example` with the staff passcode
   - `owner@shop.example` with a different owner passcode

   These addresses are only login names and never receive email. The website is public, so use passcodes of at least 12 characters, such as three random words. Avoid a short PIN.
4. **Give them their roles.** Run `supabase/assign_roles.sql` in the SQL Editor. The result should show `staff` and `owner` next to the two emails.
5. **Turn off public sign-ups** in the **Authentication** sign-in settings. Accounts without a role can't see or change the list anyway, but there is no reason to allow them.

### Migrations with the Supabase CLI (optional)

Instead of step 2:

```bash
npx supabase init
npx supabase link --project-ref your-project-ref
npx supabase db push
```

When updating a live site, run new migrations **before** deploying the new version of the app.

Put later database changes in a new file in `supabase/migrations/`. Don't edit one that has already been run.

### Realtime

The migrations turn this on by adding `shopping_items`, `temperature_readings` and `temperature_limits` to the `supabase_realtime` publication. To check, look for the tables under **Database > Publications > supabase_realtime**. Item details in live updates follow the same access rules as the list. Delete notices contain only the item's random ID.

### Changing the categories

The names are listed in both `src/lib/categories.ts` and the `category_is_known` rule in the database. To change them, edit the first and add a migration that replaces the second.

### Temperature limits

Limits start empty, and nothing is flagged until they are set. Sign in as the owner, open **Temperature Records > Set temperature limits**, and enter the lowest and highest temperature for each section. Use the limits in your own food safety plan.

Each reading keeps the limits that applied when it was taken, so changing them later doesn't alter past records.

### How temperature records are kept

- `temperature_readings` only ever gains rows. The database refuses to change or delete one, even from the Supabase dashboard.
- A correction is a new row whose `corrects_id` points to the reading it replaces.
- The database sets the date and time, using UK time. A missed check can't be filled in later and shows as "Not recorded".
- If the shop is in another time zone, change it in `src/lib/temperature.ts` and in the `shop_today()` database function.

## Run it locally

Needs Node.js 22.12 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Check types and build into `dist/` |
| `npm run preview` | Serve the build, including the offline support |

### Environment variables

| Variable | Required | Value |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Publishable key, or the legacy `anon` key |
| `VITE_STAFF_EMAIL` | No | Defaults to `staff@shop.example` |
| `VITE_OWNER_EMAIL` | No | Defaults to `owner@shop.example` |

Everything starting with `VITE_` is visible to anyone who opens the website. **Never put the Supabase secret or `service_role` key here.**

## Deploy to Vercel

1. Push this folder to a Git repository and import it in Vercel. It detects Vite, so keep the default build settings.
2. Add the environment variables above under **Settings > Environment Variables**.
3. Deploy, then share the link with the team.

Environment variables are built into the site, so redeploy after changing one.

### Add it to a phone's home screen

- **iPhone:** open the link in Safari, tap **Share > Add to Home Screen**. Sign in from the new icon.
- **Android:** open the link in Chrome, then menu **> Add to Home screen** or **Install app**.

## Looking after it

**When someone leaves,** set a new passcode for the shared login, then sign out the phones using the old one by running this in the SQL Editor:

```sql
delete from auth.sessions
where user_id = (select id from auth.users where email = 'staff@shop.example');
```

Phones that are already signed in can keep working for up to an hour. Everyone else on that login needs to enter the new passcode.

**To set a new passcode,** run:

```sql
update auth.users
set encrypted_password = extensions.crypt('new passcode here', extensions.gen_salt('bf'))
where email = 'staff@shop.example';
```

**Removing an item:** tap **Edit**, then **Delete**. This is permanent. Bought items stay in the history; to remove one, the owner can tap **Undo** and then delete it.

**Free Supabase projects** can be paused after a period without use. If the list stops loading after a quiet spell, check the Supabase dashboard.
