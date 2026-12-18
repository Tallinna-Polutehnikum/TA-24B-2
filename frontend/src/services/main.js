import { createApp, h } from 'vue';
import PrimeVue from 'primevue/config';
import 'primeicons/primeicons.css';
import { RouterView } from 'vue-router';
import router from './router';
import i18n from './i18n.js';

createApp({ render: () => h(RouterView) }).use(PrimeVue).use(router).use(i18n).mount('#app');
