<script setup>
import { computed, onMounted, ref } from 'vue';
import { getClubApplications, reviewClubApplication } from '../services/adminApi';

const applications = ref([]);
const filter = ref('pending');
const loading = ref(false);
const updatingId = ref(null);
const error = ref('');
const notice = ref('');
const issuedCode = ref('');

const visibleApplications = computed(() => filter.value === 'all'
  ? applications.value
  : applications.value.filter(application => application.status === filter.value));

function formatDate(value) {
  return value ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
}

async function loadApplications() {
  loading.value = true;
  error.value = '';
  try {
    applications.value = await getClubApplications('all');
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    loading.value = false;
  }
}

async function decide(application, decision) {
  updatingId.value = application.id;
  error.value = '';
  notice.value = '';
  issuedCode.value = '';
  try {
    const updated = await reviewClubApplication(application.id, decision);
    const index = applications.value.findIndex(item => item.id === updated.id);
    if (index !== -1) applications.value[index] = updated;
    if (decision === 'approved') {
      issuedCode.value = updated.memberCode;
      notice.value = `${updated.fullName} was approved.`;
      if (!updated.emailSent) {
        error.value = 'Application approved, but the email could not be sent. Check the mail settings and send the member code manually.';
      }
    } else {
      notice.value = `${updated.fullName}'s application was rejected.`;
    }
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    updatingId.value = null;
  }
}

onMounted(loadApplications);
</script>

<template>
  <section class="club-admin-page">
    <header class="club-admin-header">
      <div>
        <h1 class="admin-page-title">Membership applications</h1>
        <p class="admin-page-copy">Review new applications and issue member codes.</p>
      </div>
      <label class="club-admin-filter">
        <span>Show</span>
        <select v-model="filter" aria-label="Filter applications">
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="all">All applications</option>
        </select>
      </label>
    </header>

    <p v-if="error" class="admin-error" role="alert">{{ error }}</p>
    <div v-if="notice" class="club-admin-notice" role="status">
      <span>{{ notice }}</span>
      <strong v-if="issuedCode">Member code: {{ issuedCode }}</strong>
    </div>

    <p v-if="!loading && !error" class="admin-ticket-count">
      {{ visibleApplications.length }} {{ visibleApplications.length === 1 ? 'application' : 'applications' }}
    </p>

    <div v-if="loading" class="admin-ticket-empty">Loading applications...</div>
    <div v-else-if="!error && visibleApplications.length === 0" class="admin-ticket-empty">
      No applications in this category.
    </div>

    <div v-else class="club-application-list">
      <article v-for="application in visibleApplications" :key="application.id" class="club-application-card">
        <header class="club-application-card-header">
          <div>
            <h2>{{ application.fullName }}</h2>
            <a :href="`mailto:${application.email}`">{{ application.email }}</a>
          </div>
          <span class="club-application-status" :class="`status-${application.status}`">
            {{ application.status }}
          </span>
        </header>

        <dl class="club-application-details">
          <div><dt>Phone</dt><dd>{{ application.phone || '—' }}</dd></div>
          <div><dt>Date of birth</dt><dd>{{ application.birthDate || '—' }}</dd></div>
          <div><dt>Card type</dt><dd>{{ application.cardType }}</dd></div>
          <div><dt>Applied</dt><dd>{{ formatDate(application.createdAt) }}</dd></div>
          <div v-if="application.processedAt"><dt>Reviewed</dt><dd>{{ formatDate(application.processedAt) }}</dd></div>
          <div v-if="application.memberCode" class="club-member-code">
            <dt>Member code</dt><dd>{{ application.memberCode }}</dd>
          </div>
        </dl>

        <div v-if="application.status === 'pending'" class="club-application-actions">
          <button
            class="admin-primary-button"
            type="button"
            :disabled="updatingId === application.id"
            @click="decide(application, 'approved')"
          >
            {{ updatingId === application.id ? 'Saving...' : 'Approve & issue code' }}
          </button>
          <button
            class="admin-delete-button"
            type="button"
            :disabled="updatingId === application.id"
            @click="decide(application, 'rejected')"
          >
            Reject
          </button>
        </div>
      </article>
    </div>
  </section>
</template>