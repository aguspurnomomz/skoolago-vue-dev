<script>
import { useRoute } from 'vue-router'
import {
  HomeIcon,
  BuildingOffice2Icon,
  CalendarDaysIcon,
  UsersIcon,
  BuildingLibraryIcon,
  BookOpenIcon,
  ClockIcon,
  DocumentTextIcon,
  ClipboardDocumentListIcon,
  BookmarkIcon,
  BeakerIcon,
  TrophyIcon
} from '@heroicons/vue/24/outline'

export default {
  name: 'Sidebar',

  components: {
    HomeIcon,
    BuildingOffice2Icon,
    CalendarDaysIcon,
    UsersIcon,
    BuildingLibraryIcon,
    BookOpenIcon,
    ClockIcon,
    DocumentTextIcon,
    ClipboardDocumentListIcon,
    BookmarkIcon,
    BeakerIcon,
    TrophyIcon
  },

  props: {
    role: {
      type: String,
      default: null,
    },
    isOpen: {
      type: Boolean,
      required: true,
    },
  },

  emits: ['close'],

  setup() {
    const route = useRoute()
    return { route }
  },

  data() {
    return {
      // State untuk melacak menu mana yang sedang terbuka (submenu)
      expandedMenus: [],

      // Menu untuk Admin Sekolah
      adminMenus: [
        {
          name: 'Dashboard',
          path: '/dashboard',
          icon: 'HomeIcon',
        },
        {
          name: 'Data Sekolah',
          path: '/school-profile',
          icon: 'BuildingOffice2Icon',
        },
        {
          name: 'Tahun Akademik',
          path: '/school-academic',
          icon: 'CalendarDaysIcon',
        },
        {
          name: 'Bahan Ajar',
          path: '/ebooks',
          icon: 'BookOpenIcon',
        },
        {
          name: 'Manajemen Guru',
          path: '/teachers',
          icon: 'UsersIcon',
        },
        {
          name: 'Mata Pelajaran',
          path: '/subjects',
          icon: 'BeakerIcon',
        },
        {
          name: 'Manajemen Kelas',
          icon: 'BuildingLibraryIcon',
          children: [
            { name: 'Kelola Siswa', path: '/class-management/students' },
            { name: 'Kelola Kelas', path: '/class-management/classes' },
          ],
        },
        {
          name: 'Jadwal Pelajaran',
          icon: 'ClockIcon',
          children: [
            { name: 'Pengaturan Jam', path: '/timetables-management/timeslot' },
            { name: 'Buat Jadwal', path: '/timetables-management/timetables' },
          ],
        },
        {
          name: 'Kelola Ujian',
          icon: 'TrophyIcon',
          children: [
            // PERBAIKAN: Rute disesuaikan dengan router/index.js
            { name: 'Soal Ujian', path: '/exam-list' }, 
            { name: 'Jadwal Ujian', path: '/exam-schedules' }, 
            { name: 'Gambar Ujian', path: '/exam-image' }, 
            
          ],
        },
      ],

      // Menu untuk Guru
      teacherMenus: [
        {
          name: 'Dashboard',
          path: '/dashboard',
          icon: 'HomeIcon',
        },
        
        {
          name: 'Kelola Ujian',
          icon: 'TrophyIcon',
          children: [
            // PERBAIKAN: Rute disesuaikan dengan router/index.js
            { name: 'Soal Ujian', path: '/exam-list' }, 
            { name: 'Jadwal Ujian', path: '/exam-schedules' }, 
            { name: 'Gambar Ujian', path: '/exam-image' }, 
            
          ],
        },
        // {
        //   name: 'Bank Soal',
        //   path: '/dashboard/question-bank',
        //   icon: 'DocumentTextIcon',
        // },
        // {
        //   name: 'Ujian',
        //   path: '/dashboard/exams',
        //   icon: 'ClipboardDocumentListIcon',
        // },
        {
          name: 'E-Books',
          path: '/ebooks',
          icon: 'BookmarkIcon',
        },
      ],
    }
  },

  computed: {
    menus() {
      return this.role === 'school_admin' ? this.adminMenus : this.teacherMenus
    },
  },

  watch: {
    '$route.path'() {
      this.syncExpandedWithRoute()
    },
  },

  mounted() {
    this.syncExpandedWithRoute()
  },

  methods: {
    toggleMenu(name) {
      const index = this.expandedMenus.indexOf(name)
      if (index > -1) {
        this.expandedMenus.splice(index, 1)
      } else {
        this.expandedMenus.push(name)
      }
    },

    isExpanded(name) {
      return this.expandedMenus.includes(name)
    },

    isActive(path) {
      return path ? this.$route.path === path : false
    },

    // Cek apakah salah satu child dari menu ini sedang aktif
    hasActiveChild(children) {
      return children?.some((child) => this.$route.path.startsWith(child.path)) ?? false
    },

    // Otomatis buka submenu jika route aktif berada di dalamnya
    syncExpandedWithRoute() {
      this.menus.forEach((menu) => {
        if (menu.children && this.hasActiveChild(menu.children) && !this.isExpanded(menu.name)) {
          this.expandedMenus.push(menu.name)
        }
      })
    },
  },
}
</script>

