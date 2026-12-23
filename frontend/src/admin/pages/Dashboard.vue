<script setup>
</script>

<template>
  <section>
    <h1 class="admin-page-title">Administration</h1>
    <p class="admin-page-copy">Check tickets and access employee tools.</p>

    <div class="admin-dashboard-grid">
      <RouterLink to="/admin/tickets" class="admin-dashboard-card">
        <span class="admin-card-icon">T</span>
        <strong>Ticket check</strong>
        <span>Find a ticket in the database</span>
      </RouterLink>
    </div>
  </section>
</template>