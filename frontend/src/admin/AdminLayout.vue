<script setup>
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { setAdminToken } from './services/adminApi';

const router = useRouter();
const employee = ref(JSON.parse(localStorage.getItem('bradar-admin-user') || 'null'));
const employeeName = computed(() => employee.value?.name || 'Employee');

function logout() {
  setAdminToken(null);
  localStorage.removeItem('bradar-admin-user');
  router.replace('/admin/login');
}
</script>

<template>
  <div class="admin-shell">
    <aside class="admin-sidebar">
      <RouterLink to="/admin" class="admin-brand">
        <span class="admin-brand-mark">B</span>
        <span>BRADAR</span>
      </RouterLink>

      <nav class="admin-nav" aria-label="Administration">
        <RouterLink to="/admin" exact>Dashboard</RouterLink>
        <RouterLink to="/admin/tickets">Tickets</RouterLink>
        <RouterLink to="/admin/promocodes">Promocodes</RouterLink>
      </nav>

      <div class="admin-account">
        <strong>{{ employeeName }}</strong>
        <button type="button" @click="logout">Log out</button>
      </div>
    </aside>

    <main class="admin-main">
      <RouterView />
    </main>
  </div>
</template>