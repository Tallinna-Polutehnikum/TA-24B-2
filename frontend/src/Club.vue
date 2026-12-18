<script setup>
  import { ref } from 'vue';
  import clubPhone1 from './assets/other/bradar-club-phone1.png';
  import clubPhone2 from './assets/other/bradar-club-phone2.png';
  import './Club.css';

  const isCardChapterOpen = ref(false);
  const isRequirementsChapterOpen = ref(true);
  const isAppChapterOpen = ref(false);
</script>

<template>
  <div class="club-page">
    <header class="club-intro">
      <h1 class="club-name">{{ $t('text.join-bradar-club-today') }}</h1>
      <p class="commentclub">{{ $t('text.welcome-want-to-become-a-bradar-club-member-save-on-movie-ticket') }}</p>
    </header>
    <div class="offers-slider">
      <section class="club-slide">
        <div class="card-container">
          <div class="card-3d" role="img" :aria-label="$t('text.bradar-club-card')">
            <div v-for="layer in 11" :key="layer" class="card-layer" :style="{ '--layer': layer - 6 }"></div>
            <div class="card-face card-front"></div>
            <div class="card-face card-back"></div>
          </div>
        </div>
      </section>
      <section class="club-slide club-benefits-slide" aria-labelledby="club-benefits-title">
        <div class="offers-content">
          <h2 class="offers" id="club-benefits-title">{{ $t('text.benefits-of-the-bradar-club-card') }}</h2>
          <ul class="offers-list" role="list">
            <li>{{ $t('text.movie-discounts-of-up-to-70') }}</li>
            <li>{{ $t('text.premium-access-to-neonlights-ai') }}</li>
            <li>{{ $t('text.spend-over-10-and-get-a-free-drink-at-any-of-our-cinemas') }}</li>
            <li>{{ $t('text.family-members-get-60-off-their-tickets') }}</li>
            <li>{{ $t('text.early-bookings-to-the-next-new-movies') }}</li>
          </ul>
          <RouterLink to="/club/register" class="continue-button club-cta">{{ $t('text.join-the-club-and-register') }}</RouterLink>
        </div>
      </section>
      <section class="club-slide club-accordion-slide">
        <div class="tutorial-section">
          <button
            type="button"
            class="club-accordion-trigger"
            aria-controls="club-card-chapter"
            :aria-expanded="isCardChapterOpen"
            @click="isCardChapterOpen = !isCardChapterOpen"
          >
            {{ $t('text.how-the-bradar-club-card-works') }}
          </button>
          <Transition name="club-accordion">
            <div
              v-show="isCardChapterOpen"
              id="club-card-chapter"
              class="club-accordion-panel"
              role="region"
              :aria-label="$t('text.how-the-bradar-club-card-works-486f7720')"
            >
              <div class="club-accordion-panel-inner">
                <div class="tutorial-content">
                  <div class="tutorial-copy">
                    <p>{{ $t('text.the-card-registration-is-free-there-are-5-bradar-levels-each-wit') }}</p>
                    <p>{{ $t('text.move-up-the-levels-to-unlock-early-bookings-free-drinks-family-d') }}</p>
                    <p>{{ $t('text.to-reach-the-next-level-visit-our-cinemas-and-watch-movies-often') }}</p>
                  </div>
                  <section class="levels-panel" aria-labelledby="levels-title">
                    <h2 id="levels-title">{{ $t('text.bradar-club-levels') }}</h2>
                    <ol class="levels-list">
                      <li class="level-item level-one">
                        <div class="level-heading"><span>{{ $t('text.level-1') }}</span><strong>{{ $t('text.20-off-discounts') }}</strong></div>
                        <div class="level-track"><span style="width: 20%"></span></div>
                        <p>{{ $t('text.discount-on-movie-tickets-and-small-drinks') }}</p>
                      </li>
                      <li class="level-item level-two">
                        <div class="level-heading"><span>{{ $t('text.level-2') }}</span><strong>{{ $t('text.40-off-discounts') }}</strong></div>
                        <div class="level-track"><span style="width: 40%"></span></div>
                        <p>{{ $t('text.early-bookings-for-new-movies-better-discounts') }}</p>
                      </li>
                      <li class="level-item level-three">
                        <div class="level-heading"><span>{{ $t('text.level-3') }}</span><strong>{{ $t('text.50-off-discounts') }}</strong></div>
                        <div class="level-track"><span style="width: 50%"></span></div>
                        <p>{{ $t('text.free-drink-with-purchases-over-14-plus-60-off-tickets-for-family') }}</p>
                      </li>
                      <li class="level-item level-four">
                        <div class="level-heading"><span>{{ $t('text.level-4') }}</span><strong>{{ $t('text.60-off-discounts') }}</strong></div>
                        <div class="level-track"><span style="width: 60%"></span></div>
                        <p>{{ $t('text.almost-all-features-combined-with-much-better-discount') }}</p>
                      </li>
                      <li class="level-item level-five">
                        <div class="level-heading"><span>{{ $t('text.level-5') }}</span><strong>{{ $t('text.70-off-discounts') }}</strong></div>
                        <div class="level-track"><span style="width: 70%"></span></div>
                        <p>{{ $t('text.premium-access-to-neonlights-ai-all-features-are-available') }}</p>
                      </li>
                    </ol>
                    <p class="levels-note">{{ $t('text.each-level-keeps-the-perks-from-the-previous-levels') }}</p>
                  </section>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </section>
      <section class="club-slide club-accordion-slide">
        <div class="club-accordion usage-accordion">
          <button
            type="button"
            class="club-accordion-trigger"
            aria-controls="club-requirements-chapter"
            :aria-expanded="isRequirementsChapterOpen"
            @click="isRequirementsChapterOpen = !isRequirementsChapterOpen"
          >
            {{ $t('text.what-do-you-need-for-bradar-club') }}
          </button>
          <Transition name="club-accordion">
            <div
              v-show="isRequirementsChapterOpen"
              id="club-requirements-chapter"
              class="club-accordion-panel"
              role="region"
              :aria-label="$t('text.what-do-you-need-for-bradar-club-57686174')"
            >
              <div class="club-accordion-panel-inner">
                <div class="usage-accordion-content">
                  <img class="usage-accordion-phone" :src="clubPhone1" :alt="$t('text.bradar-club-app-sign-in-screen')" width="1080" height="1080">
                  <ol class="club-setup-steps" role="list">
                    <li>
                      <span class="club-step-label">{{ $t('text.step-1') }}</span>
                      <p>{{ $t('text.download-the-bradar-club-app-from-app-store-or-google-play-on-yo') }}</p>
                    </li>
                    <li>
                      <span class="club-step-label">{{ $t('text.step-2') }}</span>
                      <p>{{ $t('text.after-you-have-registered-to-bradar-club-open-your-app-and-click') }}</p>
                      <aside class="club-setup-note">
                        <strong>{{ $t('text.nb') }}</strong>
                        <p>{{ $t('text.if-you-have-a-digital-card-version-you-will-need-your-digital-co') }}</p>
                      </aside>
                    </li>
                    <li>
                      <span class="club-step-label">{{ $t('text.step-3') }}</span>
                      <p>{{ $t('text.after-you-joined-in-you-can-now-see-your-level-1-what-amount-of-') }}</p>
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </section>
      <section class="club-slide club-accordion-slide">
        <div class="club-accordion usage-accordion">
          <button
            type="button"
            class="club-accordion-trigger"
            aria-controls="club-app-chapter"
            :aria-expanded="isAppChapterOpen"
            @click="isAppChapterOpen = !isAppChapterOpen"
          >
            {{ $t('text.how-does-the-app-and-card-works-properly') }}
          </button>
          <Transition name="club-accordion">
            <div
              v-show="isAppChapterOpen"
              id="club-app-chapter"
              class="club-accordion-panel"
              role="region"
              :aria-label="$t('text.how-the-app-and-card-work')"
            >
              <div class="club-accordion-panel-inner">
                <div class="usage-accordion-content">
                  <div class="tutorial-copy usage-accordion-intro">
                    <p>{{ $t('text.a-physical-card-will-be-needed-for-those-who-find-it-more-conven') }}</p>
                    <p>{{ $t('text.with-a-digital-version-of-the-card-you-can-save-it-in-the-wallet') }}</p>
                  </div>
                  <img class="usage-accordion-phone" :src="clubPhone2" :alt="$t('text.bradar-club-app-main-menu')" width="1080" height="1080">
                  <div class="tutorial-copy usage-accordion-part">
                    <h2><span class="club-step-label">{{ $t('text.part-i') }}</span> {{ $t('text.app-s-main-menu') }}</h2>
                    <p>{{ $t('text.when-you-open-the-app-you-ll-see-three-action-buttons-right-on-t') }}</p>
                    <ol>
                      <li><strong>{{ $t('text.coupons') }}</strong> {{ $t('text.a-button-that-shows-new-offers-or-great-discounts-the-type-of-co') }}</li>
                      <li><strong>{{ $t('text.news') }}</strong> {{ $t('text.displays-the-latest-information-on-upcoming-movie-releases-provi') }}</li>
                      <li><strong>{{ $t('text.visit-our-site') }}</strong> {{ $t('text.a-button-that-sends-into-our-bradar-cinema-website-for-checking-') }}</li>
                    </ol>
                    <p>{{ $t('text.in-the-main-menu-you-can-see-your-card-who-does-the-card-belong-') }}</p>
                  </div>
                  <div class="tutorial-copy usage-accordion-part">
                    <h2><span class="club-step-label">{{ $t('text.part-ii') }}</span> {{ $t('text.levels-and-nomination-system') }}</h2>
                    <p>{{ $t('text.the-whole-level-system-works-really-simple-how-many-tickets-you-') }}</p>
                    <ol>
                      <li>{{ $t('text.level-depends-on-tickets-only') }}</li>
                      <li>{{ $t('text.it-doesn-t-matter-how-much-the-ticket-cost-it-depends-only-on-qu') }}</li>
                      <li>{{ $t('text.each-level-gives-you-more-unique-coupons-free-vouchers-and-gifts') }}</li>
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </section>
    </div>
  </div>
</template>
