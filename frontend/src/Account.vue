<script setup>
import './Account.css'
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import QrCode from './QrCode.vue'
import { clearPastTickets, getTicketUrl, lookupOrders } from './services/api'
import { getSavedCodes, removeSavedCodes, saveCode } from './services/myOrders'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n({ useScope: 'global' })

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
    loadError.value = error.message || t('text.error-could-not-load-your-orders')
  } finally {
    loading.value = false
  }
}

async function addByCode() {
  manualError.value = ''
  const code = manualCode.value.trim().toLowerCase()
  if (!/^[a-f0-9]{24}$/.test(code)) {
    manualError.value = t('text.error-invalid-order-code')
    return
  }
  try {
    const found = await lookupOrders([code])
    if (!found.length) {
      manualError.value = t('text.error-order-not-found')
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
  const confirmed = window.confirm(t('text.prompt-delete-past-orders', { count: past.value.length }))
  if (!confirmed) return

  clearingPast.value = true
  clearPastError.value = ''
  clearPastMessage.value = ''
  try {
    const { deletedCodes } = await clearPastTickets(past.value.map(order => order.code))
    removeSavedCodes(deletedCodes)
    await loadOrders()
    clearPastMessage.value = t('text.message-past-orders-cleared', { count: deletedCodes.length })
  } catch (error) {
    clearPastError.value = error.message || t('text.error-could-not-clear-past-screenings')
  } finally {
    clearingPast.value = false
  }
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat(locale.value, {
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
      <span class="section-label">{{ $t('text.my-account') }}</span>
      <h1>{{ $t('text.my-tickets') }}</h1>
      <p>{{ $t('text.your-paid-tickets-and-vouchers-show-the-qr-code-at-the-cinema-en') }}</p>
    </header>

    <p v-if="newCode && orders.some(order => order.code === newCode)" class="account-success" role="status">
      <i class="pi pi-check-circle" aria-hidden="true"></i> {{ $t('text.payment-successful-your-qr-code-is-ready-below') }}
    </p>
    <p v-if="clearPastMessage" class="account-success" role="status">{{ clearPastMessage }}</p>

    <p v-if="loading" class="account-empty">{{ $t('text.loading') }}</p>
    <p v-else-if="loadError" class="account-error" role="alert">{{ loadError }} <button type="button" @click="loadOrders">{{ $t('text.retry') }}</button></p>

    <template v-else>
      <div v-if="!orders.length" class="account-empty">
        <p>{{ $t('text.you-have-no-orders-on-this-device-yet') }}</p>
        <button type="button" class="continue-button" @click="router.push('/buy-tickets')">{{ $t('header.buy-tickets') }}</button>
      </div>

      <section v-if="upcoming.length" aria-labelledby="upcoming-heading">
        <h2 id="upcoming-heading">{{ $t('text.active') }}</h2>
        <article v-for="order in upcoming" :key="order.code" class="order-card" :class="{ 'order-new': order.code === newCode, 'is-print-target': printingCode === order.code }">
          <div class="order-info">
            <span class="order-kind">{{ order.kind === 'voucher' ? $t('text.gift-voucher-47494654') : $t('text.movie-tickets') }}</span>
            <h3>{{ order.title }}</h3>
            <dl v-if="order.kind === 'ticket'">
              <div><dt>{{ $t('text.cinema') }}</dt><dd>{{ order.details.cinema }}, {{ order.details.city }}</dd></div>
              <div><dt>{{ $t('text.when') }}</dt><dd>{{ formatDateTime(order.details.startsAt) }}</dd></div>
              <div><dt>{{ $t('text.hall') }}</dt><dd>{{ order.details.hallNumber }} · {{ order.details.language }}</dd></div>
              <div><dt>{{ $t('text.seats') }}</dt><dd>{{ (order.details.seatLabels ?? order.details.seats).join(', ') }}</dd></div>
            </dl>
            <p v-else class="order-description">{{ order.details.description }}</p>
            <dl>
              <div><dt>{{ $t('text.paid') }}</dt><dd>€{{ Number(order.total).toFixed(2) }} {{ $t('text.card') }} {{ order.cardLastDigits }}</dd></div>
              <div><dt>{{ $t('text.order-date') }}</dt><dd>{{ formatDateTime(order.createdAt) }}</dd></div>
            </dl>
          </div>
          <div class="order-qr">
            <QrCode :value="ticketUrl(order)" :size="170" />
            <code>{{ formatCode(order.code) }}</code>
            <small>{{ $t('text.keep-this-code-private-it-works-as-your-ticket') }}</small>
            <button type="button" class="print-ticket-button" @click="printOrder(order.code)">
              <i class="pi pi-print" aria-hidden="true"></i> {{ order.kind === 'voucher' ? $t('text.print-voucher') : $t('text.print-ticket') }}
            </button>
          </div>
        </article>
      </section>

      <section v-if="past.length" aria-labelledby="past-heading">
        <div class="past-heading-row">
          <h2 id="past-heading">{{ $t('text.past-screenings') }}</h2>
          <button type="button" class="clear-past-button" :disabled="clearingPast" @click="clearPastOrders">
            {{ clearingPast ? $t('text.clearing') : $t('text.clear-past-screenings') }}
          </button>
        </div>
        <p v-if="clearPastError" class="account-error" role="alert">{{ clearPastError }}</p>
        <article v-for="order in past" :key="order.code" class="order-card order-past">
          <div class="order-info">
            <span class="order-kind">{{ $t('text.movie-tickets') }}</span>
            <h3>{{ order.title }}</h3>
            <p class="order-description">{{ order.details.cinema }} · {{ formatDateTime(order.details.startsAt) }} {{ $t('text.seats-c2b72073') }} {{ (order.details.seatLabels ?? order.details.seats).join(', ') }}</p>
          </div>
        </article>
      </section>

      <section class="account-restore" aria-labelledby="restore-heading">
        <h2 id="restore-heading">{{ $t('text.open-an-order-from-another-device') }}</h2>
        <p>{{ $t('text.orders-are-saved-in-this-browser-to-see-an-order-bought-elsewher') }}</p>
        <form @submit.prevent="addByCode">
          <input v-model="manualCode" type="text" :placeholder="$t('text.order-code')" autocomplete="off" :aria-label="$t('text.order-code')" />
          <button type="submit" class="continue-button">{{ $t('text.add') }}</button>
        </form>
        <p v-if="manualError" class="account-error" role="alert">{{ manualError }}</p>
      </section>
    </template>
  </div>
</template>