<template>
  <!-- Overlay untuk mobile -->
  <div
    v-if="isOpen"
    class="fixed inset-0 z-20 bg-black/50 lg:hidden"
    @click="$emit('close')"
  ></div>

  <!-- Sidebar -->
  <aside
    class="fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out flex flex-col"
    :class="{ '-translate-x-full': !isOpen, 'translate-x-0': isOpen, 'lg:translate-x-0': true }"
  >
    <!-- Logo -->
    <div class="flex items-center gap-3 px-6 h-16 border-b border-gray-200 shrink-0">
        <div class="w-22 h-22 flex items-center justify-center">
          <!-- Pastikan path asset ini benar -->
          <img src="../assets/logo-new-version.png" alt="SkoolaGo" class="w-full h-full object-contain" />
        </div>
    </div>
    
    <!-- Navigation -->
    <nav class="flex-1 overflow-y-auto py-4 px-3 space-y-1">
      <template v-for="menu in menus" :key="menu.name">
        
        <!-- Menu dengan submenu -->
        <div v-if="menu.children">
          <button
            type="button"
            class="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
            :class="[
              hasActiveChild(menu.children)
                ? 'bg-green-50 text-green-700'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            ]"
            @click="toggleMenu(menu.name)"
          >
            <span class="flex items-center gap-3">
              <!-- Komponen dinamis menggunakan nama string yang sudah didaftarkan -->
              <component
                :is="menu.icon"
                class="w-5 h-5"
                :class="hasActiveChild(menu.children) ? 'text-green-600' : 'text-gray-400'"
              />
              {{ menu.name }}
            </span>
            <!-- Chevron -->
            <svg
              class="w-4 h-4 transition-transform duration-200"
              :class="{ 'rotate-90': isExpanded(menu.name) }"
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <!-- Submenu -->
          <div
            v-show="isExpanded(menu.name)"
            class="mt-1 ml-4 space-y-1 border-l border-gray-200 pl-3"
          >
            <router-link
              v-for="child in menu.children"
              :key="child.path"
              :to="child.path"
              class="block px-3 py-2 rounded-lg text-sm transition-colors"
              :class="[
                isActive(child.path)
                  ? 'bg-green-50 text-green-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              ]"
              @click="$emit('close')"
            >
              {{ child.name }}
            </router-link>
          </div>
        </div>

        <!-- Menu tanpa submenu -->
        <router-link
          v-else
          :to="menu.path"
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
          :class="[
            isActive(menu.path)
              ? 'bg-green-50 text-green-700'
              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
          ]"
          @click="$emit('close')"
        >
          <component
            :is="menu.icon"
            class="w-5 h-5"
            :class="isActive(menu.path) ? 'text-green-600' : 'text-gray-400'"
          />
          {{ menu.name }}
        </router-link>
      </template>
    </nav>

    <!-- Footer Sidebar -->
    <div class="p-4 border-t border-gray-200">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold">
          {{ role === 'school_admin' ? 'A' : 'G' }}
        </div>
        <div class="overflow-hidden">
          <p class="text-sm font-medium text-gray-800 truncate">
            {{ role === 'school_admin' ? 'Admin Sekolah' : 'Guru' }}
          </p>
          <p class="text-xs text-gray-500 truncate">Versi 1.0</p>
        </div>
      </div>
    </div>
  </aside>
</template>