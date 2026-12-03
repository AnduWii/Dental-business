# 19 · Clinic field playbook: find, visit, set up, answer

One document for the whole team, from "which clinics do we visit" to "their missed calls are
being caught." Part 1 is outreach, Part 2 is setup once a clinic says yes, Part 3 is what to
say when clinics push back. The technical detail behind Part 2 lives in
[`docs/18`](18-clinic-onboarding.md).

Our site: `https://www.catchlineservices.com` (always the `www` address).

---

## Part 1 · Finding and visiting clinics (transit only)

### Step 1 · Run the lunch-hour call test
- Call clinics between **12:00 and 1:30 pm** and ask: "Hi, are you accepting new patients?"
- Log every call in one shared sheet: clinic, address, phone, date, time, **answered or rang
  out**, and the owner's name (from their website).
- Only clinics that **rang out** go on the visit list. That call is your proof and your
  opening line.

### Step 2 · Plan the trips
- **Group clinics by street.** Strips like Yonge, Bloor, Danforth, Queen and Eglinton have
  several dental offices within a 10-minute walk. Use Google Maps, search "dentist" along one
  stretch, keep only the ones that rang out.
- **One trip = one street, 2 people, 4 to 6 clinics, about 2 hours.**
- **Cost:** about $3 to $3.50 per fare on Presto (less with a youth or student fare). Budget
  about $150 for the whole six months.

### Step 3 · Prepare before each trip (about 30 minutes)
Bring, for each clinic on the route:
1. **A letter printed with their name and their call time:** "We called [Clinic] on Tuesday at
   12:40. It rang out." Include one sentence on what Catchline does, the free 14-day pilot,
   your names, an email, and a QR code to the site.
2. **The one-page product sheet.**
3. **A phone ready to show the demo:** call a Catchline number, show the text-back arriving
   within seconds, and the reply conversation.

### Step 4 · At the front desk (under 3 minutes)
**When:** 10:00 to 11:30 am or 2:00 to 4:00 pm. Never at lunch. Never interrupt a patient; if
people are waiting, stand back until the desk is free. Go in pairs.

**What to say** (in your own words, but this short):
> "Hi, we're [names], students running a small business called Catchline. We called your
> office yesterday at 12:40 and it rang out, which happens to every busy clinic. We built a
> tool that texts those callers back in seconds, so they don't call another dentist. Could we
> leave this letter for the office manager or Dr. [Name]?"

If they seem interested, offer the 20-second demo on your phone.

**What you are asking for, in this order:**
1. A 10-minute call or meeting with the owner (write down the date and time).
2. The owner's or office manager's email.
3. At minimum, the letter on the right person's desk.

### Step 5 · After each visit
- **Same day:** log who you spoke to, what they said, and any email you got.
- **Within 24 hours:** a short email: "Thanks for your time today. Here's the 2-minute demo."
- **3 days later:** one follow-up call or email.
- **Maximum three contacts per clinic.** No fourth follow-up.

### Step 6 · The owner meeting (10 minutes)
1. Ask, don't tell: "What happens when all your lines ring at lunch? How many new patients do
   you take a month? What is a new patient worth to you?"
2. Show the demo live.
3. Offer the free 14-day pilot: no contract, no payment, we set everything up.
4. **Success = a pilot start date and an agreed check-in on day 14.** "Send me more
   information" with no date is not a yes; ask for the date.

### Don'ts
- Don't say "you miss lots of calls." Say "we called and it rang out," and let them conclude.
- Don't record or film inside a clinic (patient privacy).
- Don't promise anything the product doesn't do. **It never books appointments, never quotes
  prices, never gives dental advice.** A staff member always books.
- Don't say "RCDSO approved", "certified" or "compliant". Say "built to follow the RCDSO's AI
  guidance."
- The price is **$150 CAD a month after the free 14-day pilot.** Never another number.

---

## Part 2 · Setting up a clinic that said yes

Time: about 30 minutes of our work, plus 15 minutes with their front desk. Steps 1 to 6 are
done without touching their phone line.

### Step 1 · Collect from the clinic (one email or call)
- Clinic name exactly as patients should see it in texts.
- Front-desk mobile number (where alerts go) and a notification email.
- Their real phone number and **who provides it**: Rogers, Bell or another carrier landline, a
  cell phone, or an internet phone system (RingCentral, Ooma, 8x8). This decides Step 7.
- **Where unanswered calls go today:** carrier voicemail, an answering machine, or a phone menu.
- A front-desk contact for the walkthrough.

### Step 2 · Buy their Catchline number (Twilio, about 3 minutes)
Go to `https://console.twilio.com/us1/develop/phone-numbers/manage/search` (or Phone Numbers,
Manage, Buy a number). Country **Canada**, type **Local**, **Voice + SMS**, their area code if
possible (416, 647, 905...). About $1.60 CAD a month.

### Step 3 · Point the number at Catchline (about 1 minute)
Easiest: finish Step 4, then open `/admin`, **Phone number webhooks**, click **Check numbers**,
then **Re-point**. It sets both webhooks for every clinic number in one click.

By hand instead: on the number's **Configure** tab, set
- "A call comes in": Webhook, HTTP POST, `https://www.catchlineservices.com/api/twilio/voice`
- "A message comes in": Webhook, HTTP POST, `https://www.catchlineservices.com/api/twilio/sms`
then **Save configuration**.

### Step 4 · Create the clinic in the dashboard (about 3 minutes)
They sign up at `https://www.catchlineservices.com/signup`, or we do it for them from `/admin`.
In their settings:
- **Catchline phone number** = the new number as `+1XXXXXXXXXX` (exact; one clinic per number).
- **Front-desk mobile** and **notification email** from Step 1.
- **First text-back message**: check the clinic name reads right. The "This is an automated
  assistant." line is added automatically.
