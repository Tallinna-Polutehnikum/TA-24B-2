<script setup>
import { ref } from 'vue';
import { lookupAdminTicket } from '../services/adminApi';

const code = ref('');
const loading = ref(false);
const error = ref('');
const result = ref(null);

function formatDate(value) {
  return value ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '';
}

async function checkTicket() {
  error.value = '';
  result.value = null;
  loading.value = true;
  try {
    result.value = await lookupAdminTicket(code.value);
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <section>
    <h1 class="admin-page-title">Ticket check</h1>
    <p class="admin-page-copy">Enter the ticket code from the QR code or receipt.</p>

    <form class="admin-ticket-search" @submit.prevent="checkTicket">
      <input v-model="code" type="text" placeholder="Ticket code" aria-label="Ticket code" required>
      <button class="admin-primary-button" type="submit" :disabled="loading">
        {{ loading ? 'Checking...' : 'Check ticket' }}
      </button>
    </form>

    <p v-if="error" class="admin-error" role="alert">{{ error }}</p>

    <article v-if="result" class="admin-ticket-result" :class="{ invalid: result.status !== 'valid' }">
      <template v-if="result.found">
        <span class="admin-ticket-status">
          {{ result.status === 'valid' ? 'VALID' : 'NOT VALID' }}
        </span>
        <h2>{{ result.ticket.title }}</h2>

        <dl class="admin-ticket-details">
          <div><dt>Code</dt><dd>{{ result.ticket.code.toUpperCase() }}</dd></div>
          <div><dt>Type</dt><dd>{{ result.ticket.kind }}</dd></div>
          <div v-if="result.ticket.details?.cinema"><dt>Cinema</dt><dd>{{ result.ticket.details.cinema }}</dd></div>
          <div v-if="result.ticket.details?.startsAt"><dt>Screening</dt><dd>{{ formatDate(result.ticket.details.startsAt) }}</dd></div>
          <div v-if="result.ticket.details?.seats"><dt>Seats</dt><dd>{{ result.ticket.details.seats.join(', ') }}</dd></div>
          <div><dt>Email</dt><dd>{{ result.ticket.email }}</dd></div>
        </dl>

        <p v-if="result.reason === 'expired'" class="admin-ticket-note">This screening has already started.</p>
        <p v-if="result.reason === 'invalid-screening-time'" class="admin-ticket-note">The screening time is invalid.</p>
      </template>
      <template v-else>
        <span class="admin-ticket-status">NOT FOUND</span>
        <h2>No ticket was found</h2>
        <p class="admin-page-copy">Check the code and try again.</p>
      </template>
    </article>
  </section>
</template>