<script setup>
import './Checkout.css';
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { checkoutTicketCart, createOrder, getAssetUrl, getTicketUrl, validatePromoCode } from './services/api'
import { getLastEmail, saveCode, saveLastEmail } from './services/myOrders'
import { addTicketToCart, clearTicketCart, ticketCart } from './services/ticketCart'
import QrCode from './QrCode.vue'

const router = useRouter()
const route = useRoute()
const { t, locale } = useI18n({ useScope: 'global' })
const cartCheckout = computed(() => route.query.cart === 'true')
const booking = ref(null)
const paidOrder = ref(null)
const paidCartOrders = ref(null)
const movieImages = import.meta.glob(['./assets/posters/*.jpg', './assets/banners/*.jpg'], {
  eager: true,
  import: 'default',
  query: '?url',
})
const receiptImage = computed(() => {
  if (booking.value?.type === 'voucher') return getAssetUrl(booking.value.voucher.image)

  const movie = booking.value?.movie
  for (const [image, directory] of [[movie?.posterUrl, 'posters'], [movie?.bannerUrl, 'banners']]) {
    if (!image) continue
    if (/^(https?:\/\/|\/uploads\/)/.test(image)) return getAssetUrl(image)

    const bundledImage = movieImages[`./assets/${directory}/${image.split('/').pop()}`]
    if (bundledImage) return bundledImage
  }
  return null
})
const receiptImageFailed = ref(false)
const receiptTotal = computed(() => new Intl.NumberFormat(locale.value, {
  style: 'currency',
  currency: 'EUR',
}).format(Number(paidOrder.value.total)))
const bookingSeatCount = computed(() => booking.value?.seats?.reduce(
  (count, seat) => count + (seat.type === 'double' ? 2 : 1),
  0,
) ?? 0)
const cartSeatCount = computed(() => ticketCart.value.reduce(
  (count, item) => count + item.seats.reduce((total, seat) => total + (seat.type === 'double' ? 2 : 1), 0),
  0,
))
const cartTotal = computed(() => ticketCart.value.reduce((total, item) => total + Number(item.totalPrice), 0))
const promoTarget = computed(() => cartCheckout.value || booking.value?.type !== 'voucher' ? 'tickets' : 'vouchers')
const appliedPromo = ref(null)
const promoApplying = ref(false)
const promoMessage = ref('')
const baseTotal = computed(() => cartCheckout.value
  ? cartTotal.value
  : Number(booking.value?.type === 'voucher' ? booking.value?.voucher?.price : booking.value?.totalPrice) || 0)
const promoSavings = computed(() => {
  if (!appliedPromo.value) return 0
  const percent = appliedPromo.value.discountPercent
  if (!cartCheckout.value) return promoDiscountFor(baseTotal.value, percent)

  const totalsByScreening = new Map()
  for (const item of ticketCart.value) {
    const screeningId = String(item.screening.id)
    totalsByScreening.set(screeningId, (totalsByScreening.get(screeningId) ?? 0) + Number(item.totalPrice))
  }
  return [...totalsByScreening.values()].reduce((total, subtotal) => total + promoDiscountFor(subtotal, percent), 0)
})
const payableTotal = computed(() => Math.max(0, Math.round((baseTotal.value - promoSavings.value) * 100) / 100))
const cartReceiptTotal = computed(() => new Intl.NumberFormat(locale.value, {
  style: 'currency',
  currency: 'EUR',
}).format(paidCartOrders.value?.reduce((total, order) => total + Number(order.total), 0) ?? 0))

function promoDiscountFor(subtotal, percent) {
  return Math.round(Math.round(Number(subtotal) * 100) * percent / 100) / 100
}

function clearAppliedPromo() {
  appliedPromo.value = null
  promoMessage.value = ''
}

async function applyPromoCode() {
  const code = promoCode.value.trim()
  if (!code) {
    promoMessage.value = t('text.promo-code-required')
    return
  }

  promoApplying.value = true
  promoMessage.value = ''
  try {
    appliedPromo.value = await validatePromoCode(code, promoTarget.value)
    promoMessage.value = t('text.promo-applied-percent', { value1: appliedPromo.value.discountPercent })
  } catch {
    appliedPromo.value = null
    promoMessage.value = t('text.promo-code-unavailable')
  } finally {
    promoApplying.value = false
  }
}

