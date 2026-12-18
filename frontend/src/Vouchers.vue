<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import Button from 'primevue/button';
import Tag from 'primevue/tag';
import './Vouchers.css';
import { createVoucherOffer, deleteVoucherOffer, getAssetUrl, getBanners, getVoucherOffers, updateVoucherOffer, uploadVoucherImage } from './services/api.js';
import banner from './assets/v-banners/vbanner1.png';
import giftcard10 from './assets/vouchers/10euro.png';
import giftcard20 from './assets/vouchers/20euro.png';
import giftcard50 from './assets/vouchers/50euro.png';
import family from './assets/vouchers/family.png';
import friends from './assets/vouchers/friends.png';
import wanderer from './assets/vouchers/lonewanderer.png';
import school from './assets/vouchers/school.png';

const router = useRouter();
const { t, locale } = useI18n({ useScope: 'global' });
const props = defineProps({
  searchQuery: {
    type: String,
    default: '',
  },
});
const emit = defineEmits(['checkout']);
const canEditVouchers = import.meta.env.DEV;
const canEditBanners = import.meta.env.DEV;
const seasonalOffers = ref([]);
const loadingOffers = ref(true);
const offersError = ref('');
const currentOfferImages = ref({});
const currentOfferImageError = ref('');
const editingCurrentOffer = ref(null);
const currentOfferImage = ref('');
const savingCurrentOfferImage = ref(false);
const currentOfferImageInput = ref(null);
const voucherBanners = ref([]);
const activeBannerIndex = ref(0);
const bannerLoadError = ref('');
const editingBanner = ref(false);
const savingBanner = ref(false);
const bannerForm = ref(null);
const bannerError = ref('');
const defaultVoucherBannerText = () => ({
  firstTitle: t('text.banner-more-movies'),
  secondTitle: t('text.banner-more-memories'),
  thirdTitle: t('text.banner-more-happiness'),
  subtitle: t('text.banner-vouchers-subtitle'),
});
const voucherBannerText = ref(defaultVoucherBannerText());
watch(locale, () => {
  if (!localStorage.getItem('bradar-vouchers-banner-text')) {
    voucherBannerText.value = defaultVoucherBannerText();
  }
});
const editingOffer = ref(false);
const creatingOffer = ref(false);
const savingOffer = ref(false);
const deletingOffer = ref(false);
const uploadingImage = ref(false);
const offerForm = ref(null);
const selectedOffer = ref(null);
const imageFileInput = ref(null);
const offerError = ref('');
const previousBodyOverflow = ref('');
const bannerSlideGradients = [
  'linear-gradient(90deg, rgba(0, 0, 0, .9), rgba(38, 91, 174, .38))',
  'linear-gradient(90deg, rgba(0, 0, 0, .9), rgba(164, 52, 48, .4))',
  'linear-gradient(90deg, rgba(0, 0, 0, .9), rgba(36, 126, 91, .4))',
  'linear-gradient(90deg, rgba(0, 0, 0, .9), rgba(133, 72, 163, .4))',
];
let bannerSlideTimer;

function getBannerGradient(index) {
  return bannerSlideGradients[index % bannerSlideGradients.length];
}

function nextBanner(step = 1) {
  if (!voucherBanners.value.length) return;
  activeBannerIndex.value = (activeBannerIndex.value + step + voucherBanners.value.length) % voucherBanners.value.length;
}

function stepBanner(step) {
  nextBanner(step);
  restartBannerTimer();
}

function goToBanner(index) {
  activeBannerIndex.value = index;
  restartBannerTimer();
}

function restartBannerTimer() {
  window.clearInterval(bannerSlideTimer);
  if (voucherBanners.value.length > 1) {
    bannerSlideTimer = window.setInterval(() => nextBanner(), 5500);
  }
}

function startBannerEdit() {
  if (!canEditBanners || !voucherBanners.value.length) return;
  window.clearInterval(bannerSlideTimer);
  bannerForm.value = { ...voucherBannerText.value };
  bannerError.value = '';
  editingBanner.value = true;
  previousBodyOverflow.value = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
}

