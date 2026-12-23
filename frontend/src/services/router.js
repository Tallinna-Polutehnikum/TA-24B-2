import { createRouter, createWebHistory } from 'vue-router'
import App from '../App.vue'
import AboutUs from '../AboutUs.vue'
import Club from '../Club.vue'
import ClubApplication from '../ClubApplication.vue'
import Checkout from '../Checkout.vue'
import Cart from '../Cart.vue'
import Vouchers from '../Vouchers.vue'
import SeatPicker from '../SeatPicker.vue'
import Settings from '../Settings.vue'
import Account from '../Account.vue'
import TicketCheck from '../TicketCheck.vue'
import adminRoutes from '../admin/router'

export default createRouter({
  history: createWebHistory(),
  scrollBehavior(to) {
    return to.hash ? { el: to.hash, behavior: 'smooth' } : { top: 0 }
  },
  routes: [
    ...adminRoutes,
    { path: '/', name: 'home', component: App },
    { path: '/buy-tickets', name: 'buyTickets', component: App, meta: { page: 'buyTickets', view: SeatPicker } },
    { path: '/about_us', name: 'aboutUs', component: App, meta: { page: 'aboutUs', view: AboutUs } },
    { path: '/club', name: 'club', component: App, meta: { page: 'club', view: Club } },
    { path: '/club/register', name: 'clubApplication', component: App, meta: { page: 'clubApplication', view: ClubApplication } },
    { path: '/vouchers', name: 'vouchers', component: App, meta: { page: 'vouchers', view: Vouchers } },
    { path: '/settings', name: 'settings', component: App, meta: { page: 'settings', view: Settings } },
    { path: '/account', name: 'account', component: App, meta: { page: 'account', view: Account } },
    { path: '/ticket/:code', name: 'ticketCheck', component: App, meta: { page: 'ticketCheck', view: TicketCheck } },
    { path: '/checkout', name: 'checkout', component: App, meta: { page: 'checkout', view: Checkout } },
    { path: '/cart', name: 'cart', component: App, meta: { page: 'cart', view: Cart } },
    { path: '/seatpicker', redirect: '/buy-tickets' },
    { path: '/about-us', redirect: '/about_us' },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})
