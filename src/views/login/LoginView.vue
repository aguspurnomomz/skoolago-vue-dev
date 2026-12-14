<script>
import AOS from 'aos'
import 'aos/dist/aos.css'
import {
  ArrowRightIcon,
  AcademicCapIcon,
  UsersIcon,
  BuildingLibraryIcon,
  BuildingOffice2Icon,
  ArrowLeftIcon,
} from '@heroicons/vue/24/outline'
import logoBrand from '@/assets/skoolago_typograph_brand.png'

export default {
  name: 'LoginView',

  components: {
    ArrowRightIcon,
    AcademicCapIcon,
    UsersIcon,
    BuildingLibraryIcon,
    BuildingOffice2Icon,
    ArrowLeftIcon,
  },

  data() {
    return {
      logoBrand,
      portals: [
        {
          id: 'guru',
          title: 'Portal Guru',
          role: 'Pembelajaran',
          description: 'Kelola kelas, akademik, siswa dan bank soal ujian.',
          icon: 'AcademicCapIcon',
          path: '/login/guru',
          disabled: false,
        },
        {
          id: 'siswa',
          title: 'Portal Siswa',
          role: 'Akademik Siswa',
          description: 'Tugas, materi, absensi, nilai, rapor dan pengumuman.',
          icon: 'UsersIcon',
          path: '#',
          disabled: true,
        },
        {
          id: 'admin',
          title: 'Admin Sekolah',
          role: 'Operasional Sekolah',
          description:
            'Kelola akun, kesiswaan, kelas, mapel, jadwal pelajaran dan soal ujian',
          icon: 'BuildingLibraryIcon',
          path: '/login/admin-sekolah',
          disabled: false,
        },
        {
          id: 'yayasan',
          title: 'Portal Yayasan',
          role: 'Kendali Multi Sekolah',
          description: 'Sekolah, kepegawaian, sarpras dan persetujuan.',
          icon: 'BuildingOffice2Icon',
          path: '#',
          disabled: true,
        },
      ],
    }
  },

  mounted() {
    AOS.init({ duration: 800, once: false, offset: 50 })
  },

  methods: {
    goBack() {
      this.$router.push('/')
    },

    goToPortal(portal) {
      if (portal.disabled) return
      this.$router.push(portal.path)
    },
  },
}
</script>

<template>
  <div class="portal-page">
    <!-- Tombol Back -->
    <div class="back-wrapper">
      <button class="back-btn" @click="goBack">
        <ArrowLeftIcon class="icon-sm" />
        Kembali
      </button>
    </div>

    <!-- Header -->
    <div class="header" data-aos="fade-up">
      <img :src="logoBrand" alt="SkoolaGo" class="brand-logo"  />
      <h1 class="title" >
        Selamat Datang di <span class="text-emerald">Portal Pendidikan</span>
      </h1>
      <p class="subtitle">
        Pilih portal guru, siswa, admin sekolah, atau yayasan untuk
        melanjutkan.
      </p>
    </div>

    <!-- Main Card -->
    <div class="main-wrapper" data-aos="fade-right">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Pilih portal Anda</h2>
            <p class="card-subtitle">
              Setiap portal memiliki menu yang berbeda sesuai kebutuhan
              pengguna.
            </p>
          </div>
        </div>

        <div class="grid" data-aos="fade-left">
          <div
            v-for="(portal, index) in portals"
            :key="portal.id"
            :class="[
              'portal-item',
              portal.disabled ? 'portal-item--disabled' : 'portal-item--active',
            ]"
          >
            <!-- Nomor -->
            <span
              :class="[
                'portal-number',
                portal.disabled ? 'portal-number--disabled' : 'portal-number--active',
              ]"
            >
              0{{ index + 1 }}
            </span>

            <!-- Icon -->
            <div
              :class="[
                'portal-icon',
                portal.disabled ? 'portal-icon--disabled' : 'portal-icon--active',
              ]"
            >
              <component :is="portal.icon" class="icon-md" />
            </div>

            <p
              :class="[
                'portal-role',
                portal.disabled ? 'portal-role--disabled' : 'portal-role--active',
              ]"
            >
              {{ portal.role }}
            </p>
            <h3 class="portal-title">{{ portal.title }}</h3>
            <p class="portal-desc">{{ portal.description }}</p>

            <!-- Action -->
            <template v-if="portal.disabled">
              <div class="portal-action-disabled">Segera Hadir</div>
            </template>
            <template v-else>
              <button class="portal-action" @click="goToPortal(portal)">
                <span>Masuk Portal</span>
                <span class="arrow-circle">
                  <ArrowRightIcon class="icon-sm" />
                </span>
              </button>
            </template>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <p class="footer-text">
        Copyright © 2025 - 2026 SkoolaGo. All Rights Reserved.
      </p>
    </div>
  </div>
