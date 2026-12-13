<script setup>
import './Checkout.css';
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { createOrder, getTicketUrl } from './services/api'
import { getLastEmail, saveCode, saveLastEmail } from './services/myOrders'
import QrCode from './QrCode.vue'

const router = useRouter()
const booking = ref(null)
const paidOrder = ref(null)

try {
  const savedBooking = sessionStorage.getItem('pendingBooking')
  booking.value = savedBooking ? JSON.parse(savedBooking) : null
} catch {
  booking.value = null
}

onMounted(() => {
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
  const returnPath = booking.value?.type === 'voucher' ? '/vouchers' : '/'
  sessionStorage.removeItem('pendingBooking')
  router.push(returnPath)
}

const email = ref(getLastEmail())
const receiptLanguages = {
  en: { name: 'English', label: 'Receipt language' },
  et: { name: 'Eesti', label: 'Kviitungi keel' },
  ru: { name: 'Русский', label: 'Язык квитанции' },
}
const pageLanguage = document.documentElement.lang.toLowerCase().split('-')[0]
const receiptLocale = ref(Object.hasOwn(receiptLanguages, pageLanguage) ? pageLanguage : 'en')
const holder = ref('')
const cardNumber = ref('')
const expiry = ref('')
const cvc = ref('')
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
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) result.email = 'Enter a valid e-mail address'
  if (holder.value.trim().length < 2) result.holder = 'Enter the name on the card'
  const digits = cardNumber.value.replace(/\s/g, '')
  if (digits.length < 12) result.cardNumber = 'Enter your card number'
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry.value)
  if (!match) result.expiry = 'Use MM/YY'
  if (!/^\d{3,4}$/.test(cvc.value)) result.cvc = '3 or 4 digits'
  return result
})

async function pay() {
  touched.value = true
  payError.value = ''
  if (Object.keys(errors.value).length || paying.value) return

  const isVoucher = booking.value.type === 'voucher'
  const payload = {
    type: isVoucher ? 'voucher' : 'ticket',
    email: email.value.trim(),
    receiptLocale: receiptLocale.value,
    card: { number: cardNumber.value, expiry: expiry.value, cvc: cvc.value, holder: holder.value.trim() },
    ...(isVoucher
      ? booking.value.voucher.imageKey
        ? { voucherKey: booking.value.voucher.imageKey }
        : { voucherId: Number(booking.value.voucher.id) }
      : { screeningId: booking.value.screening.id, seats: booking.value.seats.map(seat => ({ row: seat.row, seat: seat.seat })) })
  }

  paying.value = true
  try {
    const order = await createOrder(payload)
    paidOrder.value = order
    saveCode(order.code)
    saveLastEmail(order.email)
    sessionStorage.removeItem('pendingBooking')
  } catch (error) {
    payError.value = error.message || 'Payment failed'
  } finally {
    paying.value = false
  }
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date(value))
}

function formatTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}
</script>

