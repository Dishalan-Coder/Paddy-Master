import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import {
  BadgeCheck,
  Camera,
  MapPin,
  ShieldCheck,
  Star,
  UserRound,
} from 'lucide-react';
import Button from '../components/common/Button';
import ErrorAlert from '../components/common/ErrorAlert';
import PasswordField from '../components/auth/PasswordField';
import profileService, {
  buildProfileUpdatePayload,
  PROFILE_FIELDS,
} from '../services/profileService';
import { useAuth } from '../context/AuthContext';
import { DISTRICTS } from '../utils/constants';
import {
  formatCurrency,
  formatDistrict,
  formatRole,
} from '../utils/formatters';
import { getApiErrorMessage } from '../utils/forms';
import { translateApiMessage } from '../utils/messages';
import i18n from '../i18n';
import {
  getNameValidationError,
  getPasswordValidationError,
  getRequiredPasswordValidationError,
  getPhoneValidationError,
  validateEmail,
} from '../utils/validators';

const INITIAL_FORM = {
  full_name: '',
  phone: '',
  email: '',
  district: '',
  address: '',
  bio: '',
};
const INITIAL_PASSWORD_FORM = {
  current_password: '',
  new_password: '',
  confirm_password: '',
};
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PROFILE_FIELD_LABELS = {
  full_name: 'Full name',
  phone: 'Phone number',
  email: 'Email address',
  district: 'District',
  address: 'Address',
  bio: 'Profile description',
};

const translate = (key, options = {}, defaultValue) =>
  i18n.t(key, { defaultValue, ...options });

const getProfileFieldLabel = (field) => {
  const labelKeys = {
    full_name: 'full_name',
    phone: 'phone',
    email: 'email_address',
    district: 'profile_fields.district',
    address: 'common.address',
    bio: 'profile_fields.bio',
  };

  return translate(labelKeys[field], {}, PROFILE_FIELD_LABELS[field]);
};

export const getProfileFormValues = (profile = {}) => ({
  full_name: profile.full_name || '',
  phone: profile.phone || '',
  email: profile.email || '',
  district: profile.district || '',
  address: profile.address || '',
  bio: profile.bio || '',
});

const normalizeServerMessage = (message, field) =>
  translateApiMessage(
    message ||
      translate(
        'validation.invalid',
        { field: getProfileFieldLabel(field) || 'This field' },
        `${PROFILE_FIELD_LABELS[field] || 'This field'} is invalid.`,
      ),
  );

const getServerFieldErrors = (requestError) => {
  const detail = requestError?.response?.data?.detail;
  if (!Array.isArray(detail)) return {};

  return detail.reduce((fieldErrors, item) => {
    const field = [...(item?.loc || [])]
      .reverse()
      .find((part) => PROFILE_FIELDS.includes(part));
    if (field && !fieldErrors[field]) {
      fieldErrors[field] = normalizeServerMessage(
        item?.msg || item?.message,
        field,
      );
    }
    return fieldErrors;
  }, {});
};

export const validateProfileForm = (values = {}) => {
  const next = {};
  const sanitized = buildProfileUpdatePayload(values);
  const fullName = sanitized.full_name || '';
  const phone = sanitized.phone || '';
  const email = sanitized.email || '';
  const district = sanitized.district || '';
  const address = sanitized.address || '';
  const bio = sanitized.bio || '';

  if (!fullName) {
    next.full_name = translate('validation.required', {
      field: getProfileFieldLabel('full_name'),
    });
  } else {
    const nameError = getNameValidationError(
      fullName,
      getProfileFieldLabel('full_name'),
    );
    if (nameError) {
      next.full_name = nameError;
    } else if (fullName.length < 2) {
      next.full_name = translate('validation.min_chars', {
        field: getProfileFieldLabel('full_name'),
        count: 2,
      });
    }
  }

  if (!next.full_name && fullName.length > 100) {
    next.full_name = translate('validation.max_chars', {
      field: getProfileFieldLabel('full_name'),
      count: 100,
    });
  }

  if (!phone) {
    next.phone = translate('validation.phone_required');
  } else {
    const phoneError = getPhoneValidationError(phone);
    if (phoneError) next.phone = phoneError;
  }

  if (!email) {
    next.email = translate('validation.required', {
      field: getProfileFieldLabel('email'),
    });
  } else if (!validateEmail(email)) {
    next.email = translate('validation.email_invalid');
  } else if (email.length > 100) {
    next.email = translate('validation.max_chars', {
      field: getProfileFieldLabel('email'),
      count: 100,
    });
  }

  if (!district) {
    next.district = translate('validation.required', {
      field: getProfileFieldLabel('district'),
    });
  } else if (!DISTRICTS.includes(district)) {
    next.district = translate('validation.district_invalid');
  }

  if (address.length > 300)
    next.address = translate('validation.max_chars', {
      field: getProfileFieldLabel('address'),
      count: 300,
    });
  if (bio.length > 500)
    next.bio = translate('validation.max_chars', {
      field: getProfileFieldLabel('bio'),
      count: 500,
    });

  return next;
};

