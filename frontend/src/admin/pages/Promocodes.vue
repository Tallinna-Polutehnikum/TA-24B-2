<script setup>
import { onMounted, ref } from 'vue';
import {
  createPromoCode,
  deactivatePromoCode,
  deletePromoCode,
  getAdminEmployee,
  getPromoCodes,
  hasAdminPrivileges,
  updatePromoCode,
} from '../services/adminApi';

const currentEmployee = getAdminEmployee();
const canManage = hasAdminPrivileges(currentEmployee);
const promoCodes = ref([]);
const loading = ref(false);
const saving = ref(false);
const deletingId = ref(null);
const error = ref('');
const notice = ref('');
const editingId = ref(null);
const form = ref(createEmptyForm());

function createEmptyForm() {
  return {
    code: '',
    discountPercent: 10,
    appliesTo: 'both',
    expiresAt: '',
    maxUses: '',
    active: true,
  };
}

async function loadPromoCodes() {
  loading.value = true;
  error.value = '';
  try {
    promoCodes.value = await getPromoCodes();
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    loading.value = false;
  }
}

function toLocalDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function editPromoCode(promoCode) {
  editingId.value = promoCode.id;
  form.value = {
    code: promoCode.code,
    discountPercent: promoCode.discountPercent,
    appliesTo: promoCode.appliesTo,
    expiresAt: toLocalDateTime(promoCode.expiresAt),
    maxUses: promoCode.maxUses ?? '',
    active: promoCode.active,
  };
  error.value = '';
  notice.value = '';
}

function cancelEdit() {
  editingId.value = null;
  form.value = createEmptyForm();
}

async function savePromoCode() {
  error.value = '';
  notice.value = '';
  saving.value = true;
  const payload = {
    code: form.value.code.trim().toUpperCase(),
    discountPercent: Number(form.value.discountPercent),
    appliesTo: form.value.appliesTo,
    expiresAt: form.value.expiresAt ? new Date(form.value.expiresAt).toISOString() : null,
    maxUses: form.value.maxUses === '' ? null : Number(form.value.maxUses),
    active: form.value.active,
  };

  try {
    if (editingId.value === null) {
      await createPromoCode(payload);
      notice.value = 'Promo code created.';
    } else {
      await updatePromoCode(editingId.value, payload);
      notice.value = 'Promo code updated.';
    }
    cancelEdit();
    await loadPromoCodes();
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    saving.value = false;
  }
}

async function disablePromoCode(promoCode) {
  if (!window.confirm(`Deactivate promo code ${promoCode.code}?`)) return;
  error.value = '';
  notice.value = '';
  try {
    const updated = await deactivatePromoCode(promoCode.id);
    const index = promoCodes.value.findIndex(item => item.id === updated.id);
    if (index !== -1) promoCodes.value[index] = updated;
    notice.value = `${updated.code} has been deactivated.`;
  } catch (requestError) {
    error.value = requestError.message;
  }
}

async function removePromoCode(promoCode) {
  if (!window.confirm(`Permanently delete promo code ${promoCode.code}? This cannot be undone.`)) return;
  error.value = '';
  notice.value = '';
  deletingId.value = promoCode.id;
  try {
    const deleted = await deletePromoCode(promoCode.id);
    promoCodes.value = promoCodes.value.filter(item => item.id !== deleted.id);
    if (editingId.value === deleted.id) cancelEdit();
    notice.value = `${deleted.code} has been permanently deleted.`;
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    deletingId.value = null;
  }
}

function statusFor(promoCode) {
  if (!promoCode.active) return 'Inactive';
  if (promoCode.expiresAt && new Date(promoCode.expiresAt).getTime() <= Date.now()) return 'Expired';
  if (promoCode.maxUses !== null && promoCode.usedCount >= promoCode.maxUses) return 'Limit reached';
  return 'Active';
}

function scopeFor(promoCode) {
  if (promoCode.appliesTo === 'tickets') return 'Tickets';
  if (promoCode.appliesTo === 'vouchers') return 'Vouchers';
  return 'Tickets and vouchers';
}

function formatExpiry(value) {
  return value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'No expiry';
}

onMounted(loadPromoCodes);
</script>

