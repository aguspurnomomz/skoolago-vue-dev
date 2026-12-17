import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'landing',
      component: () => import('@/views/LandingPage.vue'),
    },
    {
      path: '/pilih-portal',
      name: 'pilih-portal',
      component: () => import('@/views/login/LoginView.vue'),
      meta: { requiresGuest: true },
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('@/views/ForgotPasswordPage.vue'),
      meta: {requiresGuest: true },
    },
    {
      path: '/login/guru',
      name: 'login-guru',
      component: () => import('@/views/login/GuruLoginPage.vue'),
      meta: { requiresGuest: true },
    },
    {
      path: '/superadmin/login',
      name: 'login-superadmin',
      component: () => import('@/views/superadmin/login/SuperAdminLoginPage.vue'),
      meta: { requiresGuest: true },
    },
    {
      path: '/superadmin/dashboard',
      name: 'superadmin-dashboard',
      component: () => import('@/views/superadmin/SuperAdminDashboard.vue'),
      meta: { requiresAuth: true, allowedRoles: ['superadmin'] },
    },
    {
      path: '/login/admin-sekolah',
      name: 'login-admin-sekolah',
      component: () => import('@/views/login/AdminSchoolLoginPage.vue'),
      meta: { requiresGuest: true },
    },
    // ===== PUBLIC EXAM ROUTES =====
    {
      path: '/exam',
      name: 'personal-exam',
      component: () => import('@/views/personal-exam/TakePersonalExamPage.vue'),
    },
    {
      path: '/school-exam',                
      name: 'school-exam',                  
      component: () => import('@/views/school-exam/TakeSchoolExamPage.vue'),
    },
    {
      path: '/exam-take',
      name: 'school-exam-take',
      component: () => import('@/views/school-exam/TakeSchoolExamPage.vue'),
    },
    {
      path: '/take-exam',
      name: 'take-exam',
      component: () => import('@/views/school-exam/TakeExamPage.vue'),
    },
    {
      path: '/dashboard',
      component: () => import('@/layouts/DashboardLayout.vue'),
      meta: { requiresAuth: true, allowedRoles: ['school_admin', 'teacher'] },
      children: [
        {
          path: '',
          name: 'dashboard',
          component: () => import('@/views/DashboardView.vue'),
        },
        {
          path: '/school-profile',
          name: 'school-profile',
          component: () => import('@/views/school/SchoolProfilePage.vue'),
          meta: { allowedRoles: ['school_admin'] },
        },
        {
          path: '/school-academic',
          name: 'school-academic',
          component: () => import('@/views/school/SchoolAcademicYear.vue'),
          meta: { allowedRoles: ['school_admin'] },
        },
        {
          path: '/teachers',
          name: 'teachers',
          component: () => import('@/views/teacher/TeacherManagementPage.vue'),
          meta: { allowedRoles: ['school_admin'] },
        },
        {
          path: '/subjects',
          name: 'subjects',
          component: () => import('@/views/subjects/SubjectManagementPage.vue'),
          meta: { allowedRoles: ['school_admin'] },
        },
        {
          path: '/class-management',
          children: [
            {
              path: 'students',
              name: 'ClassManagementStudents',
              component: () => import('@/views/class/StudentManagementPage.vue'),
              meta: { allowedRoles: ['school_admin'] },
            },
            {
              path: 'classes',
              name: 'ClassManagementClasses',
              component: () => import('@/views/class/ClassManagementPage.vue'),
              meta: { allowedRoles: ['school_admin'] },
            },
          ],
        },
        {
          path: '/timetables-management',
          children: [
            {
              path: 'timeslot',
              name: 'TimeSlotManagement',
              component: () => import('@/views/timetables/TimeSlotManagementPage.vue'),
              meta: { allowedRoles: ['school_admin','teacher'] },
            },
            {
              path: 'timetables',
              name: 'TimeTablesManagement',
              component: () => import('@/views/timetables/TimetableManagementPage.vue'),
              meta: { allowedRoles: ['school_admin','teacher'] },
            },
            {
              path: 'timetables/:timetableId',
              name: 'TimeTableEditor',
              component: () => import('@/views/timetables/TimetableEditorPage.vue'),
              meta: { requiresAuth: true, allowedRoles: ['school_admin'] },
            },
          ],
        },
        {
          path: '/exam-list',
          children: [
            {
              path: '',
              name: 'ExamList',
              component: () => import('@/views/exams/ExamListPage.vue'),
              meta: { allowedRoles: ['school_admin','teacher'] },
            },
            {
              path: ':examId',
              name: 'ExamDetail',
              component: () => import('@/views/exams/ExamDetailPage.vue'),
              meta: { allowedRoles: ['school_admin','teacher'] },
            }
          ],
        },
        {
          path: '/exam-image',
          name: 'ExamImage',
          component: () => import('@/views/exams/ExamImagesPage.vue'),
          meta: { allowedRoles: ['school_admin','teacher'] },
        },
        {
          path: '/exam-create',
          name: 'ExamCreate',
          component: () => import('@/views/exams/CreateExamPage.vue'),
          meta: { allowedRoles: ['school_admin','teacher'] },
        },
       // Di dalam children dari /dashboard, SETELAH route 'exam-schedules'
        {
          path: '/exam-schedules',
          children: [
            {
              path: '',
              name: 'ExamSchedules',
              component: () => import('@/views/exams/ExamSchedulePage.vue'),
              meta: { allowedRoles: ['school_admin','teacher'] },
            },
            {
              path: ':scheduleId',
              name: 'ExamScheduleDetail',
              component: () => import('@/views/exams/ExamScheduleDetailPage.vue'),
              meta: { allowedRoles: ['school_admin','teacher'] },
            },
            {
              path: ':scheduleId/monitor',
              name: 'ExamMonitor',
              component: () => import('@/views/exams/ExamMonitorPage.vue'),
              meta: { allowedRoles: ['school_admin','teacher'] },
            },
            {
              path: ':scheduleId/grades',
              name: 'ExamGrades',
              component: () => import('@/views/exams/ExamGradesPage.vue'),
              meta: { allowedRoles: ['school_admin','teacher'] },
            },
            {
              path: ':scheduleId/submissions/:submissionId',
              name: 'ExamSubmissionDetail',
              component: () => import('@/views/exams/ExamSubmissionDetailPage.vue'),
              meta: { allowedRoles: ['school_admin','teacher'] },
            },
            // Sub-routes yang dipanggil dari detail page:
            // {
            //   path: ':scheduleId/edit',
            //   name: 'ExamScheduleEdit',
            //   component: () => import('@/views/exams/ExamScheduleEditPage.vue'), // jika ada
            //   meta: { allowedRoles: ['school_admin','teacher'] },
            // },
            // {
            //   path: ':scheduleId/monitor',
            //   name: 'ExamScheduleMonitor',
            //   component: () => import('@/views/exams/ExamScheduleMonitorPage.vue'), // jika ada
            //   meta: { allowedRoles: ['school_admin','teacher'] },
            // },
            // {
            //   path: ':scheduleId/placement',
            //   name: 'ExamSchedulePlacement',
            //   component: () => import('@/views/exams/ExamSchedulePlacementPage.vue'), // jika ada
            //   meta: { allowedRoles: ['school_admin','teacher'] },
            // },
            // {
            //   path: ':scheduleId/cards',
            //   name: 'ExamScheduleCards',
            //   component: () => import('@/views/exams/ExamScheduleCardsPage.vue'), // jika ada
            //   meta: { allowedRoles: ['school_admin','teacher'] },
            // },
            // {
            //   path: ':scheduleId/grades',
            //   name: 'ExamScheduleGrades',
            //   component: () => import('@/views/exams/ExamScheduleGradesPage.vue'), // jika ada
            //   meta: { allowedRoles: ['school_admin','teacher'] },
            // },
          ],
        },
        {
          path: '/examschedulescreate',
          name: 'ExamSchedulesCreate',
          component: () => import('@/views/exams/CreateExamSchedulePage.vue'),
          meta: { allowedRoles: ['school_admin','teacher'] },
        },
        {
          path: '/exam-rooms',
          name: 'ExamRooms',
          component: () => import('@/views/exams/ExamRoomManagementPage.vue'),
          meta: { allowedRoles: ['school_admin'] },
        },
        {
          path: '/exam-schedules/:scheduleId/placement',
          name: 'ExamSchedulePlacement',
          component: () => import('@/views/exams/ExamRoomPlacementPage.vue'),
          meta: { allowedRoles: ['school_admin'] },
        },
        {
          path: '/exam-schedules/:scheduleId/cards',
          name: 'ExamScheduleCards',
          component: () => import('@/views/exams/ExamCardPage.vue'),
          meta: { allowedRoles: ['school_admin'] },
        },
     
        // Placeholder routes untuk menu sidebar 
        {
          path: 'question-bank',
          name: 'question-bank',
          component: () => import('@/views/PlaceholderView.vue'),
        },
        {
          path: 'exams',
          name: 'exams',
          component: () => import('@/views/PlaceholderView.vue'),
        },
        {
          path: '/ebooks',
          name: 'ebooks',
          component: () => import('@/views/PlaceholderView.vue'),
        },

      ],
    },
    // { path: '/', redirect: '/dashboard' },
  ],
})

