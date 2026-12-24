import AdminPanel from './AdminPanel.vue';
import AdminLayout from './AdminLayout.vue';
import AdminLogin from './AdminLogin.vue';
import Dashboard from './pages/Dashboard.vue';
import Tickets from './pages/Tickets.vue';
import Promocodes from './pages/Promocodes.vue';
import ClubApplications from './pages/ClubApplications.vue';
import { AdminApiError, getAdminProfile, getAdminToken, setAdminToken } from './services/adminApi';

export default [
  {
    path: '/admin/login',
    component: AdminLogin,
  },
  {
    path: '/admin',
    component: AdminPanel,
    async beforeEnter() {
      if (!getAdminToken()) return '/admin/login';

      try {
        const employee = await getAdminProfile();
        if (employee.role !== 'admin') {
          setAdminToken(null);
          localStorage.removeItem('bradar-admin-user');
          return '/admin/login';
        }
        localStorage.setItem('bradar-admin-user', JSON.stringify(employee));
        return true;
      } catch (error) {
        if (!(error instanceof AdminApiError) || ![401, 403].includes(error.status)) throw error;
        setAdminToken(null);
        localStorage.removeItem('bradar-admin-user');
        return '/admin/login';
      }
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