<template>
  <div v-if="paidOrder" class="checkout-page">
    <header class="checkout-header">
      <h1>Test payment successful</h1>
      <p>{{ paidOrder.title }}</p>
    </header>
    <section class="checkout-total" aria-label="Order confirmation">
      <QrCode :value="paidOrder.kind === 'ticket' ? getTicketUrl(paidOrder.code) : paidOrder.code" :size="170" />
      <code>{{ paidOrder.code }}</code>
      <p v-if="paidOrder.receiptStatus === 'sent'" role="status">Receipt sent to {{ paidOrder.email }}.</p>
      <p v-else role="status">The receipt could not be sent to {{ paidOrder.email }}. Your QR code is ready to use.</p>
      <button type="button" class="continue-button" @click="router.push({ path: '/account', query: { new: paidOrder.code } })">My tickets</button>
    </section>
  </div>
  <div v-else-if="booking?.type === 'voucher' || (booking?.movie && booking?.screening)" class="checkout-page">
    <header class="checkout-header">
      <button type="button" class="checkout-back" @click="returnToCinema">← Back to cinema</button>
      <span class="section-label">{{ booking.type === 'voucher' ? 'VOUCHERS' : 'TICKETS' }}</span>
      <h1>Checkout</h1>
      <p>{{ booking.type === 'voucher' ? 'Review your voucher selection.' : 'Review your movie and seat selection.' }}</p>
    </header>

    <section class="checkout-layout">
      <div class="checkout-details">
        <div class="checkout-title-row">
          <span>YOUR SELECTION</span>
          <span v-if="booking.type === 'voucher'">1 voucher</span>
          <span v-else>{{ booking.seats.length }} {{ booking.seats.length === 1 ? 'ticket' : 'tickets' }}</span>
        </div>
        <template v-if="booking.type === 'voucher'">
          <h2>{{ booking.voucher.title }}</h2>
          <p class="checkout-genre">Gift voucher</p>
          <p class="checkout-voucher-description">{{ booking.voucher.description }}</p>
        </template>
        <template v-else>
          <h2>{{ booking.movie.title }}</h2>
          <p class="checkout-genre">{{ booking.movie.genre }} · {{ booking.movie.duration }} min</p>
        </template>
        <dl v-if="booking.type !== 'voucher'" class="checkout-facts">
          <div><dt>Cinema</dt><dd>{{ booking.screening.building }}</dd></div>
          <div><dt>Address</dt><dd>{{ booking.screening.address }}, {{ booking.screening.city }}</dd></div>
          <div><dt>Date</dt><dd>{{ formatDate(booking.screening.startsAt) }}</dd></div>
          <div><dt>Time</dt><dd>{{ formatTime(booking.screening.startsAt) }} · Hall {{ booking.screening.hallNumber }}</dd></div>
          <div><dt>Seats</dt><dd>{{ booking.seats.map(seat => `${seat.row}-${seat.seat}`).join(', ') }}</dd></div>
        </dl>

        <form id="payment-form" class="payment-form" novalidate @submit.prevent="pay">
          <div class="checkout-title-row"><span>PAYMENT</span><span><i class="pi pi-lock" aria-hidden="true"></i> Secure test payment</span></div>

          <label class="pay-field">
            <span>E-mail (your tickets will appear in My account)</span>
            <input v-model="email" type="email" autocomplete="email" placeholder="you@example.com" :aria-invalid="touched && !!errors.email" />
            <small v-if="touched && errors.email">{{ errors.email }}</small>
          </label>

          <label class="pay-field">
            <span :lang="receiptLocale">{{ receiptLanguages[receiptLocale].label }}</span>
            <select v-model="receiptLocale" :disabled="paying">
              <option v-for="(language, code) in receiptLanguages" :key="code" :value="code" :lang="code">{{ language.name }}</option>
            </select>
          </label>

          <label class="pay-field">
            <span>Name on card</span>
            <input v-model="holder" type="text" autocomplete="cc-name" placeholder="JOHN SMITH" :aria-invalid="touched && !!errors.holder" />
            <small v-if="touched && errors.holder">{{ errors.holder }}</small>
          </label>

          <label class="pay-field">
            <span>Card number</span>
            <input :value="cardNumber" type="text" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456" maxlength="23" :aria-invalid="touched && !!errors.cardNumber" @input="onCardNumberInput" />
            <small v-if="touched && errors.cardNumber">{{ errors.cardNumber }}</small>
          </label>

          <div class="pay-row">
            <label class="pay-field">
              <span>Expiry date</span>
              <input :value="expiry" type="text" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" maxlength="5" :aria-invalid="touched && !!errors.expiry" @input="onExpiryInput" />
              <small v-if="touched && errors.expiry">{{ errors.expiry }}</small>
            </label>
            <label class="pay-field">
              <span>Security code (CVC)</span>
              <input :value="cvc" type="password" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4" :aria-invalid="touched && !!errors.cvc" @input="onCvcInput" />
              <small v-if="touched && errors.cvc">{{ errors.cvc }}</small>
            </label>
          </div>

          <p class="pay-note">Demo payment: any card works, no real money is charged and only the last 4 digits of the card are saved.</p>
          <p v-if="payError" class="pay-error" role="alert">{{ payError }}</p>
        </form>
      </div>

      <aside class="checkout-total">
        <span class="checkout-total-label">TOTAL</span>
        <strong>€{{ Number(booking.type === 'voucher' ? booking.voucher.price : booking.totalPrice).toFixed(2) }}</strong>
        <p v-if="booking.type === 'voucher'">Voucher total</p>
        <p v-else>€{{ Number(booking.screening.ticketPrice).toFixed(2) }} per seat</p>
        <button type="submit" form="payment-form" class="continue-button" :disabled="paying">
          {{ paying ? 'Processing…' : `Pay €${Number(booking.type === 'voucher' ? booking.voucher.price : booking.totalPrice).toFixed(2)}` }}
        </button>
      </aside>
    </section>
  </div>
</template>