- **Autopilot on.** Save.

### Step 5 · Check the wiring (30 seconds)
`/admin`, **Phone number webhooks**, **Check numbers**: their number must say **Correct**.

### Step 6 · Test before touching their line (5 minutes)
From your own phone:
1. **Text** the new number with a fake problem. Expect: automated replies, the alert on their
   front-desk mobile (warn them first), the conversation in their dashboard.
2. **Call** the new number. Expect: the greeting, then the text-back.
3. **Reply "can I talk to a person?"** Expect: "Got it. Someone from [clinic] will text or call you back," and
   an alert to the front desk.
Do not go on until all three work.

### Step 7 · Connect their phone line (with them, about 10 minutes)
**Tell the owner first, plainly:** forwarding unanswered calls to Catchline **replaces their
voicemail**. Unanswered calls stop going to the voicemail box and get the Catchline greeting
and text instead. Answered calls are not affected. It is fully reversible.

Dial from the clinic's own line, using their Catchline number with no spaces (example
`4375550123`):

**Landline from Rogers, Bell or most Canadian carriers** (codes can vary by plan):
| Forward when | Turn on | Turn off |
|---|---|---|
| Nobody answers | `*92`, wait for the tone, the Catchline number, hang up after the confirmation | `*93` |
| The line is busy | `*90`, the Catchline number | `*91` |

If a code is rejected, call business support from that line (Rogers: **611**) and say:
> "Please turn on call forwarding on no answer and on busy to [Catchline number], at 4 rings."

**Cell phone used as the clinic line:**
| Forward when | Turn on (then press call) | Turn off |
|---|---|---|
| Nobody answers, after 20 seconds | `**61*1` + Catchline number + `**20#` | `##61#` |
| Busy | `**67*1` + Catchline number + `#` | `##67#` |

**Internet phone system (RingCentral, Ooma, 8x8):** admin portal, call handling, set "when
unanswered" (or overflow) to the Catchline number as an external number. Make sure voicemail
does not answer first.

**If they use an answering machine or a phone menu:** set it to pick up after 6 or more rings,
or turn it off. Otherwise it answers first and Catchline never sees the call.

Ring time: about **4 rings (20 seconds)** wherever the system asks.

### Step 8 · Live test on their real line (5 minutes)
1. Call the clinic's **real** number from your phone and let it ring out.
2. Expect: the Catchline greeting, **the text on your phone**, the front desk alerted, the
   conversation in their dashboard, and the call under Missed calls.
3. **Caller ID check:** if the text went to the clinic's own number instead of your phone,
   their system is replacing the caller's number when it forwards. Turn on "pass through
   original caller ID" in their portal, or ask the carrier to.
4. Have the front desk press **Take over**, send a reply, and watch it arrive on your phone.

### Step 9 · Front-desk walkthrough (15 minutes)
Show: the Inbox, what an alert text looks like, Take over and hand back, Missed calls, and
Settings. Say plainly: the assistant only asks name, reason, urgency and whether they want to
book. It never gives advice, quotes prices or books. Emergencies are told to call 911 and the
desk is alerted at once. Patients can ask for a person anytime.

### Step 10 · Run the pilot
- Day 2: is everything landing? Day 7: show them how many callers were caught.
- Day 13: the decision. "It caught [N] callers and your team booked [M]. $150 a month to keep
  it on."
- **To undo** (if they stop): dial the "turn off" codes from Step 7. Their phone is exactly as
  before.

---

## Part 3 · Common responses

### At the front desk
| They say | You say |
|---|---|
| "We don't miss calls." | "Most offices say that. Want to check? The pilot is free for 14 days and shows every call it caught." Never argue. |
| "Leave it and we'll call you." | "Sure. Who's the best person to follow up with, and what's their email?" |
| "We already have voicemail." | "Most callers don't leave one. They hang up and call the next clinic." |
| "The doctor is busy." | "Of course. Could we leave this letter for them, and get the office manager's email?" |
| "We're not interested." | "No problem, thanks for your time." Leave politely. |

### With the owner
| They say | You say |
|---|---|
| "How do I know it works?" | "You'll see every caller it caught and every booking your team made from it, in your own dashboard. That's what day 14 is for." |
| "I already have a receptionist." | "This isn't replacing her. It only catches the calls nobody can physically answer, at lunch, when she's on another line, after hours." |
| "I've never heard of you." | "That's fair. You keep your number, your staff and your workflow. If it doesn't help, we turn it off and you owe nothing." |
| "I don't want another contract." | "There isn't one. It's month to month, and the first 14 days are free." |
| "Is AI talking to my patients?" | "Only to ask four questions: name, reason, urgency and whether they want to book. It never gives advice or books, and anyone who asks for a person is handed to your team right away." |
| "What about privacy?" | "Patient data is stored in Canada, in Montreal. Our Privacy Policy and Data Processing Agreement are on the site, and it's built to follow the RCDSO's AI guidance." |
| "What if it says something wrong?" | "It's designed to say very little. Emergencies are told to call 911 and your desk is alerted immediately. If the AI is down, a simple script asks the same questions." |
| "What about my voicemail?" | "Unanswered calls go to Catchline instead of voicemail, so callers get a text instead of a beep. It's one setting, and we can switch it back any time." |
| "How much?" | "Free for 14 days, then $150 a month. One new patient is worth about $1,000 in the first year." |
| "Can it book appointments?" | "No, and that's on purpose. Your team stays in control of every booking. We hand them a ready lead." |
| "Send me more information." | "Happy to. Can we also put 10 minutes in the calendar to start the pilot? What day works?" |
