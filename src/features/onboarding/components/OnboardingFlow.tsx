import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Compass,
  Globe2,
  ImagePlus,
  Layers,
  LayoutGrid,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  User as UserIcon,
  X,
} from 'lucide-react';
import ceramicPourOverImg from '../../../assets/images/vylo_ceramic_pour_over_1797169932217.jpg';
import linenJacketImg from '../../../assets/images/vylo_linen_chore_jacket_1797169935525.jpg';
import oakLoungeChairImg from '../../../assets/images/oak_lounge_chair_1797199169114.jpg';
import filmCameraImg from '../../../assets/images/film_camera_product_1797199166893.jpg';
import { ROOT_CATEGORIES } from '../../categories';
import {
  COUNTRY_BILLING_CONFIGS,
  CURRENCY_CONFIGS,
  MEMBERSHIP_PLANS,
  SELF_SERVE_PLAN_ORDER,
  quotePlanPrice,
  type BillingInterval,
  type IntlCurrencyCode,
  type MembershipTierId,
} from '../../membership';
import { isSupabaseConfigured, supabase } from '../../../lib/supabase';
import type {
  AccountIntent,
  OnboardingState,
  OnboardingStepId,
  SellerType,
  UserProfile,
} from '../../../types';
import {
  ONBOARDING_INTEREST_OPTIONS,
  SUPPORTED_LANGUAGES,
  getNextOnboardingStep,
  getOnboardingProgressPercent,
  getOnboardingStepsForIntent,
  getPreviousOnboardingStep,
  readImageFileToCompactDataUrl,
} from '../constants';

interface OnboardingFlowProps {
  onboarding: OnboardingState;
  userProfile: UserProfile;
  billingInterval: BillingInterval;
  authUserEmail?: string | null;
  onChangeOnboarding: (patch: Partial<OnboardingState>) => void;
  onChangeUserProfile: (patch: Partial<UserProfile>) => void;
  onChangeBillingInterval: (interval: BillingInterval) => void;
  onCompleteOnboarding: (destination: 'marketplace' | 'create' | 'seller') => void;
  onExitForLater: () => void;
}

const STEP_LABELS: Record<OnboardingStepId, string> = {
  welcome: 'Welcome',
  intent: 'Your focus',
  interests: 'Interests',
  profile: 'Profile',
  seller: 'Storefront',
  membership: 'Membership',
  complete: 'Ready',
};

const INTENT_OPTIONS: Array<{
  id: AccountIntent;
  title: string;
  description: string;
  Icon: typeof ShoppingBag;
}> = [
  {
    id: 'shopping',
    title: 'I want to shop',
    description: 'Discover curated listings, save boards, and message studios directly.',
    Icon: ShoppingBag,
  },
  {
    id: 'selling',
    title: 'I want to sell',
    description: 'List pieces, manage inventory, and run your own VYLO storefront.',
    Icon: Store,
  },
  {
    id: 'both',
    title: 'Both',
    description: 'Personalise discovery while keeping full seller tools ready anytime.',
    Icon: Layers,
  },
];

const SELLER_TYPE_OPTIONS: Array<{
  id: SellerType;
  label: string;
  description: string;
}> = [
  {
    id: 'individual',
    label: 'Individual',
    description: 'Personal closet, home finds, or casual local listings',
  },
  {
    id: 'registered_business',
    label: 'Registered business',
    description: 'Retailer, workshop, or licensed commercial storefront',
  },
  {
    id: 'independent_brand',
    label: 'Independent brand',
    description: 'Original maker, design studio, or small-batch label',
  },
];

const inputCls =
  'mt-1.5 min-h-[44px] w-full min-w-0 rounded-xl bg-[#F0F1F4] px-3.5 py-2.5 text-sm text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]';

