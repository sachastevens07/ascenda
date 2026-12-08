// Builds the public website in website/ from the app's own content.
//   npm run website:build
// Pages: index.html (front page), privacy.html, terms.html, support.html, invite.html (served at /r/CODE by _worker.js).
// The legal pages come from content/legal/*.json, the same text the app shows, so they never drift apart.
// Settings (App Store link, prices) live in website/site.config.json. No libraries, no tracking, no cookies.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'website');
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

const terms = readJson('content/legal/terms.json');
const privacy = readJson('content/legal/privacy.json');
const site = readJson('website/site.config.json');
const offers = readJson('content/referrals/offers.json');
const legalTs = readFileSync(join(root, 'src/lib/legal.ts'), 'utf8');
const email = (legalTs.match(/CONTACT_EMAIL = '([^']+)'/) || [])[1] || 'hello@evoluma.app';
const year = new Date().getFullYear();
const operatorName = terms.operator.name;
const operatorAddress = terms.operator.address;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function fill(text, updated) {
  return text
    .replace(/\{operator\}/g, terms.operator.name)
    .replace(/\{address\}/g, terms.operator.address)
    .replace(/\{email\}/g, email)
    .replace(/\{updated\}/g, updated);
}

/** Escapes, then links the contact email and bare web addresses. */
function inline(text) {
  return esc(text)
    .replace(new RegExp(email.replace(/[.]/g, '\\.'), 'g'), `<a href="mailto:${email}">${email}</a>`)
    .replace(/\b((?:ico\.org\.uk|reportaproblem\.apple\.com))\b/g, '<a href="https://$1" rel="noopener">$1</a>');
}

