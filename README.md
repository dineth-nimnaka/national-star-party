# National Star Party — Event Management System

A mobile-first check-in, meal-distribution, and registration console for
large single-day events, built for venues with unreliable internet.

**Stack:** React (Vite) + Tailwind CSS + Firebase (Auth, Firestore, Cloud
Functions) + Nodemailer + `html5-qrcode`.

---

## 1. How it's organized

```
national-star-party/
├── src/                     React app (Vite, client-side)
│   ├── firebase/            Firebase init, auth helpers, Firestore data layer
│   ├── context/              AuthContext (current user + role)
│   ├── components/           Navbar, QRScanner, StatusBanner, etc.
│   ├── hooks/                 useCooldown, useSound, useStudentsRoster, ...
│   ├── pages/
│   │   ├── superadmin/        Overview (analytics), CSV Upload, Manage Admins
│   │   ├── registration/      Entrance Scanner, On-Site Registration
│   │   └── meal/               Meal Scanner
│   └── utils/csvMapping.js    Google Form column auto-detection
├── functions/                Cloud Functions (Node, deployed separately)
│   ├── index.js               onStudentCreated trigger, createAdminUser,
│   │                             resendQrEmail callables
│   ├── templates/              HTML email template
│   └── scripts/createFirstSuperAdmin.js   one-time bootstrap script
├── firestore.rules            Role-based, field-level security rules
├── firebase.json
└── public/sounds/             success-beep.wav / error-tone.wav
```

### Why the architecture is shaped this way

- **Offline-first by design.** `src/firebase/config.js` turns on Firestore's
  persistent local cache. `useStudentsRoster` keeps a live subscription to
  the whole roster running on every scanner page — this both feeds the UI
  and "warms" the offline cache, so a scanner that loses signal mid-event
  can keep validating check-ins/meals against the last-synced roster.
  Writes (`performCheckIn`, `performMealRedeem`) use plain `updateDoc` with
  `increment()`/`arrayUnion()` field transforms rather than transactions,
  because transactions need a live round-trip and won't queue offline —
  increments/array-unions do, and apply correctly once back online. See
  the comments in `src/firebase/firestore.js` for the one edge case this
  can't fully cover (two *offline* devices redeeming the same student's
  last meal at the same instant).
- **One trigger sends every email.** Both CSV bulk import and on-site
  registration just *write a student document*; `functions/index.js`'s
  `onStudentCreated` Firestore trigger is the single place that generates
  the QR code and sends the email. That means bulk-importing 500 students
  never blocks a browser tab or times out a callable — Firestore fans the
  trigger out per-document, server-side.
- **Route-level code splitting.** A Meal Admin's phone never downloads
  Recharts or PapaParse; a Super Admin at a desk doesn't download the
  camera-scanning bundle. See `src/App.jsx`.

---

## 2. Prerequisites

- Node.js 20+ and npm
- A Firebase project on the **Blaze (pay-as-you-go)** plan — Cloud
  Functions that call external services (SMTP) require Blaze. For a
  single-event roster of a few hundred/thousand students this stays
  within or barely past the free-tier quotas.