function closeBannerEditor() {
  editingBanner.value = false;
  bannerForm.value = null;
  bannerError.value = '';
  document.body.style.overflow = previousBodyOverflow.value;
  restartBannerTimer();
}

async function saveBanner() {
  if (!bannerForm.value || savingBanner.value) return;
  savingBanner.value = true;
  bannerError.value = '';
  try {
    const updatedText = {
      firstTitle: bannerForm.value.firstTitle.trim(),
      secondTitle: bannerForm.value.secondTitle.trim(),
      thirdTitle: bannerForm.value.thirdTitle.trim(),
      subtitle: bannerForm.value.subtitle.trim(),
    };
    localStorage.setItem('bradar-vouchers-banner-text', JSON.stringify(updatedText));
    voucherBannerText.value = updatedText;
    closeBannerEditor();
  } catch (error) {
    bannerError.value = error instanceof Error ? error.message : t('text.error-could-not-save-banner');
  } finally {
    savingBanner.value = false;
  }
}

const offers = computed(() => [
  {
    imageKey: 'family-voucher',
    label: t('text.offer-family-label'),
    title: t('text.offer-family-title'),
    description: t('text.offer-family-description'),
    price: 54.30,
    image: family,
    imageAlt: t('text.offer-family-title'),
  },
  {
    imageKey: 'solo-voucher',
    label: t('text.offer-solo-label'),
    title: t('text.offer-solo-title'),
    description: t('text.offer-solo-description'),
    price: 22.00,
    image: wanderer,
    imageAlt: t('text.offer-solo-title'),
  },
  {
    imageKey: 'friends-voucher',
    label: t('text.offer-friends-label'),
    title: t('text.offer-friends-title'),
    description: t('text.offer-friends-description'),
    price: 15.00,
    image: friends,
    imageAlt: t('text.offer-friends-title'),
  },
  {
    imageKey: 'school-voucher',
    label: t('text.offer-school-label'),
    title: t('text.offer-school-title'),
    description: t('text.offer-school-description'),
    price: 60.00,
    image: school,
    imageAlt: t('text.offer-school-title'),
  },
  {
    imageKey: 'gift-card-10',
    label: t('text.offer-gift-card-label'),
    title: t('text.offer-gift-card-title-10'),
    description: t('text.offer-gift-card-description'),
    price: 10.00,
    image: giftcard10,
    imageAlt: t('text.offer-gift-card-title-10'),
  },
  {
    imageKey: 'gift-card-20',
    label: t('text.offer-gift-card-label'),
    title: t('text.offer-gift-card-title-20'),
    description: t('text.offer-gift-card-description'),
    price: 20.00,
    image: giftcard20,
    imageAlt: t('text.offer-gift-card-title-20'),
  },
  {
    imageKey: 'gift-card-50',
    label: t('text.offer-gift-card-label'),
    title: t('text.offer-gift-card-title-50'),
    description: t('text.offer-gift-card-description'),
    price: 50.00,
    image: giftcard50,
    imageAlt: t('text.offer-gift-card-title-50'),
  },
]);

function matchesSearch(offer) {
  const query = props.searchQuery.trim().toLocaleLowerCase();
  return !query || [offer.label, offer.title, offer.description, offer.price]
    .some(value => String(value ?? '').toLocaleLowerCase().includes(query));
}

const filteredOffers = computed(() => offers
  .value
  .map(offer => ({ ...offer, image: currentOfferImages.value[offer.imageKey] ?? offer.image }))
  .filter(matchesSearch));
const filteredSeasonalOffers = computed(() => seasonalOffers.value.filter(matchesSearch));

function goToOffers() {
  document.getElementById('vouchers-offers')?.scrollIntoView({ behavior: 'smooth' });
}

function proceedToCheckout(offer) {
  emit('checkout', {
    type: 'voucher',
    voucher: offer,
  });
}

function startOfferCreate() {
  selectedOffer.value = null;
  offerForm.value = { label: t('text.offer-seasonal-default'), title: '', description: '', price: '', image: '' };
  offerError.value = '';
  creatingOffer.value = true;
  editingOffer.value = true;
  previousBodyOverflow.value = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
}

