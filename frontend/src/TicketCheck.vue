<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import brandLogo from './assets/other/bradar-logo.png'
import QrCode from './QrCode.vue'
import { getTicketUrl, scanOrder } from './services/api'

const route = useRoute()
const status = ref('loading')
const reason = ref('')
const checkedInAt = ref('')
const ticket = ref(null)
const qrSize = Math.max(180, Math.min(280, window.innerWidth - 110))
const qrValue = computed(() => getTicketUrl(String(route.params.code)))

const statusMessage = computed(() => {
  if (status.value === 'valid') return 'TICKET IS ACTIVE'
  if (reason.value === 'already-used') return 'TICKET HAS BEEN ALREARY USED'
  if (reason.value === 'expired') return 'TICKET HAS EXPIRED'
  if (status.value === 'invalid') return 'TICKET IS UNAVAILABLE OR INACTIVE'
  if (status.value === 'error') return 'FAILED TO VERIFY TICKET'
  return 'CHECKING TICKET…'
})

function formatDate(value) {
  return new Intl.DateTimeFormat('en-EN', {
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date(value))
}

function formatTime(value) {
  return new Intl.DateTimeFormat('en-EN', {
    hour: '2-digit', minute: '2-digit'
  }).format(new Date(value))
}

function formatPrice(value) {
  return new Intl.NumberFormat('en-EN', {
    style: 'currency', currency: 'EUR'
  }).format(Number(value))
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat('en-EN', {
    dateStyle: 'medium', timeStyle: 'short'
  }).format(new Date(value))
}

function printTicket() {
  window.print()
}

onMounted(async () => {
  try {
    const result = await scanOrder(String(route.params.code))
    status.value = result.status
    reason.value = result.reason || ''
    checkedInAt.value = result.checkedInAt || ''
    ticket.value = result.ticket || null
  } catch (error) {
    status.value = 'error'
    reason.value = error.message || 'Check your connection and try again.'
  }
})
</script>

<template>
  <section class="ticket-check-page" :class="`ticket-check-${status}`">
    <article class="ticket-check-card" aria-live="polite">
      <img class="ticket-check-logo" :src="brandLogo" alt="Bradar Cinema" />
      <p class="ticket-check-kicker">{{ ticket?.kind === 'voucher' ? 'E-VOUCHER' : 'E-TICKET' }}</p>

      <div class="ticket-check-status" :class="`ticket-check-status-${status}`">
        <i
          class="pi"
          :class="status === 'valid' ? 'pi-check-circle' : status === 'loading' ? 'pi-spin pi-spinner' : 'pi-times-circle'"
          aria-hidden="true"
        ></i>
        <span>{{ statusMessage }}</span>
      </div>

      <p v-if="status === 'loading'" class="ticket-check-message">Checking QR-code, Please Wait...</p>
      <template v-else-if="ticket">
        <h1 class="ticket-check-title">{{ ticket.title }}</h1>
        <p class="ticket-check-message">
          {{ status === 'valid' ? (ticket.kind === 'voucher' ? 'Show this QR code when redeeming your voucher.' : 'Show your QR-code at the entrance.') : reason === 'expired' ? 'The screening has started; this ticket has expired.' : 'This ticket is invalid to use.' }}
        </p>

        <dl class="ticket-check-details">
          <div v-if="ticket.details.description">
            <dt>Description</dt>
            <dd>{{ ticket.details.description }}</dd>
          </div>
          <div v-if="ticket.details.cinema">
            <dt>Cinema</dt>
            <dd>{{ ticket.details.cinema }}<span v-if="ticket.details.city">, {{ ticket.details.city }}</span></dd>
          </div>
          <div v-if="ticket.details.startsAt">
            <dt>Date</dt>
            <dd>{{ formatDate(ticket.details.startsAt) }}</dd>
          </div>
          <div v-if="ticket.details.startsAt">
            <dt>Session Time</dt>
            <dd>{{ formatTime(ticket.details.startsAt) }}</dd>
          </div>
          <div v-if="ticket.details.hallNumber">
            <dt>Hall</dt>
            <dd>{{ ticket.details.hallNumber }} · {{ ticket.details.language }}</dd>
          </div>
          <div v-if="ticket.details.seats">
            <dt>Seats</dt>
            <dd>{{ (ticket.details.seatLabels ?? ticket.details.seats).join(', ') }}</dd>
          </div>
          <div>
            <dt>Price</dt>
            <dd>{{ formatPrice(ticket.total) }}</dd>
          </div>
          <div>
            <dt>Ticket Number</dt>
            <dd class="ticket-check-code">{{ ticket.code.toUpperCase() }}</dd>
          </div>
        </dl>

        <p v-if="reason === 'already-used' && checkedInAt" class="ticket-check-used-at">
          The ticket has been already used by {{ formatDateTime(checkedInAt) }}.
        </p>

        <div class="ticket-check-qr">
          <QrCode :value="qrValue" :size="qrSize" />
        </div>
        <button type="button" class="ticket-check-print" @click="printTicket">
          <i class="pi pi-print" aria-hidden="true"></i> Print ticket
        </button>
      </template>
      <p v-else class="ticket-check-message" role="alert">
        {{ status === 'error' ? reason : 'That ticket is not found' }}
      </p>
    </article>
  </section>
</template>

<style scoped>
.ticket-check-page {
  display: grid;
  min-height: 100vh;
  place-items: start center;
  box-sizing: border-box;
  padding: 28px 16px 48px;
  background: radial-gradient(circle at 50% 0, #26375a, #090909 68%);
  color: #f7f7f7;
}
.ticket-check-invalid {
  background: radial-gradient(circle at 50% 0, #791d36, #300b18 72%);
}
.ticket-check-error {
  background: radial-gradient(circle at 50% 0, #4a3a22, #17130d 72%);
}
.ticket-check-card {
  box-sizing: border-box;
  width: min(100%, 560px);
  padding: clamp(20px, 5vw, 36px);
  border: 1px solid rgba(255, 255, 255, .16);
  border-radius: 18px;
  background: rgba(15, 15, 17, .9);
  box-shadow: 0 24px 80px rgba(0, 0, 0, .35);
}
.ticket-check-logo {
  display: block;
  width: min(220px, 70%);
  max-height: 82px;
  object-fit: contain;
  margin: 0 auto 18px;
}
.ticket-check-kicker {
  margin: 0 0 18px;
  color: #b8c2d6;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: .18em;
  text-align: center;
}
.ticket-check-status {
  display: flex;
  width: fit-content;
  max-width: 100%;
  align-items: center;
  justify-content: center;
  gap: 9px;
  margin: 0 auto 22px;
  padding: 10px 16px;
  border-radius: 999px;
  background: #d7f8e3;
  color: #17653a;
  font-size: 14px;
  font-weight: 800;
  text-align: center;
}
.ticket-check-status i {
  font-size: 18px;
}
.ticket-check-status-invalid {
  background: #ffe0e7;
  color: #8b1832;
}
.ticket-check-status-error {
  background: #fff0cf;
  color: #76500d;
}
.ticket-check-status-loading {
  background: #e4e9f4;
  color: #26375a;
}
.ticket-check-title {
  margin: 0;
  font-size: clamp(26px, 7vw, 38px);
  line-height: 1.18;
  overflow-wrap: anywhere;
}
.ticket-check-message {
  margin: 12px 0 22px;
  color: #c3c9d4;
  font-size: 16px;
  line-height: 1.5;
}
.ticket-check-details {
  margin: 0;
  padding: 20px;
  border: 1px solid rgba(255, 255, 255, .14);
  border-radius: 16px;
  background: rgba(255, 255, 255, .04);
}
.ticket-check-details div {
  padding: 0 0 15px;
}
.ticket-check-details div:last-child {
  padding-bottom: 0;
}
.ticket-check-details dt {
  margin-bottom: 4px;
  color: #aeb8c9;
  font-size: 14px;
  text-transform: uppercase;
}
.ticket-check-details dd {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  overflow-wrap: anywhere;
}
.ticket-check-code {
  letter-spacing: .06em;
}
.ticket-check-used-at {
  margin: 16px 0 0;
  color: #ffb3c2;
  line-height: 1.5;
}
.ticket-check-qr {
  display: grid;
  width: fit-content;
  max-width: 100%;
  place-items: center;
  margin: 24px auto 0;
  padding: 12px;
  border-radius: 14px;
  background: #fff;
}
.ticket-check-print {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 20px auto 0;
  padding: 11px 18px;
  border: 0;
  border-radius: 7px;
  background: #345396;
  color: #fff;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
@media print {
  .ticket-check-page {
    min-height: 0;
    padding: 0;
    background: #fff;
    color: #111;
  }
  .ticket-check-card {
    border-color: #bbb;
    background: #fff;
    box-shadow: none;
  }
  .ticket-check-print {
    display: none;
  }
  .ticket-check-message,
  .ticket-check-details dt {
    color: #444;
  }
}
</style>