- An SMTP account for sending mail. Easiest options:
  - **Gmail + App Password** (free, fine for a few hundred emails): enable
    2-Step Verification on the sending Gmail account, then create an
    [App Password](https://myaccount.google.com/apppasswords).
  - Any transactional SMTP provider (SendGrid, Mailgun, Amazon SES,
    Resend's SMTP endpoint, etc.) — just swap the `SMTP_HOST`/`SMTP_PORT`.
  - Prefer the **Resend HTTP API** instead of SMTP? Swap the body of
    `sendQrEmail()` in `functions/index.js` for a `resend.emails.send(...)`
    call — the QR-buffer-generation and Firestore-update logic around it
    stays identical.

---

## 3. Create and configure the Firebase project

1. [console.firebase.google.com](https://console.firebase.google.com) →
   **Add project**.
2. **Build → Authentication → Get started → Sign-in method → Email/Password
   → Enable.** (Admins sign in with email/password; there's no public
   self-signup — accounts are created by a Super Admin.)
3. **Build → Firestore Database → Create database** (production mode,
   pick a region close to your venue).
4. **Build → Functions** — just needs the Blaze plan enabled; nothing else
   to click yet.
5. **Project settings (gear icon) → General → Your apps → Add app → Web**.
   Copy the config object — you'll need it in step 4 below.
6. Install the CLI and log in:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add        # pick your project, give it an alias e.g. "default"
   ```

---

## 4. Configure and run the frontend

```bash
npm install
cp .env.example .env
```

Fill in `.env` with the Web App config from step 3.5 above:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_EVENT_NAME="National Star Party 2026"
```
cd functions
```bash
npm run dev       # local dev server
npm run build     # production build -> dist/
```

You won't be able to sign in yet — no admin accounts exist. That's step 6.

---

## 5. Configure and deploy Cloud Functions

```bash
cd functions
npm install
cp .env.example .env     # fill in SMTP_HOST / SMTP_PORT / SMTP_FROM / EVENT_NAME
```

Set the two sensitive values as **secrets** (never committed, not even in
`.env`):

```bash
firebase functions:secrets:set SMTP_USER
firebase functions:secrets:set SMTP_PASS   # the Gmail App Password, or your SMTP password
```

Deploy the rules and functions:

```bash
cd ..
firebase deploy --only firestore:rules
firebase deploy --only functions
```

---

## 6. Bootstrap your first Super Admin

The in-app "Manage Admins" page requires an existing Super Admin to use
it — so the very first one is created directly with a service-account key:

1. Firebase Console → **Project settings → Service accounts → Generate new
   private key**. Save the downloaded file as
   `functions/scripts/serviceAccountKey.json` (this path is gitignored).
2. ```bash
   cd functions
   node scripts/createFirstSuperAdmin.js "Your Name" you@example.com "a-strong-password"
   ```
3. Delete or secure `serviceAccountKey.json` afterwards — it's a full
   admin credential for your Firebase project.

Sign in at `/login` with that email/password. From **Manage Admins** you
can now create Registration Admin and Meal Admin accounts (and additional
Super Admins) without touching the command line again.

---

## 7. Deploy the frontend

Any static host works (`dist/` after `npm run build`). To use Firebase
Hosting, which is already configured in `firebase.json`:

```bash
npm run build
firebase deploy --only hosting
```

---

## 8. Day-of-event checklist

- [ ] CSV exported from Google Forms (**Responses → ⋮ → Download CSV**)
      uploaded via **Super Admin → Upload Students**. Confirm the column
      mapping preview before importing.
- [ ] Check the **Overview** page's "Failed QR emails" panel and resend
      any that bounced (e.g. typo'd address) before doors open.
- [ ] Registration Admin devices signed in at the entrance, camera
      permission granted (browsers require HTTPS for camera access —
      Firebase Hosting and most hosts provide this automatically).
- [ ] Meal Admin devices signed in at the food stall.
- [ ] Walk-ins without a prior registration go through **New
      Registration** — they're checked in immediately and emailed a QR
      code, with an on-screen QR fallback shown right away in case the
      email is delayed.
- [ ] If venue wifi is unreliable, load each scanner page once *before*
      losing signal — that's what warms the offline cache (see the
      architecture note above).

---

## 9. Known limitations & things to tune for your event size

- **Roster size.** Scanner pages subscribe to the entire `students`
  collection to support full offline validation. This is comfortable for
  events up to a few thousand attendees; for much larger rosters you'd
  want to shard by check-in station or switch to a bundle-based/paginated
  prefetch instead of one collection-wide listener.
- **Offline double-redemption edge case.** Two devices that are *both*
  offline at the same moment, scanning the same student for their last
  meal, can each locally approve it — the increment reconciles safely
  (no data loss/corruption), but the student could walk away having
  gotten 4 meals across two stalls instead of 3. Keeping meal-stall
  devices on wifi/data whenever possible avoids this; it's a fundamental
  trade-off of true offline scanning, not a bug.
- **Branding assets.** The Univermail mark in `src/components/Logo.jsx`
  and `public/images/favicon.svg` is an original placeholder wordmark/logo
  built for this project — swap in real brand assets whenever you have
  them.
- **Rate limits.** Gmail's App Password sending caps out around 500
  messages/day on a normal account — fine for smaller events, but move to
  a dedicated transactional provider (SES, SendGrid, Resend) for larger
  ones.

---

## 10. Customizing

| What | Where |
|---|---|
| Colors / fonts | `tailwind.config.js` (`space`/`star`/`success`/`danger` palettes) |
| Event name shown in-app | `VITE_EVENT_NAME` in `.env` |
| Event name in emails | `EVENT_NAME` in `functions/.env` |
| Max meals per student | `MAX_MEALS` in `src/firebase/firestore.js` |
| Cooldown duration | `useCooldown()` call sites (default 3000ms) |
| Email HTML | `functions/templates/qrEmailTemplate.js` |
| Logo | `src/components/Logo.jsx` + `public/images/favicon.svg` |
