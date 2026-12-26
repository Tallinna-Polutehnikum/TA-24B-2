<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  checkEmployeeInvitation,
  getAdminSetupStatus,
  loginAdmin,
  registerEmployee,
  registerFirstAdmin,
  setAdminToken,
} from './services/adminApi';
import brandLogo from '../assets/other/bradar_cinema-logo.png';
import './AdminPanel.css';

const router = useRouter();
const route = useRoute();
const mode = ref('login');
const setupAvailable = ref(false);
const setupStatusError = ref('');
const name = ref('');
const email = ref('');
const password = ref('');
const setupKey = ref('');
const inviteToken = ref('');
const inviteEmail = ref('');
const inviteRole = ref('staff');
const error = ref('');
const loading = ref(false);

onMounted(async () => {
  const token = route.query.invite;
  if (typeof token === 'string') {
    mode.value = 'invite';
    inviteToken.value = token;
    try {
      const invitation = await checkEmployeeInvitation(token);
      inviteEmail.value = invitation.email;
      inviteRole.value = invitation.role;
    } catch (requestError) {
      setupStatusError.value = requestError.message;
    }
  }

  try {
    const setupStatus = await getAdminSetupStatus();
    setupAvailable.value = setupStatus.available;
  } catch (requestError) {
    if (!setupStatusError.value) setupStatusError.value = requestError.message;
  }
});

async function submit() {
  error.value = '';
  loading.value = true;
  try {
    const action = mode.value === 'setup'
      ? registerFirstAdmin
      : mode.value === 'invite'
        ? registerEmployee
        : loginAdmin;
    const input = mode.value === 'setup'
      ? { name: name.value, email: email.value, password: password.value, setupKey: setupKey.value }
      : mode.value === 'invite'
        ? { name: name.value, password: password.value, inviteToken: inviteToken.value }
        : { email: email.value, password: password.value };
    const result = await action(input);
    setAdminToken(result.token);
    localStorage.setItem('bradar-admin-user', JSON.stringify(result.employee));
    await router.replace('/admin');
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="admin-auth-page">
    <section class="admin-auth-card">
      <div class="admin-brand">
        <img class="admin-brand-logo" :src="brandLogo" alt="Bradar Cinema">
        <span class="cinema-logo"><span class="bradar-logo">BRADAR</span> CINEMA</span>
      </div>

      <h1>{{ mode === 'login' ? 'Admin / Manager Login' : mode === 'invite' ? inviteRole === 'manager' ? 'Create Manager account' : 'Create employee account' : 'Create Manager account' }}</h1>
      <p class="admin-auth-copy">
        {{ mode === 'login'
          ? 'Sign in to manage cinema tickets, promocodes and applying cards.'
          : mode === 'invite'
            ? inviteRole === 'manager'
              ? 'Set your name and password to activate the Manager account.'
              : 'Set your name and password to activate the employee account.'
            : 'Use samircibis2008@gmail.com and the one-time setup code to create the Manager account.' }}
      </p>

      <div v-if="setupAvailable && mode !== 'invite'" class="admin-auth-tabs">
        <button type="button" :class="{ active: mode === 'login' }" @click="mode = 'login'">Login</button>
        <button type="button" :class="{ active: mode === 'setup' }" @click="mode = 'setup'">First-time setup</button>
      </div>

      <form class="admin-form" @submit.prevent="submit">
        <label v-if="mode === 'setup' || mode === 'invite'">
          Full name
          <input v-model="name" type="text" autocomplete="name" required minlength="2">
        </label>

        <label v-if="mode !== 'invite'">
          Email
          <input v-model="email" type="email" autocomplete="email" required>
        </label>

        <p v-else-if="inviteEmail" class="admin-page-copy">Invitation for {{ inviteEmail }}</p>

        <label>
          Password
          <input v-model="password" type="password" :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" required minlength="8">
        </label>

        <label v-if="mode === 'setup'">
          One-time setup code
          <input v-model="setupKey" type="password" autocomplete="off" required minlength="32">
        </label>

        <p v-if="setupStatusError" class="admin-error" role="alert">{{ setupStatusError }}</p>
        <p v-if="error" class="admin-error" role="alert">{{ error }}</p>

        <button class="admin-primary-button" type="submit" :disabled="loading || (mode === 'invite' && !inviteEmail)">
          {{ loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : mode === 'invite' ? inviteRole === 'manager' ? 'Create Manager account' : 'Create employee account' : 'Create Manager account' }}
        </button>
      </form>
    </section>
  </main>
</template>