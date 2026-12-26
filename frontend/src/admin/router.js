import AdminPanel from './AdminPanel.vue';
import AdminLayout from './AdminLayout.vue';
import AdminLogin from './AdminLogin.vue';
import Dashboard from './pages/Dashboard.vue';
import Tickets from './pages/Tickets.vue';
import Vouchers from './pages/Vouchers.vue';
import Promocodes from './pages/Promocodes.vue';
import ClubApplications from './pages/ClubApplications.vue';
import Employees from './pages/Employees.vue';
import {
  AdminApiError,
  getAdminProfile,
  getAdminToken,
  hasAdminPrivileges,
  setAdminToken,
} from './services/adminApi';

function requireAdmin() {
  if (!hasAdminPrivileges()) return '/admin/tickets';
  return true;
}

export default [
  {
    path: '/admin/login',
    component: AdminLogin,
  },
  {
    path: '/admin/register',
    component: AdminLogin,
  },
  {
    path: '/admin',
    component: AdminPanel,
    async beforeEnter() {
      if (!getAdminToken()) return '/admin/login';

      try {
        const employee = await getAdminProfile();
        if (employee.role !== 'manager' && employee.role !== 'admin' && employee.role !== 'staff') {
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
          { path: 'vouchers', component: Vouchers },
          { path: 'club-applications', component: ClubApplications },
          { path: 'promocodes', component: Promocodes },
          { path: 'employees', component: Employees, beforeEnter: requireAdmin },
        ],
      },
    ],
  },
];