function describeBookingSeat(seat) {
  if (seat.type === 'vip') return `VIP-${seat.seat}`
  if (seat.type === 'double') return t('text.seat-double-label', { row: seat.row, first: seat.seat, second: seat.seat + 1 })
  return `${seat.row}-${seat.seat}`
}

try {
  const savedBooking = sessionStorage.getItem('pendingBooking')
  booking.value = savedBooking ? JSON.parse(savedBooking) : null
} catch {
  booking.value = null
}

onMounted(() => {
  if (cartCheckout.value) {
    if (!ticketCart.value.length) router.replace('/cart')
    return
  }

  if (booking.value?.type === 'voucher') {
    if (!booking.value.voucher?.title || !Number.isFinite(booking.value.voucher?.price) || booking.value.voucher.price <= 0) {
      sessionStorage.removeItem('pendingBooking')
      router.replace('/vouchers')
    }
    return
  }

  if (!booking.value?.movie || !booking.value?.screening || !booking.value?.seats?.length) {
    router.replace('/')
    return
  }
  if (new Date(booking.value.screening.startsAt).getTime() <= Date.now()) {
    sessionStorage.removeItem('pendingBooking')
    router.replace('/')
  }
})

function returnToCinema() {
  const returnPath = cartCheckout.value
    ? '/cart'
    : booking.value?.type === 'voucher' ? '/vouchers' : '/'
  sessionStorage.removeItem('pendingBooking')
  router.push(returnPath)
}

function addBookingToCart() {
  if (!booking.value?.movie || booking.value.type === 'voucher') return
  payError.value = ''
  try {
    addTicketToCart(booking.value)
    sessionStorage.removeItem('pendingBooking')
    router.push('/cart')
  } catch {
    payError.value = t('text.error-could-not-save-tickets-to-cart')
  }
}

const email = ref(getLastEmail())
const receiptLanguages = {
  en: { name: 'English' },
  et: { name: 'Eesti' },
  ru: { name: 'Русский' },
}
const pageLanguage = document.documentElement.lang.toLowerCase().split('-')[0]
const receiptLocale = ref(Object.hasOwn(receiptLanguages, pageLanguage) ? pageLanguage : 'en')
const holder = ref('')
const cardNumber = ref('')
const expiry = ref('')
const cvc = ref('')
const promoCode = ref('')
const paying = ref(false)
const payError = ref('')
const touched = ref(false)

function onCardNumberInput(event) {
  const digits = event.target.value.replace(/\D/g, '').slice(0, 19)
  cardNumber.value = digits.replace(/(.{4})/g, '$1 ').trim()
  event.target.value = cardNumber.value
}

function onExpiryInput(event) {
  const digits = event.target.value.replace(/\D/g, '').slice(0, 4)
  expiry.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
  event.target.value = expiry.value
}

function onCvcInput(event) {
  cvc.value = event.target.value.replace(/\D/g, '').slice(0, 4)
  event.target.value = cvc.value
}

const errors = computed(() => {
  const result = {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) result.email = t('text.error-invalid-email')
  if (holder.value.trim().length < 2) result.holder = t('text.error-invalid-card-holder')
  const digits = cardNumber.value.replace(/\s/g, '')
  if (digits.length < 12) result.cardNumber = t('text.error-invalid-card-number')
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry.value)
  if (!match) result.expiry = t('text.error-expiry-format')
  if (!/^\d{3,4}$/.test(cvc.value)) result.cvc = t('text.error-invalid-cvc')
  return result
})

