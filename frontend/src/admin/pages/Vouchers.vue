<script setup>
import { computed, onMounted, ref } from 'vue';
import {
  deleteAdminVoucher,
  getAdminVouchers,
  hasAdminPrivileges,
  lookupAdminVoucher,
  validateAdminVoucher,
} from '../services/adminApi';

const isAdmin = hasAdminPrivileges();
const search = ref('');
const loading = ref(false);
const error = ref('');
const vouchers = ref([]);
const voucherFilter = ref('all');
const manageOpen = ref(false);
const manageCode = ref('');
const manageVoucher = ref(null);
const manageLoading = ref(false);
const manageError = ref('');
const manageMessage = ref('');

const filteredVouchers = computed(() => {
  if (voucherFilter.value === 'valid') return vouchers.value.filter(voucher => voucher.status === 'valid');
  if (voucherFilter.value === 'used') return vouchers.value.filter(voucher => voucher.reason === 'already-used');
  return vouchers.value;
});

function formatDate(value) {
  return value ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '';
}

function formatPrice(value) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR' }).format(Number(value));
}

async function loadVouchers() {
  error.value = '';
  loading.value = true;
  try {
    vouchers.value = await getAdminVouchers(search.value);
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    loading.value = false;
  }
}

async function findManagedVoucher() {
  manageError.value = '';
  manageMessage.value = '';
  manageVoucher.value = null;
  manageLoading.value = true;
  try {
    const result = await lookupAdminVoucher(manageCode.value);
    if (!result.found) {
      manageError.value = 'Purchased voucher not found.';
      return;
    }
    manageVoucher.value = result;
  } catch (requestError) {
    manageError.value = requestError.message;
  } finally {
    manageLoading.value = false;
  }
}

async function openVoucherManagement(code) {
  manageOpen.value = true;
  manageCode.value = code;
  await findManagedVoucher();
}

async function validateManagedVoucher() {
  if (!manageVoucher.value?.found) return;
  manageError.value = '';
  manageMessage.value = '';
  manageLoading.value = true;
  try {
    const result = await validateAdminVoucher(manageVoucher.value.voucher.code);
    manageVoucher.value.voucher.checkedInAt = result.checkedInAt;
    manageVoucher.value.status = 'invalid';
    manageVoucher.value.reason = 'already-used';
    manageMessage.value = 'Voucher redeemed. It is now marked as used.';
    await loadVouchers();
  } catch (requestError) {
    manageError.value = requestError.message;
  } finally {
    manageLoading.value = false;
  }
}

async function removeManagedVoucher() {
  if (!isAdmin || !manageVoucher.value?.found || !window.confirm('Permanently delete this purchased voucher?')) return;
  manageError.value = '';
  manageMessage.value = '';
  manageLoading.value = true;
  try {
    await deleteAdminVoucher(manageVoucher.value.voucher.code);
    manageVoucher.value = null;
    manageCode.value = '';
    manageMessage.value = 'Purchased voucher deleted.';
    await loadVouchers();
  } catch (requestError) {
    manageError.value = requestError.message;
  } finally {
    manageLoading.value = false;
  }
}

onMounted(loadVouchers);
</script>

