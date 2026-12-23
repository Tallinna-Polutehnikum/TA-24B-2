<script setup>
import './ClubApplication.css';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { submitClubApplication } from './services/api';

const { t, locale } = useI18n({ useScope: 'global' });
const applicationForm = ref(null);
const errorMessage = ref('');
const submitting = ref(false);
const submitted = ref(false);
const confirmationEmailSent = ref(true);

async function submitApplication() {
  const formData = new FormData(applicationForm.value);
  errorMessage.value = '';
  submitting.value = true;

  try {
    const result = await submitClubApplication({
      fullName: String(formData.get('fullName') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      birthDate: String(formData.get('birthDate') ?? '').trim(),
      cardType: formData.get('options') === 'option2' ? 'physical' : 'digital',
      locale: locale.value === 'ru' ? 'ru' : 'en',
    });
    confirmationEmailSent.value = result.emailSent;
    submitted.value = true;
  } catch (error) {
    console.error('Bradar Club application submission failed.', error);
    errorMessage.value = t('text.bradar-club-application-error');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="application-page">
    <header class="application-header">
      <RouterLink to="/club" class="application-back">
        <span aria-hidden="true">←</span>
        {{ $t('text.back-to-bradar-club') }}
      </RouterLink>
      <p class="application-eyebrow">{{ $t('text.bradar-club') }}</p>
      <h1>{{ $t('text.bradar-club-card-42726164') }} <span>{{ $t('text.registation-form') }}</span></h1>
      <p class="manual">{{ $t('text.apply-for-your-free-bradar-club-card-and-enjoy-more-from-every-v') }}</p>
    </header>

    <form v-if="!submitted" ref="applicationForm" class="application-form" @submit.prevent="submitApplication">
      <div class="application-form-heading">
        <div>
          <p class="application-step">{{ $t('text.your-info-details') }}</p>
          <h2>{{ $t('text.tell-me-about-yourself') }}</h2>
        </div>
      </div>

      <div class="application-fields">
        <label>
          <span class="field-label">{{ $t('text.full-name') }} <span class="field-required" aria-hidden="true">*</span></span>
          <input name="fullName" type="text" autocomplete="name" :placeholder="$t('text.your-full-name')" required>
        </label>
        <label>
          <span class="field-label">{{ $t('text.email-address') }} <span class="field-required" aria-hidden="true">*</span></span>
          <input name="email" type="email" autocomplete="email" placeholder="you@example.com" required>
        </label>
        <label>
          <span class="field-label">{{ $t('text.phone-number') }} <span class="field-required" aria-hidden="true">*</span></span>
          <input name="phone" type="tel" autocomplete="tel" placeholder="+372 5555 5555" required>
        </label>
        <label>
          <span class="field-label">{{ $t('text.date-of-birth') }} <span class="field-optional">{{ $t('text.optional') }}</span></span>
          <input name="birthDate" type="text" inputmode="numeric" autocomplete="bday" :placeholder="$t('text.dd-mm-yyyy')">
        </label>
      </div>

      <p v-if="errorMessage" class="application-notice application-notice-error" role="alert">{{ errorMessage }}</p>

      <fieldset class="application-card-options">
        <legend>{{ $t('text.choose-your-card') }}</legend>
        <p class="attention">{{ $t('text.choose-the-format-that-suits-you-both-cards-unlock-the-same-brad') }}</p>
        <div class="radio-group">
          <label class="radio-label">
            <input type="radio" name="options" value="option1" checked>
            <span class="custom-radio" aria-hidden="true"></span>
            <span class="card-option-copy">
              <strong>{{ $t('text.digital-card') }}</strong>
              <span>{{ $t('text.ready-in-around-10-minutes') }}</span>
            </span>
            <span class="card-option-tag">{{ $t('text.recommended-for-bradar-app') }}</span>
          </label>
          <label class="radio-label">
            <input type="radio" name="options" value="option2">
            <span class="custom-radio" aria-hidden="true"></span>
            <span class="card-option-copy">
              <strong>{{ $t('text.physical-card') }}</strong>
              <span>{{ $t('text.ready-in-2-3-days') }}</span>
            </span>
            <span class="card-option-tag">{{ $t('text.for-physical-use-only') }}</span>
          </label>
        </div>
      </fieldset>

      <div class="application-form-footer">
        <p>{{ $t('text.free-to-join-more-perks-in-each-level') }}</p>
        <button class="continue-button" type="submit" :disabled="submitting">
          {{ submitting ? $t('text.bradar-club-application-submitting') : $t('text.apply-for-membership') }}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </form>

    <div v-else class="application-success" role="status">
      <i class="pi pi-check application-success-check" aria-hidden="true"></i>
      <p>{{ $t('text.bradar-club-application-success') }}</p>
      <p v-if="!confirmationEmailSent" class="application-notice application-notice-error">
        Your application was saved, but we could not send a confirmation email.
      </p>
    </div>
  </section>
</template>
