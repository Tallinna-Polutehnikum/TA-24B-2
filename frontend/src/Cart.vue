<script setup>
import './Cart.css'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ticketCart, removeTicketFromCart, clearTicketCart } from './services/ticketCart'

const router = useRouter()
const { t, locale } = useI18n({ useScope: 'global' })
const ticketCount = computed(() => ticketCart.value.reduce(
  (count, item) => count + item.seats.reduce((total, seat) => total + (seat.type === 'double' ? 2 : 1), 0),
  0,
))
const cartTotal = computed(() => ticketCart.value.reduce((total, item) => total + Number(item.totalPrice), 0))

function seatLabel(seat) {
  if (seat.type === 'vip') return `VIP-${seat.seat}`
  if (seat.type === 'double') return t('text.seat-double-label', { row: seat.row, first: seat.seat, second: seat.seat + 1 })
  return `${seat.row}-${seat.seat}`
}

function formatDate(value) {
  return new Intl.DateTimeFormat(locale.value, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))
}

function formatTime(value) {
  return new Intl.DateTimeFormat(locale.value, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function checkoutCart() {
  router.push({ path: '/checkout', query: { cart: 'true' } })
}
</script>

<template>
  <section class="cart-page">
    <header class="cart-header">
      <button type="button" class="cart-back" @click="router.push('/buy-tickets')">{{ $t('text.continue-shopping') }}</button>
      <span class="section-label">{{ $t('text.your-selection') }}</span>
      <h1>{{ $t('text.shopping-cart') }}</h1>
      <p>{{ $t('text.seats-are-not-reserved-until-checkout-is-completed') }}</p>
    </header>

    <div v-if="ticketCart.length" class="cart-layout">
      <div class="cart-items">
        <article v-for="item in ticketCart" :key="item.id" class="cart-item">
          <div class="cart-item-details">
            <p class="cart-item-label">{{ $t('text.movie-tickets-4d6f7669') }}</p>
            <h2>{{ item.movie.title }}</h2>
            <p>{{ item.screening.building }} {{ $t('text.hall-c2b72048') }} {{ item.screening.hallNumber }}</p>
            <p>{{ formatDate(item.screening.startsAt) }} · {{ formatTime(item.screening.startsAt) }}</p>
            <p class="cart-seats"><strong>{{ $t('text.seats-53656174') }}</strong> {{ item.seats.map(seatLabel).join(', ') }}</p>
          </div>
          <div class="cart-item-actions">
            <strong>€{{ Number(item.totalPrice).toFixed(2) }}</strong>
            <button type="button" class="cart-remove" :aria-label="`Remove ${item.movie.title} from cart`" @click="removeTicketFromCart(item.id)">{{ $t('text.remove') }}</button>
          </div>
        </article>
        <button type="button" class="cart-clear" @click="clearTicketCart">{{ $t('text.clear-cart') }}</button>
      </div>

      <aside class="cart-summary">
        <span class="checkout-total-label">{{ $t('text.order-summary') }}</span>
        <p>{{ ticketCount }} {{ ticketCount === 1 ? $t('text.ticket') : $t('text.tickets-7469636b', ticketCount) }}</p>
        <strong>€{{ cartTotal.toFixed(2) }}</strong>
        <button type="button" class="continue-button" @click="checkoutCart">{{ $t('text.buy-all-tickets') }}</button>
      </aside>
    </div>

    <div v-else class="cart-empty">
      <i class="pi pi-shopping-cart" aria-hidden="true"></i>
      <h2>{{ $t('text.your-cart-is-empty') }}</h2>
      <p>{{ $t('text.choose-a-movie-and-add-tickets-from-checkout') }}</p>
      <button type="button" class="continue-button" @click="router.push('/buy-tickets')">{{ $t('text.browse-movies') }}</button>
    </div>
  </section>
</template>