function startOfferEdit(offer) {
  selectedOffer.value = offer;
  offerForm.value = {
    label: offer.label,
    title: offer.title,
    description: offer.description,
    price: offer.price,
    image: offer.image ?? '',
  };
  offerError.value = '';
  creatingOffer.value = false;
  editingOffer.value = true;
  previousBodyOverflow.value = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
}

function closeOfferEditor() {
  editingOffer.value = false;
  creatingOffer.value = false;
  offerForm.value = null;
  selectedOffer.value = null;
  offerError.value = '';
  document.body.style.overflow = previousBodyOverflow.value;
}

async function saveOffer() {
  if (!offerForm.value || savingOffer.value || uploadingImage.value) return;
  savingOffer.value = true;
  offerError.value = '';
  try {
    const changes = {
      label: offerForm.value.label.trim(),
      title: offerForm.value.title.trim(),
      description: offerForm.value.description.trim(),
      price: Number(offerForm.value.price),
      image: offerForm.value.image.trim(),
    };
    if (creatingOffer.value) {
      seasonalOffers.value = [...seasonalOffers.value, await createVoucherOffer(changes)];
    } else {
      const updatedOffer = await updateVoucherOffer(selectedOffer.value.id, changes);
      seasonalOffers.value = seasonalOffers.value.map(offer => offer.id === updatedOffer.id ? updatedOffer : offer);
    }
    closeOfferEditor();
  } catch (error) {
    offerError.value = error instanceof Error ? error.message : t('text.error-could-not-save-voucher-offer');
  } finally {
    savingOffer.value = false;
  }
}

async function removeOffer(offer) {
  if (savingOffer.value || deletingOffer.value || uploadingImage.value) return;
  if (!window.confirm(t('text.prompt-delete-voucher-offer', { title: offer.title }))) return;
  deletingOffer.value = true;
  offerError.value = '';
  try {
    await deleteVoucherOffer(offer.id);
    seasonalOffers.value = seasonalOffers.value.filter(entry => entry.id !== offer.id);
    if (selectedOffer.value?.id === offer.id) closeOfferEditor();
  } catch (error) {
    offerError.value = error instanceof Error ? error.message : t('text.error-could-not-delete-voucher-offer');
  } finally {
    deletingOffer.value = false;
  }
}

async function uploadImage(event) {
  const input = event.target;
  const file = input.files?.[0];
  input.value = '';
  if (!file || !offerForm.value || uploadingImage.value) return;
  uploadingImage.value = true;
  offerError.value = '';
  try {
    const uploaded = await uploadVoucherImage(file);
    if (offerForm.value) offerForm.value.image = uploaded.image;
  } catch (error) {
    offerError.value = error instanceof Error ? error.message : t('text.error-could-not-upload-voucher-image');
  } finally {
    uploadingImage.value = false;
  }
}

function startCurrentOfferImageEdit(offer) {
  editingCurrentOffer.value = offer;
  currentOfferImage.value = offer.image ?? '';
  currentOfferImageError.value = '';
  previousBodyOverflow.value = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
}

function closeCurrentOfferImageEdit() {
  editingCurrentOffer.value = null;
  currentOfferImage.value = '';
  currentOfferImageError.value = '';
  document.body.style.overflow = previousBodyOverflow.value;
}

async function uploadCurrentOfferImage(event) {
  const input = event.target;
  const file = input.files?.[0];
  input.value = '';
  if (!file || !editingCurrentOffer.value || uploadingImage.value || savingCurrentOfferImage.value) return;
  uploadingImage.value = true;
  currentOfferImageError.value = '';
  try {
    const uploaded = await uploadVoucherImage(file);
    currentOfferImage.value = uploaded.image;
  } catch (error) {
    currentOfferImageError.value = error instanceof Error ? error.message : t('text.error-could-not-upload-voucher-image');
  } finally {
    uploadingImage.value = false;
  }
}