<template>
  <section>
    <h1 class="admin-page-title">Vouchers</h1>
    <p class="admin-page-copy">Search and manage vouchers purchased by customers.</p>

    <form class="admin-ticket-search" @submit.prevent="loadVouchers">
      <input v-model="search" type="search" placeholder="Voucher code or title" aria-label="Search purchased vouchers">
      <button class="admin-primary-button" type="submit" :disabled="loading">
        {{ loading ? 'Searching...' : 'Search' }}
      </button>
    </form>

    <div class="admin-ticket-manage-row">
      <select v-model="voucherFilter" class="admin-ticket-filter" aria-label="Filter vouchers by status">
        <option value="all">All Vouchers</option>
        <option value="valid">Valid</option>
        <option value="used">Used</option>
      </select>
      <button class="admin-primary-button" type="button" @click="manageOpen = true">Manage Voucher</button>
    </div>

    <p v-if="error" class="admin-error" role="alert">{{ error }}</p>
    <p v-if="!error" class="admin-ticket-count">
      {{ filteredVouchers.length }} {{ filteredVouchers.length === 1 ? 'voucher' : 'vouchers' }}{{ vouchers.length === 100 && voucherFilter === 'all' ? ' (latest 100)' : '' }}
    </p>

    <div v-if="loading" class="admin-ticket-empty">Loading purchased vouchers...</div>
    <div v-else-if="!error && filteredVouchers.length === 0" class="admin-ticket-empty">
      {{ vouchers.length ? 'No vouchers in this category.' : search ? 'No purchased vouchers match your search.' : 'No purchased vouchers yet.' }}
    </div>

    <div v-else class="admin-ticket-list">
      <article
        v-for="voucher in filteredVouchers"
        :key="voucher.code"
        class="admin-ticket-result"
        :class="{ invalid: voucher.status !== 'valid' }"
      >
        <div class="admin-ticket-heading">
          <div>
            <h2>{{ voucher.title }}</h2>
            <span class="admin-ticket-code">{{ voucher.code.toUpperCase() }}</span>
          </div>
          <span class="admin-ticket-status">
            {{ voucher.status === 'valid' ? 'VALID' : voucher.reason === 'already-used' ? 'USED' : 'INVALID' }}
          </span>
        </div>

        <dl class="admin-ticket-details">
          <div><dt>Purchased</dt><dd>{{ formatDate(voucher.createdAt) }}</dd></div>
          <div><dt>Buyer</dt><dd>{{ voucher.email }}</dd></div>
          <div><dt>Paid</dt><dd>{{ formatPrice(voucher.total) }}</dd></div>
          <div v-if="voucher.details?.description"><dt>Details</dt><dd>{{ voucher.details.description }}</dd></div>
          <div v-if="voucher.details?.promoCode"><dt>Promo code</dt><dd>{{ voucher.details.promoCode }}</dd></div>
          <div v-if="voucher.checkedInAt"><dt>Used</dt><dd>{{ formatDate(voucher.checkedInAt) }}</dd></div>
        </dl>
        <div class="admin-ticket-card-actions">
          <button class="admin-ticket-manage-button" type="button" @click="openVoucherManagement(voucher.code)">
            Manage Voucher
          </button>
        </div>
      </article>
    </div>

    <div v-if="manageOpen" class="admin-modal-backdrop" @click.self="manageOpen = false">
      <section class="admin-manage-modal" role="dialog" aria-modal="true" aria-labelledby="manage-voucher-title">
        <button class="admin-modal-close" type="button" aria-label="Close" @click="manageOpen = false">×</button>
        <h2 id="manage-voucher-title">Manage Voucher</h2>
        <p class="admin-page-copy">Look up, redeem, or delete a purchased voucher by its code.</p>

        <form class="admin-manage-search" @submit.prevent="findManagedVoucher">
          <label for="manage-voucher-code">Enter Voucher Code</label>
          <div>
            <input id="manage-voucher-code" v-model="manageCode" type="text" required autocomplete="off">
            <button class="admin-primary-button" type="submit" :disabled="manageLoading">
              {{ manageLoading ? 'Please wait...' : 'Find Voucher' }}
            </button>
          </div>
        </form>

        <p v-if="manageError" class="admin-error" role="alert">{{ manageError }}</p>
        <p v-if="manageMessage" class="admin-manage-message" role="status">{{ manageMessage }}</p>

        <article v-if="manageVoucher?.found" class="admin-manage-ticket">
          <div class="admin-ticket-heading">
            <div>
              <h3>{{ manageVoucher.voucher.title }}</h3>
              <span class="admin-ticket-code">{{ manageVoucher.voucher.code.toUpperCase() }}</span>
            </div>
            <span class="admin-ticket-status" :class="{ 'admin-ticket-status-used': manageVoucher.reason === 'already-used' }">
              {{ manageVoucher.reason === 'already-used' ? 'USED' : manageVoucher.status === 'valid' ? 'VALID' : 'INVALID' }}
            </span>
          </div>
          <dl class="admin-manage-details">
            <div><dt>Purchased</dt><dd>{{ formatDate(manageVoucher.voucher.createdAt) }}</dd></div>
            <div><dt>Buyer</dt><dd>{{ manageVoucher.voucher.email }}</dd></div>
            <div><dt>Paid</dt><dd>{{ formatPrice(manageVoucher.voucher.total) }}</dd></div>
            <div v-if="manageVoucher.voucher.details?.description"><dt>Details</dt><dd>{{ manageVoucher.voucher.details.description }}</dd></div>
            <div v-if="manageVoucher.voucher.details?.promoCode"><dt>Promo code</dt><dd>{{ manageVoucher.voucher.details.promoCode }}</dd></div>
            <div v-if="manageVoucher.voucher.checkedInAt"><dt>Used</dt><dd>{{ formatDate(manageVoucher.voucher.checkedInAt) }}</dd></div>
          </dl>
          <div class="admin-manage-actions">
            <button
              class="admin-primary-button"
              type="button"
              :disabled="manageLoading || manageVoucher.status !== 'valid'"
              @click="validateManagedVoucher"
            >
              Redeem Voucher
            </button>
            <button v-if="isAdmin" class="admin-delete-button" type="button" :disabled="manageLoading" @click="removeManagedVoucher">
              Delete Voucher
            </button>
          </div>
        </article>
      </section>
    </div>
  </section>
</template>
