# TestFlight external testing: test information

Where: App Store Connect, Evoluma, TestFlight. "Test Information" (left sidebar, under General Information) is filled once for the app. "What to Test" is filled per build (open the build, Test Details).

## Beta App Description (max 4,000 characters)
```
Evoluma is a strength-training app for women who want to feel at home in the gym. Answer a few questions and get a weekly plan of strength and cardio sessions, a guide for every exercise and machine, a quick workout logger that suggests your next weights, and recipes that fuel your training. Evoluma Coach, an AI assistant, can rework today's session if a machine is taken or you're short on time.

This is a test version before launch. Some things may not work perfectly yet, and your feedback shapes what we release.
```

## Feedback Email
```
hello@evoluma.app
```

## Marketing URL (optional)
```
https://evoluma.app
```

## Privacy Policy URL
```
https://evoluma.app/privacy
```

## Beta App Review Information
- First name: Alexander
- Last name: Stevens
- Phone: your mobile, with +44 (Apple only calls if something blocks the review)
- Email: hello@evoluma.app
- Sign-in required: tick it, then add the demo account below.
  - User name: [DEMO_EMAIL]
  - Password: [DEMO_PASSWORD]

Make the demo account first: delete the app, reinstall from TestFlight, go through onboarding as an 18 to 40 user (so Coach is visible), save the plan with the demo email and a password, close the paywall. Don't use your own account.

### Review Notes (max 4,000 characters)
```
Evoluma is a strength-training app for women aged 16 and over. Users choose an age range at the start of onboarding (under 16 cannot continue). Users who choose 16 or 17 get a protected mode: Evoluma Coach (AI), progress photos, the period log, life stage, calorie and macro numbers, analytics and promotional notifications are all off.

Demo account: the details above. It has finished onboarding (aged 18 or over). To see all content, tap any routine and start the 7-day free trial on the paywall. In TestFlight this uses the sandbox, so there is no charge.

Subscription: one entitlement unlocks all content. Annual plan with a 7-day free trial, or monthly. The paywall appears after onboarding and can always be closed. Without a subscription the user can browse the main tabs, see their plan preview, account settings, read-only history and data export; opening any content shows the paywall again. Restore purchases is on the paywall and in Profile, Plan and subscription.

Evoluma Coach is an AI assistant (Anthropic's Claude API, called only from our server). It is limited to training, the gym, fuelling and the app, labels every answer "AI-generated, not medical advice", and is only available to users aged 18 and over. Open it from the chat icon at the top of Home.

Account deletion: Profile, Privacy, Delete account.

The app gives general fitness guidance only and shows a safety disclaimer that users accept before their first session. It does not use HealthKit and does not give medical advice. Two optional health features, a life stage setting (perimenopause or menopause) and a period log, are off by default, need explicit consent, are never shared with third parties and can be deleted at any time in Profile, Privacy.
```

## What to Test (per build, max 4,000 characters)
```
Thanks for testing Evoluma! Please try these, in any order:

1. Onboarding: answer the questions, save your plan with your email, and start the free trial. You're never charged in TestFlight. The trial will say it ends tomorrow: that's how Apple's test subscriptions work (they renew every day), not a bug.
2. Your first workout: start today's session from Home, tick some sets, change a weight, swap an exercise from its ⋯ menu, then tap Finish.
3. Planner: move a session to another day.
4. Coach (18 and over): ask about an exercise, or tap "Short on time" to shorten today's session.
5. Look around Train, Food, Learn and Activity.
6. Profile: change units, theme and notifications.

Found something odd? Take a screenshot in the app and tap Share Beta Feedback, or email hello@evoluma.app. Tell us what you tapped and what you expected to happen. Confusing wording and "I didn't know what to do here" moments are just as useful as crashes.

Good to know:
- Stretch sessions are switched off in this version.
- Coach messages are sent to our AI provider to answer you, so keep them about training.
- Exercise content is still being reviewed before launch.
```
