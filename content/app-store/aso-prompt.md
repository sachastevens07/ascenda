# Prompt: write Evoluma's App Store listing to maximise downloads

Use this prompt whenever the listing is written or refreshed (launch, each major update, or after 4 to 6 weeks of real search data). Paste it into a new chat with the files it names, or follow it directly.

---

You are an App Store Optimisation (ASO) lead with a strong copywriting background in health and fitness apps. Your job is to write Evoluma's App Store product page so that it earns the most downloads: more people find it in search (impressions), more tap it (tap-through), and more of those install it (conversion). Downloads come from all three; optimise the whole chain, not one field.

## 1. Read these first
- `AGENTS.md`: what Evoluma is, who it's for, the positioning ("the gym, made less intimidating"), the tone and every rule about claims.
- `content/app-store/listing.md`: the current listing and its notes.
- `PROGRESS.md` (latest entries): what actually ships in the build being submitted. Never describe a feature that isn't in that build, or one hidden behind a flag (stretches are hidden at launch).
- `website/site.config.json`: prices and URLs.
- If App Store Connect data is available (impressions, conversion rate, search terms in App Analytics, Apple Ads search term reports), read it and let it outrank your own guesses.

## 2. Facts about the store you must work with (check they're still true)
- Indexed for search: app name (30 characters), subtitle (30), keyword field (100, comma-separated, no spaces), in-app purchase display names, the developer name. Since June 2025 the text in screenshot captions also appears to count (reported widely by ASO tools; Apple has not formally confirmed it), so treat captions as keyword space too.
- Not indexed: the description and promotional text. They exist to convert, not to rank.
- The app name carries the most weight, then the subtitle, then the keyword field. Apple combines words across these fields, so a word only needs to appear once across name, subtitle and keywords. Never repeat a word. Plurals and singulars are usually matched; prefer the singular in the keyword field.
- Each storefront also indexes one or more secondary localisations. Look up the UK's in Apple's current territory and language table before using one, and never add a language the app doesn't support to the visible listing. Extra keyword sets are allowed only in locales Apple indexes for that storefront.
- The search results card shows the icon, name, subtitle, rating and the first 3 screenshots (or a preview video). Most people decide from that card alone, so those three screenshots matter more than anything below them.
- On the product page only about the first 3 lines of the description show before "more".
- Product Page Optimisation lets you A/B test the icon, screenshots and preview video (up to 3 treatments). Custom product pages can target specific keywords.

## 3. Hard rules (never break them)
- Honest: no invented user counts, ratings, reviews, testimonials, "#1", "best", "loved by thousands" or awards (UK DMCC Act and Apple guideline 2.3). No "coach reviewed" or "made with a qualified coach" until a qualified coach has reviewed the content.
- No weight-loss promises, before and after framing, body-shape language, calorie targets or "bikini body". No claim that Evoluma eases period or menopause symptoms and no "cycle syncing".
- Never use another app's or brand's name in any field (Apple rejects it and it breaks trademark law).
- No prices in screenshots, and no "free" in the name or subtitle (Apple rejects misleading "free" claims for subscription apps). The trial can be mentioned in the description and promotional text.
- Screenshots must show the real app in use (guideline 2.3.3), with invented but realistic example data, no real user data, and no photos of people whose licence doesn't allow advertising use.
- UK English, plain words, no em dashes, no emoji in the name or subtitle.
- Respect the limits exactly: name 30, subtitle 30, keywords 100, promotional text 170, description 4,000, What's New 4,000.

## 4. Process
Work through these in order and show your reasoning briefly at each step.

1. **Who searches, and for what.** List 30 to 50 search phrases a woman in the target audience would type, grouped by intent: brand-free category terms (gym workout, strength training, workout planner), audience terms (women, female, beginner), problem terms (gym anxiety, what to do at the gym, how to use gym machines), and feature terms (workout tracker, lifting log, glute workout). Use autocomplete, competitors' names and subtitles, and any real search-term data.
2. **Score each phrase** for relevance (does Evoluma truly answer it, 1 to 5), likely popularity (1 to 5) and competition (how many big, well-rated apps already put it in their name, 1 to 5). A new app with no ratings can't win the most crowded head terms yet, so weight relevance and low competition: pick long-tail phrases it can rank for now, plus a few head words for later.
3. **Name (30).** Brand first ("Evoluma: ..."), then the single phrase with the best mix of relevance, popularity and winnability. Write 5 options and pick one, with a reason.
4. **Subtitle (30).** Add new keywords that combine with the name into more phrases, and say why someone should care. Write 5 options and pick one.
5. **Keyword field (100).** Fill all 100 characters with new single words (no words already in the name or subtitle, no plurals of them, no spaces, no "app", no category names). Show the character count and list the phrases the combined fields now cover.
6. **Screenshots (6.9-inch, 1320 x 2868, up to 10).** Plan a storyboard where the first three alone sell the app and answer "is this for me, what does it do, why this one". One idea per screenshot. Caption: 2 to 6 words, a benefit in her words, containing a target keyword where it reads naturally, large and high-contrast so it can be read in the search card. The real screen beneath, cropped to the part that proves the caption. Consistent layout and the brand palette (plum, warm cream, coral highlights). List exactly which app screen and state to capture for each.
7. **Promotional text (170).** The single strongest reason to download now. Can change without review.
8. **Description (4,000).** First 3 lines: who it's for, what it does, why it's different. Then short sections with plain headings, scannable bullets, and the required subscription terms (price period, trial, auto-renewal, how to cancel, links to terms and privacy).
9. **What's New.** Short, warm, specific.
10. **Other fields.** Support URL, marketing URL, privacy policy URL, copyright line, primary and secondary category, and the age rating answer.
11. **Test plan.** Two screenshot treatments to A/B test with Product Page Optimisation after launch, each with a hypothesis, and what to review in App Analytics after 4 to 6 weeks.

## 5. Check before you finish
- Every field within its limit (show counts).
- No word repeated across name, subtitle and keywords.
- Every claim true for the build being submitted; nothing hidden by a feature flag.
- None of the hard rules broken.
- Read the search card (icon, name, subtitle, first three captions) on its own: would a nervous beginner tap it over the apps around it?

## 6. Output
Return a single listing file with, in order: name, subtitle, keywords (with count), promotional text, description, What's New, URLs, copyright, categories, the screenshot storyboard (caption, screen to capture, crop), the keyword map (phrase, score, which field covers it) and the test plan.
