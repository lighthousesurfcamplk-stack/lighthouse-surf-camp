# Light House Surf Camp — Owner's Guide to the Admin Panel

Everything a guest sees that changes — prices, photos, packages, rooms,
treatments, reviews, your WhatsApp number, the deposit percentage, and now
every photograph and the homepage background film — lives in plain files under
`/content`. You never open them by hand. You open
**`yoursite.com/admin`**, click, type, and press Publish.

There is no database and no monthly fee. Each save is a normal commit to your
own GitHub repository, and the site redeploys automatically in about a minute.

---

## Part 1 — What you can edit

| Section in the admin | Controls | Lives in |
|---|---|---|
| **Camp Packages** | The three big cards guests see first (Weekend Taster, 7-Day, 10-Day): name, price, photo, description, what's included | `content/packages.json` |
| **Rooms, Lessons & Treatments** | Everything under "Build Your Own" — every cabana, lesson, rental and Ayurvedic treatment | `content/experiences.json` |
| **Guest Reviews** | The testimonials on the homepage and the reviews page | `content/reviews.json` |
| **Images & Video** | Every photograph on the public site, grouped by page — plus the homepage background film | `content/media-*.json` |
| **Site Settings** | WhatsApp number, email, Instagram, deposit percentage, cancellation wording, card payments, the headline numbers | `content/settings.json` |

Change a price in the admin and it updates **everywhere at once** — the booking
engine, the package cards, the totals in the cart, and any quote already sitting
in a guest's saved basket. That is deliberate: there is nowhere for a stale
price to hide.

---

## Part 2 — Getting the admin online (one-time, ~15 minutes)

You only do this once. The site is hosted on **Vercel**, and you sign in to
the admin with your **GitHub** account — the same account the website's files
already live in. Nothing to install, nothing to pay for.

> **Why GitHub, and not an email and password?** An email login needs a
> service somewhere to hold the passwords. Netlify has one built in, and this
> guide used to describe it. Vercel does not — which is exactly what the error
> *"Unable to access identity settings"* was trying to say. Signing in with
> GitHub needs no extra service at all: the repository already knows who you
> are. Two small files in `/api` do the one job Netlify's service was doing,
> which is to hold a secret the browser must never be shown.

**Step 1. Put the site on Vercel.** *(Skip if it is already there.)*

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub (free).
2. **Add New → Project**, then **Import** the `lighthouse-surf-camp`
   repository.
3. Framework Preset: **Other**. Leave the **Build Command** empty and the
   **Output Directory** as the repository root — this is a plain HTML site,
   there is nothing to build.
4. Click **Deploy**. In under a minute you get an address like
   `lighthouse-surf-camp.vercel.app`.

**Step 2. Create the GitHub login.**

1. Go to **GitHub → your avatar → Settings → Developer settings →
   OAuth Apps → New OAuth App**.
2. Fill it in:

   | Field | Value |
   |---|---|
   | Application name | `Light House Surf Camp admin` |
   | Homepage URL | `https://yoursite.com` |
   | Authorization callback URL | `https://yoursite.com/api/callback` |

   Use your real address — the custom domain if you have one, otherwise the
   `…vercel.app` one. The callback URL has to match **exactly**: `https://`,
   the same spelling, and no trailing slash.
3. Press **Register application**, then **Generate a new client secret**.
   Leave that page open — GitHub will not show you the secret again once you
   navigate away.

**Step 3. Give the two values to Vercel.**

In your Vercel project: **Settings → Environment Variables**. Add these for
**all** environments:

| Name | Value |
|---|---|
| `GITHUB_OAUTH_ID` | the **Client ID** from Step 2 |
| `GITHUB_OAUTH_SECRET` | the **Client secret** from Step 2 |
| `SITE_URL` | your site's address, e.g. `https://lighthousesurfcamp.com` |

The client secret belongs here and nowhere else. Never paste it into the
admin, into `config.yml`, or into any file in the repository: everything in
the repository is public the moment it deploys. `SITE_URL` is not part of the
login — it is the address the payment pages send guests back to — but set it
now while you are in the right screen.

*Optional, and worth doing:*

| Name | Value |
|---|---|
| `ALLOWED_GITHUB_LOGINS` | your GitHub username, e.g. `lighthousesurfcamplk-stack` |

