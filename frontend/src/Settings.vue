<script setup>
import './Settings.css';
import { ref } from 'vue';

defineProps({
  invertColors: {
    type: Boolean,
    default: false,
  },
  arrowNavigation: {
    type: Boolean,
    default: false,
  },
  introEnabled: {
    type: Boolean,
    default: true,
  },
  logoStyle: {
    type: String,
    default: 'new',
  },
});

const emit = defineEmits(['change-invert-colors', 'change-arrow-navigation', 'change-intro-enabled', 'change-logo-style']);
const activeCategory = ref('accessibility');
</script>

<template>
  <div class="settings-page">
    <header class="settings-heading">
      <p class="settings-eyebrow">PERSONALIZE YOUR EXPERIENCE</p>
      <h1>Settings</h1>
      <p>Manage accessibility preferences and choose the logo shown during the startup intro.</p>
    </header>

    <nav class="settings-categories" aria-label="Settings categories">
      <button
        class="settings-category-button"
        type="button"
        :aria-pressed="activeCategory === 'accessibility'"
        @click="activeCategory = 'accessibility'"
      >
        Accessibility settings
      </button>
      <button
        class="settings-category-button"
        type="button"
        :aria-pressed="activeCategory === 'logo'"
        @click="activeCategory = 'logo'"
      >
        Logo Settings
      </button>
    </nav>

    <template v-if="activeCategory === 'accessibility'">
    <section class="settings-section" aria-labelledby="display-settings-heading">
      <h2 id="display-settings-heading">Color Display</h2>
      <label class="settings-option">
        <span class="settings-option-copy">
          <strong>Invert colors / Negative Format</strong>
          <span>Invert the page colors for an alternative high-contrast view.</span>
        </span>
        <input
          type="checkbox"
          :checked="invertColors"
          aria-label="Invert colors"
          @change="emit('change-invert-colors', $event.target.checked)"
        />
      </label>
    </section>

    <section class="settings-section" aria-labelledby="keyboard-settings-heading">
      <h2 id="keyboard-settings-heading">Keyboard Mode</h2>
      <label class="settings-option">
        <span class="settings-option-copy">
          <strong>Arrow-key navigation (<kbd>Alt</kbd> + Arrow keys / <kbd>Tab</kbd> and Arrow Keys)</strong>
          <span>Use <kbd>Left</kbd> or <kbd>Up</kbd> to focus the previous control and Right or Down for the next. Tab and Shift+Tab always work too. Only works with arrows. The Tab button and Shift+Tab button works automatically.</span>
        </span>
        <input
          type="checkbox"
          :checked="arrowNavigation"
          aria-label="Arrow-key navigation"
          @change="emit('change-arrow-navigation', $event.target.checked)"
        />
      </label>
      <div class="settings-help">
        <h3>Keyboard shortcuts</h3>
        <ul>
          <li><kbd>Tab</kbd> moves to the next link or control.</li>
          <li><kbd>Shift</kbd> + <kbd>Tab</kbd> moves to the previous link or control.</li>
          <li>When arrow-key navigation is on, use the arrow keys to move between controls.</li>
          <li><kbd>Enter</kbd> or <kbd>Space</kbd> activates the focused control.</li>
        </ul>
      </div>
    </section>

    <section class="settings-section settings-zoom" aria-labelledby="zoom-settings-heading">
      <h2 id="zoom-settings-heading">Page zoom</h2>
      <p>Use your browser’s zoom controls to enlarge the page to 250%–400%. The layout adapts to the narrower view, and you can still scroll normally.</p>
      <p class="settings-zoom-shortcut">On Windows or Linux, press <kbd>Ctrl</kbd> and <kbd>+</kbd> to zoom in, or <kbd>Ctrl</kbd> and <kbd>-</kbd> to zoom out. On macOS, use <kbd>Command</kbd> and <kbd>+</kbd> or <kbd>Command</kbd> and <kbd>-</kbd> instead.</p>
    </section>
    </template>

    <section v-else class="settings-section" aria-labelledby="logo-settings-heading">
      <h2 id="logo-settings-heading">Intro Settings</h2>
      <p>Choose the logo shown during the startup intro.</p>
      <label class="settings-option">
        <span class="settings-option-copy">
          <strong>Show startup intro</strong>
          <span>Play the intro when opening the site.</span>
          <span></span>
        </span>
        <input
          type="checkbox"
          :checked="introEnabled"
          aria-label="Show startup intro"
          @change="emit('change-intro-enabled', $event.target.checked)"
        />
      </label>
      <div class="settings-logo-options" role="radiogroup" aria-labelledby="logo-settings-heading">
        <label
          class="settings-logo-choice"
          :class="{ 'settings-logo-choice-selected': logoStyle === 'old' }"
        >
          <input
            type="radio"
            name="startup-logo"
            value="old"
            :checked="logoStyle === 'old'"
            @change="emit('change-logo-style', $event.target.value)"
          />
          <span class="settings-logo-choice-copy">
            <strong>Old intro</strong>
            <span>Original side-by-side BRADAR CINEMA startup with its original sound.</span>
          </span>
        </label>
        <label
          class="settings-logo-choice"
          :class="{ 'settings-logo-choice-selected': logoStyle === 'new' }"
        >
          <input
            type="radio"
            name="startup-logo"
            value="new"
            :checked="logoStyle === 'new'"
            @change="emit('change-logo-style', $event.target.value)"
          />
          <span class="settings-logo-choice-copy">
            <strong>New intro</strong>
            <span>BRADAR above the blue-and-white diamond, with CINEMA below.</span>
          </span>
        </label>
      </div>
    </section>
  </div>
</template>
