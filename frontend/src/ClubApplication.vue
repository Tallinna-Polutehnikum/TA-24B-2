<script setup>
import './ClubApplication.css';
import { ref } from 'vue';

const notice = ref('');

function submitApplication() {
  notice.value = 'Under Construction';
}
</script>

<template>
  <section class="application-page">
    <header class="application-header">
      <RouterLink to="/club" class="application-back">
        <span aria-hidden="true">←</span>
        Back to Bradar Club
      </RouterLink>
      <p class="application-eyebrow">Bradar Club</p>
      <h1>Bradar Club Card <span>Registation Form</span></h1>
      <p class="manual">Apply for your free Bradar Club card and enjoy more from every visit.</p>
    </header>

    <form class="application-form" @submit.prevent="submitApplication">
      <div class="application-form-heading">
        <div>
          <p class="application-step">Your info details</p>
          <h2>Tell me about yourself</h2>
        </div>
      </div>

      <div class="application-fields">
        <label>
          <span class="field-label">Full name <span class="field-required" aria-hidden="true">*</span></span>
          <input name="fullName" type="text" autocomplete="name" placeholder="Your full name" required>
        </label>
        <label>
          <span class="field-label">Email address <span class="field-required" aria-hidden="true">*</span></span>
          <input name="email" type="email" autocomplete="email" placeholder="you@example.com" required>
        </label>
        <label>
          <span class="field-label">Phone number <span class="field-required" aria-hidden="true">*</span></span>
          <input name="phone" type="tel" autocomplete="tel" placeholder="+372 5555 5555" required>
        </label>
        <label>
          <span class="field-label">Date of birth <span class="field-optional">Optional</span></span>
          <input name="birthDate" type="text" inputmode="numeric" autocomplete="bday" placeholder="DD/MM/YYYY">
        </label>
      </div>

      <p v-if="notice" class="application-notice" role="status">{{ notice }}</p>

      <fieldset class="application-card-options">
        <legend>Choose your card</legend>
        <p class="attention">Choose the format that suits you. Both cards unlock the same Bradar Club benefits.</p>
        <div class="radio-group">
          <label class="radio-label">
            <input type="radio" name="options" value="option1" checked>
            <span class="custom-radio" aria-hidden="true"></span>
            <span class="card-option-copy">
              <strong>Digital card</strong>
              <span>Ready in around 10 minutes</span>
            </span>
            <span class="card-option-tag">Recommended for Bradar App</span>
          </label>
          <label class="radio-label">
            <input type="radio" name="options" value="option2">
            <span class="custom-radio" aria-hidden="true"></span>
            <span class="card-option-copy">
              <strong>Physical card</strong>
              <span>Ready in 2–3 days</span>
            </span>
            <span class="card-option-tag">For Physical Use only</span>
          </label>
        </div>
      </fieldset>

      <div class="application-form-footer">
        <p>Free to join. More perks in each level.</p>
        <button class="continue-button" type="submit">Apply for membership <span aria-hidden="true">→</span></button>
      </div>
    </form>
  </section>
</template>
