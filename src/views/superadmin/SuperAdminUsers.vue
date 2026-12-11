<script>
import axios from 'axios'
import { ArrowPathIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/vue/24/outline'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'
const ITEMS_PER_PAGE = 10

const TYPE_STYLES = {
  b2c: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  b2b: 'bg-blue-50 text-blue-700 border-blue-200',
  hybrid: 'bg-purple-50 text-purple-700 border-purple-200',
}

const TYPE_LABELS = {
  b2c: 'B2C',
  b2b: 'B2B',
  hybrid: 'HYBRID',
}

const FILTER_TABS = [
  { key: 'all', label: 'Semua' },
  { key: 'b2c', label: 'B2C' },
  { key: 'b2b', label: 'B2B' },
  { key: 'hybrid', label: 'Hybrid' },
]

export default {
  name: 'SuperAdminUsers',

  components: {
    ArrowPathIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
  },

  props: {
    users: {
      type: Array,
      default: () => [],
    },
    loading: {
      type: Boolean,
      default: false,
    },
  },

  emits: ['refresh'],

  data() {
    return {
      search: '',
      filterType: 'all',
      currentPage: 1,
      errorMsg: '',
      FILTER_TABS,
    }
  },

  computed: {
    filteredUsers() {
      const lowerSearch = this.search.trim().toLowerCase()
      return this.users
        .filter((u) => this.filterType === 'all' || u.teacher_type === this.filterType)
        .filter((u) =>
          [u.nama_guru, u.nip_guru, u.nama_sekolah, u.mata_pelajaran]
            .join(' ')
            .toLowerCase()
            .includes(lowerSearch)
        )
    },
    totalPages() {
      return Math.max(1, Math.ceil(this.filteredUsers.length / ITEMS_PER_PAGE))
    },
    startIndex() {
      return (this.currentPage - 1) * ITEMS_PER_PAGE
    },
    currentUsers() {
      return this.filteredUsers.slice(this.startIndex, this.startIndex + ITEMS_PER_PAGE)
    },
    rangeEnd() {
      return Math.min(this.startIndex + ITEMS_PER_PAGE, this.filteredUsers.length)
    },
    counts() {
      return this.users.reduce(
        (acc, u) => {
          acc.all += 1
          if (u.teacher_type === 'b2c') acc.b2c += 1
          if (u.teacher_type === 'b2b') acc.b2b += 1
          if (u.teacher_type === 'hybrid') acc.hybrid += 1
          return acc
        },
        { all: 0, b2c: 0, b2b: 0, hybrid: 0 }
      )
    },
  },

  watch: {
    totalPages(newTotal) {
      if (this.currentPage > newTotal) {
        this.currentPage = newTotal
      }
    },
  },

  methods: {
    getTypeBadgeClass(type) {
      return TYPE_STYLES[type] || TYPE_STYLES.b2c
    },

    getTypeBadgeLabel(type) {
      return TYPE_LABELS[type] || 'B2C'
    },

    formatMemberships(user) {
      if (!Array.isArray(user?.memberships) || user.memberships.length === 0) {
        return ''
      }
      return user.memberships
        .map((m) => m.school_name)
        .filter(Boolean)
        .join(', ')
    },

    formatLastLogin(lastLogin) {
      if (!lastLogin) return 'Belum pernah'
      return new Date(lastLogin).toLocaleString('id-ID')
    },

    handleSearchChange() {
      this.currentPage = 1
    },

    handleFilterChange(type) {
      this.filterType = type
      this.currentPage = 1
    },

    handlePrevPage() {
      this.currentPage = Math.max(this.currentPage - 1, 1)
    },

    handleNextPage() {
      this.currentPage = Math.min(this.currentPage + 1, this.totalPages)
    },

    async handleToggleStatus(userId, currentStatus) {
      const actionText = currentStatus ? 'memblokir' : 'mengaktifkan kembali'
      if (!window.confirm(`Apakah Anda yakin ingin ${actionText} pengguna ini?`)) return

      this.errorMsg = ''
      try {
        const token = localStorage.getItem('superadmin_token')
        await axios.patch(
          `${API_URL}/api/superadmin/users/${userId}/status`,
          { is_active: !currentStatus },
          { headers: { Authorization: `Bearer ${token}` } }
        )
        this.$emit('refresh')
      } catch (err) {
        this.errorMsg =
          err?.response?.data?.error?.message || 'Gagal mengubah status pengguna.'
        setTimeout(() => {
          this.errorMsg = ''
        }, 4000)
        console.error(err)
      }
    },
  },
}
</script>

<template>
  <div class="space-y-6">
    <!-- HEADER -->
    <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h1 class="mb-1 text-2xl font-bold tracking-tight text-gray-800 sm:text-[28px]">
          User Guru
        </h1>
        <p class="text-sm text-gray-500">
          {{ loading ? 'Memuat...' : `${users.length} guru terdaftar di sistem.` }}
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <input
          v-model="search"
          type="search"
          placeholder="Cari nama, NIP, atau sekolah..."
          class="h-10 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500 sm:w-64"
          @input="handleSearchChange"
        />
        <button
          type="button"
          @click="$emit('refresh')"
          class="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
        >
          <ArrowPathIcon class="h-3.5 w-3.5" /> Muat Ulang
        </button>
      </div>
    </div>

    <!-- Error UI -->
    <div
      v-if="errorMsg"
      class="flex items-center gap-2 rounded-xl border border-red-200/80 bg-red-50 p-3 text-red-900"
    >
      <span class="text-xs font-semibold">{{ errorMsg }}</span>
    </div>

    <!-- TAB FILTER -->
    <div class="flex gap-2 border-b border-gray-200/80">
      <button
        v-for="tab in FILTER_TABS"
        :key="tab.key"
        type="button"
        @click="handleFilterChange(tab.key)"
        class="border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors"
        :class="
          filterType === tab.key
            ? 'border-green-600 text-green-700'
            : 'border-transparent text-gray-500 hover:text-gray-800'
        "
      >
        {{ tab.label }} ({{ counts[tab.key] }})
      </button>
    </div>

    <!-- TABEL -->
    <div class="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-gray-200/80 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
            <tr>
              <th class="px-6 py-4">Nama Guru & NIP</th>
              <th class="px-6 py-4">Sekolah & Mata Pelajaran</th>
              <th class="px-6 py-4 text-center">Type</th>
              <th class="px-6 py-4 text-center">Token</th>
              <th class="px-6 py-4 text-center">Status Akun</th>
              <th class="px-6 py-4">Login Terakhir</th>
              <th class="px-6 py-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200/70">
            <tr v-if="loading">
              <td colspan="7" class="px-6 py-12 text-center text-gray-500">
                Memuat data pengguna...
              </td>
            </tr>
            <tr v-else-if="currentUsers.length === 0">
              <td colspan="7" class="px-6 py-12 text-center text-gray-500">
                {{
                  search || filterType !== 'all'
                    ? 'Tidak ada guru yang cocok dengan filter.'
                    : 'Belum ada pengguna terdaftar.'
                }}
              </td>
            </tr>
            <tr
              v-for="user in currentUsers"
              :key="user.id"
              class="transition-colors hover:bg-gray-50/60"
            >
              <td class="px-6 py-4">
                <div class="font-semibold text-gray-800">
                  {{ user.nama_guru || 'Tanpa Nama' }}
                </div>
                <div class="text-xs text-gray-500">
                  NIP: {{ user.nip_guru || '-' }}
                </div>
              </td>

              <td class="px-6 py-4">
                <div class="text-gray-800">{{ user.nama_sekolah || '-' }}</div>
                <div class="text-xs text-gray-500">
                  {{ user.mata_pelajaran || '-' }}
                </div>
              </td>

              <td class="px-6 py-4 text-center">
                <span
                  class="inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                  :class="getTypeBadgeClass(user.teacher_type)"
                >
                  {{ getTypeBadgeLabel(user.teacher_type) }}
                </span>
                <div
                  v-if="formatMemberships(user)"
                  class="mt-1 text-[10px] leading-tight text-gray-500"
                >
                  {{ formatMemberships(user) }}
                </div>
              </td>

              <td class="px-6 py-4 text-center">
                <span class="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                  {{ user.token_balance }}
                </span>
              </td>

              <td class="px-6 py-4 text-center">
                <span
                  v-if="user.is_active"
                  class="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
                >
                  Aktif
                </span>
                <span
                  v-else
                  class="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700"
                >
                  Diblokir
                </span>
              </td>

              <td class="px-6 py-4 text-xs text-gray-500">
                {{ formatLastLogin(user.last_login) }}
              </td>

              <td class="px-6 py-4 text-right">
                <button
                  type="button"
                  @click="handleToggleStatus(user.id, user.is_active)"
                  class="h-8 rounded-xl px-3 text-xs font-semibold transition-colors"
                  :class="
                    user.is_active
                      ? 'bg-rose-600 text-white hover:bg-rose-700'
                      : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  "
                >
                  {{ user.is_active ? 'Blokir' : 'Aktifkan' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- PAGINATION -->
      <div
        v-if="!loading && filteredUsers.length > 0"
        class="flex items-center justify-between border-t border-gray-200/80 bg-gray-50/50 px-6 py-3.5 text-xs text-gray-500"
      >
        <div>
          Menampilkan
          <span class="font-semibold text-gray-800">{{ startIndex + 1 }}</span> -
          <span class="font-semibold text-gray-800">{{ rangeEnd }}</span>
          dari
          <span class="font-semibold text-gray-800">{{ filteredUsers.length }}</span>
          guru
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            :disabled="currentPage === 1"
            @click="handlePrevPage"
            class="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ChevronLeftIcon class="h-3.5 w-3.5" /> Sebelumnya
          </button>
          <span class="px-1 font-medium text-gray-800">
            {{ currentPage }} / {{ totalPages }}
          </span>
          <button
            type="button"
            :disabled="currentPage === totalPages"
            @click="handleNextPage"
            class="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Selanjutnya <ChevronRightIcon class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>