import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  CreditCard,
  ImagePlus,
  LayoutGrid,
  ListChecks,
  LogOut,
  MapPin,
  Moon,
  RotateCcw,
  Save,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { ROOT_CATEGORIES, type CurrencyCode } from '../features/categories';
import {
  COUNTRY_BILLING_CONFIGS,
  CURRENCY_CONFIGS,
  getActiveListingCount,
  getPlanDefinition,
  type IntlCurrencyCode,
  type SellerSubscriptionRecord,
} from '../features/membership';
import {
  ONBOARDING_INTEREST_OPTIONS,
  SUPPORTED_LANGUAGES,
  readImageFileToCompactDataUrl,
} from '../features/onboarding';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AccountIntent,
  OnboardingState,
  Product,
  Seller,
  SellerSettings,
  SellerType,
  ThemeMode,
  UserProfile,
} from '../types';

interface SellerProfileViewProps {
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  sellers: Seller[];
  activeSeller: Seller;
  products: Product[];
  savedCount: number;
  settings: SellerSettings;
  userProfile: UserProfile;
  onboarding: OnboardingState;
  subscription: SellerSubscriptionRecord;
  historyPaused: boolean;
  recentCount: number;
  onSelectActiveSeller: (sellerId: string) => void;
  onUpdateSeller: (seller: Seller) => void;
  onUpdateSettings: (patch: Partial<SellerSettings>) => void;
  onUpdateUserProfile: (patch: Partial<UserProfile>) => void;
  onUpdateOnboarding: (patch: Partial<OnboardingState>) => void;
  onOpenOnboarding: () => void;
  onOpenBilling: () => void;
  onTogglePauseHistory: () => void;
  onClearRecentHistory: () => void;
  onOpenSaved: () => void;
  onOpenStudio: () => void;
  onResetDemoData: () => void;
  authUserEmail?: string | null;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'JPY'];

function getInitials(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'VY'
  );
}

const fieldInputCls =
  'mt-1.5 min-h-[44px] w-full min-w-0 rounded-xl bg-[#F0F1F4] px-3.5 py-2.5 text-sm text-[#111115] placeholder:text-[#71717A] focus:bg-[#E7E9EE] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]';

