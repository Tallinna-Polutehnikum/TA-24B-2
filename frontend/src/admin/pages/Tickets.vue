<script setup>
import { onMounted, ref } from 'vue';
import { getAdminTickets } from '../services/adminApi';

const search = ref('');
const loading = ref(false);
const error = ref('');
const tickets = ref([]);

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

    <p v-if="error" class="admin-error" role="alert">{{ error }}</p>

    <p v-if="!error" class="admin-ticket-count">
      {{ tickets.length }} {{ tickets.length === 1 ? 'ticket' : 'tickets' }}{{ tickets.length === 100 ? ' (latest 100)' : '' }}
    </p>

    <div v-if="loading" class="admin-ticket-empty">Loading tickets...</div>
    <div v-else-if="!error && tickets.length === 0" class="admin-ticket-empty">
      {{ search ? 'No tickets match your search.' : 'No purchased tickets yet.' }}
    </div>

    <div v-else class="admin-ticket-list">
      <article
        v-for="ticket in tickets"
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
            {{ ticket.status === 'valid' ? 'VALID' : ticket.reason === 'expired' ? 'EXPIRED' : 'INVALID' }}
          </span>
        </div>

        <dl class="admin-ticket-details">
          <div v-if="ticket.details?.cinema"><dt>Cinema</dt><dd>{{ ticket.details.cinema }}</dd></div>
          <div v-if="ticket.details?.startsAt"><dt>Screening</dt><dd>{{ formatDate(ticket.details.startsAt) }}</dd></div>
          <div v-if="ticket.details?.seats"><dt>Seats</dt><dd>{{ ticket.details.seats.join(', ') }}</dd></div>
          <div><dt>Purchased</dt><dd>{{ formatDate(ticket.createdAt) }}</dd></div>
        </dl>
      </article>
    </div>
  </section>
</template>