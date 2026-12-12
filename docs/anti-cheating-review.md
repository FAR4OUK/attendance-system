# Anti-cheating review

A review of the design in [context.md](context.md) against the main requirement: nobody gets attendance without being in the session. These are findings and proposals. Nothing here is decided yet.

## Holes, most likely first
1. **Friend signs in as you.** A friend in the room uses your login in a private tab or second browser. A website cannot reliably identify a phone, so "one scan per phone" cannot be truly enforced.
2. **Excel fallback.** Students type their own IDs, so anyone can add an absent friend, and the upload window lasts a week.
3. **Scan and leave.** Nothing checks presence after the scan.
4. **Live video call.** A friend streams the projector and the absent student scans from home. Rotating the QR does not help. A network check does, unless dorms or a VPN share the campus network.
5. **Signing up with someone else's ID.** IDs are known to classmates and sign-up checks nothing.
6. **"Other students" tab.** One click can link a fake entry to a real student.
7. **Fake location.** Easy on Android, and a web page cannot detect it.
8. **Scripted requests.** The server, not the browser, must check the QR code, time and session.

## What a website cannot do
- Identify a phone reliably.
- Use Bluetooth on iPhones.
- Tell one room from another by network address.
- Prove location. Use it only to flag a scan.
- Passkeys (fingerprint or face sign-in) make sharing harder, not impossible, because they sync and can be shared.

## Proposed defences
1. Verified sign-up: university email if students have one, otherwise the teacher confirms each student once in person. One account per ID.
2. Passkeys instead of passwords.
3. Server-signed QR, valid about 10 seconds, plus a campus network check if Wi-Fi works in the rooms.
4. Random spot check: the screen shows 3 to 5 scanned names and the teacher calls them.
5. Replace the Excel sheet with the teacher ticking names on the class list during the session.
6. Lock down linking from "Other students".

Alternative: each student shows a personal rotating QR and the teacher scans it. This stops remote scanning but takes 2 to 3 seconds per student.

## Free hosting candidate
Cloudflare Pages, Workers and D1 on the free plan with a free `pages.dev` address. Check current limits before building.

## Open questions
1. Do students have university email accounts?
2. Does Wi-Fi work in the practical rooms? Do dorms or a VPN share the campus network?
3. How many students are in a typical session?
4. Will teachers accept a 20-second spot check?
5. Does "attended" mean present for the whole session?
6. What happens to a student who is caught cheating?
