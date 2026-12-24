<script setup>
import { computed, onMounted, ref } from 'vue';
import { clearObsoleteAdminTickets, deleteAdminTicket, getAdminEmployee, getAdminTickets, lookupAdminTicket, validateAdminTicket } from '../services/adminApi';

const isAdmin = getAdminEmployee()?.role === 'admin';
const search = ref('');
const loading = ref(false);
const error = ref('');
const tickets = ref([]);
const ticketFilter = ref('all');
const manageOpen = ref(false);
const manageCode = ref('');
const manageTicket = ref(null);
const manageLoading = ref(false);
const manageError = ref('');
const manageMessage = ref('');
const cleaning = ref(false);
const cleanupNotice = ref('');
const filteredTickets = computed(() => {
  if (ticketFilter.value === 'valid') return tickets.value.filter(ticket => ticket.status === 'valid');
  if (ticketFilter.value === 'expired') return tickets.value.filter(ticket => ticket.reason === 'expired');
  return tickets.value;
});

function formatDate(value) {
  return value ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '';
}

async function loadTickets() {
  error.value = '';
  loading.value = true;
  try {
    tickets.value = await getAdminTickets(search.value);
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    loading.value = false;
  }
}

async function findManagedTicket() {
  manageError.value = '';
  manageMessage.value = '';
  manageTicket.value = null;
  manageLoading.value = true;
  try {
    const result = await lookupAdminTicket(manageCode.value);
    if (!result.found) {
      manageError.value = 'Ticket not found.';
      return;
    }
    manageTicket.value = result;
  } catch (requestError) {
    manageError.value = requestError.message;
  } finally {
    manageLoading.value = false;
  }
}

async function openTicketManagement(code) {
  manageOpen.value = true;
  manageCode.value = code;
  await findManagedTicket();
}

async function validateManagedTicket() {
  if (!manageTicket.value?.found || manageTicket.value.ticket.kind !== 'ticket') return;
  manageError.value = '';
  manageMessage.value = '';
  manageLoading.value = true;
  try {
    const result = await validateAdminTicket(manageTicket.value.ticket.code);
    manageTicket.value.ticket.checkedInAt = result.checkedInAt;
    manageTicket.value.status = 'invalid';
    manageTicket.value.reason = 'already-used';
    manageMessage.value = 'Ticket validated. It is now marked as used.';
    await loadTickets();
  } catch (requestError) {
    manageError.value = requestError.message;
  } finally {
    manageLoading.value = false;
  }
}

async function removeManagedTicket() {
  if (!manageTicket.value?.found || !window.confirm('Permanently delete this ticket?')) return;
  manageError.value = '';
  manageMessage.value = '';
  manageLoading.value = true;
  try {
    await deleteAdminTicket(manageTicket.value.ticket.code);
    manageTicket.value = null;
    manageCode.value = '';
    manageMessage.value = 'Ticket deleted.';
    await loadTickets();
  } catch (requestError) {
    manageError.value = requestError.message;
  } finally {
    manageLoading.value = false;
  }
}

async function clearObsoleteTickets() {
  if (!isAdmin || !window.confirm('Delete all expired and used tickets?')) return;
  error.value = '';
  cleanupNotice.value = '';
  cleaning.value = true;
  try {
    const result = await clearObsoleteAdminTickets();
    cleanupNotice.value = `Removed ${result.deletedCount} tickets: ${result.expiredCount} expired and ${result.usedCount} used.`;
    await loadTickets();
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    cleaning.value = false;
  }
}

onMounted(loadTickets);
</script>

