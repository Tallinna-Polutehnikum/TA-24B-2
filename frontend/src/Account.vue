<script setup>
import './Account.css'
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QrCode from './QrCode.vue'
import { clearPastTickets, getTicketUrl, lookupOrders } from './services/api'
import { getSavedCodes, removeSavedCodes, saveCode } from './services/myOrders'

const route = useRoute()
const router = useRouter()

const orders = ref([])
const loading = ref(true)
const loadError = ref('')
const manualCode = ref('')
const manualError = ref('')
const clearPastError = ref('')
const clearPastMessage = ref('')
const clearingPast = ref(false)
const newCode = ref(typeof route.query.new === 'string' ? route.query.new : '')

const upcoming = computed(() => orders.value.filter(order => !isPast(order)))
const past = computed(() => orders.value.filter(order => isPast(order)))

function isPast(order) {
  return order.kind === 'ticket' && new Date(order.details.startsAt).getTime() < Date.now()
}

async function loadOrders() {
  loading.value = true
  loadError.value = ''
  try {
    const codes = getSavedCodes()
    orders.value = codes.length ? await lookupOrders(codes) : []
  } catch (error) {
    loadError.value = error.message || 'Could not load your orders'
  } finally {
    loading.value = false
  }
}

async function addByCode() {
  manualError.value = ''
  const code = manualCode.value.trim().toLowerCase()
  if (!/^[a-f0-9]{24}$/.test(code)) {
    manualError.value = 'That does not look like an order code.'
    return
  }
  try {
    const found = await lookupOrders([code])
    if (!found.length) {
      manualError.value = 'No order with this code was found.'
      return
    }
    saveCode(code)
    manualCode.value = ''
    await loadOrders()
  } catch (error) {
    manualError.value = error.message
  }
}

async function clearPastOrders() {
  if (!past.value.length || clearingPast.value) return
  const confirmed = window.confirm(`Permanently delete ${past.value.length} past ticket order(s)? This cannot be undone.`)
  if (!confirmed) return

  clearingPast.value = true
  clearPastError.value = ''
  clearPastMessage.value = ''
  try {
    const { deletedCodes } = await clearPastTickets(past.value.map(order => order.code))
    removeSavedCodes(deletedCodes)
    await loadOrders()
    clearPastMessage.value = `Cleared ${deletedCodes.length} past ticket order(s).`
  } catch (error) {
    clearPastError.value = error.message || 'Could not clear past screenings'
  } finally {
    clearingPast.value = false
  }
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
  }).format(new Date(value))
}

function formatCode(code) {
  return code.toUpperCase().replace(/(.{4})/g, '$1 ').trim()
}

function ticketUrl(order) {
  return getTicketUrl(order.code)
}

const printingCode = ref('')

async function printOrder(code) {
  printingCode.value = code
  await new Promise(resolve => requestAnimationFrame(resolve))
  window.print()
}

onMounted(async () => {
  await loadOrders()
  // Drop ?new=… from the address bar so a refresh does not keep highlighting it.
  if (newCode.value) router.replace({ path: '/account' })
})
</script>

<template>
  <div class="account-page">
    <header class="account-header">
      <span class="section-label">MY ACCOUNT</span>
      <h1>My tickets</h1>
      <p>Your paid tickets and vouchers. Show the QR code at the cinema entrance.</p>
    </header>

    <p v-if="newCode && orders.some(order => order.code === newCode)" class="account-success" role="status">
      <i class="pi pi-check-circle" aria-hidden="true"></i> Payment successful. Your QR code is ready below.
    </p>
    <p v-if="clearPastMessage" class="account-success" role="status">{{ clearPastMessage }}</p>

    <p v-if="loading" class="account-empty">Loading…</p>
    <p v-else-if="loadError" class="account-error" role="alert">{{ loadError }} <button type="button" @click="loadOrders">Retry</button></p>

    <template v-else>
      <div v-if="!orders.length" class="account-empty">
        <p>You have no orders on this device yet.</p>
        <button type="button" class="continue-button" @click="router.push('/buy-tickets')">Buy tickets</button>
      </div>

      <section v-if="upcoming.length" aria-labelledby="upcoming-heading">
        <h2 id="upcoming-heading">Active</h2>
        <article v-for="order in upcoming" :key="order.code" class="order-card" :class="{ 'order-new': order.code === newCode, 'is-print-target': printingCode === order.code }">
          <div class="order-info">
            <span class="order-kind">{{ order.kind === 'voucher' ? 'GIFT VOUCHER' : 'MOVIE TICKETS' }}</span>
            <h3>{{ order.title }}</h3>
            <dl v-if="order.kind === 'ticket'">
              <div><dt>Cinema</dt><dd>{{ order.details.cinema }}, {{ order.details.city }}</dd></div>
              <div><dt>When</dt><dd>{{ formatDateTime(order.details.startsAt) }}</dd></div>
              <div><dt>Hall</dt><dd>{{ order.details.hallNumber }} · {{ order.details.language }}</dd></div>
              <div><dt>Seats</dt><dd>{{ (order.details.seatLabels ?? order.details.seats).join(', ') }}</dd></div>
            </dl>
            <p v-else class="order-description">{{ order.details.description }}</p>
            <dl>
              <div><dt>Paid</dt><dd>€{{ Number(order.total).toFixed(2) }} · card •••• {{ order.cardLastDigits }}</dd></div>
              <div><dt>Order date</dt><dd>{{ formatDateTime(order.createdAt) }}</dd></div>
            </dl>
          </div>
          <div class="order-qr">
            <QrCode :value="ticketUrl(order)" :size="170" />
            <code>{{ formatCode(order.code) }}</code>
            <small>Keep this code private: it works as your ticket.</small>
            <button type="button" class="print-ticket-button" @click="printOrder(order.code)">
              <i class="pi pi-print" aria-hidden="true"></i> {{ order.kind === 'voucher' ? 'Print voucher' : 'Print ticket' }}
            </button>
          </div>
        </article>
      </section>

      <section v-if="past.length" aria-labelledby="past-heading">
        <div class="past-heading-row">
          <h2 id="past-heading">Past screenings</h2>
          <button type="button" class="clear-past-button" :disabled="clearingPast" @click="clearPastOrders">
            {{ clearingPast ? 'Clearing…' : 'Clear past screenings' }}
          </button>
        </div>
        <p v-if="clearPastError" class="account-error" role="alert">{{ clearPastError }}</p>
        <article v-for="order in past" :key="order.code" class="order-card order-past">
          <div class="order-info">
            <span class="order-kind">MOVIE TICKETS</span>
            <h3>{{ order.title }}</h3>
            <p class="order-description">{{ order.details.cinema }} · {{ formatDateTime(order.details.startsAt) }} · seats {{ (order.details.seatLabels ?? order.details.seats).join(', ') }}</p>
          </div>
        </article>
      </section>

      <section class="account-restore" aria-labelledby="restore-heading">
        <h2 id="restore-heading">Open an order from another device</h2>
        <p>Orders are saved in this browser. To see an order bought elsewhere, enter its order code.</p>
        <form @submit.prevent="addByCode">
          <input v-model="manualCode" type="text" placeholder="Order code" autocomplete="off" aria-label="Order code" />
          <button type="submit" class="continue-button">Add</button>
        </form>
        <p v-if="manualError" class="account-error" role="alert">{{ manualError }}</p>
      </section>
    </template>
  </div>
</template>
