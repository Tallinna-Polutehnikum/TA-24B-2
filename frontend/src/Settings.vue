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
      <p class="settings-eyebrow">{{ $t('text.personalize-your-experience') }}</p>
      <h1>{{ $t('text.settings') }}</h1>
      <p>{{ $t('text.manage-accessibility-preferences-and-choose-the-logo-shown-durin') }}</p>
    </header>

    <nav class="settings-categories" :aria-label="$t('text.settings-categories')">
      <button
        class="settings-category-button"
        type="button"
        :aria-pressed="activeCategory === 'accessibility'"
        @click="activeCategory = 'accessibility'"
      >
        {{ $t('text.accessibility-settings') }}
      </button>
      <button
        class="settings-category-button"
        type="button"
        :aria-pressed="activeCategory === 'logo'"
        @click="activeCategory = 'logo'"
      >
        {{ $t('text.logo-settings') }}
      </button>
    </nav>

    <template v-if="activeCategory === 'accessibility'">
    <section class="settings-section" aria-labelledby="display-settings-heading">
      <h2 id="display-settings-heading">{{ $t('text.color-display') }}</h2>
      <label class="settings-option">
        <span class="settings-option-copy">
          <strong>{{ $t('text.invert-colors-negative-format') }}</strong>
          <span>{{ $t('text.invert-the-page-colors-for-an-alternative-high-contrast-view') }}</span>
        </span>
        <input
          type="checkbox"
          :checked="invertColors"
          :aria-label="$t('text.invert-colors')"
          @change="emit('change-invert-colors', $event.target.checked)"
        />
      </label>
    </section>

    <section class="settings-section" aria-labelledby="keyboard-settings-heading">
      <h2 id="keyboard-settings-heading">{{ $t('text.keyboard-mode') }}</h2>
      <label class="settings-option">
        <span class="settings-option-copy">
          <strong>{{ $t('text.arrow-key-navigation') }}<kbd>{{ $t('text.alt') }}</kbd> {{ $t('text.arrow-keys') }} <kbd>{{ $t('text.tab') }}</kbd> {{ $t('text.and-arrow-keys') }}</strong>
          <span>{{ $t('text.use') }} <kbd>{{ $t('text.left') }}</kbd> {{ $t('text.or') }} <kbd>{{ $t('text.up') }}</kbd> {{ $t('text.to-focus-the-previous-control-and-right-or-down-for-the-next-tab') }}</span>
        </span>
        <input
          type="checkbox"
          :checked="arrowNavigation"
          :aria-label="$t('text.arrow-key-navigation-4172726f')"
          @change="emit('change-arrow-navigation', $event.target.checked)"
        />
      </label>
      <div class="settings-help">
        <h3>{{ $t('text.keyboard-shortcuts') }}</h3>
        <ul>
          <li><kbd>{{ $t('text.tab') }}</kbd> {{ $t('text.moves-to-the-next-link-or-control') }}</li>
          <li><kbd>{{ $t('text.shift') }}</kbd> + <kbd>{{ $t('text.tab') }}</kbd> {{ $t('text.moves-to-the-previous-link-or-control') }}</li>
          <li>{{ $t('text.when-arrow-key-navigation-is-on-use-the-arrow-keys-to-move-betwe') }}</li>
          <li><kbd>{{ $t('text.enter') }}</kbd> {{ $t('text.or') }} <kbd>{{ $t('text.space') }}</kbd> {{ $t('text.activates-the-focused-control') }}</li>
        </ul>
      </div>
    </section>

    <section class="settings-section settings-zoom" aria-labelledby="zoom-settings-heading">
      <h2 id="zoom-settings-heading">{{ $t('text.page-zoom') }}</h2>
      <p>{{ $t('text.use-your-browser-s-zoom-controls-to-enlarge-the-page-to-250-400-') }}</p>
      <p class="settings-zoom-shortcut">{{ $t('text.on-windows-or-linux-press') }} <kbd>{{ $t('text.ctrl') }}</kbd> {{ $t('text.and') }} <kbd>+</kbd> {{ $t('text.to-zoom-in-or') }} <kbd>{{ $t('text.ctrl') }}</kbd> {{ $t('text.and') }} <kbd>-</kbd> {{ $t('text.to-zoom-out-on-macos-use') }} <kbd>{{ $t('text.command') }}</kbd> {{ $t('text.and') }} <kbd>+</kbd> {{ $t('text.or') }} <kbd>{{ $t('text.command') }}</kbd> {{ $t('text.and') }} <kbd>-</kbd> {{ $t('text.instead') }}</p>
    </section>
    </template>

    <section v-else class="settings-section" aria-labelledby="logo-settings-heading">
      <h2 id="logo-settings-heading">{{ $t('text.intro-settings') }}</h2>
      <p>{{ $t('text.choose-the-logo-shown-during-the-startup-intro') }}</p>
      <label class="settings-option">
        <span class="settings-option-copy">
          <strong>{{ $t('text.show-startup-intro') }}</strong>
          <span>{{ $t('text.play-the-intro-when-opening-the-site') }}</span>
          <span></span>
        </span>
        <input
          type="checkbox"
          :checked="introEnabled"
          :aria-label="$t('text.show-startup-intro')"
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
            <strong>{{ $t('text.old-intro') }}</strong>
            <span>{{ $t('text.original-side-by-side-bradar-cinema-startup-with-its-original-so') }}</span>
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
            <strong>{{ $t('text.new-intro') }}</strong>
            <span>{{ $t('text.bradar-above-the-blue-and-white-diamond-with-cinema-below') }}</span>
          </span>
        </label>
      </div>
    </section>
  </div>
</template>