function saveCurrentOfferImage() {
  if (!editingCurrentOffer.value || savingCurrentOfferImage.value || uploadingImage.value) return;
  savingCurrentOfferImage.value = true;
  currentOfferImageError.value = '';
  try {
    const updatedImages = {
      ...currentOfferImages.value,
      [editingCurrentOffer.value.imageKey]: currentOfferImage.value.trim(),
    };
    localStorage.setItem('bradar-current-voucher-images', JSON.stringify(updatedImages));
    currentOfferImages.value = updatedImages;
    closeCurrentOfferImageEdit();
  } catch (error) {
    currentOfferImageError.value = error instanceof Error ? error.message : t('text.error-could-not-save-voucher-image');
  } finally {
    savingCurrentOfferImage.value = false;
  }
}

function loadCurrentOfferImages() {
  try {
    const savedImages = localStorage.getItem('bradar-current-voucher-images');
    if (!savedImages) return;
    const parsedImages = JSON.parse(savedImages);
    if (!parsedImages || typeof parsedImages !== 'object' || Array.isArray(parsedImages)
      || Object.values(parsedImages).some(image => typeof image !== 'string')) {
      throw new Error(t('text.error-invalid-saved-voucher-images'));
    }
    const validImages = Object.fromEntries(
      Object.entries(parsedImages).filter(([, image]) =>
        image.startsWith('/') ||
        image.startsWith('http://') ||
        image.startsWith('https://') ||
        image.startsWith('blob:') ||
        image.startsWith('data:')
      ),
    );
    currentOfferImages.value = validImages;
    localStorage.setItem('bradar-current-voucher-images', JSON.stringify(validImages));
  } catch (error) {
    currentOfferImageError.value = error instanceof Error ? error.message : t('text.error-could-not-load-voucher-images');
  }
}

onMounted(async () => {
  loadCurrentOfferImages();
  try {
    const savedText = localStorage.getItem('bradar-vouchers-banner-text');
    if (savedText) {
      const parsedText = JSON.parse(savedText);
      if (['firstTitle', 'secondTitle', 'thirdTitle', 'subtitle'].every(field => typeof parsedText[field] === 'string')) {
        voucherBannerText.value = parsedText;
      } else {
        throw new Error(t('text.error-invalid-saved-voucher-banner'));
      }
    }
  } catch (error) {
    bannerLoadError.value = error instanceof Error ? error.message : t('text.error-could-not-load-voucher-banner');
  }

  await Promise.all([
    getVoucherOffers()
      .then(loadedOffers => { seasonalOffers.value = loadedOffers; })
      .catch(error => { offersError.value = error instanceof Error ? error.message : t('text.error-could-not-load-voucher-offers'); })
      .finally(() => { loadingOffers.value = false; }),
    getBanners()
      .then(loadedBanners => {
        voucherBanners.value = loadedBanners;
        restartBannerTimer();
      })
      .catch(error => { bannerLoadError.value = error instanceof Error ? error.message : t('text.error-could-not-load-banners'); }),
  ]);
});

onUnmounted(() => {
  window.clearInterval(bannerSlideTimer);
  if (editingOffer.value || editingBanner.value || editingCurrentOffer.value) {
    document.body.style.overflow = previousBodyOverflow.value;
  }
});
</script>

