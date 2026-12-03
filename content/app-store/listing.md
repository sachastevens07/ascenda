# Evoluma: App Store listing (v1.0 launch)

Written 1 December 2026 with `content/app-store/aso-prompt.md`. Character counts are checked by `scripts/check-listing.mjs`. Only describe features that ship in the build you submit. The UK store reads keywords from the English (U.K.) version only (no secondary language), so name, subtitle and keywords are all the search text there is, plus screenshot captions.

## Where each field goes in App Store Connect
- **App Information** (left sidebar): Name, Subtitle, Category, Privacy Policy URL.
- **Version 1.0 page** (iOS App, 1.0 Prepare for Submission): screenshots, Promotional Text, Description, Keywords, Support URL, Marketing URL, Copyright, App Review Information.

## Name (30/30)
`Evoluma: Gym Workout for Women`

Why: exact match for "gym workout for women" (Apple also matches "gym workouts for women"), the most relevant high-volume phrase. Brand first. Considered: `Evoluma: Women's Gym Workouts` (the apostrophe makes "women" a less certain match), `Evoluma: Gym Plan for Women` (lower volume), `Evoluma: Gym Guide for Women` (too narrow).

## Subtitle (28/30)
`Strength plans for beginners`

Why: adds "strength", "plan" and "beginner", which combine with the name into "strength training for women", "gym plan for beginners", "beginner gym workout" and "strength plan for women". It also tells a nervous beginner, in the search results, that this is for her. Considered: `Lifting plans & machine guides` (30), `Beginner strength & gym guide` (29).

## Keywords (99/100)
`training,lifting,weight,female,glute,machine,guide,tracker,planner,fitness,dumbbell,routine,anxiety`

No word repeats the name or subtitle (evoluma, gym, workout, women, strength, plan, beginner). Phrases now covered across the three fields:

| Phrase someone searches | Relevance | Competition | Covered by |
| --- | --- | --- | --- |
| gym workout for women | 5 | High | Name |
| strength training for women | 5 | High | Subtitle + keywords |
| weight lifting / weight training for women | 5 | High | Keywords + name |
| gym plan for beginners / beginner gym workout | 5 | Medium | Name + subtitle |
| gym machine guide / how to use gym machines | 5 | Low | Name + keywords |
| gym anxiety | 5 | Low | Name + keywords |
| female strength training / female gym workout | 5 | Medium | Keywords + name + subtitle |
| glute workout plan | 4 | High | Keywords + name + subtitle |
| workout tracker / gym tracker / workout planner | 4 | High | Keywords + name |
| gym routine for women / dumbbell workout | 4 | Medium | Keywords + name |
| women's fitness | 3 | Very high | Keywords + name |

A new app with no ratings won't rank for the "High" phrases at first; the "Low" and "Medium" ones are where early downloads come from. After 4 to 6 weeks, swap out keywords that bring no impressions (App Analytics, Sources, App Store Search) for ones that do.

## Promotional text (158/170)
Can be changed any time without review.

```
New to the gym, or coming back? Get a plan for every week, a guide for every machine and weights that go up when you're ready. 7 days free on the annual plan.
```