export function SellerProfileView({
  theme,
  onChangeTheme,
  sellers,
  activeSeller,
  products,
  savedCount,
  settings,
  userProfile,
  onboarding,
  subscription,
  historyPaused,
  recentCount,
  onSelectActiveSeller,
  onUpdateSeller,
  onUpdateSettings,
  onUpdateUserProfile,
  onUpdateOnboarding,
  onOpenOnboarding,
  onOpenBilling,
  onTogglePauseHistory,
  onClearRecentHistory,
  onOpenSaved,
  onOpenStudio,
  onResetDemoData,
  authUserEmail,
}: SellerProfileViewProps) {
  const [name, setName] = useState(activeSeller.name);
  const [handle, setHandle] = useState(activeSeller.handle);
  const [city, setCity] = useState(activeSeller.city);
  const [country, setCountry] = useState(activeSeller.country);
  const [specialty, setSpecialty] = useState(activeSeller.specialty);
  const [bio, setBio] = useState(activeSeller.bio);
  const [sellerType, setSellerType] = useState<SellerType>(activeSeller.sellerType ?? 'individual');
  const [primaryCategoryId, setPrimaryCategoryId] = useState<string>(
    activeSeller.primaryCategoryId ?? 'other_misc'
  );
  const [logoUrl, setLogoUrl] = useState<string | undefined>(activeSeller.logoUrl);
  const [bannerUrl, setBannerUrl] = useState<string | undefined>(activeSeller.bannerUrl);

  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [username, setUsername] = useState(userProfile.username);
  const [personalSavedNotice, setPersonalSavedNotice] = useState(false);

  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  useEffect(() => {
    setName(activeSeller.name);
    setHandle(activeSeller.handle);
    setCity(activeSeller.city);
    setCountry(activeSeller.country);
    setSpecialty(activeSeller.specialty);
    setBio(activeSeller.bio);
    setSellerType(activeSeller.sellerType ?? 'individual');
    setPrimaryCategoryId(activeSeller.primaryCategoryId ?? 'other_misc');
    setLogoUrl(activeSeller.logoUrl);
    setBannerUrl(activeSeller.bannerUrl);
  }, [activeSeller]);

  useEffect(() => {
    setDisplayName(userProfile.displayName);
    setUsername(userProfile.username);
  }, [userProfile.displayName, userProfile.username]);

  useEffect(() => {
    if (!savedNotice) return;
    const timer = window.setTimeout(() => setSavedNotice(false), 2200);
    return () => window.clearTimeout(timer);
  }, [savedNotice]);

  useEffect(() => {
    if (!personalSavedNotice) return;
    const timer = window.setTimeout(() => setPersonalSavedNotice(false), 2200);
    return () => window.clearTimeout(timer);
  }, [personalSavedNotice]);

  const sellerListingCount = products.filter((p) => p.sellerId === activeSeller.id).length;
  const activeListingsCount = getActiveListingCount(products);
  const currentPlan = getPlanDefinition(subscription.tierId);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHandle = handle.trim().startsWith('@')
      ? handle.trim()
      : `@${handle.trim() || 'studio'}`;
    onUpdateSeller({
      ...activeSeller,
      name: name.trim() || activeSeller.name,
      handle: cleanHandle,
      city: city.trim() || activeSeller.city,
      country: country.trim() || activeSeller.country,
      specialty: specialty.trim() || activeSeller.specialty,
      bio: bio.trim() || activeSeller.bio,
      sellerType,
      primaryCategoryId,
      logoUrl,
      bannerUrl,
    });
    setSavedNotice(true);
  };

  const handleSavePersonalProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = username.trim()
      ? username.trim().startsWith('@')
        ? username.trim()
        : `@${username.trim()}`
      : '';
    onUpdateUserProfile({
      displayName: displayName.trim(),
      username: cleanUsername,
    });
    setPersonalSavedNotice(true);
  };

  const handleUploadImage = async (
    file: File | undefined,
    target: 'avatar' | 'logo' | 'banner'
  ) => {
    if (!file) return;
    try {
      const dataUrl = await readImageFileToCompactDataUrl(file, target === 'banner' ? 1200 : 480);
      if (target === 'avatar') {
        onUpdateUserProfile({ avatarUrl: dataUrl });
      } else if (target === 'logo') {
        setLogoUrl(dataUrl);
      } else {
        setBannerUrl(dataUrl);
      }
    } catch {
      // Ignore unreadable uploads cleanly
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const trimmedEmail = authEmail.trim();
    if (!trimmedEmail || authPassword.length < 6) {
      setAuthError('Enter your email and a password of at least 6 characters.');
      return;
    }
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');
    try {
      if (authMode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password: authPassword,
        });
        if (error) {
          setAuthError(error.message);
        } else {
          setAuthPassword('');
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password: authPassword,
        });
        if (error) {
          setAuthError(error.message);
        } else if (!data.session) {
          setAuthNotice('Check your email to confirm your account.');
        } else {
          setAuthPassword('');
        }
      }
    } catch {
      setAuthError('Unable to reach authentication service.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  return (
    <section className="space-y-6 pt-2 sm:pt-4">
      {/* Top Identity Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:flex-row sm:items-center sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#10B981] font-display text-lg font-bold text-[#042F2E] sm:h-16 sm:w-16 sm:text-xl">
            {getInitials(activeSeller.name)}
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5] sm:text-2xl">
              {activeSeller.name}
            </h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <span className="font-mono">{activeSeller.handle}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                {activeSeller.city}, {activeSeller.country}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-money tabular-nums">
                {sellerListingCount} listings · {activeSeller.followers.toLocaleString()} followers
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSaved}
            className="btn-tactile inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#F0F1F4] px-4 py-2 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
          >
            <Bookmark className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
            <span>
              Saved <span className="font-money tabular-nums">({savedCount})</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenStudio}
            className="btn-tactile inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Seller Studio</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Unified Personal Profile + Seller Storefront Editor */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          <form
            onSubmit={handleSavePersonalProfile}
            className="space-y-5 rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
                  Personal Profile &amp; Preferences
                </h2>
                <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  One VYLO account handles shopping, messaging, saving, and selling.
                </p>
              </div>
              {personalSavedNotice && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Saved
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#ECEEF2] text-[#111115] dark:bg-[#22222A] dark:text-[#F4F4F5]">
                {userProfile.avatarUrl ? (
                  <img
                    src={userProfile.avatarUrl}
                    alt="Personal profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-5 w-5 text-[#52525B] dark:text-[#A1A1AA]" aria-hidden="true" />
                )}
              </div>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleUploadImage(e.target.files?.[0], 'avatar');
                  e.currentTarget.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F0F1F4] px-3.5 py-1.5 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5]"
              >
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{userProfile.avatarUrl ? 'Change photo' : 'Profile image'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="personal-display-name"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Display name
                </label>
                <input
                  id="personal-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className={fieldInputCls}
                />
              </div>
              <div>
                <label
                  htmlFor="personal-username"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Username
                </label>
                <input
                  id="personal-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="@username"
                  className={`${fieldInputCls} font-mono`}
                />
              </div>

              <div>
                <label
                  htmlFor="personal-country"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Country / Region
                </label>
                <select
                  id="personal-country"
                  value={userProfile.countryCode}
                  onChange={(e) => {
                    const chosen = COUNTRY_BILLING_CONFIGS.find((c) => c.code === e.target.value);
                    if (chosen) {
                      onUpdateUserProfile({
                        countryCode: chosen.code,
                        country: chosen.name,
                        currency: chosen.defaultCurrency,
                      });
                    }
                  }}
                  className={fieldInputCls}
                >
                  {COUNTRY_BILLING_CONFIGS.map((c) => (
                    <option
                      key={c.code}
                      value={c.code}
                      className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                    >
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="personal-language"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Language
                </label>
                <select
                  id="personal-language"
                  value={userProfile.language}
                  onChange={(e) => onUpdateUserProfile({ language: e.target.value })}
                  className={fieldInputCls}
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option
                      key={lang}
                      value={lang}
                      className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                    >
                      {lang}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="personal-currency"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Preferred currency
                </label>
                <select
                  id="personal-currency"
                  value={userProfile.currency}
                  onChange={(e) =>
                    onUpdateUserProfile({ currency: e.target.value as IntlCurrencyCode })
                  }
                  className={fieldInputCls}
                >
                  {Object.values(CURRENCY_CONFIGS).map((cur) => (
                    <option
                      key={cur.code}
                      value={cur.code}
                      className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                    >
                      {cur.code} — {cur.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
                  Account focus
                </span>
                <div className="mt-1.5 inline-flex w-full rounded-xl bg-[#F0F1F4] p-1 dark:bg-[#1E1E25]">
                  {(
                    [
                      { id: 'shopping', label: 'Shopping' },
                      { id: 'selling', label: 'Selling' },
                      { id: 'both', label: 'Both' },
                    ] as Array<{ id: AccountIntent; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateOnboarding({ intent: opt.id })}
                      className={`min-h-[36px] flex-1 rounded-lg px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                        onboarding.intent === opt.id
                          ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                          : 'text-[#52525B] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
                Discovery interests
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ONBOARDING_INTEREST_OPTIONS.map((item) => {
                  const selected = onboarding.interestCategoryIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        const next = selected
                          ? onboarding.interestCategoryIds.filter((id) => id !== item.id)
                          : [...onboarding.interestCategoryIds, item.id];
                        onUpdateOnboarding({ interestCategoryIds: next });
                      }}
                      className={`rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#10B981] font-semibold text-[#042F2E]'
                          : 'bg-[#F0F1F4] text-[#3F3F46] hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:text-[#D4D4D8]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="btn-tactile inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#111115] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D]"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save Personal Info</span>
              </button>
            </div>
          </form>

          <form
            onSubmit={handleSaveProfile}
            className="space-y-5 rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6"
          >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
                Seller Profile
              </h2>
              <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                Choose your active studio and customize how buyers see your storefront.
              </p>
            </div>

            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Saved
              </span>
            )}
          </div>

          <div>
            <label
              htmlFor="profile-active-seller"
              className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
            >
              Active Studio Account
            </label>
            <select
              id="profile-active-seller"
              value={activeSeller.id}
              onChange={(e) => onSelectActiveSeller(e.target.value)}
              className={fieldInputCls}
            >
              {sellers.map((s) => (
                <option
                  key={s.id}
                  value={s.id}
                  className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                >
                  {s.name} ({s.handle}) — {s.city}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
              >
                Shop / Studio Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={fieldInputCls}
              />
            </div>

            <div>
              <label
                htmlFor="profile-handle"
                className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
              >
                Handle
              </label>
              <input
                id="profile-handle"
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className={`${fieldInputCls} font-mono`}
              />
            </div>

            <div>
              <label
                htmlFor="profile-city"
                className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
              >
                City
              </label>
              <input
                id="profile-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={fieldInputCls}
              />
            </div>

            <div>
              <label
                htmlFor="profile-country"
                className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
              >
                Country
              </label>
              <input
                id="profile-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className={fieldInputCls}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-specialty"
              className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
            >
              Specialty
            </label>
            <input
              id="profile-specialty"
              type="text"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className={fieldInputCls}
            />
          </div>

          <div>
            <label
              htmlFor="profile-bio"
              className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
            >
              Studio Bio
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1.5 w-full rounded-xl bg-[#F0F1F4] px-3.5 py-2.5 text-sm text-[#111115] placeholder:text-[#71717A] focus:bg-[#E7E9EE] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-seller-type"
                className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
              >
                Seller type
              </label>
              <select
                id="profile-seller-type"
                value={sellerType}
                onChange={(e) => setSellerType(e.target.value as SellerType)}
                className={fieldInputCls}
              >
                <option value="individual" className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">
                  Individual
                </option>
                <option value="registered_business" className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">
                  Registered business
                </option>
                <option value="independent_brand" className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">
                  Independent brand
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-store-category"
                className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
              >
                Primary store category
              </label>
              <select
                id="profile-store-category"
                value={primaryCategoryId}
                onChange={(e) => setPrimaryCategoryId(e.target.value)}
                className={fieldInputCls}
              >
                {ROOT_CATEGORIES.map((cat) => (
                  <option
                    key={cat.id}
                    value={cat.id}
                    className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                  >
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleUploadImage(e.target.files?.[0], 'logo');
                e.currentTarget.value = '';
              }}
            />
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleUploadImage(e.target.files?.[0], 'banner');
                e.currentTarget.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F0F1F4] px-3.5 py-1.5 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5]"
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{logoUrl ? 'Change store logo' : 'Upload store logo'}</span>
            </button>
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              className="btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F0F1F4] px-3.5 py-1.5 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5]"
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{bannerUrl ? 'Change banner' : 'Optional banner'}</span>
            </button>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#10B981] px-5 py-2.5 text-xs font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Profile</span>
            </button>
          </div>
          </form>
        </div>

        {/* Right Column: Membership, Onboarding, Account, Appearance & Store Settings */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                  Membership &amp; Setup
                </p>
                <h2 className="mt-1 font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
                  {currentPlan.name}
                </h2>
                <p className="mt-0.5 font-money text-xs tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                  {currentPlan.entitlements.activeListingLimit === null
                    ? `${activeListingsCount} active listings · Custom capacity`
                    : `${activeListingsCount} / ${currentPlan.entitlements.activeListingLimit} active listings`}
                </p>
              </div>
              <span className="font-mono text-xs capitalize text-[#52525B] dark:text-[#A1A1AA]">
                {subscription.billingInterval}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenBilling}
                className="btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
              >
                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Manage plans &amp; billing</span>
              </button>
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#F0F1F4] px-4 py-2 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:hover:bg-[#272730]"
              >
                <ListChecks className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                <span>
                  {onboarding.status === 'completed'
                    ? 'Revisit onboarding'
                    : onboarding.status === 'in_progress'
                      ? 'Resume setup'
                      : 'Start onboarding'}
                </span>
              </button>
            </div>
          </div>
          {isSupabaseConfigured && (
            <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6">
              <h2 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
                Account
              </h2>

              {authUserEmail ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#111115] dark:text-[#F4F4F5]">
                      {authUserEmail}
                    </p>
                    <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                      Signed in for synced listings, saved pins, and inbox threads
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#F0F1F4] px-4 py-2 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:hover:bg-[#272730]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleAuthSubmit} className="mt-3 space-y-3">
                  <div className="inline-flex rounded-full bg-[#F0F1F4] p-1 dark:bg-[#1E1E25]">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('signin');
                        setAuthError('');
                        setAuthNotice('');
                      }}
                      className={`rounded-full px-3.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                        authMode === 'signin'
                          ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                          : 'text-[#52525B] dark:text-[#A1A1AA]'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('signup');
                        setAuthError('');
                        setAuthNotice('');
                      }}
                      className={`rounded-full px-3.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                        authMode === 'signup'
                          ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                          : 'text-[#52525B] dark:text-[#A1A1AA]'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>

                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="Email address"
                    autoComplete="email"
                    className={fieldInputCls}
                  />
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Password (min 6 characters)"
                    autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                    className={fieldInputCls}
                  />

                  {authError && (
                    <p className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
                      {authError}
                    </p>
                  )}
                  {authNotice && (
                    <p className="text-xs font-medium text-[#059669] dark:text-[#34D399]">
                      {authNotice}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="btn-tactile w-full min-h-[42px] rounded-full bg-[#111115] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#27272A] disabled:opacity-50 dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
                  >
                    {authBusy
                      ? 'Please wait...'
                      : authMode === 'signin'
                        ? 'Sign In'
                        : 'Create Account'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Theme Mode Card */}
          <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
              Appearance
            </h2>
            <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              Switch between light and dark theme across the marketplace.
            </p>

            <div
              role="radiogroup"
              aria-label="Theme mode"
              className="mt-4 grid grid-cols-2 gap-3"
            >
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'light'}
                onClick={() => onChangeTheme('light')}
                className={`btn-tactile flex flex-col items-start gap-3 rounded-2xl p-4 text-left cursor-pointer transition-colors ${
                  theme === 'light'
                    ? 'bg-[#10B981]/15 text-[#111115] dark:text-[#F4F4F5]'
                    : 'bg-[#F0F1F4] text-[#52525B] hover:bg-[#E6E8EE] dark:bg-[#1E1E25] dark:text-[#A1A1AA] dark:hover:bg-[#25252E]'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#111115] shadow-xs">
                    <Sun className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                  </span>
                  {theme === 'light' && (
                    <Check className="h-4 w-4 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">Light</p>
                  <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">Clean daylight canvas</p>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={theme === 'dark'}
                onClick={() => onChangeTheme('dark')}
                className={`btn-tactile flex flex-col items-start gap-3 rounded-2xl p-4 text-left cursor-pointer transition-colors ${
                  theme === 'dark'
                    ? 'bg-[#10B981]/15 text-[#111115] dark:text-[#F4F4F5]'
                    : 'bg-[#F0F1F4] text-[#52525B] hover:bg-[#E6E8EE] dark:bg-[#1E1E25] dark:text-[#A1A1AA] dark:hover:bg-[#25252E]'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B0B0D] text-[#F4F4F5]">
                    <Moon className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                  </span>
                  {theme === 'dark' && (
                    <Check className="h-4 w-4 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">Dark</p>
                  <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">Low-glare studio mode</p>
                </div>
              </button>
            </div>
          </div>

          {/* Storefront & Preferences Card */}
          <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#111115] dark:text-[#F4F4F5]">
              Settings
            </h2>

            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="settings-default-currency"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Default Listing Currency
                </label>
                <select
                  id="settings-default-currency"
                  value={settings.defaultCurrency}
                  onChange={(e) =>
                    onUpdateSettings({ defaultCurrency: e.target.value as CurrencyCode })
                  }
                  className={fieldInputCls}
                >
                  {CURRENCIES.map((cur) => (
                    <option
                      key={cur}
                      value={cur}
                      className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                    >
                      {cur}
                    </option>
                  ))}
                </select>
              </div>

              <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                <label className="flex cursor-pointer items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111115] dark:text-[#F4F4F5]">
                      Smart Listing Auto-fill
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                      Guess category, price, and specs from title &amp; description
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.autoFillListings}
                    onChange={(e) => onUpdateSettings({ autoFillListings: e.target.checked })}
                    className="h-4 w-4 shrink-0 accent-[#10B981]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111115] dark:text-[#F4F4F5]">
                      Offer Alerts
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                      Highlight incoming buyer offers in Inbox
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.offerAlerts}
                    onChange={(e) => onUpdateSettings({ offerAlerts: e.target.checked })}
                    className="h-4 w-4 shrink-0 accent-[#10B981]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111115] dark:text-[#F4F4F5]">
                      Message Notifications
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                      Show unread conversation counters in navigation
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.messageNotifications}
                    onChange={(e) =>
                      onUpdateSettings({ messageNotifications: e.target.checked })
                    }
                    className="h-4 w-4 shrink-0 accent-[#10B981]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111115] dark:text-[#F4F4F5]">
                      Local Pickup Option
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                      Enable in-person meetup scheduling in threads
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.localPickupEnabled}
                    onChange={(e) =>
                      onUpdateSettings({ localPickupEnabled: e.target.checked })
                    }
                    className="h-4 w-4 shrink-0 accent-[#10B981]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111115] dark:text-[#F4F4F5]">
                      Pause Browsing History
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                      Stop recording recently viewed pins on this device
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={historyPaused}
                    onChange={onTogglePauseHistory}
                    className="h-4 w-4 shrink-0 accent-[#10B981]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={recentCount === 0}
                  onClick={onClearRecentHistory}
                  className="btn-tactile rounded-full bg-[#F0F1F4] px-3.5 py-2 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:hover:bg-[#272730]"
                >
                  Clear recent views ({recentCount})
                </button>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#71717A] cursor-pointer hover:text-[#DC2626] dark:hover:text-[#F87171]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset demo data</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        onResetDemoData();
                      }}
                      className="rounded-full bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#EF4444]"
                    >
                      Confirm reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="text-xs font-medium text-[#52525B] cursor-pointer hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
