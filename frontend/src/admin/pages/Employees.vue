<script setup>
import { onMounted, ref } from 'vue';
import { createEmployeeInvitation, disableEmployee, getAdminEmployee, getEmployees, updateEmployeeRole } from '../services/adminApi';

const currentEmployee = getAdminEmployee();
const isManager = currentEmployee?.role === 'manager';
const employees = ref([]);
const email = ref('');
const inviteUrl = ref('');
const inviteExpiresAt = ref('');
const loading = ref(false);
const saving = ref(false);
const roleSaving = ref(false);
const managingEmployeeId = ref(null);
const draftRole = ref('');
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
    notice.value = invitation.role === 'manager'
      ? `Invitation created for ${invitation.email}. This account will have Manager access.`
      : `Invitation created for ${invitation.email}. Send this link to the employee privately.`;
    email.value = '';
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    saving.value = false;
  }
}

async function revokeEmployee(employee) {
  if (!canManageEmployee(employee) || !window.confirm(`Disable access for ${employee.email}?`)) return;
  error.value = '';
  notice.value = '';
  try {
    const updated = await disableEmployee(employee.id);
    const index = employees.value.findIndex(item => item.id === updated.id);
    if (index !== -1) employees.value[index] = updated;
    if (managingEmployeeId.value === updated.id) managingEmployeeId.value = null;
    notice.value = `Access disabled for ${updated.email}.`;
  } catch (requestError) {
    error.value = requestError.message;
  }
}

function canManageEmployee(employee) {
  return employee.id !== currentEmployee?.id
    && employee.role !== 'manager'
    && (employee.role === 'staff' || (isManager && employee.role === 'admin'));
}

function toggleManageAccess(employee) {
  if (managingEmployeeId.value === employee.id) {
    managingEmployeeId.value = null;
    return;
  }

  error.value = '';
  notice.value = '';
  managingEmployeeId.value = employee.id;
  draftRole.value = employee.role;
}

async function saveEmployeeRole(employee) {
  error.value = '';
  notice.value = '';
  roleSaving.value = true;
  try {
    const updated = await updateEmployeeRole(employee.id, draftRole.value);
    const index = employees.value.findIndex(item => item.id === updated.id);
    if (index !== -1) employees.value[index] = updated;
    managingEmployeeId.value = null;
    notice.value = `Access updated for ${updated.email}. They must sign in again for the new role to take effect.`;
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    roleSaving.value = false;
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

    <h2 class="employee-list-heading">Team accounts</h2>
    <p v-if="loading" class="admin-ticket-empty">Loading employees...</p>
    <p v-else-if="employees.length === 0" class="admin-ticket-empty">No employee accounts yet.</p>
    <div v-else class="employee-list">
      <article v-for="employee in employees" :key="employee.id" class="employee-card">
        <div>
          <strong>{{ employee.name }}</strong>
          <span>{{ employee.email }}</span>
          <small>{{ employee.role === 'manager' ? 'Manager' : employee.role === 'admin' ? 'Administrator' : employee.role === 'disabled' ? 'Disabled' : 'Employee' }}</small>
        </div>
        <div v-if="canManageEmployee(employee)" class="employee-actions">
          <button
            class="admin-primary-button"
            type="button"
            :disabled="roleSaving"
            @click="toggleManageAccess(employee)"
          >
            {{ managingEmployeeId === employee.id ? 'Cancel' : 'Manage Access' }}
          </button>
          <button
            v-if="employee.role === 'staff' || isManager"
            class="admin-delete-button"
            type="button"
            :disabled="roleSaving"
            @click="revokeEmployee(employee)"
          >
            Disable access
          </button>
        </div>
        <form
          v-if="managingEmployeeId === employee.id && canManageEmployee(employee)"
          class="employee-access-form"
          @submit.prevent="saveEmployeeRole(employee)"
        >
          <label>
            Access level
            <select v-model="draftRole" :disabled="roleSaving">
              <option value="staff">Employee</option>
              <option value="admin">Administrator</option>
            </select>
          </label>
          <button
            class="admin-primary-button"
            type="submit"
            :disabled="roleSaving || draftRole === employee.role"
          >
            {{ roleSaving ? 'Saving...' : 'Save access' }}
          </button>
        </form>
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
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px;
  border: 1px solid #292929;
  border-radius: 8px;
  background: #141414;
}

.employee-card > div:first-child {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.employee-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.employee-access-form {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: minmax(180px, 1fr) auto;
  align-items: end;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid #292929;
}

.employee-access-form label {
  display: grid;
  gap: 8px;
  color: #d4d8e2;
  font-size: 14px;
}

.employee-access-form select {
  box-sizing: border-box;
  width: 100%;
  height: 44px;
  padding: 0 12px;
  border: 1px solid #292929;
  border-radius: 7px;
  background: #090909;
  color: #ffffff;
  font: inherit;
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
    grid-template-columns: 1fr;
  }

  .employee-access-form {
    grid-template-columns: 1fr;
  }
}
</style>
