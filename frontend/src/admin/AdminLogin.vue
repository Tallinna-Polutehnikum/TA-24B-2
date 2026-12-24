<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getAdminSetupStatus, loginAdmin, registerAdmin, setAdminToken } from './services/adminApi';
import brandLogo from '../assets/other/bradar_cinema-logo.png';
import './AdminPanel.css';

const router = useRouter();
const mode = ref('login');
const setupAvailable = ref(false);
const setupStatusError = ref('');
const name = ref('');
const email = ref('');
const password = ref('');
const setupKey = ref('');
const error = ref('');
const loading = ref(false);

onMounted(async () => {
  try {
    const setupStatus = await getAdminSetupStatus();
    setupAvailable.value = setupStatus.available;
  } catch (requestError) {
    setupStatusError.value = requestError.message;
  }
});

async function submit() {
  error.value = '';
  loading.value = true;
  try {
    const action = mode.value === 'register' ? registerAdmin : loginAdmin;
    const input = mode.value === 'register'
      ? { name: name.value, email: email.value, password: password.value, setupKey: setupKey.value }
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

      <h1>{{ mode === 'login' ? 'Login as Administrator' : 'Create administrator account' }}</h1>
      <p class="admin-auth-copy">
        {{ mode === 'login' ? 'Sign in to manage cinema tickets, promocodes and applying cards.' : 'Enter the one-time setup code configured on the backend to create the first administrator account.' }}
      </p>

      <div v-if="setupAvailable" class="admin-auth-tabs">
        <button type="button" :class="{ active: mode === 'login' }" @click="mode = 'login'">Login</button>
        <button type="button" :class="{ active: mode === 'register' }" @click="mode = 'register'">First-time setup</button>
      </div>

      <form class="admin-form" @submit.prevent="submit">
        <label v-if="mode === 'register'">
          Full name
          <input v-model="name" type="text" autocomplete="name" required minlength="2">
        </label>

        <label>
          Email
          <input v-model="email" type="email" autocomplete="email" required>
        </label>

        <label>
          Password
          <input v-model="password" type="password" :autocomplete="mode === 'register' ? 'new-password' : 'current-password'" required minlength="8">
        </label>

        <label v-if="mode === 'register'">
          One-time setup code
          <input v-model="setupKey" type="password" autocomplete="off" required minlength="32">
        </label>

        <p v-if="setupStatusError" class="admin-error" role="alert">{{ setupStatusError }}</p>
        <p v-if="error" class="admin-error" role="alert">{{ error }}</p>

        <button class="admin-primary-button" type="submit" :disabled="loading">
          {{ loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create administrator account' }}
        </button>
      </form>
    </section>
  </main>
</template>