/** Legal body text: blank lines split paragraphs, "- " lines become a list, single line breaks stay. */
function renderBody(body) {
  return body
    .split(/\n\n+/)
    .map((block) => {
      const lines = block.split('\n');
      const items = lines.filter((l) => l.startsWith('- '));
      if (items.length && items.length === lines.length - 1 && !lines[0].startsWith('- ')) {
        return `<p>${inline(lines[0])}</p><ul>${items.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
      }
      if (items.length === lines.length) return `<ul>${items.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
      return `<p>${lines.map(inline).join('<br>')}</p>`;
    })
    .join('\n');
}

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const appleIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.8 1.2 1.8 2.6 3.1 2.6 1.3-.1 1.7-.8 3.3-.8 1.5 0 1.9.8 3.3.8 1.4 0 2.2-1.2 3-2.5.9-1.4 1.3-2.8 1.3-2.8 0 0-2.4-1-2.5-4.2zM13.9 4.9c.7-.9 1.2-2 1-3.2-1 0-2.2.7-3 1.6-.6.7-1.2 1.9-1 3.1 1.1.1 2.2-.6 3-1.5z"/></svg>';

function storeButton(extra = '') {
  if (site.app_store_url) {
    return `<a class="btn${extra}" href="${esc(site.app_store_url)}" rel="noopener">${appleIcon}Download on the App Store</a>`;
  }
  return `<span class="btn soon${extra}" aria-disabled="true">${appleIcon}Coming soon to the App Store</span>`;
}

// Launch list (8 December 2026): while the app isn't on the App Store yet (app_store_url is null),
// the front page asks for an email instead of showing a disabled store button. The form posts to
// /api/launch-list (website/_worker.js), which stores it in Supabase (supabase/launch_list.sql).
// It works without JavaScript too; the script below just keeps people on the page.
const live = Boolean(site.app_store_url);
const listDays = site.launch_list_trial_days || site.prices.trial_days;
// Photo for the launch-list section: website/images/launch-list.jpg once it exists (4:5 portrait,
// both women fully in frame), otherwise the refer photo.
const launchPhoto = existsSync(join(out, 'images/launch-list.jpg'))
  ? { src: 'images/launch-list.jpg', w: 1080, h: 1350, alt: 'Two smiling women high-fiving in a bright gym' }
  : { src: 'images/hero-refer.jpg', w: 1000, h: 750, alt: 'Two women sharing a fist bump in the gym' };

function launchForm({ id, variant = '', source }) {
  return `<form class="signup${variant}" action="/api/launch-list" method="post" data-launch novalidate>
        <div class="signup-row">
          <label class="sr" for="${id}">Your email address</label>
          <input id="${id}" type="email" name="email" required maxlength="254" autocomplete="email" inputmode="email" placeholder="Your email address">
          <input type="hidden" name="source" value="${source}">
          <div class="hp" aria-hidden="true"><label>Leave this empty <input name="company" tabindex="-1" autocomplete="off"></label></div>
          <button class="btn" type="submit">Tell me at launch</button>
        </div>
        <p class="signup-msg" role="status" aria-live="polite"></p>
      </form>`;
}

function page({ file, title, description, body, active }) {
  const canonical = `${site.site_url}/${file === 'index.html' ? '' : file}`;
  const navLink = (href, label, cls = '') =>
    `<a href="${href}"${cls ? ` class="${cls}"` : ''}${active === href ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${site.site_url}/images/og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FBF7F4">
<link rel="icon" type="image/png" href="images/favicon.png">
<link rel="apple-touch-icon" href="images/apple-touch-icon.png">
<link rel="preload" href="fonts/Fraunces_600SemiBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="styles.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="index.html"><img src="images/app-icon.png" alt="" width="36" height="36">Evoluma</a>
    <nav class="nav" aria-label="Main">
      ${navLink('index.html#features', 'Features', 'hide-sm')}
      ${navLink('index.html#pricing', 'Pricing', 'hide-sm')}
      ${navLink('support.html', 'Support')}
      ${site.app_store_url ? `<a class="btn small" href="${esc(site.app_store_url)}" rel="noopener">Get the app</a>` : `<a class="btn small hide-xs" href="index.html#launch">Get launch news</a>`}
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
<footer>
  <div class="wrap">
    <div class="about">
      <a class="brand" href="index.html"><img src="images/app-icon.png" alt="" width="36" height="36">Evoluma</a>
      <p style="margin-top:12px;max-width:30em">Strength training for women, made less intimidating. General fitness guidance for people aged 16 and over, not medical advice.</p>
    </div>
    <nav aria-label="App"><b>Evoluma</b>${navLink('index.html#features', 'Features')}${navLink('index.html#pricing', 'Pricing')}${navLink('support.html', 'Support')}</nav>
    <nav aria-label="Legal"><b>Legal</b>${navLink('privacy.html', 'Privacy policy')}${navLink('terms.html', 'Terms of use')}<a href="mailto:${email}">${email}</a></nav>
    <div class="legal"><span>&copy; ${year} ${esc(operatorName)}, ${esc(operatorAddress)}</span><span>Photos are illustrative and do not show real Evoluma members.</span></div>
  </div>
</footer>
<script>
{const t=document.getElementById('top');const on=()=>t.classList.toggle('scrolled',scrollY>8);addEventListener('scroll',on,{passive:true});on();}
{
  // Scroll reveal: items fade and rise into place as they come into view, siblings one after another.
  const sel='.hero .lead,.hero .cta-row,.hero .ticks,.head,.steps li,.feature .pic,.feature .txt,.grid>div,.vals>div,.plan,.small-print,.close';
  const items=[...document.querySelectorAll(sel)];
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!calm&&'IntersectionObserver' in window&&items.length){
    for(const el of items){
      el.classList.add('rv');
      const sibs=[...el.parentElement.children].filter(c=>c.matches(sel));
      el.style.transitionDelay=Math.min(sibs.indexOf(el),5)*90+'ms';
    }
    const io=new IntersectionObserver((es)=>{for(const e of es){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}},{rootMargin:'0px 0px -10% 0px',threshold:0.12});
    items.forEach((el)=>io.observe(el));
  }
}
</script>
</body>
</html>
`;
}

function legalPage({ file, doc }) {
  const sections = doc.sections.map((s) => ({ ...s, body: fill(s.body, doc.updated) }));
  const intro = sections.filter((s) => !s.heading);
  const named = sections.filter((s) => s.heading);
  const body = `<div class="doc"><div class="wrap">
  <nav class="toc" aria-label="On this page"><b>On this page</b>${named
    .map((s) => `<a href="#${slug(s.heading)}">${esc(s.heading)}</a>`)
    .join('')}</nav>
  <article class="prose">
    <h1>${esc(doc.title)}</h1>
    <p class="meta">Evoluma</p>
    ${intro.map((s) => `<div class="callout">${renderBody(s.body)}</div>`).join('\n')}
    ${named
      .map((s) => `<section id="${slug(s.heading)}"><h2>${esc(s.heading)}</h2>\n${renderBody(s.body)}</section>`)
      .join('\n')}
  </article>
</div></div>`;
  return page({
    file,
    title: `${doc.title} | Evoluma`,
    description: `Evoluma's ${doc.title.toLowerCase()}, in plain English.`,
    body,
    active: file,
  });
}

const p = site.prices;
const annualNum = Number(String(p.annual).replace(/[^0-9.]/g, ''));
const monthlyNum = Number(String(p.monthly).replace(/[^0-9.]/g, ''));
const saving = Math.floor((1 - annualNum / (monthlyNum * 12)) * 100);

const index = page({
  file: 'index.html',
  title: "Evoluma: strength training for women, made less intimidating",
  description:
    'Feel at home in the gym. A clear plan for every week, a guide for every machine and progress you can see. Strength training for women, on iPhone.',
  body: `
<section class="hero">
  <div class="wrap">
    <div>
      <p class="eyebrow">Strength training for women</p>
      <h1>Feel at home <em>in the gym.</em></h1>
      <p class="lead">A clear plan for every week, a guide for every machine and progress you can see. Whether it's your first time or you're coming back after a break, Evoluma shows you exactly what to do.</p>
      ${live ? `<div class="cta-row">
        ${storeButton()}
        <span class="note">${p.trial_days} days free on the annual plan</span>
      </div>` : `<div class="cta-row launch-hero">
        <p class="soon-pill"><span class="dot" aria-hidden="true"></span>Coming soon to iPhone</p>
        ${launchForm({ id: 'email-hero', source: 'website-hero' })}
        <p class="note">Join the launch list and get <b>${listDays} days free</b> instead of ${p.trial_days}. One email on launch day, nothing else.</p>
      </div>`}
      <ul class="ticks">
        <li>Plans with a finish line</li>
        <li>A guide for every exercise</li>
        <li>No weight-loss pressure</li>
      </ul>
    </div>
    <div class="photo">
      <img src="images/hero-home-morning.jpg" alt="A smiling woman arriving at a bright gym with her gym bag" width="1100" height="1366" fetchpriority="high">
      <div class="float f2" aria-hidden="true"><span class="tag">First time?</span><b>Leg press guide</b><small>Where to find it, how to set it up and what to do if it's taken.</small></div>
      <div class="float f1" aria-hidden="true"><span class="tag">Today</span><b>Lower body A</b><small>6 exercises &middot; about 45 min</small><div class="bar"><i></i></div></div>
    </div>
  </div>
</section>

<section class="band muted" id="how">
  <div class="wrap">
    <div class="head"><p class="eyebrow">How it works</p><h2>From your first question to <em>your first session.</em></h2></div>
    <ol class="steps">
      <li><h3>Tell us about you</h3><p>Your goals, how often you can get to the gym, how long you've got and how you feel when you're there.</p></li>
      <li><h3>Get your plan</h3><p>A routine that fits your week, with phases, checkpoint weeks and a clear finish line, laid out day by day in your planner.</p></li>
      <li><h3>Train and see it add up</h3><p>Log sessions in seconds, get a nudge when it's time to go up a weight, and watch your personal bests grow.</p></li>
    </ol>
  </div>
</section>

<section class="band" id="features">
  <div class="wrap">
    <div class="head"><p class="eyebrow">What's inside</p><h2>Everything you need, <em>nothing you don't.</em></h2><p>Built around the moments that make the gym feel hard: not knowing where to start, what to do, or what to do when the machine you need is taken.</p></div>

    <div class="feature">
      <div class="pic"><img src="images/machines-cover.jpg" alt="A woman adjusting the seat on a gym machine" width="1000" height="750" loading="lazy"></div>
      <div class="txt">
        <h3>A guide for every exercise</h3>
        <p>Every exercise has a short demo and a first-time guide written for the gym floor.</p>
        <ul><li>Where to find it and how to set it up</li><li>How it should feel, in plain English</li><li>Close swaps if it's taken, never a random different movement</li></ul>
      </div>
    </div>

    <div class="feature flip">
      <div class="pic"><img src="images/hero-learn.jpg" alt="A woman checking her phone on a bench between sets" width="1000" height="750" loading="lazy"></div>
      <div class="txt">
        <h3>Log a session in seconds</h3>
        <p>Your weights from last time are already filled in. Tick your sets, rest with the built-in timer and get a suggestion when you're ready to go up.</p>
        <ul><li>Warm-ups built in</li><li>Swap or skip an exercise for today only</li><li>Notes that are there next time</li></ul>
      </div>
    </div>

    <div class="feature">
      <div class="pic"><img src="images/hero-programmes.jpg" alt="Two women training with dumbbells in a bright gym" width="1000" height="750" loading="lazy"></div>
      <div class="txt">
        <h3>Routines with a finish line</h3>
        <p>From a first plan with dumbbells and a bench to your first barbell lifts, every routine has phases, a goal and a coach note for each day.</p>
        <ul><li>Filter by days a week, level, goal and equipment</li><li>A planner that shows exactly what's coming up</li><li>Cardio sessions on the gym machines, or build your own</li></ul>
      </div>
    </div>

    <div class="feature flip">
      <div class="pic"><img src="images/hero-home-done.jpg" alt="A smiling woman resting after a gym session" width="1000" height="750" loading="lazy"></div>
      <div class="txt">
        <h3>See yourself get stronger</h3>
        <p>Personal bests, checkpoint weeks that compare where you started with where you are now, and a few wins after every session.</p>
        <ul><li>Gym unlocked: badges for every first, from your first machine to your first barbell lift</li><li>A weekly streak where one session keeps your week going</li></ul>
      </div>
    </div>

    <div class="grid">
      <div><b>Recipes that fuel your training</b><p>Simple meals and snacks for training days. Food as fuel, never "eat less".</p></div>
      <div><b>Learn as you go</b><p>Short, plain-English articles on gym confidence, technique, recovery and fuelling, with sources.</p></div>
      <div><b>Evoluma Coach</b><p>Ask about any exercise, or rework today's session when the gym is busy. AI, for members aged 18 and over.</p></div>
      <div><b>Lighter days count</b><p>Low on energy? A quick check-in adjusts today's session, and it still counts towards your week.</p></div>
      <div><b>Reminders on your terms</b><p>A nudge on the days you've planned, nothing on rest days, and never a guilt trip.</p></div>
      <div><b>Your data stays yours</b><p>Health features are off unless you switch them on, and you can export everything.</p></div>
    </div>
  </div>
</section>

<section class="band values">
  <div class="wrap">
    <div class="head"><p class="eyebrow">What we stand for</p><h2>Calm and encouraging, <em>never shaming.</em></h2></div>
    <div class="vals">
      <div><b>No weight-loss pressure</b><p>No calorie targets, no before-and-after photos, no "bikini body". Just getting stronger and more confident.</p></div>
      <div><b>No countdowns or guilt</b><p>Missed a session? Life happens. Move it, or let it go and carry on with your plan.</p></div>
      <div><b>Privacy by default</b><p>Progress photos, the period log and life stage are off until you choose them, and never shared.</p></div>
    </div>
  </div>
</section>

<section class="band" id="pricing">
  <div class="wrap">
    <div class="head"><p class="eyebrow">Pricing</p><h2>One subscription, <em>everything included.</em></h2><p>Download Evoluma and get your personalised plan for free. A subscription unlocks every routine, guide and feature.</p></div>
    <div class="plans">
      <div class="plan main">
        <span class="tagline">${p.trial_days} days free${saving > 0 ? ` &middot; save ${saving}%` : ''}</span>
        <h3>Annual</h3>
        <p class="price">${esc(p.annual)} <small>a year</small></p>
        <p>That's ${esc(p.annual_monthly_equivalent)}. Try it free for ${p.trial_days} days, then ${esc(p.annual)} a year.</p>
      </div>
      <div class="plan">
        <span class="tagline" style="background:var(--muted);color:var(--ink2)">Flexible</span>
        <h3>Monthly</h3>
        <p class="price">${esc(p.monthly)} <small>a month</small></p>
        <p>Pay month by month. Cancel any time.</p>
      </div>
    </div>
    <p class="small-print">UK prices. Payment is taken by Apple when you confirm, or when the free trial ends. Subscriptions renew automatically unless you cancel at least 24 hours before the end of the current period, in your Apple Account settings. If you stop subscribing, your history and personal bests stay yours. See the <a href="terms.html">terms of use</a>.</p>
  </div>
</section>

<section class="band" style="padding-top:0" id="launch">
  <div class="wrap">
    <div class="close${live ? '' : ' launch'}">
      <div class="txt">
        ${live ? `<h2>Your next gym session <em>starts here.</em></h2>
        <p>Answer a few questions and get a plan made for your week, your gym and your goals.</p>
        ${storeButton(' light')}` : `<p class="eyebrow on-plum">The launch list</p>
        <h2>Be one of the first <em>through the door.</em></h2>
        <p>Evoluma is almost here. Leave your email and on launch day we'll send you a code for ${listDays} days free, double the usual trial, so you can get your plan and start training that week.</p>
        <ul class="ticks on-plum">
          <li>${listDays} days free, only for the launch list</li>
          <li>Hear about it before anyone else</li>
          <li>Your plan ready in a few minutes</li>
        </ul>
        ${launchForm({ id: 'email-launch', variant: ' on-plum', source: 'website-launch' })}
        <p class="signup-small">Launch list offer: ${listDays} days free on the annual plan for new subscribers, then ${esc(p.annual)} a year. Cancel before the trial ends and you won't pay. One email on launch day, then we delete your address. No newsletter, no spam. See our <a href="privacy.html#launch-list">privacy policy</a>.</p>`}
      </div>
      ${live ? `<img src="images/hero-refer.jpg" alt="Two women sharing a fist bump in the gym" width="1000" height="750" loading="lazy">` : `<img src="${launchPhoto.src}" alt="${launchPhoto.alt}" width="${launchPhoto.w}" height="${launchPhoto.h}" loading="lazy">`}
    </div>
  </div>
</section>${live ? '' : `
<script>
(function () {
  var copy = {
    joined: "You're on the list. We'll email you your ${listDays}-day code the day Evoluma launches.",
    invalid: "That email address doesn't look right. Check it and try again.",
    error: "That didn't go through. Please try again in a moment."
  };
  function show(form, code) {
    var msg = form.querySelector('.signup-msg');
    msg.textContent = copy[code] || copy.error;
    form.classList.toggle('is-done', code === 'joined');
    form.classList.toggle('is-error', code !== 'joined');
    if (code === 'joined') { form.querySelector('.signup-row').hidden = true; }
  }
  var forms = document.querySelectorAll('[data-launch]');
  forms.forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('input[type=email]');
      var value = input.value.trim();
      if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(value)) { show(form, 'invalid'); input.focus(); return; }
      var btn = form.querySelector('button');
      btn.disabled = true; btn.textContent = 'Adding you...';
      fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ email: value, source: form.source.value, company: form.company.value })
      }).then(function (r) { return r.json().catch(function () { return { code: 'error' }; }); })
        .then(function (d) {
          if (d.code === 'joined') { forms.forEach(function (f) { show(f, 'joined'); }); }
          else { show(form, d.code); }
        })
        .catch(function () { show(form, 'error'); })
        .finally(function () { btn.disabled = false; btn.textContent = 'Tell me at launch'; });
    });
  });
  // Without JavaScript the Worker sends people back to /?launch=joined#launch.
  var code = new URLSearchParams(location.search).get('launch');
  if (code) forms.forEach(function (f) { if (code === 'joined' || f.closest('#launch')) show(f, code); });
})();
</script>`}`,
});

const faqs = [
  ['How do I cancel my subscription?', `In the app, go to Profile, Plan and subscription, Manage subscription. Or on your iPhone, open Settings, tap your name, then Subscriptions, then Evoluma. Cancel at least 24 hours before your trial or current period ends to avoid the next payment. You keep access until the end of the period you've paid for.`],
  ['Can I get a refund?', `Payments are taken by Apple, so refunds are handled by Apple. Request one at reportaproblem.apple.com.`],
  ["I've got a new phone. How do I get my subscription back?", `Sign in with the same account you used before. If your plan doesn't show, go to Profile, Plan and subscription, Restore purchases, using the same Apple Account you subscribed with.`],
  ['How do I delete my account?', `In the app, go to Profile, Privacy, Delete account. This permanently deletes your account and your data. If you signed in with Apple, Apple asks you to confirm so we can disconnect Evoluma from your Apple ID. Deleting your account doesn't cancel an Apple subscription, so cancel that first.`],
  ['Can I get a copy of my data?', `Yes. Profile, Privacy, Export my data creates a spreadsheet of your sessions and sets. For anything else, email ${email}.`],
  ['Who is Evoluma for?', `Women aged 16 and over who train in a gym or want to start, from complete beginners to people coming back after a break. Some features, including Evoluma Coach, are for members aged 18 and over.`],
  ['Is Evoluma medical advice?', `No. Evoluma gives general fitness guidance. Check with your GP before you start if you're pregnant, have given birth in the last year, have an injury or a health condition, or aren't sure whether exercise is safe for you. Stop and get help if you feel chest pain, dizziness or sharp pain.`],
  ['I forgot my password.', `On the Log in screen, tap Forgot password and we'll email you a link. If you signed up with Apple or Google, use that button instead.`],
];

const support = page({
  file: 'support.html',
  title: 'Support | Evoluma',
  description: 'Help with your Evoluma account, subscription and data, and how to contact us.',
  active: 'support.html',
  body: `<div class="doc"><div class="wrap">
  <nav class="toc" aria-label="On this page"><b>Help</b><a href="#questions">Common questions</a><a href="#contact">Contact us</a></nav>
  <article class="prose">
    <h1>Support</h1>
    <p class="meta">We read every email.</p>
    <section id="questions"><h2>Common questions</h2>
      ${faqs.map(([q, a]) => `<details class="qa"><summary>${esc(q)}</summary><div><p>${inline(a)}</p></div></details>`).join('\n      ')}
    </section>
    <section id="contact"><h2>Contact us</h2>
      <p>Email <a href="mailto:${email}">${email}</a> and we'll reply as soon as we can. If it's about your account, send it from the email address you use for Evoluma.</p>
      <p>Or write to us: Evoluma, ${esc(operatorAddress)}.</p>
      <p>Read our <a href="privacy.html">privacy policy</a> and <a href="terms.html">terms of use</a>.</p>
    </section>
  </article>
</div></div>`,
});

// Refer a friend (X6). _worker.js serves this page at evoluma.app/r/CODE; the code is read from the address.
const friendOfferUrl =
  offers.friend_offer_live && offers.apple_offer_code && offers.apple_app_id
    ? `https://apps.apple.com/redeem?ctx=offercodes&id=${encodeURIComponent(offers.apple_app_id)}&code=${encodeURIComponent(offers.apple_offer_code)}`
    : null;
const invite = page({
  file: 'invite.html',
  title: "You're invited to Evoluma",
  description: 'A friend has invited you to Evoluma: strength training for women, made less intimidating.',
  body: `<div class="doc"><div class="wrap" style="display:block;max-width:640px">
  <h1>You're invited to Evoluma</h1>
  <p class="meta">A friend thinks you'd like it: strength training for women, made less intimidating. A weekly plan, a guide for every machine and a logger that suggests your next weights.</p>
  <div class="invite-code" id="invite-code" hidden>
    <span>Your invite code</span>
    <strong id="invite-code-value"></strong>
  </div>
  <ol class="invite-steps">
    <li>Download Evoluma from the App Store.</li>
    <li>Answer a few questions and save your plan.</li>
    <li>On the plans screen, tap <b>Have an invite code?</b> and type the code${friendOfferUrl ? '' : ', so your friend gets her reward when you subscribe'}.</li>
  </ol>
  <p class="cta-row">${storeButton()}</p>
  ${
    friendOfferUrl
      ? `<p>Your invite also gets you ${offers.friend_trial_days} days free on the annual plan instead of 7. <a href="${esc(friendOfferUrl)}" rel="noopener">Claim ${offers.friend_trial_days} days free</a> (Apple asks you to install the app first if you haven't).</p>`
      : ''
  }
  <p class="meta">Evoluma is for people aged 16 and over. Read our <a href="privacy.html">privacy policy</a> and <a href="terms.html">terms of use</a>.</p>
</div></div>
<script>
(function () {
  var m = location.pathname.match(/^\/r\/([A-Za-z0-9]{4,12})\/?$/);
  if (!m) return;
  document.getElementById('invite-code-value').textContent = m[1].toUpperCase();
  document.getElementById('invite-code').hidden = false;
})();
</script>`,
})
  // Served at /r/CODE, so relative links (styles, images, pages) must resolve from the root.
  .replace('<head>', '<head>\n<base href="/">\n<meta name="robots" content="noindex">');

writeFileSync(join(out, 'index.html'), index);
writeFileSync(join(out, 'privacy.html'), legalPage({ file: 'privacy.html', doc: privacy }));
writeFileSync(join(out, 'terms.html'), legalPage({ file: 'terms.html', doc: terms }));
writeFileSync(join(out, 'support.html'), support);
writeFileSync(join(out, 'invite.html'), invite);
writeFileSync(
  join(out, '404.html'),
  page({
    file: '404.html',
    title: 'Page not found | Evoluma',
    description: "This page doesn't exist.",
    body: `<div class="doc"><div class="wrap" style="display:block;max-width:640px">
  <h1>We couldn't find that page</h1>
  <p class="meta">It may have moved, or the link may be wrong.</p>
  <p><a class="btn" href="index.html">Go to the home page</a></p>
</div></div>`,
  }),
);
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'support.html', 'privacy.html', 'terms.html']
    .map((f) => `  <url><loc>${site.site_url}/${f}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
);
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.site_url}/sitemap.xml\n`);
console.log('Built website/: index.html, privacy.html, terms.html, support.html, invite.html');
