# Simple Deployment Guide — Vercel + Neon

**Chosen path:** Vercel for the app, Neon for the PostgreSQL database.  
**Address:** a free link like `https://careeros-yourname.vercel.app`. No domain purchase needed.  
**Status:** written for you to follow in a browser. Nothing has been deployed yet.

## Why this path

I first looked for one service that does everything. The simplest free one deletes its free database after 30 days, which is bad for a real app. This two-service setup is still free and does not delete your data.

Plain-English roles:

| Service | What it does |
|---|---|
| GitHub | Keeps your code online so Vercel can read it |
| Neon | Keeps your app's data (users, applications, resumes, notes) |
| Vercel | Runs the app and gives you the public link |

Important free-plan notes:

- Vercel's free Hobby plan is for personal / non-commercial use. If you later charge users, upgrade to Vercel Pro.
- Neon's free database "sleeps" after 5 minutes of no activity. It wakes up by itself on the next visit. Your data stays saved.
- Leave email and external AI provider settings empty. CareerOS then makes no external provider calls and sends no emails.

Do **not** send me passwords, connection strings, or secrets. At the end, you only need to tell me the final link.

---

## Step 1 — Put the code on GitHub

1. Go to <https://github.com> and sign in.
2. Click **New repository**.
3. Name it `careeros`.
4. Choose **Private** (recommended) or Public.
5. Do **not** tick “Add a README file”, “Add .gitignore”, or “Add a license”.
6. Click **Create repository**.
7. The app has about 540 files. GitHub's website accepts only 100 files per upload, so upload in the batches below.

First, create two empty marker files so the folder paths exist:

1. Click **Add file** → **Create new file**.
2. In the name box type `src/app/api/.gitkeep`. Leave the file empty. Click **Commit changes**.
3. Click **Add file** → **Create new file** again.
4. Type `src/features/.gitkeep`. Commit it.

These two tiny files only create folders. You can delete them after all uploads; they do not affect the app.

Then upload in this order. For each row:

- Click **Add file** → **Upload files**.
- In GitHub, open the folder shown in the **Go to this folder first** column.
- On your computer, open the matching `careeros` folder and drag the items in the **Drag these items** column.
- Click **Commit changes** with a message like `Upload batch 1`.

| Batch | Go to this folder first | Drag these items | Files |
|---:|---|---|---:|
| 1 | repository root | `.env.example`, `.gitignore`, `next-env.d.ts`, `next.config.ts`, `package-lock.json`, `package.json`, `postcss.config.mjs`, `README.md`, `tailwind.config.ts`, `tsconfig.json` | 10 |
| 2 | repository root | folder `docs` | 21 |
| 3 | repository root | folder `prisma` | 5 |
| 4 | repository root | folder `public` | 1 |
| 5 | `src` | folders `components`, `lib`, `server`, `types` | 79 |
| 6 | `src/features` | folders `admin`, `analytics`, `applications`, `auth`, `calendar`, `cover-letter`, `dashboard` | 79 |
| 7 | `src/features` | folders `dsa`, `imports`, `interview`, `navigation`, `notes`, `notifications`, `profile` | 83 |
| 8 | `src/features` | folders `resume`, `resume-analysis`, `roadmap`, `search` | 52 |
| 9 | `src/app` | files `globals.css`, `layout.tsx`, `not-found.tsx`, `page.tsx`, `error.tsx`, `loading.tsx` and folder `(auth)` | 9 |
| 10 | `src/app` | folder `(protected)` | 95 |
| 11 | `src/app/api` | folders `admin`, `profile`, `resumes`, `roadmaps`, `interviews`, `cover-letters`, `dsa`, `notes` | 80 |
| 12 | `src/app/api` | folders `calendar`, `applications`, `imports`, `notifications`, `target-roles`, `note-folders`, `analytics`, `auth`, `dashboard`, `health`, `note-tags`, `ready`, `resume-templates`, `search` | 26 |

If a batch is rejected, split it into two smaller drags. Never upload more than 100 files at once.

**Do not upload** these:
- `node_modules`
- `.next`
- `tsconfig.tsbuildinfo`
- any file named `.env`

