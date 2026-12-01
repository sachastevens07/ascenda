// Checks content/app-store/listing.md against App Store limits and Evoluma's listing rules.
//   node scripts/check-listing.mjs
import { readFileSync } from 'node:fs';

const md = readFileSync(new URL('../content/app-store/listing.md', import.meta.url), 'utf8');
const section = (title) => {
  const start = md.indexOf(`## ${title}`);
  if (start < 0) throw new Error(`Missing section: ${title}`);
  const next = md.indexOf('\n## ', start + 3);
  return md.slice(start, next < 0 ? undefined : next);
};
const inline = (title) => (section(title).match(/`([^`]+)`/) || [])[1];
const block = (title) => (section(title).match(/```\n([\s\S]*?)\n```/) || [])[1];

const fields = {
  Name: [inline('Name'), 30],
  Subtitle: [inline('Subtitle'), 30],
  Keywords: [inline('Keywords'), 100],
  'Promotional text': [block('Promotional text'), 170],
  Description: [block('Description'), 4000],
  "What's New": [block("What's New"), 4000],
};

let problems = 0;
const fail = (msg) => {
  problems += 1;
  console.log(`  PROBLEM: ${msg}`);
};

for (const [name, [value, limit]] of Object.entries(fields)) {
  if (!value) {
    fail(`${name} not found`);
    continue;
  }
  console.log(`${name}: ${value.length}/${limit}`);
  if (value.length > limit) fail(`${name} is ${value.length - limit} characters too long`);
  if (value.includes('—')) fail(`${name} has an em dash`);
}

const words = (s) => s.toLowerCase().replace(/[^a-z0-9,\s]/g, ' ').split(/[\s,]+/).filter(Boolean);
const stem = (w) => w.replace(/s$/, '');
const ignore = new Set(['for', 'and', 'the', 'a', 'of', 'to', 'in', 'with']);
const seen = new Map();
for (const field of ['Name', 'Subtitle', 'Keywords']) {
  for (const w of words(fields[field][0])) {
    if (ignore.has(w)) continue;
    const key = stem(w);
    if (seen.has(key)) fail(`"${w}" appears in both ${seen.get(key)} and ${field}`);
    else seen.set(key, field);
  }
}
const kw = fields.Keywords[0];
if (/\s/.test(kw)) fail('Keywords contain spaces');
for (const banned of ['free', 'best', '#1', 'app']) {
  if (words(`${fields.Name[0]} ${fields.Subtitle[0]} ${kw}`).includes(banned)) fail(`"${banned}" in name, subtitle or keywords`);
}
for (const claim of [/coach reviewed/i, /qualified coach/i, /lose weight/i, /weight loss/i, /bikini/i, /cycle sync/i, /\d[\d,]* (users|women|members) /i]) {
  for (const [name, [value]] of Object.entries(fields)) if (value && claim.test(value)) fail(`${name} matches ${claim}`);
}
console.log(problems ? `\n${problems} problem(s)` : '\nAll checks passed');
process.exit(problems ? 1 : 0);