Without this, any GitHub user who approves the app gets as far as the admin
screen. They cannot change anything — GitHub refuses writes from anyone
without access to your repository — but there is no reason to let them look.
With it, only the usernames you list get in. Separate several with commas.

**Step 4. Redeploy, then log in.**

Environment variables only reach the site on its *next* deploy, so nothing
above takes effect until you trigger one: **Deployments → the top one →
`⋯` → Redeploy**. Then open `https://yoursite.com/admin/`, click
**Login with GitHub**, approve once, and you are in.

**Step 5. Connect your own domain** (when you're ready).

In Vercel: **Settings → Domains → Add** → `lighthousesurfcamp.com`, then
follow the DNS instructions it gives you. HTTPS is issued automatically and
free.

> **If you ever change the domain**, go back to the OAuth app from Step 2 and
> update its callback URL to `https://<new-domain>/api/callback`, and update
> `SITE_URL`. Those are the only two places your address is written down —
> the admin panel works out where it is running by itself. A login popup
> complaining that the redirect URI does not match is this, and only this.

---

## Part 3 — Day-to-day use

**To log in:** go to `yoursite.com/admin`, click **Login with GitHub**, and
approve if GitHub asks. It will not ask again on that browser.

**To change a price:**
Camp Packages → click the package → change **Price** → **Publish**.
Numbers only. Do not type a `$`; the site adds the currency for you.

**To swap a photo:**
Click the package or room → click the image → **Choose an image** → upload.
Landscape photos at least 1400px wide look best. Fill in **Photo description**
— screen readers read it aloud and Google uses it to understand the picture.

**To swap a picture anywhere else on the site:**
**Images & Video** → pick the page → click the picture → **Choose an image** →
upload → **Publish**. The eight page areas are:

| Entry | Covers |
|---|---|
| Home Page | Hero slideshow and background film, the story photo, the three room teasers, dining, wellness, the four-photo band, the place photo, the closing banner |
| Stay Page | Hero, all seven room photographs, the four-photo band, the closing banner |
| Surf Pages | Lessons hero and feature, all nine surf-spot photos, the rentals hero and four boards, both closing banners |
| Wellness Page | Hero, the three treatment photos, the closing banner |
| Things To Do Page | Hero, the feature photo, all twelve tiles, the closing photo and banner |
| About Page | Hero, both story photos, the closing banner |
| Gallery Page | Hero, the whole photo wall, the six Instagram tiles |
| Packages, Booking & Reviews | The hero of each of those three pages, plus the packages feature and both closing banners |

**Leave a field empty and that spot keeps the picture the site shipped with.**
Nothing breaks, nothing goes blank — an empty field simply means "no change".
That is also how you undo a swap you regret: clear the field and publish.

**To put a moving background behind the homepage headline:**
Images & Video → **Home Page** → **Background film**. There are three fields
and all of them are optional:

- **Desktop film (landscape)** — MP4 (H.264), about 1920×1080, 8–15 seconds,
  **no sound**, under 5 MB.
- **Mobile film (portrait)** — MP4 (H.264), about 1080×1920, same length,
  **no sound**, under 3 MB. Phones are held upright: a landscape film shown on
  one gets cropped to its middle strip, which is why the portrait cut is worth
  filming separately.
- **Still frame while the film loads** — one photograph shown for the moment
  before the first frame arrives. Optional; without it the film fades in over
  the slideshow.

Upload **only one** film and it is used on every screen. Upload **neither** and
the homepage keeps the three-photo slideshow exactly as it is today — the film
is an addition, never a replacement. If a guest's phone refuses to autoplay it
(Low Power Mode does this, and so do some data-saver settings), or if they have
asked their phone to reduce motion, they see the photographs instead. Nobody
ever sees a black rectangle.

Keep the films **silent** — a page that makes noise by itself is the fastest way
to lose a visitor — and keep them **short and calm**. This plays behind your
headline; it is a backdrop, not a showreel.

**To add a new room or treatment:**
Rooms, Lessons & Treatments → **Add Item** → fill in the fields.
The **Internal ID** must be unique, lowercase, with dashes — for example
`stay-garden-cabana`. Pick the right **Tab** so it files itself under Stay,
Surf or Wellness.

**To retire something without deleting it:**
Untick **Show on the website**. It disappears from the site but the record —
and its ID — stays intact, so you can bring it back next season in one click.

**To reorder anything:** drag the handle on the left of each row. The order in
the admin is the order guests see.

**To change your WhatsApp number:**
Site Settings → Contact → **WhatsApp number**. Digits only, country code
first, no `+` and no spaces: `94771066677`. Every WhatsApp button *and* every
booking enquiry on the site picks this one up — so this is the phone that has
to be watched.

Below it sits **Second WhatsApp number** (`94771606203`) — the camp's other
line. It is recorded here so both numbers live in one place, and it is printed
in the site footer next to the first. No booking button routes to it, and the
footer text itself lives in the page templates, so tell your developer if this
number ever changes.

Each number has a matching **as displayed** field — the spaced version guests
read, e.g. `+94 77 106 6677`.

**To change the deposit:**
Site Settings → Booking rules → **Deposit taken online**. It is a decimal:
`0.25` = 25% now, balance on arrival. `0.5` = half now. `1` = pay in full.

### Three rules worth keeping

1. **Never change an Internal ID once it is live.** Guests' saved baskets and
   the whole booking engine look items up by ID. Renaming one empties their
   basket. Change the *Name* freely — that is just the label.
2. **Only publish numbers and reviews you can evidence.** The star rating and
   review count are published as structured data that Google may show in
   search results. Inventing them breaks Google's policy and consumer
   protection law in most of your guests' home countries.
3. **Never paste your PayHere Merchant *Secret* into the admin.** The Merchant
   *ID* is fine and is meant to be public. The secret belongs only in the
   server environment variable — see Part 5.

---

## Part 4 — Editing on your own laptop, without publishing

Useful for trying something out before guests see it.

```bash
npx decap-server
```

Leave that running, start the site in another terminal:

```bash
python -m http.server 5599
```

Then open `http://localhost:5599/admin/`. No login is asked for, and every
save writes straight into your local files. Nothing goes live until you commit
and push. This works because `local_backend: true` is set in `config.yml`.

---

## Part 5 — Turning on card payments (optional)

Bookings work today without this: guests confirm over WhatsApp and pay the
deposit however you agree. Card payments are an upgrade, not a dependency.

**Almost none of this is done in the admin.** That is the point. Card details
and the keys that move money are the one part of the site the browser is not
trusted with, so they live in Vercel's settings instead — where a published
file cannot leak them.

1. Get a **PayHere** merchant account approved. From **Settings → Domains &
   Credentials**, copy the **Merchant ID** and the **Merchant Secret**, and
   add your domain there — PayHere rejects a checkout from a domain it does
   not know.

2. In Vercel: **Settings → Environment Variables** — the same screen as
   Part 2, Step 3. Add

   - `PAYHERE_MERCHANT_ID`
   - `PAYHERE_MERCHANT_SECRET`
   - `PAYHERE_SANDBOX` = `true`

   and make sure `SITE_URL` is set, which is how the payment pages know
   where to send a guest back to. Then redeploy: variables only reach the
   site on its next deploy.

   The **secret** is the one that matters. It signs every amount, and it must
   never appear in this repository, in `settings.json`, in the admin, or
   anywhere the browser can read it. If you ever paste it somewhere public,
   treat it as burned: regenerate it in the PayHere dashboard the same day.

3. *(Recommended)* Create the bookings table so payments are recorded and
   guests get a confirmation. In **Supabase → SQL Editor → New query**,
   paste the contents of `supabase/schema.sql` and press Run. Then add
   `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to the same Vercel
   settings. The service-role key is as sensitive as the merchant secret:
   server only, never in the admin.

   Skipping this does not break payments. You simply lose the stored booking,
   the guest's confirmation email, and the confirmed receipt on the
   thank-you page — the camp is still alerted, and PayHere still has the
   record.

4. In the admin: **Site Settings → Card payments → Accept card payments
   ON**. That single switch is the only payment setting here, and the only
   one the browser is trusted with. (The **Checkout endpoint** beside it
   should stay exactly as it is.)

5. Test end to end with PayHere's published **sandbox test cards**. Walk the
   whole path: build a booking, pay the deposit, and check that the
   thank-you page confirms it and that the booking appears in Supabase.

6. Only once a sandbox payment has completed cleanly: swap the live Merchant
   ID and Secret into Vercel, set `PAYHERE_SANDBOX` to `false`, and redeploy.

### What protects you

- **Prices are never taken from the browser.** When a guest pays, the page
  sends only *which* items and *how many*; the server works out the price
  from the same `content/packages.json` you edit here. Nobody can edit a
  price on their own screen and pay less — and the deposit a guest is shown
  can never differ from the one they are charged.
- **Arriving at the thank-you page is not proof of payment.** Anyone can open
  that address. The booking is marked paid only when PayHere's own servers
  confirm it to ours with a signature; the page then asks what actually
  happened and says only that. A guest who cancels is told the truth, not
  congratulated.

If anything fails mid-payment, the booking form automatically falls back to
WhatsApp rather than leaving the guest stranded.

---

## Part 6 — Firebase, the alternative

You asked about Firebase as an option, so here is an honest comparison rather
than a second set-up guide.

|  | **Decap CMS** (what is installed) | **Firebase** |
|---|---|---|
| Cost | Free, permanently | Free tier, then usage-based |
| Where content lives | Your own GitHub repo | Google's servers |
| Version history | Every edit is a commit you can roll back | Needs to be built |
| Offline / hosting failure | Site is static files — it keeps serving | Depends on Firebase being reachable |
| Speed for the guest | Content ships with the page, zero extra requests | An extra network round-trip per visit |
| Live inventory (real-time availability) | Not possible | Its natural strength |
| Set-up | The 15 minutes above | Project, SDK, security rules, auth, custom admin UI |

For a camp of this size, Decap is the better fit: it is free forever, it cannot
lose your data, and the site keeps working even if the CMS vendor disappears.

**The switch is deliberately cheap if you ever need it.** Every page reads its
content through one file — `assets/js/content.js` — and only from the four
`/content/*.json` documents. Moving to Firebase means rewriting the `getJSON`
function in that single file to read from Firestore. Nothing else on the site
knows or cares where the data came from. The moment to do it is when you want
**live room availability** — real-time inventory is the one thing a git-based
CMS genuinely cannot do.

---

## Part 7 — Guest messages without WhatsApp (optional)

Every way of reaching the camp used to end at WhatsApp, which means handing
over a mobile number before you have even asked the price of a bed. A lot of
guests flying in from Europe, Israel and Japan will not do that for a first
enquiry — they close the tab instead.

So the booking page now also has a **"Prefer email? Send us a direct
message"** form, under the WhatsApp button. A guest fills in a name, an
email and a message — dates, room and phone number are all optional — and
you get told straight away.

**You get told twice, on purpose.** Each message is sent to your email *and*
to Telegram at the same moment. If one of them is switched off, or is having
a bad day, the other still arrives. Setting up either one is enough.

### The quickest version: Telegram only (about 3 minutes)

Telegram is instant, free, and arrives on your phone like any other message.

1. In Telegram, message **@BotFather** and send `/newbot`. Answer the two
   questions. It hands back a long token like `12345678:AAE...` — that is
   `TELEGRAM_BOT_TOKEN`.

2. Message **@userinfobot** and it replies with your numeric **Id** — that is
   `TELEGRAM_CHAT_ID`. (For a staff group instead: add your new bot to the
   group, then add @userinfobot too, and use the group's id. Group ids start
   with a minus sign — keep it.)

3. In Vercel: **Settings → Environment Variables** — the same screen as
   Part 2, Step 3. Add both, then **redeploy**. Variables only reach the
   site on its next deploy.

4. Send yourself a test message through the form on the booking page. It
   should land in Telegram before you have put the phone down.

**Say hello to your own bot once.** Telegram will not let a bot open a
conversation with you, so if you never message it, nothing can be delivered.
Open the bot and tap Start.

### The email version (about 5 minutes)

Worth doing as well as Telegram, because an email is a thread you can reply
to, search next season, and forward to whoever handles bookings.

1. Create a free account at **resend.com** and make an **API key**. That is
   `RESEND_API_KEY` — the same one the booking confirmations use, so if you
   already set that up in Part 5 you are done with this step.

2. Add to Vercel, then redeploy:

   - `RESEND_API_KEY`
   - `INQUIRY_TO_EMAIL` — where enquiries land. Leave it out and they go to
     `lighthousesurfcamp.lk@gmail.com`.
   - `INQUIRY_FROM_EMAIL` — **leave this one empty for now.** See below.

3. **Do not set a custom from-address until the domain is verified.** Unset,
   the mail is sent from Resend's own `onboarding@resend.dev`, which works
   immediately with no DNS at all. The moment you put
   `bookings@lighthousesurfcamp.com` in there without having verified that
   domain in Resend, Resend rejects every message and the email channel goes
   silent. Verify the domain in Resend first (**Domains → Add**, then the DNS
   records it gives you), *then* fill this in.

**Hitting Reply answers the guest.** The enquiry arrives with the guest's own
address set as the reply-to, so you never have to copy an address out of the
message body. Reply in Gmail and it goes to them.

### What protects you

- **Nothing secret is in the website.** The bot token, the chat id and the
  Resend key live only in Vercel's settings. They are never in a published
  file, so no visitor can read them and no commit can leak them.
- **The form does not take spam quietly.** There is an invisible field no
  real guest can see; anything that fills it in is thrown away. Messages
  submitted faster than a human could type are discarded too, every field
  has a length limit, and the request has to come from your own site.
  A caught spammer is simply told "sent" and never learns why nothing
  happened — telling them is telling them how to get around it.
- **A guest is never told a lie.** If neither channel is configured, or both
  genuinely fail, the form says so and points at WhatsApp. It will not show
  a tick over a message that reached nobody.

**It works in all nine languages.** Every label, hint and error on the form
is translated the same way as the rest of the site, so a German visitor on
`/de/book.html` reads the whole thing in German. The message that reaches you
also names which language's page they were on, so you know what to answer in.

---
## Troubleshooting

**"I published but the site hasn't changed."**
Give it a minute — Vercel redeploys after each save. Check
**Deployments** in Vercel for a failed build. Then hard-refresh
(`Ctrl+Shift+R`, or `Cmd+Shift+R` on a Mac).

**"Failed to load config.yml"**
YAML is whitespace-sensitive. If you edited `admin/config.yml` by hand, check
you used spaces and not tabs, and that indentation lines up.

**"Unable to access identity settings."**
This site no longer uses Netlify Identity — see Part 2. If you still see
this, your browser is holding an old copy of `admin/config.yml`:
hard-refresh (`Ctrl+Shift+R`, or `Cmd+Shift+R` on a Mac).

**"Cannot sign in yet — set GITHUB_OAUTH_ID and GITHUB_OAUTH_SECRET."**
Exactly what it says: Part 2, Step 3, and then redeploy. Variables you have
saved but not yet deployed do not count.

**"The redirect_uri is not associated with this application."**
GitHub is comparing the address you are on against the callback URL in the
OAuth app, character for character. Open the OAuth app from Part 2, Step 2
and set the callback to `https://<the address in your browser>/api/callback`.
A missing `s` in `https`, a trailing slash, or `www.` are the usual causes.

**"That GitHub account is not allowed to edit this site."**
Your username is not in `ALLOWED_GITHUB_LOGINS`. Correct it in Vercel —
lower case, commas between several — and redeploy.

**The login popup opens and nothing happens.**
Allow pop-ups for your site, and allow cookies: the sign-in uses a one-time
cookie to check that the reply came back from the request you started.

**"We couldn't send that" on the direct message form.**
Neither channel is configured yet, or both failed. Check Part 7: the
Telegram variables and/or `RESEND_API_KEY` are in Vercel *and* the site has
been redeployed since. If you have set `INQUIRY_FROM_EMAIL` to an address on
a domain you have not verified in Resend, empty it — that alone stops the
mail. And if Telegram is the only channel, make sure you have tapped Start
on your own bot.

**"I deleted something by accident."**
Nothing is ever really lost. Open your repository on GitHub → **History** on
the relevant file in `/content` → open the version from before the mistake →
copy the value back. Every save is a commit with a timestamp.
