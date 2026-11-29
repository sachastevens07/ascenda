/**
 * New-password rules (29 November 2026). Keep in step with Supabase Auth settings: minimum
 * length 8 and "Lowercase, uppercase letters and digits". The common-password and email checks
 * run on her phone only.
 */
import microcopy from '../../content/microcopy/en-GB.json';

export const passwordCopy = microcopy.strings.password_rules;

export const MIN_PASSWORD_LENGTH = 8;

/** iOS "Suggest strong password" follows these, so its suggestions always pass. */
export const IOS_PASSWORD_RULES = `minlength: ${MIN_PASSWORD_LENGTH}; required: lower; required: upper; required: digit;`;

const COMMON = new Set([
  'password', 'password1', 'password12', 'password123', 'passw0rd', 'qwerty123', 'qwertyuiop', 'abc12345',
  'abcd1234', 'iloveyou1', 'welcome1', 'welcome123', 'letmein1', 'sunshine1', 'princess1', 'football1',
  'monkey123', 'dragon123', 'baseball1', 'superman1', 'trustno1', '12345678a', 'a1234567', 'admin123',
  'evoluma1', 'evoluma123', 'gymgirl1', 'fitness1', 'fitness123', 'strong123',
]);

export type PasswordCheck = {
  length: boolean;
  upperLower: boolean;
  number: boolean;
  notCommon: boolean;
  ok: boolean;
};

export function checkPassword(password: string, email = ''): PasswordCheck {
  const length = password.length >= MIN_PASSWORD_LENGTH;
  const upperLower = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const number = /\d/.test(password);
  const lower = password.toLowerCase();
  const name = email.split('@')[0]?.toLowerCase().replace(/[^a-z0-9]/g, '') ?? '';
  const notCommon =
    password.length === 0 ||
    (!COMMON.has(lower) && !(name.length >= 3 && lower.includes(name)) && !/^(.)\1+$/.test(password));
  return { length, upperLower, number, notCommon, ok: length && upperLower && number && notCommon && password.length > 0 };
}

/** The message to show when she tries to save a password that doesn't pass. */
export function passwordError(check: PasswordCheck): string | null {
  if (check.ok) return null;
  if (check.length && check.upperLower && check.number && !check.notCommon) return passwordCopy.error_common;
  return passwordCopy.error;
}