## Description
```
Feel at home in the gym. Evoluma gives women a clear strength plan for every week, a guide for every machine, and a workout logger that tells you when it's time to lift more.

Whether it's your first time in a gym or you're coming back after a break, you'll always know what to do next.

A PLAN MADE FOR YOU
Answer a few quick questions and get a routine that suits your goals, experience and the days you can train. Every routine has a clear finish line, from Strong Foundations in 6 Weeks to The Climb in 8 Weeks, with phases, checkpoint weeks and a short note for every session.

A GUIDE FOR EVERY MACHINE
Not sure where the leg press is, or how to set up the cable machine? Every exercise has a first-time guide: where to find it, how to set it up and how it should feel, and most have a short demo. If it's taken, you'll see a close swap where there is one.

LOG WORKOUTS IN SECONDS
Last time's weights are already filled in. Tick off your sets, rest with the built-in timer and get a nudge when it's time to go up. Swap an exercise in one tap if the gym is busy.

WATCH YOURSELF GET STRONGER
Personal bests, checkpoint weeks that compare where you started with where you are now, and a few wins after every session.

GYM UNLOCKED
See every machine and exercise you've tried, with badges for your firsts: first machine, first cable exercise, first barbell lift and more.

CARDIO, STEP BY STEP
Sessions on the treadmill, bike, cross-trainer, rower and stair climber, with settings to aim for and a guide for each machine. Build your own intervals, or log cardio you did without the app.

FOOD THAT FUELS YOUR TRAINING
More than 60 recipes for training days, with a shopping list and filters like high protein and vegetarian. No calorie targets, no diets.

EVOLUMA COACH
Machine taken or short on time? Tell Coach and it reworks today's session. Ask anything about any exercise. Coach uses AI and is for members aged 18 and over.

BUILT FOR REAL LIFE
• A weekly streak where one session keeps your week going
• Missed a session? Move it to another day in one tap, or let it go
• Lighter day? A quick check-in adjusts today's session, and it still counts
• A planner that shows exactly what's coming up
• Single workouts for days you just want one session
• Sessions for days you can't get to the gym
• Invite a friend and get 30 days free when she subscribes

LEARN AS YOU GO
More than 40 short, plain-English articles on gym confidence, technique, recovery and fuelling your training, with sources listed.

CALM AND ENCOURAGING
No shaming, no weight-loss pressure and no countdowns. Just a clear plan and a little encouragement on the days you need it.

SUBSCRIPTION
You can download Evoluma and get your personalised plan for free. A subscription unlocks every routine, guide and feature.
• Annual plan with a 7-day free trial, or a monthly plan
• Payment is charged to your Apple Account when you confirm your purchase, or at the end of the free trial
• Your subscription renews automatically unless you cancel at least 24 hours before the end of the current period
• Manage or cancel any time in your Apple Account settings
• If your subscription ends, your history and personal bests stay yours and you can export them

Evoluma is for people aged 16 and over (Evoluma Coach is for 18 and over). It gives general fitness guidance and is not medical advice. Please check with your GP before starting if you're pregnant, injured or have a health condition.

Terms of Use: https://evoluma.app/terms.html
Privacy Policy: https://evoluma.app/privacy.html
```

## What's New (version 1.0)
```
Welcome to Evoluma, our very first release. Get a strength plan made for you, a first-time guide for every machine, a quick workout logger, cardio sessions, recipes and Evoluma Coach. Tell us what you think at hello@evoluma.app.
```

## URLs and copyright
| Field | Value |
| --- | --- |
| Support URL | `https://evoluma.app/support.html` |
| Marketing URL | `https://evoluma.app` |
| Privacy Policy URL | `https://evoluma.app/privacy.html` |
| Copyright | `2026 Alexander Michail Stevens` (Apple adds the © itself) |
| Primary category | Health & Fitness |
| Secondary category | Lifestyle |

## Screenshots (6.9-inch iPhone, 1320 x 2868)
Built by `scripts/build-screenshots.mjs` from raw iPhone screenshots in `store-assets/raw/` (see that script). The first three show in search results, so they carry the whole pitch on their own: what it is (a plan for you), the difference (machine guides), and how easy it is (logging). Captions are short, high-contrast and use search words, because Apple appears to read caption text for search since June 2025.

| # | Caption | Small line | Raw screen to capture |
| --- | --- | --- | --- |
| 1 | Your gym plan, made for you | Answer a few questions. Get a plan that fits your week. | Onboarding plan reveal (the two-week calendar and routine card) |
| 2 | A guide for every gym machine | Where to find it, how to set it up, what to do if it's taken | Exercise screen for Leg press: demo, "If it's taken", setup steps |
| 3 | Log your workout in seconds | Last time's weights are filled in for you | Logger mid-session: Previous column, a couple of sets ticked, suggested-weight chip |
| 4 | Watch your strength grow | Personal bests and start vs now | Activity, Progress tab with personal bests and a checkpoint |
| 5 | Your week, planned | Know what's next every day | Planner week view with sessions on her days and a tick |
| 6 | Machine taken? Ask Coach | It reworks today's session in seconds | Coach chat with a before and after "Use this" card |
| 7 | Strength plans for every goal | From your first week to your first barbell | Train, Routines browse page |
| 8 | Celebrate every first | First machine, first PB, first full week | Activity, Awards grid with some earned badges |
| 9 | Cardio, step by step | Settings to aim for on every machine | Cardio player mid-interval |
| 10 | Food that fuels your training | Recipes for training days, no calorie counting | Food tab or a recipe page (hide macros if shown) |