<template>
  <section>
    <h1 class="admin-page-title">Promocodes</h1>
    <p class="admin-page-copy">
      {{ canManage ? 'Create and manage discounts for tickets and vouchers.' : 'You can view promo codes. Only administrators and the manager can change them.' }}
    </p>

    <form v-if="canManage" class="promo-code-form" @submit.prevent="savePromoCode">
      <h2>{{ editingId === null ? 'Add promo code' : 'Edit promo code' }}</h2>
      <label>
        Code
        <input
          v-model="form.code"
          type="text"
          required
          minlength="3"
          maxlength="40"
          pattern="[A-Za-z0-9][A-Za-z0-9_-]{2,39}"
          autocomplete="off"
          :disabled="saving"
        >
      </label>
      <label>
        Discount (%)
        <input v-model.number="form.discountPercent" type="number" min="1" max="100" step="1" required :disabled="saving">
      </label>
      <label>
        Applies to
        <select v-model="form.appliesTo" :disabled="saving">
          <option value="both">Tickets and vouchers</option>
          <option value="tickets">Tickets only</option>
          <option value="vouchers">Vouchers only</option>
        </select>
      </label>
      <label>
        Expires at (optional)
        <input v-model="form.expiresAt" type="datetime-local" :disabled="saving">
      </label>
      <label>
        Maximum uses (optional)
        <input v-model.number="form.maxUses" type="number" min="1" step="1" :disabled="saving">
      </label>
      <label v-if="editingId !== null" class="promo-code-active">
        <input v-model="form.active" type="checkbox" :disabled="saving">
        Active
      </label>
      <div class="promo-code-form-actions">
        <button class="admin-primary-button" type="submit" :disabled="saving">
          {{ saving ? 'Saving...' : editingId === null ? 'Add code' : 'Save changes' }}
        </button>
        <button v-if="editingId !== null" class="admin-delete-button" type="button" :disabled="saving" @click="cancelEdit">
          Cancel
        </button>
      </div>
    </form>

    <p v-if="error" class="admin-error" role="alert">{{ error }}</p>
    <p v-if="notice" class="promo-code-notice" role="status">{{ notice }}</p>
    <p v-if="loading" class="admin-ticket-empty">Loading promo codes...</p>
    <p v-else-if="promoCodes.length === 0" class="admin-ticket-empty">No promo codes yet.</p>
    <div v-else class="promo-code-list">
      <article v-for="promoCode in promoCodes" :key="promoCode.id" class="promo-code-card">
        <div class="promo-code-details">
          <div class="promo-code-heading">
            <strong>{{ promoCode.code }}</strong>
            <span class="promo-code-status" :class="`promo-code-status-${statusFor(promoCode).toLowerCase().replace(' ', '-')}`">
              {{ statusFor(promoCode) }}
            </span>
          </div>
          <span>{{ promoCode.discountPercent }}% off · {{ scopeFor(promoCode) }}</span>
          <small>Uses: {{ promoCode.usedCount }} / {{ promoCode.maxUses ?? 'Unlimited' }}</small>
          <small>Expires: {{ formatExpiry(promoCode.expiresAt) }}</small>
        </div>
        <div v-if="canManage" class="promo-code-actions">
          <button class="admin-primary-button" type="button" :disabled="saving || deletingId !== null" @click="editPromoCode(promoCode)">Edit</button>
          <button
            v-if="promoCode.active"
            class="admin-delete-button"
            type="button"
            :disabled="saving || deletingId !== null"
            @click="disablePromoCode(promoCode)"
          >
            Deactivate
          </button>
          <button
            class="admin-delete-button"
            type="button"
            :disabled="saving || deletingId !== null"
            @click="removePromoCode(promoCode)"
          >
            {{ deletingId === promoCode.id ? 'Deleting...' : 'Delete permanently' }}
          </button>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.promo-code-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  align-items: end;
  gap: 14px;
  max-width: 900px;
  margin: 24px auto;
  padding: 20px;
  border: 1px solid #292929;
  border-radius: 10px;
  background: #141414;
}

.promo-code-form h2 {
  grid-column: 1 / -1;
  margin: 0;
}

.promo-code-form > label {
  display: grid;
  gap: 8px;
  color: #d4d8e2;
  font-size: 14px;
}

.promo-code-form input:not([type="checkbox"]),
.promo-code-form select {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  height: 44px;
  padding: 0 12px;
  border: 1px solid #292929;
  border-radius: 7px;
  background: #090909;
  color: #ffffff;
  font: inherit;
}

.promo-code-form .promo-code-active {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
}

.promo-code-form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.promo-code-list {
  display: grid;
  gap: 10px;
  max-width: 900px;
  margin: 24px auto;
}

.promo-code-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  border: 1px solid #292929;
  border-radius: 8px;
  background: #141414;
}

.promo-code-details {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.promo-code-heading,
.promo-code-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.promo-code-heading strong {
  font-size: 18px;
}

.promo-code-details > span,
.promo-code-details small {
  color: #adb5c4;
}

.promo-code-status {
  padding: 3px 8px;
  border-radius: 999px;
  background: #203925;
  color: #b9e8c5;
  font-size: 12px;
}

.promo-code-status-inactive,
.promo-code-status-expired,
.promo-code-status-limit-reached {
  background: #3a1720;
  color: #ffbac8;
}

.promo-code-notice {
  max-width: 900px;
  margin: 14px auto;
  color: #b9e8c5;
}

@media (max-width: 600px) {
  .promo-code-card {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
