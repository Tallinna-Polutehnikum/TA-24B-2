<script setup>
import { computed, ref } from 'vue';
import { hasAdminPrivileges } from '../services/adminApi';

const employee = ref(JSON.parse(localStorage.getItem('bradar-admin-user') || 'null'));
const employeeName = computed(() => employee.value?.name || 'Employee');
const canManageAdminTools = computed(() => hasAdminPrivileges(employee.value));
</script>

<template>
  <section>
    <h1 class="admin-page-title">Welcome, {{ employeeName }}!</h1>
    <p class="admin-page-copy">Check tickets and access employee tools.</p>


    <h1 class="main-tool-title">Main Tools</h1>
    <div class="admin-dashboard-grid">
      <RouterLink to="/admin/tickets" class="admin-dashboard-card">
        <span class="admin-card-icon">T</span>
        <strong>Ticket Tool</strong>
        <span>Find a ticket in the database</span>
      </RouterLink>
      <RouterLink to="/admin/vouchers" class="admin-dashboard-card">
        <span class="admin-card-icon">V</span>
        <strong>Vouchers</strong>
        <span>Find, redeem, and manage purchased vouchers</span>
      </RouterLink>
    </div>
    <div class="admin-dashboard-grid">
      <RouterLink to="/admin/promocodes" class="admin-dashboard-card">
        <span class="admin-card-icon">T</span>
        <strong>Promocodes</strong>
        <span>Add, Delete and Valid all Promocodes</span>
      </RouterLink>
    </div>
    <div class="admin-dashboard-grid">
      <RouterLink to="/admin/club-applications" class="admin-dashboard-card">
        <span class="admin-card-icon">BC</span>
        <strong>Bradar Club Applications</strong>
        <span>Review membership applications and issue member codes</span>
      </RouterLink>
    </div>
    <hr v-if="canManageAdminTools" class="admin-dashboard-divider">
    <h1 v-if="canManageAdminTools" class="main-tool-title">Admin Tools</h1>
    <div class="admin-dashboard-grid">
      <RouterLink v-if="canManageAdminTools" to="/admin/employees" class="admin-dashboard-card">
        <span class="admin-card-icon">E</span>
        <strong>Accessibility Settings</strong>
        <span>Control invitation and account accessibility for employees</span>
      </RouterLink>
    </div>
  </section>
</template>