export const validatePasswordChangeForm = (values = {}) => {
  const next = {};
  const currentPasswordError = getRequiredPasswordValidationError(
    values.current_password || '',
    translate('pages.profile.current_password_required'),
  );
  if (currentPasswordError) next.current_password = currentPasswordError;

  const newPasswordError = getPasswordValidationError(values.new_password || '');
  if (newPasswordError) {
    next.new_password = newPasswordError;
  } else if (values.current_password === values.new_password) {
    next.new_password = translate('pages.profile.new_password_different');
  }

  if (!values.confirm_password) {
    next.confirm_password = translate('validation.confirm_password');
  } else if (values.new_password !== values.confirm_password) {
    next.confirm_password = translate('validation.passwords_match');
  }

  return next;
};

export const getChangedProfilePayload = (
  currentProfile = {},
  nextValues = {},
) => {
  const currentValues = buildProfileUpdatePayload(
    getProfileFormValues(currentProfile),
  );
  const nextPayload = buildProfileUpdatePayload(nextValues);

  return PROFILE_FIELDS.reduce((changes, field) => {
    if (nextPayload[field] !== currentValues[field]) {
      changes[field] = nextPayload[field] || '';
    }
    return changes;
  }, {});
};

export default function ProfilePage() {
  const { t } = useTranslation();
  const { user, refreshProfile, setUser } = useAuth();
  const [form, setForm] = useState(INITIAL_FORM);
  const [passwordForm, setPasswordForm] = useState(INITIAL_PASSWORD_FORM);
  const [errors, setErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [error, setError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [success, setSuccess] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    if (user) {
      setForm(getProfileFormValues(user));
      setErrors({});
    }
  }, [user]);

  const change = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      let nextError = '';
      if (name === 'phone' && /[^\d]/.test(value.trim()))
        nextError = t('validation.only_numbers');
      if (name === 'full_name')
        nextError = getNameValidationError(value, t('full_name'));
      return { ...current, [name]: nextError };
    });
    setError('');
    setSuccess('');
  };

  const changePasswordField = (event) => {
    const { name, value } = event.target;
    setPasswordForm((current) => ({ ...current, [name]: value }));
    setPasswordErrors((current) => ({ ...current, [name]: '' }));
    setPasswordError('');
    setPasswordSuccess('');
  };

  const submit = async (event) => {
    event.preventDefault();
    const sanitizedForm = buildProfileUpdatePayload(form);
    const nextErrors = validateProfileForm(sanitizedForm);

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      setSuccess('');
      return;
    }

    const updatePayload = getChangedProfilePayload(user, sanitizedForm);
    if (!Object.keys(updatePayload).length) {
      setErrors({});
      setError('');
      setSuccess(t('pages.profile.no_changes'));
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const updatedProfile = await profileService.update(updatePayload);
      setUser(updatedProfile);
      setForm(getProfileFormValues(updatedProfile));
      setSuccess(t('pages.profile.updated'));
    } catch (requestError) {
      const serverErrors = getServerFieldErrors(requestError);
      setErrors(serverErrors);
      setError(
        getApiErrorMessage(requestError, t('pages.profile.update_failed')),
      );
    } finally {
      setLoading(false);
    }
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    const nextErrors = validatePasswordChangeForm(passwordForm);

    if (Object.keys(nextErrors).length) {
      setPasswordErrors(nextErrors);
      setPasswordSuccess('');
      return;
    }

    setPasswordLoading(true);
    setPasswordError('');
    setPasswordSuccess('');

    try {
      await profileService.changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });
      setPasswordForm(INITIAL_PASSWORD_FORM);
      setPasswordErrors({});
      setPasswordSuccess(t('pages.profile.password_updated'));
    } catch (requestError) {
      setPasswordError(
        getApiErrorMessage(
          requestError,
          t('pages.profile.password_update_failed'),
        ),
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    setSuccess('');

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setError(t('pages.profile.photo_type'));
      event.target.value = '';
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      setError(t('pages.profile.photo_size'));
      event.target.value = '';
      return;
    }

    setPhotoLoading(true);
    try {
      const photo = await profileService.uploadPhoto(file);
      if (photo?.profile_image_url && user) {
        setUser({ ...user, profile_image_url: photo.profile_image_url });
      } else {
        await refreshProfile();
      }
      setSuccess(t('pages.profile.photo_updated'));
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, t('pages.profile.upload_failed')),
      );
    } finally {
      setPhotoLoading(false);
      event.target.value = '';
    }
  };

  const fieldError = (name) =>
    errors[name] ? (
      <p
        id={`${name}-error`}
        className="mt-1 text-xs font-semibold text-red-500"
      >
        {errors[name]}
      </p>
    ) : null;

  const fieldClass = (name) =>
    clsx(
      'input-field',
      errors[name] && 'border-red-300 focus:border-red-500 focus:ring-red-100',
    );

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fadeIn">
      <div>
        <p className="page-kicker">{t('pages.profile.kicker')}</p>
        <h1 className="page-title">{t('pages.profile.title')}</h1>
        <p className="page-copy">
          {t('pages.profile.copy')}
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[0.72fr_1.28fr]">
        <aside className="space-y-5">
          <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
            <div className="h-28 bg-gradient-to-br from-emerald-700 via-emerald-800 to-slate-900" />
            <div className="px-6 pb-6 text-center">
              <div className="relative mx-auto -mt-12 h-24 w-24">
                {user?.profile_image_url ? (
                  <img
                    src={user.profile_image_url}
                    alt={t('pages.profile.photo_alt')}
                    className="h-full w-full rounded-[1.5rem] border-4 border-white object-cover shadow-lg"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center rounded-[1.5rem] border-4 border-white bg-emerald-100 text-emerald-800 shadow-lg">
                    <UserRound className="h-9 w-9" />
                  </div>
                )}
                <label
                  className={clsx(
                    'absolute -bottom-2 -right-2 grid h-9 w-9 place-items-center rounded-xl bg-slate-950 text-white shadow-lg',
                    photoLoading
                      ? 'cursor-wait opacity-75'
                      : 'cursor-pointer hover:bg-emerald-800',
                  )}
                  title={t('common.upload_profile_photo')}
                >
                  <Camera className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={upload}
                    disabled={photoLoading}
                  />
                </label>
              </div>
              <h2 className="mt-4 text-xl font-black">{user?.full_name}</h2>
              <p className="mt-1 text-sm capitalize text-slate-500">
                {formatRole(user?.role)}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black ${user?.is_verified ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}
                >
                  {user?.is_verified ? (
                    <BadgeCheck className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                  {user?.is_verified
                    ? t('common.verified')
                    : t('common.verification_pending')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-black text-amber-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400" />
                  {Number(user?.rating || 0).toFixed(1)}
                </span>
              </div>
              {user?.district && (
                <p className="mt-4 flex items-center justify-center gap-1 text-sm text-slate-500">
                  <MapPin className="h-4 w-4" />
                  {formatDistrict(user.district)}
                </p>
              )}
            </div>
          </div>
          {user?.role === 'farmer' && (
            <div className="rounded-[1.5rem] bg-slate-950 p-6 text-white">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-300">
                {t('pages.profile.farmer_wallet')}
              </p>
              <p className="mt-2 text-3xl font-black">
                {formatCurrency(user.wallet_balance)}
              </p>
              <p className="mt-2 text-xs leading-5 text-slate-400">
                {t('pages.profile.wallet_copy')}
              </p>
            </div>
          )}
        </aside>

        <div className="space-y-6">
          <form
            onSubmit={submit}
            className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
            noValidate
          >
          <div className="mb-6">
            <h2 className="text-xl font-black">
              {t('pages.profile.personal_info')}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {t('pages.profile.personal_info_copy')}
            </p>
          </div>
          <ErrorAlert message={error} onDismiss={() => setError('')} />
          {success && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">
              {success}
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="profile_full_name" className="label">
                {t('full_name')}
              </label>
              <input
                id="profile_full_name"
                name="full_name"
                className={fieldClass('full_name')}
                value={form.full_name}
                onChange={change}
                maxLength={100}
                autoComplete="name"
                aria-invalid={Boolean(errors.full_name)}
                aria-describedby={
                  errors.full_name ? 'full_name-error' : undefined
                }
              />
              {fieldError('full_name')}
            </div>
            <div>
              <label htmlFor="profile_phone" className="label">
                {t('phone')}
              </label>
              <input
                id="profile_phone"
                name="phone"
                className={fieldClass('phone')}
                value={form.phone}
                onChange={change}
                maxLength={10}
                pattern="07[0-9]{8}"
                autoComplete="tel"
                inputMode="numeric"
                placeholder="0771234567"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'phone-error' : undefined}
              />
              {fieldError('phone')}
            </div>
            <div>
              <label htmlFor="profile_email" className="label">
                {t('email_address')}
              </label>
              <input
                id="profile_email"
                name="email"
                type="email"
                className={fieldClass('email')}
                value={form.email}
                onChange={change}
                maxLength={100}
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
              />
              {fieldError('email')}
            </div>
            <div>
              <label htmlFor="profile_district" className="label">
                {t('profile_fields.district')}
              </label>
              <select
                id="profile_district"
                name="district"
                className={fieldClass('district')}
                value={form.district}
                onChange={change}
                aria-invalid={Boolean(errors.district)}
                aria-describedby={
                  errors.district ? 'district-error' : undefined
                }
              >
                <option value="">{t('forms.select_district')}</option>
                {DISTRICTS.map((district) => (
                  <option key={district} value={district}>
                    {formatDistrict(district)}
                  </option>
                ))}
              </select>
              {fieldError('district')}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="profile_address" className="label">
                {t('common.address')}
              </label>
              <textarea
                id="profile_address"
                name="address"
                rows={2}
                maxLength={300}
                className={fieldClass('address')}
                value={form.address}
                onChange={change}
                autoComplete="street-address"
                aria-invalid={Boolean(errors.address)}
                aria-describedby={errors.address ? 'address-error' : undefined}
              />
              {fieldError('address')}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="profile_bio" className="label">
                {t('pages.profile.bio_label')}
              </label>
              <textarea
                id="profile_bio"
                name="bio"
                rows={4}
                maxLength={500}
                className={fieldClass('bio')}
                value={form.bio}
                onChange={change}
                placeholder={t('pages.profile.bio_placeholder')}
                aria-invalid={Boolean(errors.bio)}
                aria-describedby={
                  errors.bio
                    ? 'bio-error profile_bio_count'
                    : 'profile_bio_count'
                }
              />
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                {fieldError('bio') || <span />}
                <span
                  id="profile_bio_count"
                  className="text-xs font-semibold text-slate-400"
                >
                  {form.bio.length}/500
                </span>
              </div>
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <Button type="submit" loading={loading}>
              {t('common.save_profile')}
            </Button>
          </div>
          </form>

          <form
            onSubmit={submitPassword}
            className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
            noValidate
          >
            <div className="mb-6">
              <h2 className="text-xl font-black">
                {t('pages.profile.security')}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {t('pages.profile.security_copy')}
              </p>
            </div>
            <ErrorAlert
              message={passwordError}
              onDismiss={() => setPasswordError('')}
            />
            {passwordSuccess && (
              <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">
                {passwordSuccess}
              </div>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <PasswordField
                  id="profile_current_password"
                  name="current_password"
                  label={t('pages.profile.current_password')}
                  value={passwordForm.current_password}
                  onChange={changePasswordField}
                  error={passwordErrors.current_password}
                  autoComplete="current-password"
                />
              </div>
              <PasswordField
                id="profile_new_password"
                name="new_password"
                label={t('pages.profile.new_password')}
                value={passwordForm.new_password}
                onChange={changePasswordField}
                error={passwordErrors.new_password}
                autoComplete="new-password"
              />
              <PasswordField
                id="profile_confirm_password"
                name="confirm_password"
                label={t('pages.profile.confirm_new_password')}
                value={passwordForm.confirm_password}
                onChange={changePasswordField}
                error={passwordErrors.confirm_password}
                autoComplete="new-password"
              />
            </div>
            <div className="mt-6 flex justify-end">
              <Button type="submit" loading={passwordLoading}>
                {t('pages.profile.update_password')}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