async function pay() {
  touched.value = true
  payError.value = ''
  if (Object.keys(errors.value).length || paying.value || promoApplying.value) return
  if (cartCheckout.value ? !ticketCart.value.length : !booking.value) return
  if (promoCode.value.trim() && !appliedPromo.value) {
    promoMessage.value = t('text.apply-promo-before-payment')
    return
  }

  paying.value = true
  try {
    if (cartCheckout.value) {
      const groups = new Map()
      for (const item of ticketCart.value) {
        const key = String(item.screening.id)
        const group = groups.get(key) ?? { screeningId: item.screening.id, seats: [] }
        group.seats.push(...item.seats.map(({ row, seat }) => ({ row, seat })))
        groups.set(key, group)
      }

      const result = await checkoutTicketCart({
        email: email.value.trim(),
        receiptLocale: receiptLocale.value,
        ...(appliedPromo.value ? { promoCode: appliedPromo.value.code } : {}),
        card: { number: cardNumber.value, expiry: expiry.value, cvc: cvc.value, holder: holder.value.trim() },
        items: [...groups.values()],
      })
      if (!Array.isArray(result.orders) || result.orders.length === 0) {
        throw new Error(t('text.error-cart-checkout-no-orders'))
      }

      paidCartOrders.value = result.orders
      result.orders.forEach(order => saveCode(order.code))
      saveLastEmail(email.value.trim())
      clearTicketCart()
      sessionStorage.removeItem('pendingBooking')
      return
    }

    const isVoucher = booking.value.type === 'voucher'
    const payload = {
      type: isVoucher ? 'voucher' : 'ticket',
      email: email.value.trim(),
      receiptLocale: receiptLocale.value,
      ...(appliedPromo.value ? { promoCode: appliedPromo.value.code } : {}),
      card: { number: cardNumber.value, expiry: expiry.value, cvc: cvc.value, holder: holder.value.trim() },
      ...(isVoucher
        ? booking.value.voucher.imageKey
          ? { voucherKey: booking.value.voucher.imageKey }
          : { voucherId: Number(booking.value.voucher.id) }
        : { screeningId: booking.value.screening.id, seats: booking.value.seats.map(seat => ({ row: seat.row, seat: seat.seat })) })
    }

    const order = await createOrder(payload)
    paidOrder.value = order
    saveCode(order.code)
    saveLastEmail(order.email)
    sessionStorage.removeItem('pendingBooking')
  } catch (error) {
    payError.value = error.message || t('text.error-payment-failed')
  } finally {
    paying.value = false
  }
}

function formatDate(value) {
  return new Intl.DateTimeFormat(locale.value, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date(value))
}