<template>
  <section class="hero vouchers-hero" :aria-label="$t('text.vouchers-banner')">
    <Transition name="slide-fade">
      <div
        :key="activeBannerIndex"
        class="hero-background"
        :style="{ backgroundImage: `${getBannerGradient(activeBannerIndex)}, url('${banner}')` }"
      ></div>
    </Transition>
    <div class="hero-copy">
      <Tag :value="$t('text.great-gifts')" severity="secondary" />
      <h2 class="voucher-title">{{ voucherBannerText.firstTitle }}</h2>
      <h2 class="voucher-title">{{ voucherBannerText.secondTitle }}</h2>
      <h2 class="voucher-title">{{ voucherBannerText.thirdTitle }}</h2>
      <p>{{ voucherBannerText.subtitle }}</p>
      <Button type="button" class="vouchers-button" :label="$t('text.see-offers')" icon="pi pi-arrow-down" @click="goToOffers" />
    </div>
    <div v-if="bannerLoadError" class="vouchers-banner-error" role="alert">{{ bannerLoadError }}</div>
    <div v-if="voucherBanners.length" class="banner-controls" :aria-label="$t('text.banner-controls')">
      <button type="button" :aria-label="$t('text.previous-banner')" @click="stepBanner(-1)"><i class="pi pi-chevron-left" aria-hidden="true"></i></button>
      <button
        v-for="(_, index) in voucherBanners"
        :key="index"
        type="button"
        class="banner-dot"
        :class="{ active: activeBannerIndex === index }"
        :aria-label="`Show banner ${index + 1}`"
        :aria-current="activeBannerIndex === index ? 'true' : undefined"
        @click="goToBanner(index)"
      ></button>
      <button type="button" :aria-label="$t('text.next-banner')" @click="stepBanner(1)"><i class="pi pi-chevron-right" aria-hidden="true"></i></button>
      <button v-if="canEditBanners" class="banner-edit-button" type="button" @click="startBannerEdit">{{ $t('text.edit-banner') }}</button>
    </div>
  </section>
  <section id="vouchers-offers" class="vouchers-offers" aria-labelledby="vouchers-offers-title">
    <h2 id="vouchers-offers-title" class="main-overlay-title">{{ $t('text.special-vouchers-and-gift-cards') }}</h2>
    <p v-if="currentOfferImageError && !editingCurrentOffer" class="vouchers-offers-error" role="alert">
      {{ currentOfferImageError }}
    </p>
    <div v-if="filteredOffers.length" class="vouchers-offers-grid">
      <article v-for="(offer, index) in filteredOffers" :key="`${offer.title}-${index}`" class="vouchers-offer-card">
        <div
          class="vouchers-offer-image"
          :class="{ 'vouchers-offer-image-poster': offer.imageKey?.includes('voucher') }"
        >
          <img v-if="offer.image" :src="getAssetUrl(offer.image)" :alt="offer.imageAlt" />
          <div v-else class="vouchers-offer-image-placeholder" aria-hidden="true">
            <i class="pi pi-image"></i>
            <span>{{ $t('text.add-image') }}</span>
          </div>
          <span class="vouchers-offer-label">{{ offer.label }}</span>
          <button
            v-if="canEditVouchers"
            type="button"
            class="vouchers-offer-image-edit"
            :aria-label="`Edit image for ${offer.title}`"
            @click="startCurrentOfferImageEdit(offer)"
          >
            {{ $t('text.edit-image') }}
          </button>
        </div>
        <div class="vouchers-offer-copy">
          <h3>{{ offer.title }}</h3>
          <p>{{ offer.description }}</p>
          <h3 style="padding-top: 20px;", class="vouchers-offer-price">{{ offer.price ? $t('text.value1', { value1: offer.price.toFixed(2) }) : $t('text.contact-us-for-price') }}</h3>
          <button
            type="button"
            class="showtime vouchers-offer-checkout"
            @click="proceedToCheckout(offer)"
          >
            {{ $t('text.proceed-to-checkout') }}
          </button>
        </div>
      </article>
    </div>
  </section>
  <div v-if="canEditVouchers && editingCurrentOffer" class="voucher-editor-backdrop" @click.self="closeCurrentOfferImageEdit">
    <form
      class="voucher-editor voucher-image-editor"
      role="dialog"
      aria-modal="true"
      :aria-label="`Edit image for ${editingCurrentOffer.title}`"
      @submit.prevent="saveCurrentOfferImage"
    >
      <button class="voucher-editor-close" type="button" :aria-label="$t('text.close-image-editor')" @click="closeCurrentOfferImageEdit">×</button>
      <h2>{{ $t('text.edit-voucher-image') }}</h2>
      <p class="voucher-image-editor-title">{{ editingCurrentOffer.title }}</p>
      <div class="voucher-image-editor-preview">
        <img v-if="currentOfferImage" :src="getAssetUrl(currentOfferImage)" :alt="editingCurrentOffer.title" />
        <span v-else>{{ $t('text.choose-an-image-to-preview-it-here') }}</span>
      </div>
      <input
        ref="currentOfferImageInput"
        class="visually-hidden"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        @change="uploadCurrentOfferImage"
      />
      <p class="voucher-editor-hint">{{ $t('text.jpeg-png-or-webp-maximum-5-mb') }}</p>
      <p v-if="currentOfferImageError" class="edit-error" role="alert">{{ currentOfferImageError }}</p>
      <div class="edit-actions">
        <button
          class="details-button"
          type="button"
          :disabled="uploadingImage || savingCurrentOfferImage"
          @click="currentOfferImageInput?.click()"
        >
          {{ uploadingImage ? $t('text.uploading') : $t('text.choose-image') }}
        </button>
        <button class="details-button" type="button" :disabled="uploadingImage || savingCurrentOfferImage" @click="closeCurrentOfferImageEdit">
          {{ $t('text.cancel') }}
        </button>
        <button class="showtime" type="submit" :disabled="!currentOfferImage || uploadingImage || savingCurrentOfferImage">
          {{ savingCurrentOfferImage ? $t('text.saving') : $t('text.save-image') }}
        </button>
      </div>
    </form>
  </div>
  <section class="vouchers-offers seasonal-vouchers" aria-labelledby="seasonal-vouchers-title">
    <div class="seasonal-vouchers-heading">
      <h2 id="seasonal-vouchers-title">{{ $t('text.seasonal-holiday-vouchers') }}</h2>
      <button v-if="canEditVouchers" type="button" class="edit-movie-button add-voucher-button" @click="startOfferCreate">
        {{ $t('text.add-voucher') }}
      </button>
    </div>
    <p v-if="offersError" class="vouchers-offers-error" role="alert">{{ offersError }}</p>
    <p v-else-if="loadingOffers" class="vouchers-offers-status" role="status">{{ $t('text.loading-seasonal-vouchers') }}</p>
    <p v-else-if="!seasonalOffers.length && !searchQuery.trim()" class="vouchers-offers-status">{{ $t('text.no-seasonal-vouchers-yet') }}</p>
    <p v-else-if="searchQuery.trim() && !filteredSeasonalOffers.length && filteredOffers.length" class="vouchers-offers-status">{{ $t('text.no-seasonal-vouchers-match-your-search') }}</p>
    <div v-else-if="filteredSeasonalOffers.length" class="vouchers-offers-grid">
      <article v-for="offer in filteredSeasonalOffers" :key="offer.id" class="vouchers-offer-card">
        <div class="vouchers-offer-image">
          <img v-if="offer.image" :src="getAssetUrl(offer.image)" :alt="offer.title" />
          <div v-else class="vouchers-offer-image-placeholder" aria-hidden="true">
            <i class="pi pi-image"></i>
            <span>{{ $t('text.add-image') }}</span>
          </div>
          <span class="vouchers-offer-label">{{ offer.label }}</span>
        </div>
        <div class="vouchers-offer-copy">
          <h3>{{ offer.title }}</h3>
          <p>{{ offer.description }}</p>
          <h3 class="vouchers-offer-price">{{ $t('text.value1', { value1: Number(offer.price).toFixed(2) }) }}</h3>
          <button type="button" class="showtime vouchers-offer-checkout" @click="proceedToCheckout(offer)">
            {{ $t('text.proceed-to-checkout') }}
          </button>
          <div v-if="canEditVouchers" class="seasonal-voucher-actions">
            <button type="button" class="edit-movie-button" @click="startOfferEdit(offer)">{{ $t('text.edit') }}</button>
          </div>
        </div>
      </article>
    </div>
  </section>
  <p
    v-if="searchQuery.trim() && !filteredOffers.length && !filteredSeasonalOffers.length && !loadingOffers && !offersError"
    class="vouchers-offers-status"
    role="status"
  >
    {{ $t('text.no-vouchers-match-your-search') }}
  </p>
  <div v-if="canEditVouchers && editingOffer" class="voucher-editor-backdrop" @click.self="closeOfferEditor">
    <form class="voucher-editor" role="dialog" aria-modal="true" :aria-label="creatingOffer ? 'Add seasonal voucher' : 'Edit seasonal voucher'" @submit.prevent="saveOffer">
      <button class="voucher-editor-close" type="button" :aria-label="$t('text.close-editor')" @click="closeOfferEditor">×</button>
      <h2>{{ creatingOffer ? $t('text.add-seasonal-voucher') : $t('text.edit-seasonal-voucher') }}</h2>
      <div class="voucher-editor-fields">
        <label>{{ $t('text.category-label') }}<input v-model="offerForm.label" required maxlength="160" :placeholder="$t('text.e-g-christmas-offer')" /></label>
        <label>{{ $t('text.title') }}<input v-model="offerForm.title" required maxlength="160" /></label>
        <label class="voucher-editor-full-width">{{ $t('text.description') }}<textarea v-model="offerForm.description" required maxlength="5000" rows="4"></textarea></label>
        <label>{{ $t('text.price-50726963') }}<input v-model.number="offerForm.price" type="number" min="0.01" step="0.01" required /></label>
        <label class="voucher-editor-full-width">{{ $t('text.image-url') }}<input v-model="offerForm.image" maxlength="500" :placeholder="$t('text.optional-image-url')" /></label>
        <div class="voucher-image-upload voucher-editor-full-width">
          <span>{{ $t('text.voucher-image') }}</span>
          <div class="voucher-image-upload-controls">
            <img v-if="offerForm.image" :src="getAssetUrl(offerForm.image)" :alt="$t('text.voucher-preview')" />
            <div v-else class="voucher-image-upload-placeholder">{{ $t('text.image-preview') }}</div>
            <input ref="imageFileInput" class="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" @change="uploadImage" />
            <button class="details-button" type="button" :disabled="uploadingImage || savingOffer" @click="imageFileInput?.click()">
              {{ uploadingImage ? $t('text.uploading') : $t('text.browse-file') }}
            </button>
            <span class="voucher-editor-hint">{{ $t('text.jpeg-png-or-webp-maximum-5-mb') }}</span>
          </div>
        </div>
      </div>
      <p v-if="offerError" class="edit-error" role="alert">{{ offerError }}</p>
      <div class="edit-actions">
        <button v-if="!creatingOffer" class="delete-movie-button" type="button" :disabled="savingOffer || deletingOffer || uploadingImage" @click="removeOffer(selectedOffer)">
          {{ deletingOffer ? $t('text.deleting') : $t('text.delete-voucher') }}
        </button>
        <button class="details-button" type="button" :disabled="savingOffer || deletingOffer || uploadingImage" @click="closeOfferEditor">{{ $t('text.cancel') }}</button>
        <button class="showtime" type="submit" :disabled="savingOffer || deletingOffer || uploadingImage">
          {{ uploadingImage ? $t('text.uploading') : savingOffer ? $t('text.saving') : creatingOffer ? $t('text.add-voucher-41646420') : $t('text.save-changes') }}
        </button>
      </div>
    </form>
  </div>
  <div v-if="canEditBanners && editingBanner" class="voucher-editor-backdrop" @click.self="closeBannerEditor">
    <form class="voucher-editor" role="dialog" aria-modal="true" :aria-label="$t('text.edit-banner')" @submit.prevent="saveBanner">
      <button class="voucher-editor-close" type="button" :aria-label="$t('text.close-editor')" @click="closeBannerEditor">×</button>
      <h2>{{ $t('text.edit-banner') }}</h2>
      <div class="voucher-editor-fields">
        <label class="voucher-editor-full-width">{{ $t('text.first-title') }}<input v-model="bannerForm.firstTitle" required maxlength="160" /></label>
        <label class="voucher-editor-full-width">{{ $t('text.second-title') }}<input v-model="bannerForm.secondTitle" required maxlength="160" /></label>
        <label class="voucher-editor-full-width">{{ $t('text.third-title') }}<input v-model="bannerForm.thirdTitle" required maxlength="160" /></label>
        <label class="voucher-editor-full-width">{{ $t('text.subtitle') }}<textarea v-model="bannerForm.subtitle" maxlength="300" rows="3"></textarea></label>
      </div>
      <p v-if="bannerError" class="edit-error" role="alert">{{ bannerError }}</p>
      <div class="edit-actions">
        <button class="details-button" type="button" :disabled="savingBanner" @click="closeBannerEditor">{{ $t('text.cancel') }}</button>
        <button class="showtime" type="submit" :disabled="savingBanner">
          {{ savingBanner ? $t('text.saving') : $t('text.save-changes') }}
        </button>
      </div>
    </form>
  </div>
</template>
