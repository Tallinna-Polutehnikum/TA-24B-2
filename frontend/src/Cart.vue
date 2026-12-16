<script setup>
import './Cart.css'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ticketCart, removeTicketFromCart, clearTicketCart } from './services/ticketCart'

const router = useRouter()
const ticketCount = computed(() => ticketCart.value.reduce(
  (count, item) => count + item.seats.reduce((total, seat) => total + (seat.type === 'double' ? 2 : 1), 0),
  0,
))
const cartTotal = computed(() => ticketCart.value.reduce((total, item) => total + Number(item.totalPrice), 0))

function seatLabel(seat) {
  if (seat.type === 'vip') return `VIP-${seat.seat}`
  if (seat.type === 'double') return `${seat.row}-${seat.seat} & ${seat.row}-${seat.seat + 1} (Double)`
  return `${seat.row}-${seat.seat}`
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))
}

function formatTime(value) {
  return new Intl.DateTimeFormat(undefined, {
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
      <button type="button" class="cart-back" @click="router.push('/buy-tickets')">← Continue shopping</button>
      <span class="section-label">YOUR SELECTION</span>
      <h1>Shopping cart</h1>
      <p>Seats are not reserved until checkout is completed.</p>
    </header>

    <div v-if="ticketCart.length" class="cart-layout">
      <div class="cart-items">
        <article v-for="item in ticketCart" :key="item.id" class="cart-item">
          <div class="cart-item-details">
            <p class="cart-item-label">Movie tickets</p>
            <h2>{{ item.movie.title }}</h2>
            <p>{{ item.screening.building }} · Hall {{ item.screening.hallNumber }}</p>
            <p>{{ formatDate(item.screening.startsAt) }} · {{ formatTime(item.screening.startsAt) }}</p>
            <p class="cart-seats"><strong>Seats:</strong> {{ item.seats.map(seatLabel).join(', ') }}</p>
          </div>
          <div class="cart-item-actions">
            <strong>€{{ Number(item.totalPrice).toFixed(2) }}</strong>
            <button type="button" class="cart-remove" :aria-label="`Remove ${item.movie.title} from cart`" @click="removeTicketFromCart(item.id)">Remove</button>
          </div>
        </article>
        <button type="button" class="cart-clear" @click="clearTicketCart">Clear cart</button>
      </div>

      <aside class="cart-summary">
        <span class="checkout-total-label">ORDER SUMMARY</span>
        <p>{{ ticketCount }} {{ ticketCount === 1 ? 'ticket' : 'tickets' }}</p>
        <strong>€{{ cartTotal.toFixed(2) }}</strong>
        <button type="button" class="continue-button" @click="checkoutCart">Buy all tickets</button>
      </aside>
    </div>

    <div v-else class="cart-empty">
      <i class="pi pi-shopping-cart" aria-hidden="true"></i>
      <h2>Your cart is empty</h2>
      <p>Choose a movie and add tickets from checkout.</p>
      <button type="button" class="continue-button" @click="router.push('/buy-tickets')">Browse movies</button>
    </div>
  </section>
</template>