function formatTime(value) {
  return new Intl.DateTimeFormat(locale.value, {
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}
</script>

<template>
  <div v-if="paidCartOrders" class="checkout-page receipt-page cart-receipt-page">
    <header class="checkout-header receipt-header">
      <i class="pi pi-check receipt-check" aria-hidden="true"></i>
      <h1>{{ $t('text.cart-payment-successful') }}</h1>
      <p>{{ $t('text.your-tickets-are-ready') }}</p>
    </header>
    <div class="cart-receipt-list">
      <article v-for="order in paidCartOrders" :key="order.code" class="cart-receipt-order">
        <div>
          <p class="receipt-label">{{ $t('text.movie-tickets-4d6f7669') }}</p>
          <h2>{{ order.title }}</h2>
          <p>{{ order.details.cinema }} {{ $t('text.hall-c2b72048') }} {{ order.details.hallNumber }}</p>
          <p>{{ formatDate(order.details.startsAt) }} · {{ formatTime(order.details.startsAt) }}</p>
          <p>{{ $t('text.seats-53656174') }} {{ (order.details.seatLabels ?? order.details.seats).join(', ') }}</p>
          <strong>€{{ Number(order.total).toFixed(2) }}</strong>
          <p v-if="order.receiptStatus === 'sent'" role="status">{{ $t('text.receipt-sent-to') }} {{ order.email }}.</p>
          <p v-else role="status">{{ $t('text.the-receipt-could-not-be-sent-to') }} {{ order.email }}{{ $t('text.the-ticket-is-ready') }}</p>
        </div>
        <div class="cart-receipt-pass">
          <QrCode :value="getTicketUrl(order.code)" :size="140" role="img" :aria-label="$t('text.order-qr-code')" />
          <code>{{ order.code }}</code>
        </div>
      </article>
    </div>
    <div class="cart-receipt-total"><span>{{ $t('text.total-paid') }}</span><strong>{{ cartReceiptTotal }}</strong></div>
    <div class="cart-receipt-links">
      <RouterLink to="/account" class="continue-button">{{ $t('text.my-tickets') }}</RouterLink>
      <RouterLink to="/" class="continue-button receipt-home-link">{{ $t('text.back-to-main-page') }}</RouterLink>
    </div>
  </div>
  <div v-else-if="paidOrder" class="checkout-page receipt-page">
    <header class="checkout-header receipt-header">
      <i class="pi pi-check receipt-check" aria-hidden="true"></i>
      <h1>{{ $t('text.test-payment-successful') }}</h1>
    </header>
    <div class="receipt-layout">
      <section class="receipt-summary" aria-labelledby="receipt-title">
        <div class="receipt-selection">
          <img
            v-if="receiptImage && !receiptImageFailed"
            class="receipt-artwork"
            :class="{ 'receipt-artwork-voucher': paidOrder.kind === 'voucher' }"
            :src="receiptImage"
            alt=""
            @error="receiptImageFailed = true"
          />
          <div class="receipt-title">
            <p class="receipt-label">{{ paidOrder.kind === 'voucher' ? $t('text.gift-voucher') : $t('text.movie-tickets-4d6f7669') }}</p>
            <h2 id="receipt-title">{{ paidOrder.title }}</h2>
            <p v-if="paidOrder.kind === 'ticket' && booking.movie" class="receipt-meta">
              {{ [booking.movie.genre, booking.movie.duration && `${booking.movie.duration} min`].filter(Boolean).join(' · ') }}
            </p>
            <p v-else-if="paidOrder.kind === 'voucher'" class="receipt-meta">{{ paidOrder.details.description }}</p>
          </div>
        </div>
        <dl v-if="paidOrder.kind === 'ticket'" class="checkout-facts receipt-facts">
          <div>
            <dt>{{ $t('text.cinema') }}</dt>
            <dd>{{ paidOrder.details.cinema }}<span class="receipt-address">{{ paidOrder.details.address }}, {{ paidOrder.details.city }}</span></dd>
          </div>
          <div><dt>{{ $t('text.date') }}</dt><dd>{{ formatDate(paidOrder.details.startsAt) }}</dd></div>
          <div><dt>{{ $t('text.time') }}</dt><dd>{{ formatTime(paidOrder.details.startsAt) }} {{ $t('text.hall-c2b72048') }} {{ paidOrder.details.hallNumber }}</dd></div>
          <div v-if="paidOrder.details.language"><dt>{{ $t('text.language') }}</dt><dd>{{ paidOrder.details.language }}</dd></div>
          <div>
            <dt>{{ $t('text.seats') }}</dt>
            <dd class="receipt-seats">
              <span v-for="seat in paidOrder.details.seatLabels ?? paidOrder.details.seats" :key="seat">{{ seat }}</span>
            </dd>
          </div>
        </dl>
        <div class="receipt-payment">
          <div>
            <span class="receipt-label">{{ $t('text.total-paid') }}</span>
            <span v-if="paidOrder.cardLastDigits" class="receipt-meta">{{ $t('text.card-43617264') }} {{ paidOrder.cardLastDigits }}</span>
          </div>
          <strong>{{ receiptTotal }}</strong>
        </div>
      </section>

      <section class="checkout-total receipt-pass" aria-labelledby="receipt-pass-title">
        <h2 id="receipt-pass-title">{{ paidOrder.kind === 'ticket' ? $t('text.your-ticket') : $t('text.your-voucher') }}</h2>
        <QrCode :value="paidOrder.kind === 'ticket' ? getTicketUrl(paidOrder.code) : paidOrder.code" :size="158" role="img" :aria-label="$t('text.order-qr-code')" />
        <code>{{ paidOrder.code }}</code>
        <p v-if="paidOrder.receiptStatus === 'sent'" role="status">{{ $t('text.receipt-sent-to') }} {{ paidOrder.email }}.</p>
        <p v-else role="status">{{ $t('text.the-receipt-could-not-be-sent-to') }} {{ paidOrder.email }}{{ $t('text.your-qr-code-is-ready-to-use') }}</p>
        <RouterLink :to="{ path: '/account', query: { new: paidOrder.code } }" class="continue-button">{{ $t('text.my-tickets') }}</RouterLink>
        <RouterLink to="/" class="continue-button receipt-home-link">{{ $t('text.back-to-main-page') }}</RouterLink>
      </section>
    </div>
  </div>
  <div v-else-if="cartCheckout || booking?.type === 'voucher' || (booking?.movie && booking?.screening)" class="checkout-page">
    <header class="checkout-header">
      <button type="button" class="checkout-back" @click="returnToCinema">{{ $t('text.back-to-cinema') }}</button>
      <span class="section-label">{{ cartCheckout ? $t('text.cart-43415254') : booking.type === 'voucher' ? $t('text.vouchers-564f5543') : $t('text.tickets') }}</span>
      <h1>{{ $t('text.checkout') }}</h1>
      <p>{{ cartCheckout ? $t('text.review-all-tickets-in-your-cart-before-payment') : booking.type === 'voucher' ? $t('text.review-your-voucher-selection') : $t('text.review-your-movie-and-seat-selection') }}</p>
    </header>

    <section class="checkout-layout">
      <div class="checkout-details">
        <div class="checkout-title-row">
          <span>{{ cartCheckout ? $t('text.your-cart') : $t('text.your-selection') }}</span>
          <span v-if="cartCheckout">{{ cartSeatCount }} {{ cartSeatCount === 1 ? $t('text.ticket') : $t('text.tickets-7469636b', cartSeatCount) }}</span>
          <span v-else-if="booking.type === 'voucher'">{{ $t('text.1-voucher') }}</span>
          <span v-else>{{ bookingSeatCount }} {{ bookingSeatCount === 1 ? $t('text.ticket') : $t('text.tickets-7469636b', bookingSeatCount) }}</span>
        </div>
        <template v-if="cartCheckout">
          <article v-for="item in ticketCart" :key="item.id" class="checkout-cart-item">
            <h2>{{ item.movie.title }}</h2>
            <p class="checkout-genre">{{ item.screening.building }} {{ $t('text.hall-c2b72048') }} {{ item.screening.hallNumber }} · {{ formatDate(item.screening.startsAt) }} · {{ formatTime(item.screening.startsAt) }}</p>
            <p>{{ $t('text.seats-53656174') }} {{ item.seats.map(describeBookingSeat).join(', ') }}</p>
            <strong>€{{ Number(item.totalPrice).toFixed(2) }}</strong>
          </article>
        </template>
        <template v-else-if="booking.type === 'voucher'">
          <h2>{{ booking.voucher.title }}</h2>
          <p class="checkout-genre">{{ $t('text.gift-voucher') }}</p>
          <p class="checkout-voucher-description">{{ booking.voucher.description }}</p>
        </template>
        <template v-else>
          <h2>{{ booking.movie.title }}</h2>
          <p class="checkout-genre">{{ booking.movie.genre }} · {{ booking.movie.duration }} {{ $t('text.min') }}</p>
        </template>
        <dl v-if="!cartCheckout && booking?.type !== 'voucher' && booking?.movie" class="checkout-facts">
          <div><dt>{{ $t('text.cinema') }}</dt><dd>{{ booking.screening.building }}</dd></div>
          <div><dt>{{ $t('text.address-41646472') }}</dt><dd>{{ booking.screening.address }}, {{ booking.screening.city }}</dd></div>
          <div><dt>{{ $t('text.date') }}</dt><dd>{{ formatDate(booking.screening.startsAt) }}</dd></div>
          <div><dt>{{ $t('text.time') }}</dt><dd>{{ formatTime(booking.screening.startsAt) }} {{ $t('text.hall-c2b72048') }} {{ booking.screening.hallNumber }}</dd></div>
          <div><dt>{{ $t('text.seats') }}</dt><dd>{{ booking.seats.map(describeBookingSeat).join(', ') }}</dd></div>
        </dl>

        <form id="payment-form" class="payment-form" novalidate @submit.prevent="pay">
          <div class="checkout-title-row"><span>{{ $t('text.payment') }}</span><span><i class="pi pi-lock" aria-hidden="true"></i> {{ $t('text.secure-test-payment') }}</span></div>

          <label class="pay-field">
            <span>{{ $t('text.e-mail-your-tickets-will-appear-in-my-account') }}</span>
            <input v-model="email" type="email" autocomplete="email" placeholder="you@example.com" :aria-invalid="touched && !!errors.email" />
            <small v-if="touched && errors.email">{{ errors.email }}</small>
          </label>

          <label class="pay-field">
            <span>{{ $t('text.receipt-language') }}</span>
            <select v-model="receiptLocale" :disabled="paying">
              <option v-for="(language, code) in receiptLanguages" :key="code" :value="code" :lang="code">{{ language.name }}</option>
            </select>
          </label>

          <label class="pay-field">
            <span>{{ $t('text.name-on-card') }}</span>
            <input v-model="holder" type="text" autocomplete="cc-name" :placeholder="$t('text.john-smith')" :aria-invalid="touched && !!errors.holder" />
            <small v-if="touched && errors.holder">{{ errors.holder }}</small>
          </label>

          <label class="pay-field">
            <span>{{ $t('text.card-number') }}</span>
            <input :value="cardNumber" type="text" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456" maxlength="23" :aria-invalid="touched && !!errors.cardNumber" @input="onCardNumberInput" />
            <small v-if="touched && errors.cardNumber">{{ errors.cardNumber }}</small>
          </label>

          <div class="pay-row">
            <label class="pay-field">
              <span>{{ $t('text.expiry-date') }}</span>
              <input :value="expiry" type="text" inputmode="numeric" autocomplete="cc-exp" :placeholder="$t('text.mm-yy')" maxlength="5" :aria-invalid="touched && !!errors.expiry" @input="onExpiryInput" />
              <small v-if="touched && errors.expiry">{{ errors.expiry }}</small>
            </label>
            <label class="pay-field">
              <span>{{ $t('text.security-code-cvc') }}</span>
              <input :value="cvc" type="password" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4" :aria-invalid="touched && !!errors.cvc" @input="onCvcInput" />
              <small v-if="touched && errors.cvc">{{ errors.cvc }}</small>
            </label>
          </div>

          <p class="pay-note">{{ $t('text.demo-payment-any-card-works-no-real-money-is-charged-and-only-th') }}</p>
          <p v-if="payError" class="pay-error" role="alert">{{ payError }}</p>
        </form>
      </div>

      <aside class="checkout-total">
        <span class="checkout-total-label">{{ $t('text.total') }}</span>
        <strong>€{{ payableTotal.toFixed(2) }}</strong>
        <p v-if="appliedPromo" class="promo-discount-line">
          {{ $t('text.promo-discount-value1', { value1: appliedPromo.discountPercent }) }}: -€{{ promoSavings.toFixed(2) }}
        </p>
        <p v-if="cartCheckout">{{ cartSeatCount }} {{ $t('text.tickets-across', cartSeatCount) }} {{ ticketCart.length }} {{ $t('text.cart', ticketCart.length) }} {{ ticketCart.length === 1 ? $t('text.item') : $t('text.items') }}</p>
        <p v-else-if="booking.type === 'voucher'">{{ $t('text.voucher-total') }}</p>
        <p v-else>{{ $t('text.standard-5374616e') }}{{ Number(booking.screening.ticketPrice).toFixed(2) }}{{ $t('text.vip-5-double-seats-charged-for-two') }}</p>
        <div class="pay-field promo-code-field">
          <label for="checkout-promo-code">{{ $t('text.promo-code') }}</label>
          <span class="promo-code-controls">
            <input id="checkout-promo-code" v-model="promoCode" type="text" autocomplete="off" :placeholder="$t('text.enter-promo-code')" :disabled="paying || promoApplying" @input="clearAppliedPromo" />
            <button type="button" class="promo-code-apply" :disabled="paying || promoApplying" @click="applyPromoCode">
              {{ promoApplying ? $t('text.checking-promo-code') : $t('text.apply-promo-code') }}
            </button>
          </span>
        </div>
        <p v-if="promoMessage" class="promo-code-message" :class="{ 'promo-code-message-error': !appliedPromo }" role="status">
          {{ promoMessage }}
        </p>
        <button type="submit" form="payment-form" class="continue-button" :disabled="paying || promoApplying">
          {{ paying ? $t('text.processing') : cartCheckout ? $t('text.pay-all-value1', { value1: payableTotal.toFixed(2) }) : $t('text.pay-value1', { value1: payableTotal.toFixed(2) }) }}
        </button>
        <button v-if="!cartCheckout && booking?.type !== 'voucher' && booking?.movie" type="button" class="checkout-add-to-cart" :disabled="paying" @click="addBookingToCart">{{ $t('text.add-to-cart') }}</button>
      </aside>
    </section>
  </div>
</template>
