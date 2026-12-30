# Light House Surf Camp — Owner's Guide to the Admin Panel

Everything a guest sees is edited at **`yoursite.com/admin`**: every word,
photo, price, menu link and translation. You change it, look at the preview
beside it, and press **Publish**.

There is no database and no monthly fee. Each publish is one commit to your own
GitHub repository, and Vercel rebuilds the site in all nine languages in a
minute or two.

---

## Part 1 — What you can edit

| Screen | What it controls |
|---|---|
| **Overview** | What is waiting to be published, shortcuts, recent changes |
| **Bookings** | Requests from the booking page: reference, status, guest, trip and total. Needs Supabase, see Part 5 |
| **Pages** (Home, Stay, Surf, …) | Every section of that page: words, photos, buttons, order, hidden or shown. Also its Google title and sharing photo |
| **Rooms & prices** | Rooms, lessons, rentals and treatments, with their prices |
| **Packages** | The surf camp packages |
| **Reviews** | Guest reviews |
| **Photos** | Every photo in one place; upload, search, see where each is used |
| **Menu & footer** | Top menu, footer, the buttons at the bottom of a phone screen |
| **Forms & messages** | Labels on the booking, message and review forms |
| **Translations** | How complete each language is, and what needs another look |
| **Settings** | Camp name, logo, moving logo, contact details, deposit, WhatsApp messages, card payments, rating |

A price lives in one place. Change it there and the page, the booking form and
the deposit all follow. The full list of sections and photo slots is in
`docs/CONTENT-INVENTORY.md`.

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
3. Framework Preset: **Other**. Leave **Build Command** and **Output
   Directory** alone: `vercel.json` already sets both.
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
admin or into any file in the repository: everything in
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
**Sign in**, approve once, and you are in.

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

**Drafts save themselves.** Everything you change is kept as a draft in the
browser you are using, even if you close it. Guests see nothing until you press
**Publish**. You only need to sign in to publish; closing the tab signs you out.
A draft stays on that one device, so publish before you move to another.

**To change words:** open the page, open the section (or click it in the
preview), and type. The dot on the top bar shows there is something to publish.

**To change a price:** Rooms & prices, or Packages → open the item → **Price**.
Numbers only. **Show this instead of the price** changes what the page says,
such as "On request"; the booking form still charges the number.

**To replace a photo:** click the photo wherever it is used, then pick one from
the library or drop a new file in. Large photos are made smaller for you.
JPG and PNG work; iPhone HEIC files need saving as JPG first. Write a short
description too: screen readers and Google both use it.

**To stop a photo cutting off a head:** open the photo and look for **Framing**.
Click the part that must stay in view, or drag the marker. The nine dots jump to
the corners, edges and centre; the sliders are for small moves. The two small
pictures show the result on a computer and on a phone, and the dotted line on a
banner is the bottom of the menu.

- **Use separate framing on phones** gives phones their own point and zoom.
- **Fill the frame** crops the photo to fit. **Show it all** never crops, and
  leaves plain bands at the sides instead.
- **Zoom** moves in closer. Use it when the marker alone cannot bring somebody
  low enough to clear the menu.
- **Reset to default** goes back to the centre.

Framing belongs to the place, not the photo: the same picture can be framed
differently on two pages. In **Photos**, open a picture to choose which place
you are framing, or press **Use this framing everywhere**.

**To add, move, hide or delete:** use the buttons at the right of each row. The
eye hides something but keeps it, which is the better choice for a season. New
rooms and packages start hidden so you can finish them first.

**The background film on the home page:** Home → Top banner. The phone film is
an upright MP4 without sound; keep it short and well under 20 MB. The computer
film is separate and needs a wide one. Leave it empty to keep the photos.

**To change the deposit:** Settings → Booking → **Deposit**, as a percentage.
Every mention of the deposit on the site follows.

**To use your own logo picture:** Settings → Brand → **Logo image**. Upload a
transparent SVG or PNG. It replaces the lighthouse logo in the header and
footer, which are both dark, so use the light version of your logo. Remove it
to get the moving one back. Ready-made copies of the small logo are in the photo
library: `logo-light.svg` for dark backgrounds, `logo-dark.svg` for sand or paper.

**To show your logo large in the home banner:** Settings → **Moving logo** →
*Show a large moving logo in the home banner*. It is the same moving logo the
footer has. It is off to begin with, so your photos stay clear. To hold every
logo still, switch off *Let the logo move*.

