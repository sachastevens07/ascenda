import { Linking } from 'react-native';

import privacy from '../../content/legal/privacy.json';
import terms from '../../content/legal/terms.json';

export const CONTACT_EMAIL = 'hello@evoluma.app';

export type LegalSection = {
  heading?: string;
  body: string;
};

/** Fills {operator} {address} {email} {updated} in the legal texts. */
function fillLegal(text: string, updated: string): string {
  return text
    .replace(/\{operator\}/g, terms.operator.name)
    .replace(/\{address\}/g, terms.operator.address)
    .replace(/\{email\}/g, CONTACT_EMAIL)
    .replace(/\{updated\}/g, updated);
}

function toSections(sections: { heading?: string; body: string }[], updated: string): LegalSection[] {
  return sections.map((section) => ({
    heading: section.heading,
    body: fillLegal(section.body, updated),
  }));
}

export const TERMS_TITLE = terms.title;

export const TERMS_SECTIONS: LegalSection[] = toSections(terms.sections, terms.updated);

export const PRIVACY_TITLE = privacy.title;

export const PRIVACY_SECTIONS: LegalSection[] = toSections(privacy.sections, privacy.updated);

export async function openContactEmail(): Promise<boolean> {
  const url = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Evoluma')}`;
  const supported = await Linking.canOpenURL(url);
  if (!supported) return false;
  await Linking.openURL(url);
  return true;
}
