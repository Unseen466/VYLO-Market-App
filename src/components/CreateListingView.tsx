import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Minus, Plus, Save, ShieldAlert } from 'lucide-react';
import { formatListingPrice } from '../data/marketplace';
import {
  CategorySelector,
  detectProhibitedContent,
  getCategoryById,
  getEffectiveAttributeSchema,
  INTERNATIONAL_SIZE_OPTIONS,
  isCategoryFree,
  isCategoryProperty,
  isCategorySelectable,
  type CurrencyCode,
  type InternationalSizeSystem,
  type ListingAttributes,
  type ListingCondition,
  type ListingStatus,
} from '../features/categories';
import {
  ProductImageUploader,
  useListingImageManager,
} from '../features/images';
import type { ListingCapacityCheck } from '../features/membership';
import type { Product, ProductImage, Seller } from '../types';
import { suggestSellerListingDetails } from '../utils/intelligentSearch';

interface CreateListingViewProps {
  sellers: Seller[];
  initialCategoryId?: string;
  editingProduct?: Product | null;
  defaultSellerId?: string;
  defaultCurrency?: CurrencyCode;
  autoFillEnabled?: boolean;
  capacityCheck?: ListingCapacityCheck;
  canScheduleListing?: boolean;
  onOpenPlans?: () => void;
  onPublishListing: (
    listingData: Omit<Product, 'id' | 'sku' | 'likes' | 'rating' | 'comments'>,
    editingProductId?: string
  ) => void;
  onCancel: () => void;
}

const CONDITIONS: ListingCondition[] = [
  'New with tags',
  'New',
  'Like new',
  'Good',
  'Fair',
  'Vintage',
];

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'JPY'];

function resolveInitialImages(product?: Product | null): ProductImage[] {
  if (!product) return [];
  if (product.images && product.images.length > 0) return product.images;
  if (product.image) {
    return [
      {
        id: `${product.id}-img-1`,
        url: product.image,
        thumbnailUrl: product.image,
        ownerId: product.sellerId,
        isPrimary: true,
        sourceType: 'preset',
      },
    ];
  }
  return [];
}

const inputCls =
  'mt-1.5 min-h-[44px] w-full min-w-0 rounded-xl bg-[#F0F1F4] px-3.5 py-2.5 text-sm text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]';

const selectCls =
  'mt-1.5 min-h-[44px] w-full min-w-0 rounded-xl bg-[#F0F1F4] px-3 py-2.5 text-sm text-[#111115] disabled:opacity-50 focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]';

const compactInputCls =
  'min-h-[42px] w-full min-w-0 rounded-xl bg-[#F0F1F4] px-3 text-xs text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]';

type AutoField =
  | 'category'
  | 'price'
  | 'currency'
  | 'condition'
  | 'origin'
  | 'materials'
  | 'variants'
  | 'brand'
  | 'color'
  | 'size'
  | 'modelName'
  | 'storageCapacity'
  | 'connectivity'
  | 'make'
  | 'vehicleModel'
  | 'year'
  | 'mileageKm'
  | 'listingMode'
  | 'propertyType'
  | 'bedrooms'
  | 'bathrooms'
  | 'floorAreaSqm'
  | 'furnished'
  | 'dimensionsCm'
  | 'isOneTimeSale';