export function OnboardingFlow({
  onboarding,
  userProfile,
  billingInterval,
  authUserEmail,
  onChangeOnboarding,
  onChangeUserProfile,
  onChangeBillingInterval,
  onCompleteOnboarding,
  onExitForLater,
}: OnboardingFlowProps) {
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [stepError, setStepError] = useState('');
  const [uploadingField, setUploadingField] = useState<'avatar' | 'logo' | 'banner' | null>(null);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const activeSteps = useMemo(
    () => getOnboardingStepsForIntent(onboarding.intent),
    [onboarding.intent]
  );
  const currentStep: OnboardingStepId = activeSteps.includes(onboarding.currentStep)
    ? onboarding.currentStep
    : 'welcome';
  const currentStepIndex = activeSteps.indexOf(currentStep);
  const progressPercent = getOnboardingProgressPercent(currentStep, onboarding.intent);

  useEffect(() => {
    setStepError('');
  }, [currentStep]);

  const markStepVisitedAndGo = (
    nextStep: OnboardingStepId,
    options?: { markCurrentCompleted?: boolean; markCurrentSkipped?: boolean }
  ) => {
    const completed = new Set(onboarding.completedSteps);
    const skipped = new Set(onboarding.skippedSteps);
    if (options?.markCurrentCompleted) {
      completed.add(currentStep);
      skipped.delete(currentStep);
    }
    if (options?.markCurrentSkipped) {
      skipped.add(currentStep);
    }
    onChangeOnboarding({
      status: nextStep === 'complete' ? 'completed' : 'in_progress',
      currentStep: nextStep,
      completedSteps: Array.from(completed),
      skippedSteps: Array.from(skipped),
      updatedAt: new Date().toISOString(),
    });
  };

  const goNext = (skipped = false) => {
    if (currentStep === 'profile' && !skipped && !userProfile.displayName.trim()) {
      setStepError('Add your display name or choose a handle to continue.');
      return;
    }
    const next = getNextOnboardingStep(currentStep, onboarding.intent);
    markStepVisitedAndGo(next, {
      markCurrentCompleted: !skipped,
      markCurrentSkipped: skipped,
    });
  };

  const goBack = () => {
    const prev = getPreviousOnboardingStep(currentStep, onboarding.intent);
    onChangeOnboarding({
      currentStep: prev,
      status: 'in_progress',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const trimmed = authEmail.trim();
    if (!trimmed || authPassword.length < 6) {
      setAuthError('Enter your email address and a password of at least 6 characters.');
      return;
    }
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');
    try {
      if (authMode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmed,
          password: authPassword,
        });
        if (error) {
          setAuthError(error.message);
        } else {
          setAuthPassword('');
          goNext(false);
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmed,
          password: authPassword,
        });
        if (error) {
          setAuthError(error.message);
        } else if (!data.session) {
          setAuthNotice('Check your email to confirm your account, or continue setup now.');
        } else {
          setAuthPassword('');
          if (!userProfile.displayName.trim()) {
            const guessName = trimmed.split('@')[0]?.replace(/[._-]+/g, ' ') ?? '';
            if (guessName) {
              onChangeUserProfile({
                displayName: guessName.replace(/\b\w/g, (c) => c.toUpperCase()),
                username: `@${guessName.replace(/\s+/g, '').toLowerCase()}`,
              });
            }
          }
          goNext(false);
        }
      }
    } catch {
      setAuthError('Unable to reach authentication service.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleToggleInterest = (optionId: string) => {
    const exists = onboarding.interestCategoryIds.includes(optionId);
    const next = exists
      ? onboarding.interestCategoryIds.filter((id) => id !== optionId)
      : [...onboarding.interestCategoryIds, optionId];
    onChangeOnboarding({ interestCategoryIds: next });
  };

  const handleUploadImage = async (
    file: File | undefined,
    target: 'avatar' | 'logo' | 'banner'
  ) => {
    if (!file) return;
    setUploadingField(target);
    setStepError('');
    try {
      const dataUrl = await readImageFileToCompactDataUrl(
        file,
        target === 'banner' ? 1200 : 480
      );
      if (target === 'avatar') {
        onChangeUserProfile({ avatarUrl: dataUrl });
      } else if (target === 'logo') {
        onChangeOnboarding({ storeLogoUrl: dataUrl });
      } else {
        onChangeOnboarding({ storeBannerUrl: dataUrl });
      }
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setUploadingField(null);
    }
  };

  const selectedCurrency = (userProfile.currency || 'USD') as IntlCurrencyCode;
  const selectedCountryCode = userProfile.countryCode || 'US';

  return (
    <section
      aria-label="VYLO onboarding"
      className="mx-auto max-w-5xl space-y-5 pt-2 pb-12 sm:pt-4"
    >
      {/* Top Progress Bar */}
      <div className="rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/Sleek_Teal_Ribbon_Shopping_Bag_Logo_fbe3fffc.png"
              alt=""
              className="h-7 w-7 rounded-xl object-cover"
            />
            <div>
              <p className="font-display text-sm font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5]">
                VYLO Setup
              </p>
              <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                Step{' '}
                <span className="font-money tabular-nums">
                  {Math.max(1, currentStepIndex + 1)} of {activeSteps.length}
                </span>{' '}
                · {STEP_LABELS[currentStep]}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitForLater}
            className="btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F0F1F4] px-3.5 py-1.5 text-xs font-medium text-[#3F3F46] cursor-pointer hover:bg-[#E4E6EC] hover:text-[#111115] dark:bg-[#1E1E25] dark:text-[#D4D4D8] dark:hover:bg-[#272730]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save &amp; finish later</span>
          </button>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Onboarding progress"
          className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEEF2] dark:bg-[#22222A]"
        >
          <div
            className="h-full rounded-full bg-[#10B981] transition-transform duration-300 ease-out origin-left"
            style={{ transform: `scaleX(${progressPercent / 100})` }}
          />
        </div>

        <div className="mt-2.5 hidden items-center justify-between gap-2 sm:flex">
          {activeSteps.map((stepId, index) => {
            const isActive = stepId === currentStep;
            const isCompleted = onboarding.completedSteps.includes(stepId) || index < currentStepIndex;
            return (
              <button
                key={stepId}
                type="button"
                onClick={() => {
                  if (index <= currentStepIndex || onboarding.completedSteps.includes(stepId)) {
                    onChangeOnboarding({ currentStep: stepId });
                  }
                }}
                className={`text-[11px] transition-colors ${
                  isActive
                    ? 'font-semibold text-[#059669] dark:text-[#34D399]'
                    : isCompleted
                      ? 'font-medium text-[#111115] cursor-pointer hover:text-[#059669] dark:text-[#E4E4E7]'
                      : 'text-[#71717A] cursor-default'
                }`}
              >
                {index + 1}. {STEP_LABELS[stepId]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content Container */}
      <div
        key={currentStep}
        className="animate-vylo-tab rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-8"
      >
        {/* STEP 1: WELCOME */}
        {currentStep === 'welcome' && (
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <div className="inline-flex items-center gap-2.5">
                <img
                  src="/assets/aistudio/Sleek_Teal_Ribbon_Shopping_Bag_Logo_fbe3fffc.png"
                  alt=""
                  className="h-10 w-10 rounded-2xl object-cover"
                />
                <span className="font-display text-xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5]">
                  VYLO
                </span>
              </div>

              <div>
                <h1
                  className="font-display font-bold tracking-[-0.03em] text-[#111115] dark:text-[#F4F4F5]"
                  style={{
                    fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)',
                    lineHeight: 1.08,
                    textWrap: 'balance',
                  }}
                >
                  Everything finds a place.
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA] sm:text-[15px]">
                  One VYLO account lets you discover curated goods, message makers, save favourites,
                  and launch your own international storefront whenever you are ready.
                </p>
              </div>

              {authUserEmail ? (
                <div className="space-y-4 rounded-2xl bg-[#F5F5F7] p-4 dark:bg-[#1D1D24]">
                  <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    Signed in as{' '}
                    <span className="font-semibold text-[#111115] dark:text-[#F4F4F5]">
                      {authUserEmail}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => goNext(false)}
                    className="btn-tactile inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
                  >
                    <span>Continue setup</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {isSupabaseConfigured ? (
                    <form onSubmit={handleAuthSubmit} className="space-y-3">
                      <div className="inline-flex rounded-full bg-[#F0F1F4] p-1 dark:bg-[#1E1E25]">
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('signup');
                            setAuthError('');
                            setAuthNotice('');
                          }}
                          className={`rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                            authMode === 'signup'
                              ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                              : 'text-[#52525B] dark:text-[#A1A1AA]'
                          }`}
                        >
                          Create account
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('signin');
                            setAuthError('');
                            setAuthNotice('');
                          }}
                          className={`rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                            authMode === 'signin'
                              ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                              : 'text-[#52525B] dark:text-[#A1A1AA]'
                          }`}
                        >
                          Sign in
                        </button>
                      </div>

                      <input
                        type="email"
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="Email address"
                        autoComplete="email"
                        className={inputCls}
                      />
                      <input
                        type="password"
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="Password (min 6 characters)"
                        autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                        className={inputCls}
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
                        className="btn-tactile inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399] disabled:opacity-50"
                      >
                        <span>
                          {authBusy
                            ? 'Please wait...'
                            : authMode === 'signup'
                              ? 'Create account'
                              : 'Sign in'}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-3 rounded-2xl bg-[#F5F5F7] p-4 dark:bg-[#1D1D24]">
                      <p className="text-xs leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                        Email &amp; password cloud sign-in activates when your Supabase environment
                        variables are connected. You can personalise your VYLO profile and storefront
                        right now on this device.
                      </p>
                      <button
                        type="button"
                        onClick={() => goNext(false)}
                        className="btn-tactile inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
                      >
                        <span>Get started</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    <span>
                      Supported sign-in: Email &amp; password
                      {isSupabaseConfigured ? ' (Supabase)' : ' · Local profile ready'}
                    </span>
                    {isSupabaseConfigured && (
                      <button
                        type="button"
                        onClick={() => goNext(false)}
                        className="font-medium text-[#059669] underline underline-offset-4 cursor-pointer hover:text-[#047857] dark:text-[#34D399]"
                      >
                        Personalise first
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 lg:col-span-6">
              <div className="space-y-3 pt-4">
                <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-[#ECEEF2] dark:bg-[#22222A]">
                  <img
                    src={ceramicPourOverImg}
                    alt="Hand-thrown ceramic pour-over set"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="aspect-square overflow-hidden rounded-2xl bg-[#ECEEF2] dark:bg-[#22222A]">
                  <img
                    src={filmCameraImg}
                    alt="Vintage mechanical rangefinder camera"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <div className="space-y-3">
                <div className="aspect-square overflow-hidden rounded-2xl bg-[#ECEEF2] dark:bg-[#22222A]">
                  <img
                    src={linenJacketImg}
                    alt="Belgian flax chore jacket"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-[#ECEEF2] dark:bg-[#22222A]">
                  <img
                    src={oakLoungeChairImg}
                    alt="Woven paper-cord and pale oak chair"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: USER INTENT */}
        {currentStep === 'intent' && (
          <div className="space-y-6">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5]">
                How do you plan to use VYLO?
              </h2>
              <p className="mt-1.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">
                This tailors your setup and home feed. One account always supports buying,
                messaging, and selling — you can change this anytime.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {INTENT_OPTIONS.map(({ id, title, description, Icon }) => {
                const selected = onboarding.intent === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChangeOnboarding({ intent: id })}
                    className={`btn-tactile flex flex-col items-start justify-between gap-4 rounded-2xl p-5 text-left cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#10B981]/14 text-[#111115] dark:bg-[#10B981]/20 dark:text-[#F4F4F5]'
                        : 'bg-[#F5F5F7] text-[#111115] hover:bg-[#ECEEF2] dark:bg-[#1D1D24] dark:text-[#F4F4F5] dark:hover:bg-[#24242E]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                          selected
                            ? 'bg-[#10B981] text-[#042F2E]'
                            : 'bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]'
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      {selected && (
                        <Check
                          className="h-4 w-4 text-[#059669] dark:text-[#34D399]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div>
                      <p className="font-display text-base font-semibold">{title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                        {description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 3: INTERESTS */}
        {currentStep === 'interests' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5]">
                  What catches your eye?
                </h2>
                <p className="mt-1.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">
                  Pick categories you want prioritised in Discover. You can skip this or update your
                  interests later.
                </p>
              </div>
              <span className="font-money text-xs tabular-nums text-[#059669] dark:text-[#34D399]">
                {onboarding.interestCategoryIds.length} selected
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {ONBOARDING_INTEREST_OPTIONS.map((item) => {
                const selected = onboarding.interestCategoryIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleToggleInterest(item.id)}
                    className={`btn-tactile flex items-start justify-between gap-3 rounded-2xl p-4 text-left cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#10B981]/14 text-[#111115] dark:bg-[#10B981]/20 dark:text-[#F4F4F5]'
                        : 'bg-[#F5F5F7] text-[#111115] hover:bg-[#ECEEF2] dark:bg-[#1D1D24] dark:text-[#F4F4F5] dark:hover:bg-[#24242E]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                        {item.description}
                      </p>
                    </div>
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                        selected
                          ? 'bg-[#10B981] text-[#042F2E]'
                          : 'bg-white dark:bg-[#16161B]'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 4: PERSONAL PROFILE */}
        {currentStep === 'profile' && (
          <div className="space-y-6">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5]">
                Set up your personal profile
              </h2>
              <p className="mt-1.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">
                Choose how you appear when messaging sellers, saving items, or listing pieces.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#ECEEF2] text-[#111115] dark:bg-[#22222A] dark:text-[#F4F4F5]">
                {userProfile.avatarUrl ? (
                  <img
                    src={userProfile.avatarUrl}
                    alt="Profile avatar preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-6 w-6 text-[#52525B] dark:text-[#A1A1AA]" aria-hidden="true" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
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
                  disabled={uploadingField === 'avatar'}
                  className="btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#F0F1F4] px-4 py-2 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploadingField === 'avatar' ? 'Uploading...' : 'Upload photo'}</span>
                </button>
                {userProfile.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => onChangeUserProfile({ avatarUrl: undefined })}
                    className="text-xs font-medium text-[#52525B] cursor-pointer hover:text-[#DC2626] dark:text-[#A1A1AA]"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="onb-display-name"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Display name
                </label>
                <input
                  id="onb-display-name"
                  type="text"
                  value={userProfile.displayName}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    onChangeUserProfile({ displayName: nextName });
                    if (stepError) setStepError('');
                  }}
                  placeholder="Alex Rivera"
                  className={inputCls}
                />
              </div>

              <div>
                <label
                  htmlFor="onb-username"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Username
                </label>
                <input
                  id="onb-username"
                  type="text"
                  value={userProfile.username}
                  onChange={(e) => onChangeUserProfile({ username: e.target.value })}
                  placeholder="@alexrivera"
                  className={`${inputCls} font-mono`}
                />
              </div>

              <div>
                <label
                  htmlFor="onb-country"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Country
                </label>
                <select
                  id="onb-country"
                  value={selectedCountryCode}
                  onChange={(e) => {
                    const chosen = COUNTRY_BILLING_CONFIGS.find((c) => c.code === e.target.value);
                    if (chosen) {
                      onChangeUserProfile({
                        countryCode: chosen.code,
                        country: chosen.name,
                        currency: chosen.defaultCurrency,
                      });
                    }
                  }}
                  className={inputCls}
                >
                  {COUNTRY_BILLING_CONFIGS.map((country) => (
                    <option
                      key={country.code}
                      value={country.code}
                      className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                    >
                      {country.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="onb-language"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Preferred language
                </label>
                <select
                  id="onb-language"
                  value={userProfile.language}
                  onChange={(e) => onChangeUserProfile({ language: e.target.value })}
                  className={inputCls}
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

              <div className="sm:col-span-2 sm:max-w-xs">
                <label
                  htmlFor="onb-currency"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Currency preference
                </label>
                <select
                  id="onb-currency"
                  value={selectedCurrency}
                  onChange={(e) =>
                    onChangeUserProfile({ currency: e.target.value as IntlCurrencyCode })
                  }
                  className={inputCls}
                >
                  {Object.values(CURRENCY_CONFIGS).map((cur) => (
                    <option
                      key={cur.code}
                      value={cur.code}
                      className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]"
                    >
                      {cur.code} — {cur.name} ({cur.symbol.trim()})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: SELLER ONBOARDING */}
        {currentStep === 'seller' && (
          <div className="space-y-6">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5]">
                Tell buyers about your storefront
              </h2>
              <p className="mt-1.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">
                Keep it simple for now — you can skip and finish your storefront details later in
                Profile &amp; Settings.
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
                Seller type
              </p>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {SELLER_TYPE_OPTIONS.map((opt) => {
                  const selected = onboarding.sellerType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onChangeOnboarding({ sellerType: opt.id })}
                      className={`btn-tactile rounded-2xl p-4 text-left cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#10B981]/14 text-[#111115] dark:bg-[#10B981]/20 dark:text-[#F4F4F5]'
                          : 'bg-[#F5F5F7] text-[#111115] hover:bg-[#ECEEF2] dark:bg-[#1D1D24] dark:text-[#F4F4F5] dark:hover:bg-[#24242E]'
                      }`}
                    >
                      <p className="text-sm font-semibold">{opt.label}</p>
                      <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="onb-store-name"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Store name
                </label>
                <input
                  id="onb-store-name"
                  type="text"
                  value={onboarding.storeName}
                  onChange={(e) => onChangeOnboarding({ storeName: e.target.value })}
                  placeholder={userProfile.displayName ? `${userProfile.displayName} Studio` : 'Studio Name'}
                  className={inputCls}
                />
              </div>

              <div>
                <label
                  htmlFor="onb-store-category"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Primary store category
                </label>
                <select
                  id="onb-store-category"
                  value={onboarding.storeCategoryId}
                  onChange={(e) => onChangeOnboarding({ storeCategoryId: e.target.value })}
                  className={inputCls}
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

              <div>
                <label
                  htmlFor="onb-store-location"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Location (city, country)
                </label>
                <input
                  id="onb-store-location"
                  type="text"
                  value={onboarding.storeLocation}
                  onChange={(e) => onChangeOnboarding({ storeLocation: e.target.value })}
                  placeholder={`City, ${userProfile.country}`}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-wrap items-end gap-3">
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
                  disabled={uploadingField === 'logo'}
                  className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F0F1F4] px-3.5 py-2 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:text-[#F4F4F5]"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {onboarding.storeLogoUrl ? 'Change store logo' : 'Store logo'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => bannerInputRef.current?.click()}
                  disabled={uploadingField === 'banner'}
                  className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F0F1F4] px-3.5 py-2 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:text-[#F4F4F5]"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {onboarding.storeBannerUrl ? 'Change banner' : 'Optional banner'}
                  </span>
                </button>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="onb-store-desc"
                  className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  Store description
                </label>
                <textarea
                  id="onb-store-desc"
                  rows={3}
                  value={onboarding.storeDescription}
                  onChange={(e) => onChangeOnboarding({ storeDescription: e.target.value })}
                  placeholder="Share what you craft, curate, or resell."
                  className="mt-1.5 w-full rounded-xl bg-[#F0F1F4] px-3.5 py-2.5 text-sm text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: MEMBERSHIP SELECTION */}
        {currentStep === 'membership' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5]">
                  Choose a seller plan
                </h2>
                <p className="mt-1.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">
                  Start free with up to 20 active listings. No payment is required today, and you
                  can upgrade or downgrade anytime in Seller Studio.
                </p>
              </div>

              <div className="inline-flex rounded-full bg-[#F0F1F4] p-1 dark:bg-[#1E1E25]">
                {(['monthly', 'annual'] as const).map((interval) => (
                  <button
                    key={interval}
                    type="button"
                    onClick={() => onChangeBillingInterval(interval)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors ${
                      billingInterval === interval
                        ? 'bg-[#111115] font-semibold text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]'
                        : 'text-[#52525B] dark:text-[#A1A1AA]'
                    }`}
                  >
                    {interval === 'annual' ? 'Annual billing' : 'Monthly'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {SELF_SERVE_PLAN_ORDER.map((tierId: MembershipTierId) => {
                const plan = MEMBERSHIP_PLANS[tierId];
                const quote = quotePlanPrice(
                  tierId,
                  billingInterval,
                  selectedCurrency,
                  selectedCountryCode
                );
                const selected = onboarding.selectedPlanId === tierId;

                return (
                  <button
                    key={tierId}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChangeOnboarding({ selectedPlanId: tierId })}
                    className={`btn-tactile flex flex-col justify-between rounded-2xl p-5 text-left cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#10B981]/14 text-[#111115] dark:bg-[#10B981]/20 dark:text-[#F4F4F5]'
                        : 'bg-[#F5F5F7] text-[#111115] hover:bg-[#ECEEF2] dark:bg-[#1D1D24] dark:text-[#F4F4F5] dark:hover:bg-[#24242E]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-lg font-bold">{plan.name}</p>
                        {plan.recommendedForFirstTime ? (
                          <span className="text-[11px] font-semibold text-[#059669] dark:text-[#34D399]">
                            Recommended to start
                          </span>
                        ) : selected ? (
                          <Check
                            className="h-4 w-4 text-[#059669] dark:text-[#34D399]"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>

                      <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                        {plan.audience}
                      </p>

                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className="font-money text-2xl font-semibold tabular-nums">
                          {quote.formattedMonthlyEquivalent}
                        </span>
                        <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                          / month
                        </span>
                      </div>
                      {billingInterval === 'annual' && quote.subtotalMinorUnits > 0 && (
                        <p className="mt-0.5 font-money text-[11px] tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                          {quote.formattedSubtotal}/yr excl. {quote.taxLabel}
                        </p>
                      )}

                      <ul className="mt-4 space-y-2 text-xs text-[#3F3F46] dark:text-[#D4D4D8]">
                        {plan.highlights.slice(0, 5).map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#34D399]"
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-5 pt-2 text-xs font-semibold">
                      {selected ? (
                        <span className="text-[#059669] dark:text-[#34D399]">Selected plan</span>
                      ) : (
                        <span className="text-[#52525B] dark:text-[#A1A1AA]">Select {plan.name}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F5F5F7] px-4 py-3 text-xs text-[#52525B] dark:bg-[#1D1D24] dark:text-[#A1A1AA]">
              <span className="inline-flex items-center gap-2">
                <Globe2 className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                <span>
                  Prices shown in {selectedCurrency} for {userProfile.country}. No automatic charges
                  occur during onboarding.
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Enterprise custom plans available in Seller Studio</span>
              </span>
            </div>
          </div>
        )}

        {/* COMPLETION */}
        {currentStep === 'complete' && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Setup complete</span>
                </div>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5]">
                  Welcome to VYLO
                  {userProfile.displayName.trim() ? `, ${userProfile.displayName.trim()}` : ''}.
                </h2>
                <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                  {onboarding.intent === 'shopping'
                    ? 'Your personalised discovery feed is ready. Explore curated items, save pins, and message studios directly.'
                    : 'Your unified buyer and seller account is ready. Publish your first piece or manage inventory in Seller Studio.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-[#F5F5F7] p-4 dark:bg-[#1D1D24]">
                <p className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
                  Account focus
                </p>
                <p className="mt-1 font-display text-sm font-semibold capitalize text-[#111115] dark:text-[#F4F4F5]">
                  {onboarding.intent === 'both'
                    ? 'Shopping & Selling'
                    : onboarding.intent === 'shopping'
                      ? 'Shopping'
                      : 'Selling'}
                </p>
                <p className="mt-0.5 text-xs text-[#71717A]">
                  {userProfile.country} · {userProfile.currency}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F5F5F7] p-4 dark:bg-[#1D1D24]">
                <p className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
                  Discovery interests
                </p>
                <p className="mt-1 font-money text-sm font-semibold tabular-nums text-[#111115] dark:text-[#F4F4F5]">
                  {onboarding.interestCategoryIds.length > 0
                    ? `${onboarding.interestCategoryIds.length} categories`
                    : 'All categories'}
                </p>
                <p className="mt-0.5 text-xs text-[#71717A]">Editable anytime in Profile</p>
              </div>

              <div className="rounded-2xl bg-[#F5F5F7] p-4 dark:bg-[#1D1D24]">
                <p className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
                  Seller plan
                </p>
                <p className="mt-1 font-display text-sm font-semibold text-[#059669] dark:text-[#34D399]">
                  {MEMBERSHIP_PLANS[onboarding.selectedPlanId].name}
                </p>
                <p className="mt-0.5 text-xs text-[#71717A]">
                  {onboarding.storeName.trim() || 'Ready whenever you list'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {onboarding.intent === 'shopping' ? (
                <button
                  type="button"
                  onClick={() => onCompleteOnboarding('marketplace')}
                  className="btn-tactile inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#10B981] px-6 py-2.5 text-sm font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  <span>Explore marketplace</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onCompleteOnboarding('create')}
                    className="btn-tactile inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#10B981] px-6 py-2.5 text-sm font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Create first listing</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCompleteOnboarding('seller')}
                    className="btn-tactile inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#111115] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
                  >
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                    <span>Open Seller Studio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCompleteOnboarding('marketplace')}
                    className="btn-tactile inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#F0F1F4] px-5 py-2.5 text-sm font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
                  >
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    <span>Explore marketplace</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {stepError && (
          <p className="mt-4 text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
            {stepError}
          </p>
        )}

        {/* Bottom Step Navigation (steps 2–6) */}
        {currentStep !== 'welcome' && currentStep !== 'complete' && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 pt-4">
            <button
              type="button"
              onClick={goBack}
              className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F0F1F4] px-4 py-2 text-xs font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>

            <div className="flex flex-wrap items-center gap-3">
              {(currentStep === 'interests' || currentStep === 'seller') && (
                <button
                  type="button"
                  onClick={() => goNext(true)}
                  className="btn-tactile min-h-[44px] rounded-full px-4 py-2 text-xs font-medium text-[#52525B] cursor-pointer hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
                >
                  {currentStep === 'seller' ? 'Skip & finish later' : 'Skip for now'}
                </button>
              )}

              <button
                type="button"
                onClick={() => goNext(false)}
                className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#10B981] px-5 py-2 text-xs font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
              >
                <span>
                  {currentStep === 'membership' ||
                  (onboarding.intent === 'shopping' && currentStep === 'profile')
                    ? 'Finish setup'
                    : 'Continue'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