After all 12 batches are committed, delete the two `.gitkeep` files: open `src/app/api/.gitkeep`, click the trash icon, commit; then do the same for `src/features/.gitkeep`.

---

## Step 2 — Create the database on Neon

1. Go to <https://neon.com> and sign up. “Continue with GitHub” is easiest.
2. Click **New Project**.
3. Name it `careeros`.
4. Choose a region near you.
5. Keep the default PostgreSQL version.
6. Click **Create project**.
7. In the project, click **Connect**.
8. You will see two important links:
   - **Pooled connection** — this becomes `DATABASE_URL`.
   - **Direct connection** — this becomes `DIRECT_URL`.
9. Copy both into a private note on your computer. Do not share them with me.
10. Before using them in Vercel, add `schema=public` to the end of each link:
   - If the link already has a `?`, add `&schema=public`.
   - If it has no `?`, add `?schema=public`.
   - Keep `sslmode=require` if Neon includes it.

Example shape only — yours will be different:

```text
postgresql://user:password@host/db?sslmode=require&schema=public
```

---

## Step 3 — Create a Better Auth secret

This is a long random password that protects login sessions.

Easiest way on Windows:

1. Open PowerShell.
2. Paste this and press Enter:

```powershell
-join ((48..57 + 65..90 + 97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
```

3. Copy the result into a private note.
4. Use it as `BETTER_AUTH_SECRET` in the next step.
5. Do not reuse the local QA secret. Do not share this value with me.

---

## Step 4 — Import the app into Vercel

1. Go to <https://vercel.com> and sign up with GitHub.
2. Click **Add New…** → **Project**.
3. Import the `careeros` repository you created in Step 1.
4. On the import screen:
   - **Project Name:** choose something like `careeros-yourname`. This becomes your free link.
   - **Framework Preset:** Next.js.
   - **Root Directory:** leave empty.
   - **Install Command:** `npm ci`.
   - **Build Command:** replace the default with:

```text
npx prisma migrate deploy && npm run build
```

   - **Output Directory:** leave the default.

5. Expand **Environment Variables** and add these:

| Name | Value |
|---|---|
| `DATABASE_URL` | Your Neon **pooled** link with `schema=public` added |
| `DIRECT_URL` | Your Neon **direct** link with `schema=public` added |
| `BETTER_AUTH_SECRET` | The 48-character secret from Step 3 |
| `BETTER_AUTH_URL` | `https://careeros-yourname.vercel.app` — use the exact Project Name you chose |
| `NEXT_PUBLIC_APP_URL` | Same exact address as above |

6. Leave all `AI_PROVIDER_*`, `RESEND_API_KEY`, and `NOTIFICATION_EMAIL_FROM` variables unset.
7. Click **Deploy**.
8. Wait for the build to finish.

The build command applies the database migrations before building the app. Do not remove `npx prisma migrate deploy &&`.

---

## Step 5 — Apply the extra SQL once

CareerOS has a few database rules that Prisma cannot create by itself. Apply them one time:

1. In Neon, open your `careeros` project.
2. Click **SQL Editor**.
3. Open `prisma/additional-constraints.sql` from the uploaded files on GitHub.
4. Copy the whole file.
5. Paste it into Neon's SQL Editor.
6. Click **Run**.
7. It should finish without errors. It is safe to run again if needed.

---

## Step 6 — Check that it works

Open your free link:

```text
https://careeros-yourname.vercel.app
```

Then check these two addresses in the browser:

```text
https://careeros-yourname.vercel.app/api/health
https://careeros-yourname.vercel.app/api/ready
```

You should see a normal JSON response. If `/api/ready` shows an error, the database links or environment variables need checking.

Create an account, then open `/dashboard`. If you can see the dashboard, the deployment works.

---

## What to tell me afterward

Send me only the final link, for example:

```text
https://careeros-yourname.vercel.app
```

Do not send the Neon links or secrets. I can then do a final read-only check of the live site.

For the fuller technical runbook, see [`docs/deployment.md`](deployment.md).