## After launch: test plan (Product Page Optimisation)
- Test A, first screenshot: "Your gym plan, made for you" (plan reveal) against "Never feel lost at the gym" (Home with today's session). Hypothesis: naming the fear converts nervous beginners better than naming the feature.
- Test B, order: machine guide first against plan first. Hypothesis: the guide is the clearest difference from other apps.
- After 4 to 6 weeks in App Analytics: impressions by source (search vs browse), product page conversion rate, and which search terms bring impressions. Replace keywords with no impressions.

## Category and age rating
- Primary category: **Health & Fitness**. Secondary: **Lifestyle** (optional).
- Age rating: Apple's questionnaire result was kept (decided 30 November 2026). Evoluma's own minimum age is 16, enforced in onboarding.

## App Review notes (for Apple's reviewer)
```
Evoluma is a strength-training app for women aged 16 and over. Users choose an age range at the start of onboarding; under 16 cannot continue. Users who choose 16 or 17 get a protected mode: Evoluma Coach (AI), progress photos, the period log, life stage, calorie and macro numbers, analytics and promotional notifications are all off.

DEMO ACCOUNT
Use the details in Sign-in information. The account has finished onboarding (aged 18 or over), so every feature is visible. To log in: on the first screen tap "Already have an account? Log in", then enter the email and password.

SUBSCRIPTIONS
One entitlement unlocks all content. Two auto-renewable subscriptions are submitted with this version: Evoluma Annual (7-day free trial) and Evoluma Monthly (no trial). The demo account already has full access, so all content can be reviewed straight away. To test the purchase flow, sign out (Profile, then Sign out), then tap "Get started" on the first screen and complete onboarding as a new user: the paywall appears after onboarding, always has a close button, and in review uses the sandbox, so there is no charge. Without a subscription the user can browse the main tabs, see their plan preview, manage their account, and view their history read-only with data export; opening any content shows the paywall. Restore purchases is on the paywall and in Profile, Plan and subscription.

REFER A FRIEND
Members can share an invite link or code. A new member can enter a code on the paywall ("Have an invite code?"). When that friend starts a paid subscription, the referrer gets 30 extra days of their subscription, up to twice in any 12 months. There are no cash rewards.

EVOLUMA COACH (AI)
An in-app assistant using Anthropic's Claude API, called only from our server. It is limited to training, the gym, fuelling and the app, labels every answer "AI-generated, not medical advice", and is only available to users aged 18 and over.

ACCOUNT
Sign-up, email confirmation and password reset use a 6-digit code sent by email and typed into the app. Account deletion: Profile, Privacy, Delete account. Accounts created with Sign in with Apple are disconnected from the Apple ID when deleted.

HEALTH AND SAFETY
The app gives general fitness guidance only. Users accept a safety disclaimer in onboarding and see a short safety summary before their first session. It does not use HealthKit and does not give medical advice. Two optional health features, a life stage setting (perimenopause or menopause) and a period log, are off by default, need explicit consent, are never shared with third parties, and can be deleted at any time in Profile, Privacy.
```

## App Privacy answers (draft, check against the final build)
| Data | Collected? | Linked to her? | Used for tracking? | Purpose |
|---|---|---|---|---|
| Email address | Yes | Yes | No | App functionality (account) |
| Name (first name she types) | Yes | Yes | No | App functionality |
| User ID | Yes | Yes | No | App functionality, analytics |
| Fitness (workouts, sets, weights, cardio) | Yes | Yes | No | App functionality |
| Health (life stage and period dates, only if she turns them on) | Yes | Yes | No | App functionality |
| Photos (progress photos, only if she turns them on) | Yes | Yes | No | App functionality |
| Other user content (Coach messages, exercise notes) | Yes | Yes | No | App functionality |
| Purchases | Yes | Yes | No | App functionality |
| Product interaction (PostHog events; she can switch it off) | Yes | Yes | No | Analytics |
| Crash data | If you add crash reporting | | No | App functionality |

Bodyweight is optional and stored as Fitness data if she adds it. No data is used for tracking or sold, so no App Tracking Transparency prompt is needed, as long as you don't add advertising SDKs.

Location: not collected. The app sends every PostHog event with GeoIP turned off (`disableGeoip: true` in src/lib/analytics.ts), so PostHog never works out a city or country. Answer "No" for both location types.

## Promotional text ideas for later updates
- `New: build your own cardio intervals, or log cardio you did without the app.` (76/170)
- `Busy gym? Tell Evoluma Coach what's free and it reworks today's session.` (72/170)

## Rules to keep the listing honest
- No user counts, ratings or testimonials until they're real (DMCC Act).
- "Coach reviewed" only once a qualified coach has actually reviewed the content.
- No before and after images, body shots or weight-loss claims.
- Prices in screenshots or text must match App Store Connect for that country; it's safest to leave exact prices out of the description, as above.

## Launch flag: stretches hidden
Until `STRETCHES_ENABLED` is true in `src/config/features.ts`, this listing omits stretch sessions. To restore: put `stretch` back in keywords (drop `logger` if you need the characters), use the bullet "Warm-ups, cool-downs and stretch sessions built in", say "every routine, guide, stretch and feature" in the subscription paragraph, and mention stretches in What's New.