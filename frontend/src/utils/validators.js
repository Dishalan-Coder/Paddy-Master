import i18n from '../i18n';

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;
export const COMMON_PASSWORD_TERMS = [
  'password',
  'admin',
  'qwerty',
  'welcome',
  'paddy',
  'master',
  'farmer',
  'buyer',
  'user',
  'login',
];

const t = (key, defaultValue, options = {}) =>
  i18n.t(key, { defaultValue, ...options });

export const validateEmail = (email = '') =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

export const getNameValidationError = (name = '', label = 'Name') =>
  /\d/.test(name.trim())
    ? t('validation.no_numbers', `${label} cannot contain numbers.`, {
        field: label,
      })
    : '';

export const validateName = (name = '') => !getNameValidationError(name);

export const getPhoneValidationError = (phone = '') => {
  const value = phone.trim();
  if (!value) return t('validation.phone_required', 'Phone number is required.');
  if (!/^\d+$/.test(value))
    return t('validation.only_numbers', 'Only numbers can be entered.');
  if (!value.startsWith('07'))
    return t('validation.phone_starts_07', 'Phone number must start with 07.');
  if (value.length !== 10)
    return t(
      'validation.phone_exact_digits',
      'Phone number must be exactly 10 digits.',
      { count: 10 },
    );
  return '';
};

export const validatePhone = (phone = '') => !getPhoneValidationError(phone);

export const validateLoginId = (loginId = '') =>
  validateEmail(loginId) || validatePhone(loginId);

export const getRequiredPasswordValidationError = (
  password = '',
  requiredMessage,
) => {
  const required =
    requiredMessage || t('validation.password_required', 'Password is required.');
  if (!password) return required;
  if (password.length > PASSWORD_MAX_LENGTH) {
    return t(
      'validation.password_max',
      `Password must be ${PASSWORD_MAX_LENGTH} characters or less.`,
      { count: PASSWORD_MAX_LENGTH },
    );
  }
  return '';
};

const passwordRuleDefinitions = [
  {
    key: 'min',
    messageKey: 'validation.password_min',
    defaultMessage: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    options: { count: PASSWORD_MIN_LENGTH },
    test: (password) => password.length >= PASSWORD_MIN_LENGTH,
  },
  {
    key: 'lowercase',
    messageKey: 'validation.password_lowercase',
    defaultMessage: 'Password must include at least one lowercase letter.',
    test: (password) => /[a-z]/.test(password),
  },
  {
    key: 'uppercase',
    messageKey: 'validation.password_uppercase',
    defaultMessage: 'Password must include at least one uppercase letter.',
    test: (password) => /[A-Z]/.test(password),
  },
  {
    key: 'number',
    messageKey: 'validation.password_number',
    defaultMessage: 'Password must include at least one number.',
    test: (password) => /\d/.test(password),
  },
  {
    key: 'special',
    messageKey: 'validation.password_special',
    defaultMessage: 'Password must include at least one special character.',
    test: (password) => /[^A-Za-z0-9\s]/.test(password),
  },
  {
    key: 'spaces',
    messageKey: 'validation.password_no_spaces',
    defaultMessage: 'Password cannot contain spaces.',
    test: (password) => !/\s/.test(password),
  },
  {
    key: 'repeats',
    messageKey: 'validation.password_no_repeats',
    defaultMessage:
      'Password cannot contain three repeated characters in a row.',
    test: (password) => !/(.)\1{2,}/.test(password),
  },
  {
    key: 'common',
    messageKey: 'validation.password_no_common',
    defaultMessage: 'Password cannot contain common words.',
    test: (password) => {
      const lowered = password.toLowerCase();
      return !COMMON_PASSWORD_TERMS.some((term) => lowered.includes(term));
    },
  },
];

export const getPasswordRequirements = (password = '') =>
  passwordRuleDefinitions.map((rule) => ({
    key: rule.key,
    met: rule.test(password),
    label: t(rule.messageKey, rule.defaultMessage, rule.options),
  }));

export const getPasswordValidationErrors = (password = '') => {
  const requiredError = getRequiredPasswordValidationError(password);
  if (requiredError) return [requiredError];

  return getPasswordRequirements(password)
    .filter((requirement) => !requirement.met)
    .map((requirement) => requirement.label);
};

export const getPasswordValidationError = (
  password = '',
  requiredMessage,
) => {
  if (!password) {
    return (
      requiredMessage ||
      t('validation.password_required', 'Password is required.')
    );
  }

  const errors = getPasswordValidationErrors(password);
  return errors[0] || '';
};

export const validatePassword = (password = '') =>
  !getPasswordValidationError(password);
