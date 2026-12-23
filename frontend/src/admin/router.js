import AdminPanel from './AdminPanel.vue';
import AdminLayout from './AdminLayout.vue';
import AdminLogin from './AdminLogin.vue';
import Dashboard from './pages/Dashboard.vue';
import Tickets from './pages/Tickets.vue';
import Promocodes from './pages/Promocodes.vue';
import ClubApplications from './pages/ClubApplications.vue';

export default [
  {
    path: '/admin/login',
    component: AdminLogin,
  },
  {
    path: '/admin',
    component: AdminPanel,
    beforeEnter() {
      if (!localStorage.getItem('bradar-admin-token')) return '/admin/login';
    },
    children: [
      {
        path: '',
        component: AdminLayout,
        children: [
          { path: '', component: Dashboard },
          { path: 'tickets', component: Tickets },
          { path: 'promocodes', component: Promocodes },
          { path: 'club-applications', component: ClubApplications },
        ],
      },
    ],
  },
];