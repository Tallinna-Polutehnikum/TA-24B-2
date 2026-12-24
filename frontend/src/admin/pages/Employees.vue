<script setup>
import { onMounted, ref } from 'vue';
import { createEmployeeInvitation, disableEmployee, getEmployees } from '../services/adminApi';

const employees = ref([]);
const email = ref('');
const inviteUrl = ref('');
const inviteExpiresAt = ref('');
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const notice = ref('');

async function loadEmployees() {
  loading.value = true;
  error.value = '';
  try {
    employees.value = await getEmployees();
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    loading.value = false;
  }
}

async function inviteEmployee() {
  error.value = '';
  notice.value = '';
  inviteUrl.value = '';
  saving.value = true;
  try {
    const invitation = await createEmployeeInvitation(email.value);
    const url = new URL('/admin/register', window.location.origin);
    url.searchParams.set('invite', invitation.token);
    inviteUrl.value = url.toString();
    inviteExpiresAt.value = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(invitation.expiresAt));
    notice.value = `Invitation created for ${invitation.email}. Send this link to the employee privately.`;
    email.value = '';
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    saving.value = false;
  }
}

async function revokeEmployee(employee) {
  if (employee.role !== 'staff' || !window.confirm(`Disable access for ${employee.email}?`)) return;
  error.value = '';
  notice.value = '';
  try {
    const updated = await disableEmployee(employee.id);
    const index = employees.value.findIndex(item => item.id === updated.id);
    if (index !== -1) employees.value[index] = updated;
    notice.value = `Access disabled for ${updated.email}.`;
  } catch (requestError) {
    error.value = requestError.message;
  }
}

onMounted(loadEmployees);
</script>

<template>
  <section>
    <h1 class="admin-page-title">Employees</h1>
    <p class="admin-page-copy">Invite employees to create their own account. Invitations expire after 24 hours.</p>

    <form class="employee-invite-form" @submit.prevent="inviteEmployee">
      <label>
        Employee email
        <input v-model="email" type="email" required autocomplete="email">
      </label>
      <button class="admin-primary-button" type="submit" :disabled="saving">
        {{ saving ? 'Creating invitation...' : 'Create invitation' }}
      </button>
    </form>

    <label v-if="inviteUrl" class="employee-invite-link">
      One-time invitation link (expires {{ inviteExpiresAt }})
      <input :value="inviteUrl" readonly @focus="$event.target.select()">
    </label>

    <p v-if="error" class="admin-error" role="alert">{{ error }}</p>
    <p v-if="notice" class="employee-notice" role="status">{{ notice }}</p>

    <h2 class="employee-list-heading">Employee accounts</h2>
    <p v-if="loading" class="admin-ticket-empty">Loading employees...</p>
    <p v-else-if="employees.length === 0" class="admin-ticket-empty">No employee accounts yet.</p>
    <div v-else class="employee-list">
      <article v-for="employee in employees" :key="employee.id" class="employee-card">
        <div>
          <strong>{{ employee.name }}</strong>
          <span>{{ employee.email }}</span>
          <small>{{ employee.role === 'admin' ? 'Administrator' : employee.role === 'disabled' ? 'Disabled' : 'Employee' }}</small>
        </div>
        <button
          v-if="employee.role === 'staff'"
          class="admin-delete-button"
          type="button"
          @click="revokeEmployee(employee)"
        >
          Disable access
        </button>
      </article>
    </div>
  </section>
</template>

<style scoped>
.employee-invite-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 12px;
  max-width: 700px;
  margin: 24px auto;
}

.employee-invite-form label,
.employee-invite-link {
  display: grid;
  gap: 8px;
  color: #d4d8e2;
  font-size: 14px;
}

.employee-invite-form input,
.employee-invite-link input {
  box-sizing: border-box;
  min-width: 0;
  height: 44px;
  padding: 0 12px;
  border: 1px solid #292929;
  border-radius: 7px;
  background: #090909;
  color: #ffffff;
  font: inherit;
}

.employee-invite-link {
  max-width: 700px;
  margin: 0 auto 18px;
}

.employee-invite-link input {
  cursor: text;
}

.employee-list-heading {
  margin: 36px 0 14px;
  text-align: center;
}

.employee-list {
  display: grid;
  gap: 10px;
  max-width: 700px;
  margin: 0 auto;
}

.employee-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px;
  border: 1px solid #292929;
  border-radius: 8px;
  background: #141414;
}

.employee-card > div {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.employee-card span,
.employee-card small {
  overflow-wrap: anywhere;
  color: #adb5c4;
}

.employee-notice {
  max-width: 700px;
  margin: 14px auto;
  color: #b9e8c5;
}

@media (max-width: 560px) {
  .employee-invite-form {
    grid-template-columns: 1fr;
  }

  .employee-card {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