<template>
  <section>
    <h1 class="admin-page-title">Tickets</h1>
    <p class="admin-page-copy">Tickets purchased on the website. Search by ticket code or movie title.</p>

    <form class="admin-ticket-search" @submit.prevent="loadTickets">
      <input v-model="search" type="search" placeholder="Ticket code or movie title" aria-label="Search tickets">
      <button class="admin-primary-button" type="submit" :disabled="loading">
        {{ loading ? 'Searching...' : 'Search' }}
      </button>
    </form>

    <div class="admin-ticket-manage-row">
      <select v-model="ticketFilter" class="admin-ticket-filter" aria-label="Filter tickets by status">
        <option value="all">All Tickets</option>
        <option value="valid">Valid</option>
        <option value="expired">Expired</option>
      </select>
      <button class="admin-primary-button" type="button" @click="manageOpen = true">Manage Ticket</button>
      <button
        v-if="isAdmin"
        class="admin-delete-button admin-cleanup-button"
        type="button"
        :disabled="cleaning"
        @click="clearObsoleteTickets"
      >
        {{ cleaning ? 'Cleaning...' : 'Clear expired & used' }}
      </button>
    </div>

    <p v-if="error" class="admin-error" role="alert">{{ error }}</p>
    <p v-if="cleanupNotice" class="admin-manage-message" role="status">{{ cleanupNotice }}</p>

    <p v-if="!error" class="admin-ticket-count">
      {{ filteredTickets.length }} {{ filteredTickets.length === 1 ? 'ticket' : 'tickets' }}{{ tickets.length === 100 && ticketFilter === 'all' ? ' (latest 100)' : '' }}
    </p>

    <div v-if="loading" class="admin-ticket-empty">Loading tickets...</div>
    <div v-else-if="!error && filteredTickets.length === 0" class="admin-ticket-empty">
      {{ tickets.length ? 'No tickets in this category.' : search ? 'No tickets match your search.' : 'No purchased tickets yet.' }}
    </div>

    <div v-else class="admin-ticket-list">
      <article
        v-for="ticket in filteredTickets"
        :key="ticket.code"
        class="admin-ticket-result"
        :class="{ invalid: ticket.status !== 'valid' }"
      >
        <div class="admin-ticket-heading">
          <div>
            <h2>{{ ticket.title }}</h2>
            <span class="admin-ticket-code">{{ ticket.code.toUpperCase() }}</span>
          </div>
          <span class="admin-ticket-status">
            {{ ticket.status === 'valid' ? 'VALID' : ticket.reason === 'already-used' ? 'USED' : ticket.reason === 'expired' ? 'EXPIRED' : 'INVALID' }}
          </span>
        </div>

        <dl class="admin-ticket-details">
          <div v-if="ticket.details?.cinema"><dt>Cinema</dt><dd>{{ ticket.details.cinema }}</dd></div>
          <div v-if="ticket.details?.startsAt"><dt>Screening</dt><dd>{{ formatDate(ticket.details.startsAt) }}</dd></div>
          <div v-if="ticket.details?.seats"><dt>Seats</dt><dd>{{ ticket.details.seats.join(', ') }}</dd></div>
          <div><dt>Purchased</dt><dd>{{ formatDate(ticket.createdAt) }}</dd></div>
          <div><dt>Buyer</dt><dd>{{ ticket.email }}</dd></div>
          <div v-if="ticket.checkedInAt"><dt>Used</dt><dd>{{ formatDate(ticket.checkedInAt) }}</dd></div>
        </dl>
        <div class="admin-ticket-card-actions">
          <button class="admin-ticket-manage-button" type="button" @click="openTicketManagement(ticket.code)">
            Manage Ticket
          </button>
        </div>
      </article>
    </div>

    <div v-if="manageOpen" class="admin-modal-backdrop" @click.self="manageOpen = false">
      <section class="admin-manage-modal" role="dialog" aria-modal="true" aria-labelledby="manage-ticket-title">
        <button class="admin-modal-close" type="button" aria-label="Close" @click="manageOpen = false">×</button>
        <h2 id="manage-ticket-title">Manage Ticket</h2>
        <p class="admin-page-copy">Look up, validate, or delete a ticket by its code.</p>

        <form class="admin-manage-search" @submit.prevent="findManagedTicket">
          <label for="manage-ticket-code">Enter Ticket Code</label>
          <div>
            <input id="manage-ticket-code" v-model="manageCode" type="text" required autocomplete="off">
            <button class="admin-primary-button" type="submit" :disabled="manageLoading">
              {{ manageLoading ? 'Please wait...' : 'Find Ticket' }}
            </button>
          </div>
        </form>

        <p v-if="manageError" class="admin-error" role="alert">{{ manageError }}</p>
        <p v-if="manageMessage" class="admin-manage-message" role="status">{{ manageMessage }}</p>

        <article v-if="manageTicket?.found" class="admin-manage-ticket">
          <div class="admin-ticket-heading">
            <div>
              <h3>{{ manageTicket.ticket.title }}</h3>
              <span class="admin-ticket-code">{{ manageTicket.ticket.code.toUpperCase() }}</span>
            </div>
            <span class="admin-ticket-status" :class="{ 'admin-ticket-status-used': manageTicket.reason === 'already-used' || manageTicket.reason === 'expired' }">
              {{ manageTicket.reason === 'already-used' ? 'USED' : manageTicket.reason === 'expired' ? 'EXPIRED' : manageTicket.status === 'valid' ? 'VALID' : 'INVALID' }}
            </span>
          </div>
          <dl class="admin-manage-details">
            <div v-if="manageTicket.ticket.details?.startsAt"><dt>Screening</dt><dd>{{ formatDate(manageTicket.ticket.details.startsAt) }}</dd></div>
            <div><dt>Purchased</dt><dd>{{ formatDate(manageTicket.ticket.createdAt) }}</dd></div>
            <div><dt>Buyer</dt><dd>{{ manageTicket.ticket.email }}</dd></div>
          </dl>
          <div class="admin-manage-actions">
            <button
              class="admin-primary-button"
              type="button"
              :disabled="manageLoading || manageTicket.ticket.kind !== 'ticket' || manageTicket.reason === 'already-used' || manageTicket.reason === 'expired'"
              @click="validateManagedTicket"
            >
              Validate Ticket
            </button>
            <button v-if="isAdmin" class="admin-delete-button" type="button" :disabled="manageLoading || manageTicket.ticket.kind !== 'ticket'" @click="removeManagedTicket">
              Delete Ticket
            </button>
          </div>
        </article>
      </section>
    </div>
  </section>
</template>