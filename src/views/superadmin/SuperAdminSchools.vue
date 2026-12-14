<script>
import { api } from '../../lib/axiosSuperadmin'
import {
  BuildingOffice2Icon,
  PlusIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  ShieldExclamationIcon,
  NoSymbolIcon,
  ArrowPathIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
} from '@heroicons/vue/24/outline'

export default {
  name: 'SuperAdminSchools',

  components: {
    BuildingOffice2Icon,
    PlusIcon,
    CheckCircleIcon,
    ExclamationCircleIcon,
    ShieldExclamationIcon,
    NoSymbolIcon,
    ArrowPathIcon,
    XMarkIcon,
    ExclamationTriangleIcon,
  },

  data() {
    return {
      schools: [],
      admins: [],
      loading: true,
      errorMsg: '',
      successMsg: '',

      schoolName: '',
      npsn: '',
      address: '',
      jenjang: 'SMP',

      selectedSchoolID: '',
      adminEmail: '',
      adminPassword: '',
      adminFullName: '',
      adminNip: '',

      isStatusModalOpen: false,
      selectedSchool: null,
      statusReason: '',
      statusSubmitting: false,
      statusError: '',
    }
  },

  computed: {
    activeSchools() {
      return this.schools.filter((s) => s.is_active)
    },
  },

  mounted() {
    this.fetchData()
  },

  methods: {
    authHeaders() {
      const token = localStorage.getItem('superadmin_token')
      return { Authorization: `Bearer ${token}` }
    },

    formatDate(dateStr) {
      if (!dateStr) return '-'
      return new Date(dateStr).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    },

    async fetchData() {
      try {
        this.loading = true
        const headers = this.authHeaders()
        const [resSchools, resAdmins] = await Promise.all([
          api.get('/api/superadmin/schools', { headers }),
          api.get('/api/superadmin/school-admins', { headers }),
        ])

        this.schools = resSchools.data?.schools || []
        this.admins = resAdmins.data?.admins || []
        this.errorMsg = ''
      } catch (err) {
        this.errorMsg = 'Gagal memuat data sekolah dan admin.'
        console.error(err)
      } finally {
        this.loading = false
      }
    },

    async handleRegisterSchool() {
      try {
        this.errorMsg = ''
        this.successMsg = ''
        const res = await api.post(
          '/api/superadmin/schools',
          {
            school_name: this.schoolName,
            npsn: this.npsn,
            address: this.address,
            jenjang: this.jenjang,
          },
          { headers: this.authHeaders() }
        )

        this.successMsg = `Sekolah "${res.data?.school_name || this.schoolName}" berhasil didaftarkan!`
        this.schoolName = ''
        this.npsn = ''
        this.address = ''
        this.jenjang = 'SMP'
        await this.fetchData()
      } catch (err) {
        this.errorMsg =
          err?.response?.data?.error || 'Gagal mendaftarkan sekolah.'
      }
    },

    async handleRegisterAdmin() {
      try {
        this.errorMsg = ''
        this.successMsg = ''
        await api.post(
          '/api/superadmin/school-admins',
          {
            school_id: this.selectedSchoolID,
            email: this.adminEmail,
            password: this.adminPassword,
            full_name: this.adminFullName,
            nip: this.adminNip,
          },
          { headers: this.authHeaders() }
        )

        this.successMsg = 'Akun Admin Sekolah berhasil dibuat!'
        this.selectedSchoolID = ''
        this.adminEmail = ''
        this.adminPassword = ''
        this.adminFullName = ''
        this.adminNip = ''
        await this.fetchData()
      } catch (err) {
        this.errorMsg =
          err?.response?.data?.error || 'Gagal membuat akun admin sekolah.'
      }
    },

    handleOpenStatusModal(school) {
      this.selectedSchool = school
      this.statusReason = ''
      this.statusError = ''
      this.isStatusModalOpen = true
      this.$nextTick(() => {
        this.$refs.statusReasonInput?.focus()
      })
    },

    async handleSubmitStatus() {
      if (!this.selectedSchool) return
      if (this.statusReason.trim().length < 5) {
        this.statusError = 'Alasan wajib diisi (minimal 5 karakter)'
        return
      }

      this.statusSubmitting = true
      this.statusError = ''

      try {
        const newStatus = !this.selectedSchool.is_active
        const res = await api.patch(
          `/api/superadmin/schools/${this.selectedSchool.id}/status`,
          {
            is_active: newStatus,
            reason: this.statusReason.trim(),
          },
          { headers: this.authHeaders() }
        )

        let msg = res.data?.message || 'Status sekolah berhasil diubah'
        if (!newStatus && res.data?.auto_closed_sessions > 0) {
          msg += ` (${res.data.auto_closed_sessions} sesi absensi ditutup otomatis)`
        }

        this.successMsg = msg
        this.isStatusModalOpen = false
        this.selectedSchool = null
        await this.fetchData()
        setTimeout(() => {
          this.successMsg = ''
        }, 5000)
      } catch (err) {
        this.statusError =
          err?.response?.data?.error || 'Gagal mengubah status sekolah'
      } finally {
        this.statusSubmitting = false
      }
    },
  },
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div>
      <h1 class="mb-1 text-2xl font-bold tracking-tight text-gray-800">
        Manajemen Sekolah B2B
      </h1>
      <p class="text-sm text-gray-500">
        Daftarkan institusi sekolah dan kelola akun Admin Sekolah.
      </p>
    </div>

    <!-- Alerts -->
    <div
      v-if="errorMsg"
      class="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
    >
      <ExclamationCircleIcon class="h-5 w-5 shrink-0" /> {{ errorMsg }}
    </div>

    <div
      v-if="successMsg"
      class="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
    >
      <CheckCircleIcon class="h-5 w-5 shrink-0" /> {{ successMsg }}
    </div>

    <!-- Forms -->
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <!-- Form Pendaftaran Sekolah -->
      <div class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <h2 class="mb-4 flex items-center gap-2 text-base font-bold text-gray-800">
          <BuildingOffice2Icon class="h-5 w-5 text-green-600" /> Tambah Sekolah Baru
        </h2>
        <form @submit.prevent="handleRegisterSchool" class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-semibold uppercase text-gray-500">
              Jenjang Sekolah
            </label>
            <select
              v-model="jenjang"
              required
              class="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-green-500"
            >
              <option value="SD">SD (Sekolah Dasar)</option>
              <option value="SMP">SMP (Sekolah Menengah Pertama)</option>
              <option value="SMA">SMA (Sekolah Menengah Atas)</option>
              <option value="SMK">Sekolah Menengah Kejuruan (SMK)</option>
            </select>
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold uppercase text-gray-500">
              Nama Sekolah
            </label>
            <input
              v-model="schoolName"
              type="text"
              required
              placeholder="Contoh: SMA"
              class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-green-500"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold uppercase text-gray-500">
              NPSN
            </label>
            <input
              v-model="npsn"
              type="text"
              required
              placeholder="Nomor Pokok Sekolah Nasional"
              class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-green-500"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold uppercase text-gray-500">
              Alamat
            </label>
            <textarea
              v-model="address"
              rows="2"
              placeholder="Alamat lengkap sekolah"
              class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-green-500"
            />
          </div>
          <button
            type="submit"
            class="w-full rounded-xl bg-green-600 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700"
          >
            Daftarkan Sekolah
          </button>
        </form>
      </div>

      <!-- Form Pendaftaran Admin Sekolah -->
      <div class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <h2 class="mb-4 flex items-center gap-2 text-base font-bold text-gray-800">
          <PlusIcon class="h-5 w-5 text-green-600" /> Buat Akun Admin Sekolah
        </h2>
        <form @submit.prevent="handleRegisterAdmin" class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-semibold uppercase text-gray-500">
              Pilih Sekolah
            </label>
            <select
              v-model="selectedSchoolID"
              required
              class="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-green-500"
            >
              <option value="">-- Pilih Institusi Sekolah --</option>
              <option v-for="s in activeSchools" :key="s.id" :value="s.id">
                {{ s.school_name }} (NPSN: {{ s.npsn }})
              </option>
            </select>
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-xs font-semibold uppercase text-gray-500">
                Nama Lengkap Admin
              </label>
              <input
                v-model="adminFullName"
                type="text"
                required
                placeholder="Nama Admin"
                class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-green-500"
              />
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold uppercase text-gray-500">
                NIP / Identitas
              </label>
              <input
                v-model="adminNip"
                type="text"
                placeholder="Opsional"
                class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-green-500"
              />
            </div>
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-xs font-semibold uppercase text-gray-500">
                Email Login
              </label>
              <input
                v-model="adminEmail"
                type="email"
                required
                placeholder="admin@sekolah.sch.id"
                class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-green-500"
              />
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold uppercase text-gray-500">
                Kata Sandi
              </label>
              <input
                v-model="adminPassword"
                type="password"
                required
                minlength="6"
                placeholder="Minimal 6 karakter"
                class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-green-500"
              />
            </div>
          </div>
          <button
            type="submit"
            class="w-full rounded-xl bg-green-600 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700"
          >
            Buat Akun Admin
          </button>
        </form>
      </div>
    </div>

    <!-- Tabel Daftar Sekolah -->
    <div class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
      <h2 class="mb-4 text-base font-bold text-gray-800">
        Daftar Sekolah Terdaftar ({{ schools.length }})
      </h2>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-gray-200/80 bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th class="px-4 py-3">Nama Sekolah</th>
              <th class="px-4 py-3">NPSN</th>
              <th class="px-4 py-3">Alamat</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Tanggal Dibuat</th>
              <th class="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200/70">
            <tr v-if="loading">
              <td colspan="6" class="px-4 py-6 text-center text-gray-500">
                Memuat data sekolah...
              </td>
            </tr>
            <tr v-else-if="schools.length === 0">
              <td colspan="6" class="px-4 py-6 text-center text-gray-500">
                Belum ada sekolah terdaftar.
              </td>
            </tr>
            <tr
              v-for="s in schools"
              :key="s.id"
              class="hover:bg-gray-50/60"
            >
              <td class="px-4 py-3 font-semibold text-gray-800">{{ s.school_name }}</td>
              <td class="px-4 py-3 text-gray-500">{{ s.npsn }}</td>
              <td class="max-w-[250px] truncate px-4 py-3 text-gray-500">
                {{ s.address || '-' }}
              </td>
              <td class="px-4 py-3">
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  :class="
                    s.is_active
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-600'
                  "
                >
                  {{ s.is_active ? 'Aktif' : 'Non-aktif' }}
                </span>
              </td>
              <td class="px-4 py-3 text-xs text-gray-500">
                {{ formatDate(s.created_at) }}
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center justify-end">
                  <button
                    type="button"
                    @click="handleOpenStatusModal(s)"
                    class="rounded-lg p-2 transition-colors"
                    :class="
                      s.is_active
                        ? 'text-amber-500 hover:bg-amber-50'
                        : 'text-emerald-500 hover:bg-emerald-50'
                    "
                    :title="
                      s.is_active
                        ? 'Nonaktifkan Sekolah'
                        : 'Aktifkan Kembali Sekolah'
                    "
                  >
                    <NoSymbolIcon v-if="s.is_active" class="h-4 w-4" />
                    <CheckCircleIcon v-else class="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Tabel Daftar Admin Sekolah -->
    <div class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
      <h2 class="mb-4 flex items-center gap-2 text-base font-bold text-gray-800">
        <ShieldExclamationIcon class="h-5 w-5 text-green-600" />
        Daftar Akun Admin Sekolah ({{ admins.length }})
      </h2>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-gray-200/80 bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th class="px-4 py-3">Nama Admin</th>
              <th class="px-4 py-3">Email Login</th>
              <th class="px-4 py-3">NIP</th>
              <th class="px-4 py-3">Institusi Sekolah</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Dibuat Pada</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200/70">
            <tr v-if="loading">
              <td colspan="6" class="px-4 py-6 text-center text-gray-500">
                Memuat data admin...
              </td>
            </tr>
            <tr v-else-if="admins.length === 0">
              <td colspan="6" class="px-4 py-6 text-center text-gray-500">
                Belum ada akun admin sekolah yang dibuat.
              </td>
            </tr>
            <tr
              v-for="a in admins"
              :key="a.id"
              class="hover:bg-gray-50/60"
            >
              <td class="px-4 py-3 font-semibold text-gray-800">{{ a.full_name }}</td>
              <td class="px-4 py-3 text-gray-500">{{ a.email }}</td>
              <td class="px-4 py-3 text-gray-500">{{ a.nip || '-' }}</td>
              <td class="px-4 py-3 font-medium text-gray-800">
                {{ a.school_name }}
                <span class="text-xs text-gray-500">({{ a.npsn }})</span>
              </td>
              <td class="px-4 py-3">
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  :class="
                    a.is_active
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-600'
                  "
                >
                  {{ a.is_active ? 'Aktif' : 'Non-aktif' }}
                </span>
              </td>
              <td class="px-4 py-3 text-xs text-gray-500">
                {{ formatDate(a.created_at) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Ubah Status Sekolah -->
    <div
      v-if="isStatusModalOpen && selectedSchool"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div class="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xl">
        <div class="flex items-start justify-between gap-3 border-b border-gray-200/80 pb-3">
          <div class="flex items-center gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              :class="
                selectedSchool.is_active
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-emerald-50 text-emerald-600'
              "
            >
              <NoSymbolIcon v-if="selectedSchool.is_active" class="h-5 w-5" />
              <CheckCircleIcon v-else class="h-5 w-5" />
            </div>
            <div>
              <h3 class="text-sm font-bold text-gray-800">
                {{
                  selectedSchool.is_active
                    ? 'Nonaktifkan Sekolah'
                    : 'Aktifkan Kembali Sekolah'
                }}
              </h3>
              <p class="mt-0.5 text-[11px] text-gray-500">
                {{ selectedSchool.school_name }} • NPSN {{ selectedSchool.npsn }}
              </p>
            </div>
          </div>
          <button
            type="button"
            @click="isStatusModalOpen = false"
            class="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <XMarkIcon class="h-5 w-5" />
          </button>
        </div>

        <div
          v-if="statusError"
          class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3"
        >
          <ExclamationCircleIcon class="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
          <span class="text-[11px] font-medium text-red-800">{{ statusError }}</span>
        </div>

        <div
          v-if="selectedSchool.is_active"
          class="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5"
        >
          <div class="flex items-center gap-2">
            <ExclamationTriangleIcon class="h-4 w-4 shrink-0 text-amber-600" />
            <p class="text-[11px] font-bold text-amber-800">
              Perhatian sebelum menonaktifkan:
            </p>
          </div>
          <ul class="ml-1 space-y-1 text-[11px] text-amber-800">
            <li>• Semua admin sekolah tidak bisa login</li>
            <li>• Semua sesi absensi aktif akan ditutup otomatis</li>
            <li>• Siswa tidak bisa melakukan scan absensi</li>
            <li>• Data tetap tersimpan dan bisa diaktifkan kembali</li>
          </ul>
        </div>

        <div
          v-else
          class="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5"
        >
          <div class="flex items-center gap-2">
            <CheckCircleIcon class="h-4 w-4 shrink-0 text-emerald-600" />
            <p class="text-[11px] font-bold text-emerald-800">
              Setelah diaktifkan:
            </p>
          </div>
          <ul class="ml-1 space-y-1 text-[11px] text-emerald-800">
            <li>• Admin sekolah bisa login kembali</li>
            <li>• Siswa bisa melakukan scan absensi</li>
            <li>• Sesi baru bisa dibuat</li>
          </ul>
        </div>

        <form @submit.prevent="handleSubmitStatus" class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-600">
              Alasan {{ selectedSchool.is_active ? 'Nonaktifkan' : 'Aktifkan' }} *
            </label>
            <textarea
              ref="statusReasonInput"
              v-model="statusReason"
              rows="3"
              required
              minlength="5"
              :placeholder="
                selectedSchool.is_active
                  ? 'Contoh: Langganan berakhir 22 Sep 2026'
                  : 'Contoh: Langganan diperpanjang hingga Des 2026'
              "
              class="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-green-500"
            />
            <p class="mt-1 text-[10px] text-gray-500">
              Alasan akan dicatat dalam log audit sistem
            </p>
          </div>

          <div class="flex justify-end gap-3 border-t border-gray-200/80 pt-3">
            <button
              type="button"
              :disabled="statusSubmitting"
              @click="isStatusModalOpen = false"
              class="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="statusSubmitting || statusReason.trim().length < 5"
              class="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              :class="
                selectedSchool.is_active
                  ? 'bg-amber-500 hover:bg-amber-600'
                  : 'bg-emerald-500 hover:bg-emerald-600'
              "
            >
              <ArrowPathIcon
                v-if="statusSubmitting"
                class="h-3.5 w-3.5 animate-spin"
              />
              <NoSymbolIcon
                v-else-if="selectedSchool.is_active"
                class="h-3.5 w-3.5"
              />
              <CheckCircleIcon v-else class="h-3.5 w-3.5" />
              {{
                statusSubmitting
                  ? 'Memproses...'
                  : selectedSchool.is_active
                  ? 'Nonaktifkan Sekolah'
                  : 'Aktifkan Sekolah'
              }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>