**To add your own 3D or video logo:** Settings → **Moving logo**. Switch on *Show a
large moving logo in the home banner*, then add one of these:

| You have | Put it in | Good to know |
|---|---|---|
| A see-through `.webm` | 3D logo file | Not see-through on iPhone or Safari: add the second file below too |
| `.mov` or `.mp4` exported as "HEVC with alpha" | The same for iPhone and Safari | Without it, those visitors see the painted logo |
| An ordinary `.mp4` | 3D logo file | Shown in a circle, because it has a background |
| A Spline scene | Spline link | Starts with `https://my.spline.design/`. Computers and tablets only. Hide the scene's background in Spline first |

Make it square, silent, a loop of 4 to 8 seconds, about 600 × 600 pixels and
under 2 MB. It loads after the page has finished, so it never slows the first
view. Visitors who ask for less motion or save data see the painted logo. The admin
preview shows that too; look at the live site to see the file play.

**To change your WhatsApp number:** Settings → Contact. Digits only with the
country code, no `+`: `94771066677`. The field beside it is how guests see it.

### Translations

The site is not translated by machine. When you change an English sentence, the
other languages keep their previous translation and the sentence is marked
**English changed since this was written**. Pick a language at the top right of any page, or open
**Translations**, to update it. A sentence with no translation shows in English.

### If two people edit

Changes to different things are combined. If somebody else changed the same
words while you were working, Publish stops and tells you where, and you choose
whether yours should win.

### Three rules worth keeping

1. **Hide rather than delete.** A guest may have a hidden room in a saved
   basket or an old message. Hiding it can be undone in one click.
2. **Only publish numbers and reviews you can evidence.** The star rating and
   review count are published as structured data that Google may show in
   search results. Inventing them breaks Google's policy and consumer
   protection law in most of your guests' home countries.
3. **Never paste your PayHere Merchant *Secret* into the admin.** The Merchant
   *ID* is fine and is meant to be public. The secret belongs only in the
   server environment variable — see Part 5.

---

## Part 4 — Working on the files directly (for developers)

The pages in the root and in `de/`, `fr/` and so on are **generated**. Edit
`content/` and `i18n/`, never the HTML, then run:

```bash
node tools/i18n-build.js
```

Any static server on the project folder will do for a look, for example
`python -m http.server 5599`. `/admin` opens there too, with drafts and
preview, but signing in only works on the real domain.

---

## Part 5 — Turning on card payments (optional)

Bookings work today without this: guests confirm over WhatsApp and pay the
deposit however you agree. Card payments are an upgrade, not a dependency.

### How a WhatsApp booking works

The guest taps **Request Booking on WhatsApp**. WhatsApp opens with the whole
trip already typed, under a reference such as `LHSC-MB3K9Q2A-0F3A91C2D4`. At the
same moment the website files the request as `PENDING_WHATSAPP` and alerts you
by email and Telegram, whichever is set up. Prices are the ones typed in
**Rooms & prices** and **Packages**, with no tax or service charge added.

Find the same reference in **Bookings**, reply to the guest, then press
**Mark confirmed** or **Cancel booking**. Nothing is ever marked as paid here.

**To keep that list, Supabase must be connected.** Follow step 3 below; it does
not need PayHere. Until then requests still reach you on WhatsApp, but the
Bookings screen has nothing to show. If you ran `supabase/schema.sql` before
WhatsApp bookings existed, run it once more.

### Setting up card payments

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

   Redeploy, then have your developer run
   `node scripts/verify-booking-flow.mjs --write`. It files one test booking
   named TEST-VERIFY, checks it and removes it. The camp gets one alert for
   it; no guest is contacted.

   Skipping this does not break payments. You simply lose the stored booking,
   the guest's confirmation email, and the confirmed receipt on the
   thank-you page — the camp is still alerted, and PayHere still has the
   record.

4. In the admin: **Settings → Card payments → Take deposits by card**. That single switch is the only payment setting here, and the only
   one the browser is trusted with.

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

## Part 6 — What this admin cannot do

It does not know which rooms are free on which dates. That needs a database and
a booking calendar, which is a separate project.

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

**A preview link will not let me sign in.**
GitHub only accepts the one address in the OAuth app. On a preview link you can
edit and look, but publishing works from the real domain.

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
Not published yet? Publish → **Discard all**. Already published? Nothing is lost. Open your repository on GitHub → **History** on
the relevant file in `/content` → open the version from before the mistake →
copy the value back. Every save is a commit with a timestamp.
