# Putting it online

Follow the steps in order. It costs nothing. The commands are for **PowerShell** on Windows, run inside the project folder.

To open PowerShell there: open the `attendance-system` folder, right-click an empty area and choose **Open in Terminal**.

## Before you start
- **Node.js** 22 or newer, from <https://nodejs.org>. Check with `node --version`.
- An email address for a free Cloudflare account. No card is needed for this project.

## 1. Get ready
```powershell
npm install
```
```powershell
npm test
```
Every test should pass. If not, stop and ask for help.

## 2. Make a Cloudflare account
1. Sign up at <https://dash.cloudflare.com/sign-up> and confirm your email.
2. Connect this computer. A browser window opens; click **Allow**.
```powershell
npx wrangler login
```

## 3. Create the database
```powershell
npx wrangler d1 create attendance
```
It prints a `database_id`. If it offers to add it to your settings file, say **No** and paste it yourself: open `wrangler.jsonc` and add it inside the database line, like this:

```jsonc
"d1_databases": [{ "binding": "DB", "database_name": "attendance", "database_id": "PASTE-IT-HERE", "migrations_dir": "migrations" }]
```

## 4. First upload
```powershell
npm run deploy
```
- The first time, it may ask you to choose a `workers.dev` subdomain. Pick something you are happy to keep.
- If it asks to apply a database migration, say **yes**.
- At the end it prints your address, like `https://attendance.yourname.workers.dev`. Copy it.

## 5. Fix the address (very important)
Open `wrangler.jsonc` and replace the `ORIGIN` line with your address, **with no `/` at the end**:

```jsonc
"vars": { "ORIGIN": "https://attendance.yourname.workers.dev" },
```

> **Never change this address after people sign up.** Their sign-ins stop working.

## 6. Set the two secrets
Run this twice to get two different random texts:

```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | ForEach-Object {[char]$_})
```

Then set each secret, pasting one random text when asked:

```powershell
npx wrangler secret put SECRET
```
```powershell
npx wrangler secret put SETUP_TOKEN
```

**Write down the `SETUP_TOKEN` text.** You need it once in step 8. Keep both private.

## 7. Upload again
```powershell
npm run deploy
```
Then save your change:
```powershell
git commit -am "Set the live address and database"
```

## 8. Test the location in a real lab (do this before anything else)
1. On your phone, open `https://YOUR-ADDRESS/location-test`.
2. Stand just outside the practical building and press **Set building point here**.
3. Go inside each lab and press **Test my location**. Try several phones, including an iPhone.
4. Test once from home. It should say **REJECTED**.

If people inside the labs are rejected, **do not launch yet**. Try a bigger radius. If readings are still very wrong, the location check needs rethinking.

## 9. Create the admin
1. Open `https://YOUR-ADDRESS/setup` on your own phone.
2. Enter the setup code from step 6 and your name. Enter your college ID only if you are a student.
3. Confirm with fingerprint, face or screen lock.

Then follow [the admin guide](guide-admin.md). **Add a second admin**, in case you lose your phone.

## 10. Try it before students see it
With two phones: start a session as a teacher, connect a computer screen, and scan as a student. Delete that session afterwards so it does not count as an absence for anyone.

## 11. Start small
Run one subject with one demonstrator for 2 or 3 weeks, **keeping the paper list too**. Compare them. Add the other subjects when they match.

---

## Looking after it

**Update after changing the code**
```powershell
npm run deploy
```

**Back up the data** (the file contains student data: keep it private; the `data` folder is never committed)
```powershell
New-Item -ItemType Directory -Force data
```
```powershell
npx wrangler d1 export attendance --remote --output data/backup.sql
```
Do this every few weeks and before any change to the database.

**A new term:** add new subjects in Setup with the new term's first day.

## If something goes wrong
| Problem | What to do |
|---|---|
| "This request came from the wrong address" | `ORIGIN` in `wrangler.jsonc` is not exactly your address. Fix it and deploy. |
| Fingerprint sign-in fails for everyone | Same cause. |
| "The lab location is not set yet" | Admin: Setup, step 1. |
| Students in the lab are told they are away | They should turn on precise location. Otherwise raise the radius in Setup. |
| "Something went wrong" | Run `npx wrangler tail`, repeat the action, and read the error that appears. |
| A wrong line was saved from the class list | `npx wrangler d1 execute DB --remote --command "DELETE FROM students WHERE college_id='THE-ID'"` |
| The only admin lost their phone | Run the command below, then open `/setup` again. |

```powershell
npx wrangler d1 execute DB --remote --command "DELETE FROM passkeys WHERE account_id IN (SELECT id FROM accounts WHERE is_admin=1); DELETE FROM auth_tokens WHERE account_id IN (SELECT id FROM accounts WHERE is_admin=1); DELETE FROM accounts WHERE is_admin=1 AND college_id IS NOT NULL; UPDATE accounts SET is_admin=0 WHERE is_admin=1"
```

## Giving the project to someone else
The simplest way is a **private** repository on GitHub. Create an empty one at <https://github.com/new>, then:

```powershell
git remote add origin https://github.com/YOUR-USERNAME/attendance-system.git
```
```powershell
git push -u origin main
```

Invite the other person under the repository's **Settings**, then **Collaborators**. No student data or secrets are in the repository.
