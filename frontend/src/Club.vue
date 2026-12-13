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
      <h1 class="club-name">Join Bradar Club today!</h1>
      <p class="commentclub">Welcome! Want to become a Bradar Club member? Save on movie tickets, unlock early bookings, and enjoy more perks with Bradar Club.</p>
    </header>
    <div class="offers-slider">
      <section class="club-slide">
        <div class="card-container">
          <div class="card-3d" role="img" aria-label="Bradar Club card">
            <div class="card-fill card-fill-top"></div>
            <div class="card-fill card-fill-bottom"></div>
            <div class="card-fill card-fill-left"></div>
            <div class="card-fill card-fill-right"></div>
            <div class="card-face card-front"></div>
            <div class="card-face card-back"></div>
            <div class="card-edge card-edge-top"></div>
            <div class="card-edge card-edge-bottom"></div>
            <div class="card-edge card-edge-left"></div>
            <div class="card-edge card-edge-right"></div>
          </div>
        </div>
      </section>
      <section class="club-slide club-benefits-slide" aria-labelledby="club-benefits-title">
        <div class="offers-content">
          <h2 class="offers" id="club-benefits-title">Benefits of the Bradar Club card</h2>
          <ul class="offers-list" role="list">
            <li>Movie discounts of up to 70%!</li>
            <li>Premium access to NeonLights AI</li>
            <li>Spend over 10€ and get a free drink at any of our cinemas!</li>
            <li>Family members get 60% off their tickets!</li>
            <li>Early bookings to the next new movies!</li>
          </ul>
          <RouterLink to="/club/register" class="continue-button club-cta">Join the club and Register!</RouterLink>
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
            How the Bradar Club Card works:
          </button>
          <Transition name="club-accordion">
            <div
              v-show="isCardChapterOpen"
              id="club-card-chapter"
              class="club-accordion-panel"
              role="region"
              aria-label="How the Bradar Club Card works"
            >
              <div class="club-accordion-panel-inner">
                <div class="tutorial-content">
                  <div class="tutorial-copy">
                    <p>The card registration is free. There are 5 Bradar levels, each with a bigger discount and better perks.</p>
                    <p>Move up the levels to unlock early bookings, free drinks, family discounts, and NeonLights AI Premium.</p>
                    <p>To reach the next level, visit our cinemas and watch movies often!</p>
                  </div>
                  <section class="levels-panel" aria-labelledby="levels-title">
                    <h2 id="levels-title">Bradar Club levels</h2>
                    <ol class="levels-list">
                      <li class="level-item level-one">
                        <div class="level-heading"><span>Level 1</span><strong>20% off discounts</strong></div>
                        <div class="level-track"><span style="width: 20%"></span></div>
                        <p>Discount on movie tickets and small drinks</p>
                      </li>
                      <li class="level-item level-two">
                        <div class="level-heading"><span>Level 2</span><strong>40% off discounts</strong></div>
                        <div class="level-track"><span style="width: 40%"></span></div>
                        <p>Early bookings for new movies, better discounts</p>
                      </li>
                      <li class="level-item level-three">
                        <div class="level-heading"><span>Level 3</span><strong>50% off discounts</strong></div>
                        <div class="level-track"><span style="width: 50%"></span></div>
                        <p>Free drink with purchases over 14€, plus 60% off tickets for family members</p>
                      </li>
                      <li class="level-item level-four">
                        <div class="level-heading"><span>Level 4</span><strong>60% off discounts</strong></div>
                        <div class="level-track"><span style="width: 60%"></span></div>
                        <p>Almost all features combined with much better discount</p>
                      </li>
                      <li class="level-item level-five">
                        <div class="level-heading"><span>Level 5</span><strong>70% off discounts</strong></div>
                        <div class="level-track"><span style="width: 70%"></span></div>
                        <p>Premium access to NeonLights AI, all features are available!</p>
                      </li>
                    </ol>
                    <p class="levels-note">Each level keeps the perks from the previous levels.</p>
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
            What do you need for Bradar Club:
          </button>
          <Transition name="club-accordion">
            <div
              v-show="isRequirementsChapterOpen"
              id="club-requirements-chapter"
              class="club-accordion-panel"
              role="region"
              aria-label="What do you need for Bradar Club"
            >
              <div class="club-accordion-panel-inner">
                <div class="usage-accordion-content">
                  <img class="usage-accordion-phone" :src="clubPhone1" alt="Bradar Club app sign-in screen" width="1080" height="1080">
                  <ol class="club-setup-steps" role="list">
                    <li>
                      <span class="club-step-label">Step 1</span>
                      <p>Download The Bradar Club App from App Store or Google Play on your device.</p>
                    </li>
                    <li>
                      <span class="club-step-label">Step 2</span>
                      <p>After you have registered to Bradar Club, open your app and click login by code behind the card.</p>
                      <aside class="club-setup-note">
                        <strong>NB!</strong>
                        <p>If you have a digital card version, you will need your digital code from email that has been sent after the registration.</p>
                      </aside>
                    </li>
                    <li>
                      <span class="club-step-label">Step 3</span>
                      <p>After you joined in, you can now see your Level 1, what amount of tickets do you need to earn for the next level and coupons</p>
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
            How does the app and card works properly?
          </button>
          <Transition name="club-accordion">
            <div
              v-show="isAppChapterOpen"
              id="club-app-chapter"
              class="club-accordion-panel"
              role="region"
              aria-label="How the app and card work"
            >
              <div class="club-accordion-panel-inner">
                <div class="usage-accordion-content">
                  <div class="tutorial-copy usage-accordion-intro">
                    <p>A physical card will be needed for those who find it more convenient to use coupons and redeem them at terminals. It will work exactly the same way as when you use cards to make purchases in a store.</p>
                    <p>With a digital version of the card, you can save it in the Wallet app, and if you don't need to do that, you can simply show your code from the app, and your card will be activated at movie theaters.</p>
                  </div>
                  <img class="usage-accordion-phone" :src="clubPhone2" alt="Bradar Club app main menu" width="1080" height="1080">
                  <div class="tutorial-copy usage-accordion-part">
                    <h2><span class="club-step-label">Part I</span> App's Main Menu</h2>
                    <p>When you open the app, you'll see three action buttons right on the menu:</p>
                    <ol>
                      <li><strong>Coupons</strong> — A button that shows new offers or great discounts (the type of coupon and what new offers are available also depend on your level).</li>
                      <li><strong>News</strong> — Displays the latest information on upcoming movie releases, provides details about future events and discounts, and serves as a brochure for upcoming news.</li>
                      <li><strong>Visit our site!</strong> — A button that sends into our Bradar Cinema website for checking, ordering and booking movies.</li>
                    </ol>
                    <p>In the main menu, you can see your card, who does the card belong and you card code that you will use for further orders and purchases.</p>
                  </div>
                  <div class="tutorial-copy usage-accordion-part">
                    <h2><span class="club-step-label">Part II</span> Levels and Nomination system</h2>
                    <p>The whole level system works really simple - how many tickets you have purchased, the level increases. Simply put:</p>
                    <ol>
                      <li>Level depends on tickets only.</li>
                      <li>It doesn't matter how much the ticket cost. It depends only on quantity of tickets. From 15 to 100 tickets or more during the month.</li>
                      <li>Each level gives you more unique coupons, free vouchers and gifts. The final level (Level 5) offers you a free 60-days trial NeonLights AI access for every 6 month if you bought more than 20 movies during this time.</li>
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