const isSuperAdminLoggedIn = () => {
  const token = localStorage.getItem('superadmin_token')
  if (!token) return false
  const exp = Number(localStorage.getItem('superadmin_token_exp') || 0)
  // sesuaikan jika exp kamu disimpan dalam ms / detik
  if (exp && Date.now() > exp) {
    localStorage.removeItem('superadmin_token')
    localStorage.removeItem('superadmin_name')
    localStorage.removeItem('superadmin_token_exp')
    return false
  }
  return true
}

router.beforeEach(async (to) => {
  // ===== Area superadmin: pakai token sendiri =====
  if (to.path.startsWith('/superadmin')) {
    const loggedIn = isSuperAdminLoggedIn()

    if (to.meta.requiresAuth && !loggedIn) {
      return { name: 'login-superadmin' }
    }
    if (to.meta.requiresGuest && loggedIn) {
      return { name: 'superadmin-dashboard' }
    }
    return true
  }

  if (
    to.name === 'personal-exam' ||
    to.name === 'school-exam' ||  
    to.name === 'school-exam-take' ||
    to.name === 'take-exam'
  ) {
    return true
  }

  // ===== Area guru / admin sekolah: pakai auth store =====
  const auth = useAuthStore()
  if (auth.loading) await auth.init()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'pilih-portal' }          // ganti dari 'login'
  }

  if (to.meta.requiresGuest && auth.isAuthenticated) {
    return { name: 'dashboard' }
  }

  if (to.meta.allowedRoles && auth.isAuthenticated) {
    if (!auth.role) await auth.checkRole()
    const allowed = to.meta.allowedRoles
    if (!auth.role || !allowed.includes(auth.role)) {
      await auth.logout()
      return { name: 'pilih-portal' }       
    }
  }
})

export default router