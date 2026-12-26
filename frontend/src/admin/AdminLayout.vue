<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import brandLogo from '../assets/other/bradar_cinema-logo.png';
import { getAdminEmployee, hasAdminPrivileges, setAdminToken } from './services/adminApi';

const router = useRouter();
const { locale } = useI18n({ useScope: 'global' });
const employee = ref(getAdminEmployee());
const employeeName = computed(() => employee.value?.name || 'Employee');
const canManageAdminTools = computed(() => hasAdminPrivileges(employee.value));
const currentTime = ref(new Date());
let clockInterval = null;

const formattedCurrentDate = computed(() => new Intl.DateTimeFormat(locale.value, {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
}).format(currentTime.value));

const formattedCurrentTime = computed(() => new Intl.DateTimeFormat(locale.value, {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
}).format(currentTime.value));

onMounted(() => {
  clockInterval = setInterval(() => {
    currentTime.value = new Date();
  }, 1000);
});

onUnmounted(() => {
  if (clockInterval !== null) clearInterval(clockInterval);
});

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
        <img class="admin-brand-logo" :src="brandLogo" alt="Bradar Cinema">
        <span class="bradar-logo">BRADAR</span>
      </RouterLink>

      <nav class="admin-nav" aria-label="Administration">
        <RouterLink to="/admin" exact>Dashboard</RouterLink>
        <RouterLink to="/admin/tickets">Tickets</RouterLink>
        <RouterLink to="/admin/vouchers">Vouchers</RouterLink>
        <RouterLink to="/admin/club-applications">Bradar Club</RouterLink>
        <RouterLink to="/admin/promocodes">Promocodes</RouterLink>
        <RouterLink v-if="canManageAdminTools" to="/admin/employees">Employees</RouterLink>
      </nav>

      <time class="date-clock" :datetime="currentTime.toISOString()">
        <span>{{ formattedCurrentDate }}</span>
        <strong>{{ formattedCurrentTime }}</strong>
      </time>
      <div class="admin-account">
        <strong>User: {{ employeeName }}</strong>
        <button type="button" @click="logout">Log out</button>
      </div>
    </aside>

    <main class="admin-main">
      <RouterView />
    </main>
  </div>
</template>