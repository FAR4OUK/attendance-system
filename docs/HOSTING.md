# Deploy the configured Worker

The production Worker is `attendance` and uses the `attendance` D1 database. Verify both in the intended Cloudflare account before applying changes. Keep the configured HTTPS origin stable after passkey enrollment.

## Verify and deploy

Run from the project directory with Node.js 22 or newer.

```powershell
npm ci
npm run typecheck
npm test
npm run build
npx wrangler deploy --dry-run
npx wrangler login
npx wrangler whoami
npx wrangler deployments list
npx wrangler d1 migrations list attendance --remote
npx wrangler secret list
```

If a Worker release has yet to be uploaded, deployment and secret listing can report a missing Worker. Production needs the `SECRET` secret binding and the `SETUP_TOKEN` secret binding for first-admin enrollment. Preserve existing values. For newly provisioned bindings use the Cloudflare dashboard or Wrangler's secret input and keep the values in your password manager.

After checking the account, database, secret names and dry run, run `npm run deploy`. It builds assets, applies pending migrations, and uploads the Worker. Verify the output URL matches the origin in `wrangler.jsonc`. Open the home, scanner, projector and setup pages and verify the signed-out account endpoint responds.

## Enroll the first administrator

If the database has no administrator, open `/setup` on your own passkey-capable device. Enter the setup token and your name. Enter your college ID if you also attend as a student. Confirm the passkey prompt, then open `/admin` to verify access. Follow the [admin guide](guide-admin.md), add a backup administrator, and import each subject's roster separately.

Before rollout, test camera permissions, passkey verification, projector pairing and precise location on actual phones inside the labs and from outside the allowed area. Use a test session and remove it afterward.

## Maintenance

Use `npx wrangler deployments list` to inspect previous releases and `npx wrangler tail` to diagnose a failing request. Back up production data before database changes. Store exports in private storage outside Git. If the only administrator loses access, verify account ownership, take a backup, and prepare a targeted recovery that preserves the account and its attendance history.