export function CreateListingView({
  sellers,
  initialCategoryId,
  editingProduct,
  defaultSellerId,
  defaultCurrency = 'USD',
  autoFillEnabled = true,
  capacityCheck,
  canScheduleListing = false,
  onOpenPlans,
  onPublishListing,
  onCancel,
}: CreateListingViewProps) {
  const isEditing = Boolean(editingProduct);
  const defaultSeller = sellers.find((s) => s.id === defaultSellerId) ?? sellers[0];

  const [draftListingId] = useState<string>(
    () => editingProduct?.id ?? `prod-custom-${Date.now()}`
  );

  const [title, setTitle] = useState(editingProduct?.title ?? '');
  const [description, setDescription] = useState(editingProduct?.description ?? '');
  const [categoryId, setCategoryId] = useState<string>(() => {
    if (editingProduct?.categoryId && getCategoryById(editingProduct.categoryId)) {
      return editingProduct.categoryId;
    }
    if (initialCategoryId && getCategoryById(initialCategoryId)) {
      return initialCategoryId;
    }
    return 'other_misc';
  });
  const [condition, setCondition] = useState<ListingCondition>(
    editingProduct?.condition ?? 'Like new'
  );
  const [currency, setCurrency] = useState<CurrencyCode>(
    editingProduct?.currency ?? defaultCurrency
  );
  const [isFree, setIsFree] = useState<boolean>(
    editingProduct ? editingProduct.price === 0 : isCategoryFree(initialCategoryId ?? '')
  );
  const [price, setPrice] = useState(
    editingProduct ? String(editingProduct.price) : ''
  );
  const [stock, setStock] = useState(editingProduct ? String(editingProduct.stock || 1) : '1');
  const [sellerId, setSellerId] = useState(
    editingProduct?.sellerId ?? defaultSeller?.id ?? 'seller-kuro'
  );
  const [origin, setOrigin] = useState(
    editingProduct?.origin ??
      (defaultSeller ? `${defaultSeller.city}, ${defaultSeller.country}` : 'Kyoto, Japan')
  );
  const [materialsInput, setMaterialsInput] = useState(
    editingProduct?.materials.join(', ') ?? ''
  );
  const [variantsInput, setVariantsInput] = useState(
    editingProduct?.variants.join(', ') ?? 'Standard'
  );
  const [isOneTimeSale, setIsOneTimeSale] = useState<boolean>(
    Boolean(editingProduct?.isOneTimeSale)
  );
  const [scheduledPublishAt, setScheduledPublishAt] = useState<string>(
    editingProduct?.scheduledPublishAt ?? ''
  );
  const [showMoreDetails, setShowMoreDetails] = useState(isEditing);
  const [error, setError] = useState('');

  const [brand, setBrand] = useState(editingProduct?.attributes?.brand ?? '');
  const [sizeSystem, setSizeSystem] = useState<InternationalSizeSystem>(
    editingProduct?.attributes?.sizeSystem ?? 'EU'
  );
  const [size, setSize] = useState(editingProduct?.attributes?.size ?? 'M');
  const [color, setColor] = useState(editingProduct?.attributes?.color ?? '');
  const [fit, setFit] = useState(editingProduct?.attributes?.fit ?? '');
  const [modelName, setModelName] = useState(editingProduct?.attributes?.modelName ?? '');
  const [storageCapacity, setStorageCapacity] = useState(
    editingProduct?.attributes?.storageCapacity ?? ''
  );
  const [connectivity, setConnectivity] = useState(
    editingProduct?.attributes?.connectivity ?? ''
  );
  const [make, setMake] = useState(editingProduct?.attributes?.make ?? '');
  const [vehicleModel, setVehicleModel] = useState(
    editingProduct?.attributes?.vehicleModel ?? ''
  );
  const [year, setYear] = useState(
    editingProduct?.attributes?.year ? String(editingProduct.attributes.year) : ''
  );
  const [mileageKm, setMileageKm] = useState(
    editingProduct?.attributes?.mileageKm !== undefined
      ? String(editingProduct.attributes.mileageKm)
      : ''
  );
  const [listingMode, setListingMode] = useState<'For Sale' | 'For Rent'>(
    editingProduct?.attributes?.listingMode ?? 'For Rent'
  );
  const [propertyType, setPropertyType] = useState(
    editingProduct?.attributes?.propertyType ?? 'Apartment'
  );
  const [bedrooms, setBedrooms] = useState(
    editingProduct?.attributes?.bedrooms !== undefined
      ? String(editingProduct.attributes.bedrooms)
      : '2'
  );
  const [bathrooms, setBathrooms] = useState(
    editingProduct?.attributes?.bathrooms !== undefined
      ? String(editingProduct.attributes.bathrooms)
      : '1'
  );
  const [floorAreaSqm, setFloorAreaSqm] = useState(
    editingProduct?.attributes?.floorAreaSqm !== undefined
      ? String(editingProduct.attributes.floorAreaSqm)
      : '72'
  );
  const [furnished, setFurnished] = useState<'Furnished' | 'Unfurnished' | 'Part-furnished'>(
    editingProduct?.attributes?.furnished ?? 'Part-furnished'
  );
  const [dimensionsCm, setDimensionsCm] = useState(
    editingProduct?.attributes?.dimensionsCm ?? ''
  );

  // Track which fields the user manually edited so live auto-fill never overrides manual input
  const touchedRef = useRef<Set<AutoField>>(
    new Set(initialCategoryId ? ['category'] : [])
  );

  const markTouched = (field: AutoField) => {
    touchedRef.current.add(field);
  };

  const initialImages = useMemo(
    () => resolveInitialImages(editingProduct),
    [editingProduct]
  );

  const {
    images,
    errors: imageErrors,
    isUploading,
    hasFailedUploads,
    addFiles,
    retryImage,
    replaceImage,
    removeImage,
    reorderImages,
    setCoverImage,
    dismissError,
    commitSavedImages,
    discardUnsavedUploads,
  } = useListingImageManager({
    listingId: draftListingId,
    ownerId: sellerId,
    initialImages,
  });

  useEffect(() => {
    if (!editingProduct) return;
    setTitle(editingProduct.title);
    setDescription(editingProduct.description);
    setCategoryId(editingProduct.categoryId);
    setCondition(editingProduct.condition);
    setCurrency(editingProduct.currency);
    setIsFree(editingProduct.price === 0);
    setPrice(String(editingProduct.price));
    setStock(String(editingProduct.stock || 1));
    setSellerId(editingProduct.sellerId);
    setOrigin(editingProduct.origin);
    setMaterialsInput(editingProduct.materials.join(', '));
    setVariantsInput(editingProduct.variants.join(', '));
    setIsOneTimeSale(Boolean(editingProduct.isOneTimeSale));
  }, [editingProduct]);

  // Automatic Facebook-style smart guessing from title + description
  useEffect(() => {
    if (isEditing || !autoFillEnabled) return;
    const trimmed = `${title} ${description}`.trim();
    if (trimmed.length < 3) {
      return;
    }

    const suggestion = suggestSellerListingDetails(title, description);

    if (!touchedRef.current.has('category') && suggestion.categoryId !== 'other_misc') {
      setCategoryId(suggestion.categoryId);
    }

    if (!touchedRef.current.has('price')) {
      setPrice(String(suggestion.suggestedPrice));
      setIsFree(suggestion.suggestedPrice === 0);
    }

    if (!touchedRef.current.has('currency') && suggestion.suggestedCurrency) {
      setCurrency(suggestion.suggestedCurrency);
    }

    if (!touchedRef.current.has('condition')) {
      setCondition(suggestion.suggestedCondition);
    }

    if (!touchedRef.current.has('origin') && suggestion.suggestedOrigin) {
      setOrigin(suggestion.suggestedOrigin);
    }

    if (!touchedRef.current.has('materials') && suggestion.suggestedMaterials.length > 0) {
      setMaterialsInput(suggestion.suggestedMaterials.join(', '));
    }

    if (!touchedRef.current.has('variants') && suggestion.suggestedVariants.length > 0) {
      setVariantsInput(suggestion.suggestedVariants.join(', '));
    }

    if (!touchedRef.current.has('isOneTimeSale')) {
      setIsOneTimeSale(suggestion.suggestedIsOneTimeSale);
    }

    const attrs = suggestion.suggestedAttributes;
    if (!touchedRef.current.has('brand') && attrs.brand) setBrand(attrs.brand);
    if (!touchedRef.current.has('color') && attrs.color) setColor(attrs.color);
    if (!touchedRef.current.has('size') && attrs.size) {
      if (attrs.sizeSystem) setSizeSystem(attrs.sizeSystem);
      setSize(attrs.size);
    }
    if (!touchedRef.current.has('storageCapacity') && attrs.storageCapacity) {
      setStorageCapacity(attrs.storageCapacity);
    }
    if (!touchedRef.current.has('connectivity') && attrs.connectivity) {
      setConnectivity(attrs.connectivity);
    }
    if (!touchedRef.current.has('make') && attrs.make) setMake(attrs.make);
    if (!touchedRef.current.has('year') && attrs.year) setYear(String(attrs.year));
    if (!touchedRef.current.has('mileageKm') && attrs.mileageKm !== undefined) {
      setMileageKm(String(attrs.mileageKm));
    }
    if (!touchedRef.current.has('listingMode') && attrs.listingMode) {
      setListingMode(attrs.listingMode);
    }
    if (!touchedRef.current.has('propertyType') && attrs.propertyType) {
      setPropertyType(attrs.propertyType);
    }
    if (!touchedRef.current.has('bedrooms') && attrs.bedrooms !== undefined) {
      setBedrooms(String(attrs.bedrooms));
    }
    if (!touchedRef.current.has('bathrooms') && attrs.bathrooms !== undefined) {
      setBathrooms(String(attrs.bathrooms));
    }
    if (!touchedRef.current.has('floorAreaSqm') && attrs.floorAreaSqm !== undefined) {
      setFloorAreaSqm(String(attrs.floorAreaSqm));
    }
    if (!touchedRef.current.has('furnished') && attrs.furnished) {
      setFurnished(attrs.furnished);
    }
    if (!touchedRef.current.has('dimensionsCm') && attrs.dimensionsCm) {
      setDimensionsCm(attrs.dimensionsCm);
    }
  }, [title, description, isEditing, autoFillEnabled]);

  const schema = useMemo(() => getEffectiveAttributeSchema(categoryId), [categoryId]);
  const categoryNode = useMemo(() => getCategoryById(categoryId), [categoryId]);
  const isPropertyCat = useMemo(() => isCategoryProperty(categoryId), [categoryId]);
  const isFreeCat = useMemo(() => isCategoryFree(categoryId), [categoryId]);
  const categoryAllowed = useMemo(() => isCategorySelectable(categoryId), [categoryId]);

  const prohibitedMatch = useMemo(
    () => detectProhibitedContent(`${title} ${description}`),
    [title, description]
  );

  const activeSeller = sellers.find((s) => s.id === sellerId) ?? defaultSeller;
  const effectivePrice = isFree || isFreeCat ? 0 : Math.max(0, Number(price) || 0);
  const previewPrice = formatListingPrice(
    effectivePrice,
    currency,
    isPropertyCat ? listingMode : undefined
  );
  const previewCity = origin.split(',')[0]?.trim() || activeSeller?.city || 'Global';
  const coverPreviewImage = images[0]?.previewUrl ?? '';

  const handleCategoryChange = (nextId: string) => {
    markTouched('category');
    setCategoryId(nextId);
    if (isCategoryFree(nextId)) {
      setIsFree(true);
      setPrice('0');
    } else if (isFreeCat) {
      setIsFree(false);
    }
    if (nextId.includes('for_sale')) {
      setListingMode('For Sale');
    } else if (nextId.includes('rent') || nextId.includes('holiday') || nextId.includes('shared')) {
      setListingMode('For Rent');
    }
  };

  const handleSellerChange = (nextSellerId: string) => {
    setSellerId(nextSellerId);
    const chosen = sellers.find((s) => s.id === nextSellerId);
    if (chosen && !isEditing && !touchedRef.current.has('origin')) {
      setOrigin(`${chosen.city}, ${chosen.country}`);
    }
  };

  const handleCancelClick = async () => {
    await discardUnsavedUploads();
    onCancel();
  };

  const submitListing = async (requestedStatus?: ListingStatus) => {
    if (!title.trim() || !description.trim()) {
      setError('Add a title and description to publish.');
      return;
    }
    if (!categoryAllowed) {
      setError('Choose another category.');
      return;
    }
    if (prohibitedMatch) {
      setError(`Not allowed: ${prohibitedMatch.label}`);
      return;
    }
    if (isUploading) {
      setError('Wait for photos to finish uploading.');
      return;
    }
    if (hasFailedUploads) {
      setError('Retry or remove failed photos.');
      return;
    }

    const willConsumeActiveSlot =
      requestedStatus !== 'draft' &&
      (!isEditing || editingProduct?.listingStatus === 'draft');

    if (willConsumeActiveSlot && capacityCheck?.isAtOrOverLimit) {
      setError(
        capacityCheck.reason ??
          'Active listing limit reached. Save this item as a draft or upgrade your seller plan.'
      );
      return;
    }

    const numericStock = Math.max(1, Number(stock) || 1);
    const materials = materialsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const variants = variantsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const attributes: ListingAttributes = {};
    if (schema === 'fashion') {
      if (brand.trim()) attributes.brand = brand.trim();
      if (size.trim()) attributes.size = size.trim();
      attributes.sizeSystem = sizeSystem;
      if (color.trim()) attributes.color = color.trim();
      if (fit.trim()) attributes.fit = fit.trim();
    } else if (schema === 'electronics') {
      if (brand.trim()) attributes.brand = brand.trim();
      if (modelName.trim()) attributes.modelName = modelName.trim();
      if (storageCapacity.trim()) attributes.storageCapacity = storageCapacity.trim();
      if (connectivity.trim()) attributes.connectivity = connectivity.trim();
    } else if (schema === 'vehicles') {
      if (make.trim()) attributes.make = make.trim();
      if (vehicleModel.trim()) attributes.vehicleModel = vehicleModel.trim();
      if (year) attributes.year = Number(year);
      if (mileageKm) attributes.mileageKm = Number(mileageKm);
    } else if (schema === 'property') {
      attributes.propertyType = propertyType;
      attributes.listingMode = listingMode;
      attributes.bedrooms = Number(bedrooms) || 0;
      attributes.bathrooms = Number(bathrooms) || 1;
      attributes.floorAreaSqm = Number(floorAreaSqm) || 50;
      attributes.furnished = furnished;
    } else if (schema === 'furniture') {
      if (dimensionsCm.trim()) attributes.dimensionsCm = dimensionsCm.trim();
      if (color.trim()) attributes.color = color.trim();
    }

    const savedImages = await commitSavedImages();
    const suggestion = suggestSellerListingDetails(title, description);
    const listingStatus: ListingStatus =
      requestedStatus ?? editingProduct?.listingStatus ?? 'active';

    onPublishListing(
      {
        title: title.trim(),
        category: categoryNode?.label ?? 'Marketplace Item',
        categoryId,
        price: effectivePrice,
        currency,
        condition,
        listingStatus,
        sellerId,
        origin: origin.trim() || 'Global Studio',
        materials: materials.length > 0 ? materials : suggestion.suggestedMaterials,
        variants: variants.length > 0 ? variants : ['Standard'],
        stock: numericStock,
        isOneTimeSale,
        scheduledPublishAt:
          canScheduleListing && scheduledPublishAt ? scheduledPublishAt : undefined,
        statusTag:
          effectivePrice === 0
            ? 'Free Pickup'
            : isPropertyCat
              ? listingMode
              : isOneTimeSale
                ? 'One-Time Sale'
                : editingProduct?.statusTag ?? 'New Drop',
        image: savedImages[0]?.url ?? '',
        images: savedImages,
        description: description.trim(),
        keywords: suggestion.suggestedKeywords,
        attributes,
      },
      editingProduct?.id
    );
  };

  const blockedByLimit =
    (!isEditing || editingProduct?.listingStatus === 'draft') &&
    Boolean(capacityCheck?.isAtOrOverLimit);

  return (
    <section className="space-y-6 pt-2 sm:pt-4">
      <div className="flex items-center gap-3 pb-1">
        <button
          type="button"
          onClick={() => void handleCancelClick()}
          aria-label="Back"
          className="btn-tactile flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#111115] shadow-[0_1px_2px_rgba(17,17,21,0.04)] cursor-pointer hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:shadow-none dark:hover:bg-[#1F1F26]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#111115] dark:text-[#F4F4F5] sm:text-3xl">
          {isEditing ? 'Edit listing' : 'New listing'}
        </h1>
      </div>

      {blockedByLimit && capacityCheck && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl bg-[#D97706]/12 p-4 text-xs text-[#92400E] dark:bg-[#F59E0B]/15 dark:text-[#FDE68A] sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="font-semibold">
              Active listing limit reached ({capacityCheck.currentCount} / {capacityCheck.limit})
            </p>
            <p>
              You can still edit existing listings, save this item as a draft, or upgrade your
              membership plan for higher active capacity.
            </p>
          </div>
          {onOpenPlans && (
            <button
              type="button"
              onClick={onOpenPlans}
              className="btn-tactile shrink-0 rounded-full bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399]"
            >
              View plans
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitListing(blockedByLimit ? 'draft' : undefined);
          }}
          className="min-w-0 space-y-5 rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6 lg:col-span-7"
        >
          <ProductImageUploader
            images={images}
            errors={imageErrors}
            onAddFiles={addFiles}
            onRemoveImage={removeImage}
            onReplaceImage={replaceImage}
            onReorderImages={reorderImages}
            onSetCoverImage={setCoverImage}
            onRetryImage={retryImage}
            onDismissError={dismissError}
          />

          <div>
            <label htmlFor="create-title" className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
              Title
            </label>
            <input
              id="create-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="What are you selling?"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="create-price" className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
                  {isPropertyCat && listingMode === 'For Rent' ? 'Monthly rent' : 'Price'}
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#3F3F46] dark:text-[#D4D4D8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFree || isFreeCat}
                    disabled={isFreeCat}
                    onChange={(e) => {
                      markTouched('price');
                      setIsFree(e.target.checked);
                      if (e.target.checked) setPrice('0');
                    }}
                    className="h-3.5 w-3.5 accent-[#10B981]"
                  />
                  <span>Free</span>
                </label>
              </div>
              <div className="mt-1.5 flex min-w-0 gap-2">
                <select
                  aria-label="Currency"
                  value={currency}
                  onChange={(e) => {
                    markTouched('currency');
                    setCurrency(e.target.value as CurrencyCode);
                  }}
                  disabled={isFree || isFreeCat}
                  className="min-h-[44px] w-20 shrink-0 rounded-xl bg-[#F0F1F4] px-2.5 text-xs font-medium text-[#111115] disabled:opacity-50 focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur} value={cur} className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">
                      {cur}
                    </option>
                  ))}
                </select>
                <input
                  id="create-price"
                  type="text"
                  inputMode="decimal"
                  disabled={isFree || isFreeCat}
                  value={isFree || isFreeCat ? '0' : price}
                  placeholder="0"
                  onChange={(e) => {
                    markTouched('price');
                    const cleaned = e.target.value.replace(/[^0-9.]/g, '');
                    const parts = cleaned.split('.');
                    const normalized =
                      parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
                    setPrice(normalized);
                  }}
                  className="min-h-[44px] w-full min-w-0 rounded-xl bg-[#F0F1F4] px-3.5 py-2.5 font-money text-sm font-medium tabular-nums text-[#111115] placeholder:text-[#71717A] disabled:opacity-50 focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
                />
              </div>
            </div>

            <div className="sm:col-span-6">
              <label htmlFor="create-condition" className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
                Condition
              </label>
              <select
                id="create-condition"
                value={condition}
                onChange={(e) => {
                  markTouched('condition');
                  setCondition(e.target.value as ListingCondition);
                }}
                className={selectCls}
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c} className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">Category</span>
            </div>
            <CategorySelector value={categoryId} onChange={handleCategoryChange} />
          </div>

          <div>
            <label htmlFor="create-desc" className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
              Description
            </label>
            <textarea
              id="create-desc"
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (error) setError('');
              }}
              placeholder="Describe condition, size, model, or pickup details"
              className="mt-1.5 w-full rounded-xl bg-[#F0F1F4] px-3.5 py-2.5 text-sm text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
            />
          </div>

          <div className="space-y-3">
            <div className="max-w-[210px]">
              <label htmlFor="create-stock" className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
                Quantity
              </label>
              <div className="mt-1.5 flex min-w-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={(Number(stock) || 1) <= 1}
                  onClick={() => setStock(String(Math.max(1, (Number(stock) || 1) - 1)))}
                  className="btn-tactile flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#F0F1F4] text-[#111115] cursor-pointer hover:bg-[#E4E6EC] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:hover:bg-[#25252E]"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <input
                  id="create-stock"
                  type="text"
                  inputMode="numeric"
                  value={stock}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/[^\d]/g, '');
                    setStock(digitsOnly);
                  }}
                  onBlur={() => {
                    const parsed = parseInt(stock, 10);
                    setStock(String(Number.isNaN(parsed) || parsed < 1 ? 1 : parsed));
                  }}
                  className="min-h-[44px] w-full min-w-0 rounded-xl bg-[#F0F1F4] px-3 text-center font-money text-sm tabular-nums text-[#111115] placeholder:text-[#71717A] focus:bg-[#E4E6EC] focus:outline-none dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:focus:bg-[#25252E]"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setStock(String(Math.max(1, (Number(stock) || 0) + 1)))}
                  className="btn-tactile flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#F0F1F4] text-[#111115] cursor-pointer hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:hover:bg-[#25252E]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <label
              htmlFor="create-one-time-sale"
              className="flex cursor-pointer items-start gap-3 rounded-2xl bg-[#F0F1F4] px-4 py-3.5 transition-colors hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:hover:bg-[#25252E]"
            >
            <input
              id="create-one-time-sale"
              type="checkbox"
              checked={isOneTimeSale}
              onChange={(e) => {
                const checked = e.target.checked;
                markTouched('isOneTimeSale');
                setIsOneTimeSale(checked);
                if (checked && !isEditing && stock !== '1') {
                  setStock('1');
                }
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#10B981]"
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-[#111115] dark:text-[#F4F4F5]">
                One-time sale
              </span>
              <span className="mt-0.5 block text-xs text-[#52525B] dark:text-[#A1A1AA]">
                No new or recurring stock — once sold, this listing will not be restocked.
              </span>
            </span>
            </label>
          </div>

          {prohibitedMatch && (
            <div className="flex items-start gap-2.5 rounded-xl bg-[#FEE2E2] px-3.5 py-2.5 text-xs text-[#991B1B] dark:bg-[#451A1A]/50 dark:text-[#FCA5A5]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="font-medium">
                {prohibitedMatch.label}: {prohibitedMatch.reason}
              </p>
            </div>
          )}

          {schema !== 'general' && (
            <div className="space-y-3 pt-1">
              <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">Item specifics</p>

              {schema === 'fashion' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => {
                      markTouched('brand');
                      setBrand(e.target.value);
                    }}
                    placeholder="Brand"
                    className={compactInputCls}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={sizeSystem}
                      onChange={(e) => {
                        markTouched('size');
                        const sys = e.target.value as InternationalSizeSystem;
                        setSizeSystem(sys);
                        setSize(INTERNATIONAL_SIZE_OPTIONS[sys][0] ?? 'M');
                      }}
                      className={compactInputCls}
                    >
                      {(['Universal', 'UK', 'EU', 'US', 'JP'] as const).map((sys) => (
                        <option key={sys} value={sys} className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">
                          {sys}
                        </option>
                      ))}
                    </select>
                    <select
                      value={size}
                      onChange={(e) => {
                        markTouched('size');
                        setSize(e.target.value);
                      }}
                      className={compactInputCls}
                    >
                      {INTERNATIONAL_SIZE_OPTIONS[sizeSystem].map((opt) => (
                        <option key={opt} value={opt} className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => {
                      markTouched('color');
                      setColor(e.target.value);
                    }}
                    placeholder="Color"
                    className={compactInputCls}
                  />
                  <input
                    type="text"
                    value={fit}
                    onChange={(e) => setFit(e.target.value)}
                    placeholder="Fit"
                    className={compactInputCls}
                  />
                </div>
              )}

              {schema === 'electronics' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => {
                      markTouched('brand');
                      setBrand(e.target.value);
                    }}
                    placeholder="Brand"
                    className={compactInputCls}
                  />
                  <input
                    type="text"
                    value={modelName}
                    onChange={(e) => {
                      markTouched('modelName');
                      setModelName(e.target.value);
                    }}
                    placeholder="Model"
                    className={compactInputCls}
                  />
                  <input
                    type="text"
                    value={storageCapacity}
                    onChange={(e) => {
                      markTouched('storageCapacity');
                      setStorageCapacity(e.target.value);
                    }}
                    placeholder="Storage / Capacity"
                    className={compactInputCls}
                  />
                  <input
                    type="text"
                    value={connectivity}
                    onChange={(e) => {
                      markTouched('connectivity');
                      setConnectivity(e.target.value);
                    }}
                    placeholder="Connectivity"
                    className={compactInputCls}
                  />
                </div>
              )}

              {schema === 'vehicles' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={make}
                    onChange={(e) => {
                      markTouched('make');
                      setMake(e.target.value);
                    }}
                    placeholder="Make"
                    className={compactInputCls}
                  />
                  <input
                    type="text"
                    value={vehicleModel}
                    onChange={(e) => {
                      markTouched('vehicleModel');
                      setVehicleModel(e.target.value);
                    }}
                    placeholder="Model"
                    className={compactInputCls}
                  />
                  <input
                    type="number"
                    value={year}
                    onChange={(e) => {
                      markTouched('year');
                      setYear(e.target.value);
                    }}
                    placeholder="Year"
                    className={`${compactInputCls} font-money tabular-nums`}
                  />
                  <input
                    type="number"
                    value={mileageKm}
                    onChange={(e) => {
                      markTouched('mileageKm');
                      setMileageKm(e.target.value);
                    }}
                    placeholder="Mileage (km)"
                    className={`${compactInputCls} font-money tabular-nums`}
                  />
                </div>
              )}

              {schema === 'property' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <select
                    value={listingMode}
                    onChange={(e) => {
                      markTouched('listingMode');
                      setListingMode(e.target.value as 'For Sale' | 'For Rent');
                    }}
                    className={compactInputCls}
                  >
                    <option value="For Rent" className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">For Rent</option>
                    <option value="For Sale" className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">For Sale</option>
                  </select>
                  <input
                    type="text"
                    value={propertyType}
                    onChange={(e) => {
                      markTouched('propertyType');
                      setPropertyType(e.target.value);
                    }}
                    placeholder="Type"
                    className={compactInputCls}
                  />
                  <select
                    value={furnished}
                    onChange={(e) => {
                      markTouched('furnished');
                      setFurnished(e.target.value as 'Furnished' | 'Unfurnished' | 'Part-furnished');
                    }}
                    className={compactInputCls}
                  >
                    <option value="Furnished" className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">Furnished</option>
                    <option value="Part-furnished" className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">Part-furnished</option>
                    <option value="Unfurnished" className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">Unfurnished</option>
                  </select>
                  <input
                    type="number"
                    value={bedrooms}
                    onChange={(e) => {
                      markTouched('bedrooms');
                      setBedrooms(e.target.value);
                    }}
                    placeholder="Bedrooms"
                    className={`${compactInputCls} font-money tabular-nums`}
                  />
                  <input
                    type="number"
                    value={bathrooms}
                    onChange={(e) => {
                      markTouched('bathrooms');
                      setBathrooms(e.target.value);
                    }}
                    placeholder="Bathrooms"
                    className={`${compactInputCls} font-money tabular-nums`}
                  />
                  <input
                    type="number"
                    value={floorAreaSqm}
                    onChange={(e) => {
                      markTouched('floorAreaSqm');
                      setFloorAreaSqm(e.target.value);
                    }}
                    placeholder="Area (m²)"
                    className={`${compactInputCls} font-money tabular-nums`}
                  />
                </div>
              )}

              {schema === 'furniture' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={dimensionsCm}
                    onChange={(e) => {
                      markTouched('dimensionsCm');
                      setDimensionsCm(e.target.value);
                    }}
                    placeholder="Dimensions (cm)"
                    className={compactInputCls}
                  />
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => {
                      markTouched('color');
                      setColor(e.target.value);
                    }}
                    placeholder="Finish / Color"
                    className={compactInputCls}
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <button
              type="button"
              onClick={() => setShowMoreDetails((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] cursor-pointer hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
            >
              <span>More details</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  showMoreDetails ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showMoreDetails && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="create-origin" className="block text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                    Location
                  </label>
                  <input
                    id="create-origin"
                    type="text"
                    value={origin}
                    onChange={(e) => {
                      markTouched('origin');
                      setOrigin(e.target.value);
                    }}
                    className={`mt-1 ${compactInputCls}`}
                  />
                </div>

                <div>
                  <label htmlFor="create-seller" className="block text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                    Seller profile
                  </label>
                  <select
                    id="create-seller"
                    value={sellerId}
                    disabled={isEditing}
                    onChange={(e) => handleSellerChange(e.target.value)}
                    className={`mt-1 ${compactInputCls}`}
                  >
                    {sellers.map((s) => (
                      <option key={s.id} value={s.id} className="bg-white text-[#111115] dark:bg-[#16161B] dark:text-[#F4F4F5]">
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="create-variants" className="block text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                    Options / Variants
                  </label>
                  <input
                    id="create-variants"
                    type="text"
                    value={variantsInput}
                    onChange={(e) => {
                      markTouched('variants');
                      setVariantsInput(e.target.value);
                    }}
                    placeholder="e.g. Medium, Large"
                    className={`mt-1 ${compactInputCls}`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="create-materials" className="block text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                    Materials / Highlights
                  </label>
                  <input
                    id="create-materials"
                    type="text"
                    value={materialsInput}
                    onChange={(e) => {
                      markTouched('materials');
                      setMaterialsInput(e.target.value);
                    }}
                    placeholder="Comma-separated"
                    className={`mt-1 ${compactInputCls}`}
                  />
                </div>

                {canScheduleListing && (
                  <div className="sm:col-span-2">
                    <label htmlFor="create-schedule" className="block text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                      Scheduled publish date (Plus / Business)
                    </label>
                    <input
                      id="create-schedule"
                      type="datetime-local"
                      value={scheduledPublishAt}
                      onChange={(e) => setScheduledPublishAt(e.target.value)}
                      className={`mt-1 ${compactInputCls}`}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {error && <p className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]">{error}</p>}

          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={() => void handleCancelClick()}
              className="btn-tactile min-h-[46px] rounded-full bg-[#ECEEF2] px-5 py-2.5 text-sm font-medium text-[#111115] cursor-pointer hover:bg-[#DFE2E8] dark:bg-[#22222A] dark:text-[#F4F4F5] dark:hover:bg-[#2B2B35]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!categoryAllowed || Boolean(prohibitedMatch) || isUploading}
              onClick={() => void submitListing('draft')}
              className="btn-tactile min-h-[46px] rounded-full bg-[#F0F1F4] px-5 py-2.5 text-sm font-medium text-[#111115] cursor-pointer hover:bg-[#E4E6EC] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#1E1E25] dark:text-[#F4F4F5] dark:hover:bg-[#272730]"
            >
              Save draft
            </button>
            <button
              type="submit"
              disabled={!categoryAllowed || Boolean(prohibitedMatch) || isUploading || blockedByLimit}
              className="btn-tactile inline-flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-[#042F2E] cursor-pointer hover:bg-[#34D399] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isEditing ? (
                <Save className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isUploading
                  ? 'Uploading...'
                  : isEditing
                    ? 'Save changes'
                    : 'Publish'}
              </span>
            </button>
          </div>
        </form>

        <aside className="min-w-0 rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(17,17,21,0.04)] dark:bg-[#16161B] dark:shadow-none sm:p-6 lg:sticky lg:top-24 lg:col-span-5">
          <div className="flex items-center justify-between text-xs text-[#52525B] dark:text-[#A1A1AA]">
            <span className="font-medium">Preview</span>
            {images.length > 1 && (
              <span className="font-money tabular-nums">{images.length} photos</span>
            )}
          </div>

          <div className="mx-auto mt-4 max-w-xs">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#ECEEF2] dark:bg-[#222229]">
              {coverPreviewImage ? (
                <img
                  src={coverPreviewImage}
                  alt={title || 'Listing preview'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#F0F1F4] to-[#E4E6EC] p-5 dark:from-[#1C1C23] dark:to-[#131317]">
                  <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    {categoryNode?.label ?? 'Category'}
                  </span>
                  <p className="font-display text-base font-semibold text-[#111115] dark:text-[#F4F4F5]">
                    {title.trim() || 'Your listing'}
                  </p>
                  <span className="text-[11px] text-[#71717A]">{previewCity}</span>
                </div>
              )}
            </div>

            <div className="px-1 pt-2.5">
              <p className="truncate text-sm font-medium text-[#111115] dark:text-[#F4F4F5]">
                {title.trim() || 'Your listing'}
              </p>
              <div className="mt-1 flex items-baseline justify-between gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={`font-money font-semibold tabular-nums ${
                      effectivePrice === 0
                        ? 'text-[#059669] dark:text-[#34D399]'
                        : 'text-[#111115] dark:text-[#F4F4F5]'
                    }`}
                  >
                    {previewPrice}
                  </span>
                  <span>· {isOneTimeSale ? 'One-time sale' : condition}</span>
                </div>
                <span className="truncate text-[#71717A]">{previewCity}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
