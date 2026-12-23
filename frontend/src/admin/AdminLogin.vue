<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { loginAdmin, registerAdmin, setAdminToken } from './services/adminApi';
import brandLogo from '../assets/other/bradar_cinema-logo.png';
import './AdminPanel.css';

const router = useRouter();
const mode = ref('login');
const name = ref('');
const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);

async function submit() {
  error.value = '';
  loading.value = true;
  try {
    const action = mode.value === 'register' ? registerAdmin : loginAdmin;
    const input = mode.value === 'register'
      ? { name: name.value, email: email.value, password: password.value }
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

      <h1>{{ mode === 'login' ? 'Login as Administrator' : 'Create account' }}</h1>
      <p class="admin-auth-copy">
        {{ mode === 'login' ? 'Sign in to manage cinema tickets, promocodes and applying cards.' : 'Register an account for a cinema employee/staff.' }}
      </p>

      <div class="admin-auth-tabs">
        <button type="button" :class="{ active: mode === 'login' }" @click="mode = 'login'">Login</button>
        <button type="button" :class="{ active: mode === 'register' }" @click="mode = 'register'">Registration</button>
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
          <input v-model="password" type="password" autocomplete="current-password" required minlength="8">
        </label>

        <p v-if="error" class="admin-error" role="alert">{{ error }}</p>

        <button class="admin-primary-button" type="submit" :disabled="loading">
          {{ loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account' }}
        </button>
      </form>
    </section>
  </main>
</template>