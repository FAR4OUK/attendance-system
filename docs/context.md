# Attendance system: full project context

## 1. The problem
- Practical sessions are divided by **section**. Each section has one session per week for each subject.
- Each subject has **several teachers** (e.g. 3 for Math), each running their own session.
- Not every student can attend their own section's time, so they attend another section's session. Guests from other sections (e.g. 8 and 9) also turn up to a session meant for section 1.
- Teachers currently use paper lists, with a separate paper for guests. Nobody can see a student's attendance across sections and teachers, e.g. "Ali attended with Section 2 on Sunday at 12:00 with Teacher X".

## 2. The core idea
Every attendance entry is one record: **student, subject, section, teacher, date and time**. Because attendance is stored per student, not per paper list, guests and multiple teachers need no special handling. Since there is one session per section per week, a **week column equals a session**.

There are **12 week columns** per subject. Student names and IDs (the ID is a number) come from a PDF, which can be converted to Markdown and uploaded to the site.

Scope: one year group (senior year) only. Other year groups may come later.

The main concern: nobody gets attendance without being in the session, whether they are asleep at home or anywhere else.

**Cost:** free to run. No paid APIs. At most about 1 USD a year, since the teachers will not pay for it. Upgrades can be discussed after feedback.

## 3. Taking attendance (QR, the main method)
- The teacher starts a session, and a **rotating QR** (every 10-20 seconds) is shown on a screen or projector.
- Students scan it with their phones while signed in to their accounts.
- The scan only works for that session and during its time window.
- The teacher sees a **live list and count**, can remove suspicious entries, and ends the session when finished. Late scans are then rejected.
- **Guests:** if the student's home section differs from the session's section, the entry is automatically tagged "guest (Section X)".

## 4. Cheating protection
- **One scan per phone per session:** once a phone scans, it can't scan again from any account. This stops one student scanning for several friends.
  - A determined student could bypass it with a private tab or another browser. The rotating QR and live count limit this, and we'll tighten it only if it becomes a problem.
- **Rotating QR:** screenshots become useless quickly.
- **Live count vs headcount:** the teacher compares the system's count to the people in the room.
- **Someone at home receiving the QR (latest discussion):** a friend in the room could photograph the code and send it within seconds. Proposed options:
  1. **School Wi-Fi check (main suggestion):** only accept scans from the school network. Very hard to fake, but it needs reliable Wi-Fi in the practical rooms. Students with Wi-Fi problems use the Excel fallback.
  2. **Location check:** the phone must be near the school. It works without Wi-Fi, but needs location permission, indoor GPS can be inaccurate, and location can be faked.
  3. **Shorter QR lifetime (5-10 seconds):** a cheap speed bump, but a friend in the room can still forward it in time.
  4. **Automatic flags:** mark suspicious scans (off-network, or long after the QR appeared) for the teacher.
  - Suggested combination: school Wi-Fi as the main check, with short rotation and the live count as supporting layers.

## 5. Fallback: Excel upload
- If a phone, the QR or the projector fails, students collect their IDs in an Excel sheet and the **teacher** uploads it, picking the subject, section and week.
- A **preview** shows matched students with names, unknown IDs, duplicates and guests before anything is saved.
- On confirmation, everyone listed is marked ✅. Students already scanned are skipped, not counted twice.
- These entries are tagged **"manual upload"** with the teacher's name and date.
- **Only teachers can upload**, and **only until the end of that session's week**, with no reason or approval needed inside that window.
- This is separate from excuse overrides: an upload records people who *did attend* but whose scan failed.

## 6. The subject table
- **One tab per subject.** Rows are students (name and ID), columns are weeks.
- **✅** attended, **❌** absent, **🟡** excused.
- Clicking a ✅ shows when the student attended, which section, which teacher, and whether they were a guest or a manual upload.
- Teachers can see **any student's full history** across subjects, sections and teachers.

## 7. Notices column
| Absences | Status |
|---|---|
| 0-2 | No notice |
| 3 | First notice |
| 4 | Second notice |
| 5 or more | Suspended from that subject |

- Excused weeks don't count. The status recalculates automatically.
- **Suspended students can still scan.** Nothing is blocked, and their row is just flagged (e.g. in red). A filter can show only students with notices.

## 8. Teacher decisions
- **Excuse override:** the teacher changes a ❌ to attended or 🟡 excused for a single student. This is a judgment call that the student wasn't there but has a valid reason.
- **Exemption from suspension:** for students with difficulties who can't attend, the teacher marks them exempt. Absences still show honestly, but the notice reads "Exempt". It is set **per subject**, not across all subjects.
- **No reason field** for either, since the teacher wouldn't do it unless convinced. The system still quietly logs **who made the change and when**, so the details can show "marked excused by Teacher X on this date".

## 9. Sign-up
- Each student **creates their own account** with their ID.
- If the ID doesn't match the subject's student list (a typo, say), it is **not rejected**. Their scans go to an **"Other students"** tab showing the ID and name they entered plus the session details. The teacher can link an entry to the correct student with one click, and then it counts as normal attendance. Until linked, those entries don't affect anyone's absences or notices.
- Heavier safeguards (a second detail at sign-up, device binding, teacher-approved phone changes) were **dropped** as too much hassle for teachers. The one-scan-per-phone rule replaced them.

## 10. Prototype status
Nothing has been built. A clickable prototype with sample data was offered and postponed until the discussion is finished.

## 11. Still open
1. **Remote QR relay:** can students connect to school Wi-Fi in the practical rooms? (Decides Wi-Fi check vs location check.)
2. **Week definition:** does the week run Monday to Sunday or Sunday to Saturday? This decides when the upload window closes.
3. **"Other students" visibility:** should entries be visible to every teacher of the subject, or only the teacher whose session they scanned in?
4. Anything else to add before building.