</template>

<style scoped>
.portal-page {
  min-height: 100vh;
  position: relative;
  background: linear-gradient(to bottom, #e6f7ec 0%, #ffffff 100%);
  font-family: system-ui, sans-serif;
}
.back-wrapper {
  position: relative;
  z-index: 10;
  max-width: 80rem;
  margin: 0 auto;
  padding: 1.5rem 1rem 0;
}
.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #6b7280;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0;
  transition: color 0.2s;
}
.back-btn:hover { color: #059669; }
.header {
  position: relative;
  z-index: 10;
  max-width: 48rem;
  margin: 0 auto;
  padding: 3rem 1rem 2.5rem;
  text-align: center;
}
.brand-logo {
  height: 3rem;
  width: auto;
  object-fit: contain;
  margin: 0 auto 1.5rem;
  display: block;
}
.title {
  font-size: 1.875rem;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: #111827;
  margin: 0;
}
@media (min-width: 640px) {
  .title { font-size: 2.25rem; }
}
.text-emerald { color: #059669; }
.subtitle {
  margin-top: 1rem;
  font-size: 0.875rem;
  line-height: 1.6;
  color: #6b7280;
}
@media (min-width: 640px) {
  .subtitle { font-size: 1rem; }
}
.main-wrapper {
  position: relative;
  z-index: 10;
  max-width: 72rem;
  margin: 0 auto;
  padding: 0 1rem 5rem;
}
.card {
  border-radius: 1.5rem;
  border: 1px solid #e5e7eb;
  background: #ffffff;
  padding: 1.5rem;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
}
@media (min-width: 640px) {
  .card { padding: 2.5rem; }
}
.card-header {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2rem;
}
@media (min-width: 640px) {
  .card-header { flex-direction: row; align-items: center; }
}
.card-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #111827;
  margin: 0;
}
.card-subtitle {
  margin-top: 0.25rem;
  font-size: 0.875rem;
  color: #6b7280;
}
.grid {
  display: grid;
  gap: 1.25rem;
}
@media (min-width: 768px) {
  .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 1024px) {
  .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
.portal-item {
  position: relative;
  display: flex;
  flex-direction: column;
  border-radius: 1rem;
  border: 1px solid;
  padding: 1.5rem;
  transition: all 0.2s ease;
}
.portal-item--disabled {
  border-color: #f3f4f6;
  background: rgba(249, 250, 251, 0.5);
  opacity: 0.6;
  cursor: not-allowed;
}
.portal-item--active {
  border-color: #e5e7eb;
  background: #ffffff;
}
.portal-item--active:hover {
  border-color: #34d399;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  transform: translateY(-4px);
}
.portal-number {
  position: absolute;
  top: 1.25rem;
  right: 1.25rem;
  font-size: 0.875rem;
  font-weight: 700;
}
.portal-number--disabled { color: #d1d5db; }
.portal-number--active { color: rgba(5, 150, 105, 0.3); }
.portal-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 3.5rem;
  width: 3.5rem;
  border-radius: 1rem;
  margin-bottom: 1.5rem;
}
.portal-icon--disabled { background: #e5e7eb; color: #9ca3af; }
.portal-icon--active { background: #ecfdf5; color: #059669; }
.icon-sm { width: 1rem; height: 1rem; flex-shrink: 0; }
.icon-md { width: 1.75rem; height: 1.75rem; flex-shrink: 0; }
.portal-role {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  margin-bottom: 0.25rem;
}
.portal-role--disabled { color: #9ca3af; }
.portal-role--active { color: #059669; }
.portal-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: #111827;
  margin: 0;
}
.portal-desc {
  margin-top: 0.5rem;
  font-size: 0.75rem;
  line-height: 1.6;
  color: #6b7280;
  flex: 1;
}
.portal-action-disabled {
  margin-top: 1.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #9ca3af;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.portal-action {
  margin-top: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.875rem;
  font-weight: 600;
  color: #047857;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0;
  width: 100%;
}
.portal-action:hover { color: #065f46; }
.arrow-circle {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 2rem;
  width: 2rem;
  border-radius: 9999px;
  background: #059669;
  color: #ffffff;
  transition: transform 0.2s;
}
.portal-action:hover .arrow-circle { transform: translateX(4px); }
.footer-text {
  margin-top: 2rem;
  text-align: center;
  font-size: 0.75rem;
  color: #6b7280;
}
</style>