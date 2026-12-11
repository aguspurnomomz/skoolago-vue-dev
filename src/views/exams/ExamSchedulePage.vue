<script>
import { useRouter } from 'vue-router'
import axios from 'axios'
import {
  PlusIcon,
  MagnifyingGlassIcon,
  CalendarIcon,
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'
import { supabase } from '../../lib/supabase'
import ScheduleCard from './components/card/ScheduleCard.vue'

const FILTER_TABS = [
  { key: 'today', label: 'Hari Ini' },
  { key: 'week', label: 'Minggu Ini' },
  { key: 'upcoming', label: 'Akan Datang' },
  { key: 'past', label: 'Selesai' },
  { key: 'all', label: 'Semua' },
]

function isToday(dateStr) {
  const today = new Date().toISOString().slice(0, 10)
  return dateStr === today
}

function formatFullDate(dateStr) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default {
  name: 'ExamSchedulePage',

  components: {
    PlusIcon,
    MagnifyingGlassIcon,
    CalendarIcon,
    ExclamationCircleIcon,
    ExclamationTriangleIcon,
    ArrowPathIcon,
    ScheduleCard,
  },

  setup() {
    const router = useRouter()
    return { router }
  },

  data() {
    return {
      apiUrl: import.meta.env.VITE_API_URL,
      schedules: [],
      loading: true,
      error: null,
      dateFilter: 'upcoming',
      search: '',
      openMenuId: null,
      cancelTarget: null,
      cancelReason: '',
      cancelling: false,

      FILTER_TABS,
      fetchTimeout: null,
    }
  },

  computed: {
    stats() {
      return {
        all: this.schedules.length,
        today: this.schedules.filter((s) => isToday(s.schedule_date)).length,
        ongoing: this.schedules.filter((s) => s.status === 'ongoing').length,
        scheduled: this.schedules.filter((s) => s.status === 'scheduled').length,
      }
    },
  },

  watch: {
    dateFilter() {
      this.scheduleFetch()
    },
    search() {
      this.scheduleFetch()
    },
    openMenuId(newVal) {
      if (newVal) {
        document.addEventListener('click', this.closeMenu)
      } else {
        document.removeEventListener('click', this.closeMenu)
      }
    },
  },

  mounted() {
    this.fetchSchedules()
  },

  beforeUnmount() {
    clearTimeout(this.fetchTimeout)
    document.removeEventListener('click', this.closeMenu)
  },

  methods: {
    formatFullDate,

    scheduleFetch() {
      clearTimeout(this.fetchTimeout)
      this.fetchTimeout = setTimeout(() => {
        this.fetchSchedules()
      }, 300)
    },

    closeMenu() {
      this.openMenuId = null
    },

    toggleMenu(id) {
      this.openMenuId = this.openMenuId === id ? null : id
    },

    getTabCount(key) {
      if (key === 'today') return this.stats.today
      if (key === 'all') return this.stats.all
      return null
    },

    async fetchSchedules() {
      this.loading = true
      this.error = null
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const params = {}
        if (this.dateFilter !== 'all') params.filter = this.dateFilter
        if (this.search.trim()) params.search = this.search.trim()

        const res = await axios.get(`${this.apiUrl}/api/school-admin/exam-schedules`, {
          params,
          headers: { Authorization: `Bearer ${session?.access_token}` },
        })
        this.schedules = res.data.schedules || []
      } catch (e) {
        this.error = e?.response?.data?.error || e?.message || 'Gagal memuat jadwal ujian.'
      } finally {
        this.loading = false
      }
    },

    openCancelModal(schedule) {
      this.cancelTarget = schedule
      this.cancelReason = ''
      this.$nextTick(() => {
        this.$refs.cancelReasonRef?.focus()
      })
    },

    closeCancelModal() {
      if (this.cancelling) return
      this.cancelTarget = null
      this.cancelReason = ''
    },

    async handleCancel() {
      if (!this.cancelTarget) return
      this.cancelling = true
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.patch(
          `${this.apiUrl}/api/school-admin/exam-schedules/${this.cancelTarget.id}/cancel`,
          { reason: this.cancelReason.trim() || 'Dibatalkan oleh admin' },
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )

        this.cancelTarget = null
        this.cancelReason = ''
        await this.fetchSchedules()
      } catch (e) {
        const errMsg =
          e?.response?.data?.error || e?.message || 'Gagal membatalkan jadwal'
        alert(errMsg)
      } finally {
        this.cancelling = false
      }
    },

    goToCreate() {
      this.router.push('/examschedulescreate')
    },
  },
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-lg font-bold text-gray-800">Jadwal Ujian</h1>
        <p class="text-xs text-gray-500">
          Kelola pelaksanaan ujian untuk siswa
        </p>
      </div>
      <button
        type="button"
        @click="goToCreate"
        class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700"
      >
        <PlusIcon class="h-4 w-4" /> Buat Jadwal
      </button>
    </div>

    <!-- Filter Tabs -->
    <div class="rounded-2xl border border-gray-200/80 bg-white p-2 shadow-2xs">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="tab in FILTER_TABS"
          :key="tab.key"
          type="button"
          @click="dateFilter = tab.key"
          class="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors"
          :class="
            dateFilter === tab.key
              ? 'bg-green-600 text-white'
              : 'text-gray-600 hover:bg-gray-100'
          "
        >
          {{ tab.label }}
          <span
            v-if="getTabCount(tab.key) !== null"
            class="rounded-md px-1.5 py-0.5 text-[10px] font-bold"
            :class="
              dateFilter === tab.key
                ? 'bg-white/25 text-white'
                : 'bg-gray-100 text-gray-600'
            "
          >
            {{ getTabCount(tab.key) }}
          </span>
        </button>
      </div>
    </div>

    <!-- Search -->
    <div class="relative">
      <MagnifyingGlassIcon
        class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
      />
      <input
        v-model="search"
        type="text"
        placeholder="Cari ujian, ruang, atau pengawas..."
        class="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-800 shadow-2xs outline-none transition-colors focus:border-green-500 focus:ring-2 focus:ring-green-500/15"
      />
    </div>

    <!-- Error -->
    <div
      v-if="error"
      class="flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50 p-3 text-xs text-rose-700"
    >
      <ExclamationCircleIcon class="mt-0.5 h-4 w-4 shrink-0" />
      <span>{{ error }}</span>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="space-y-3">
      <div
        v-for="i in [1, 2, 3]"
        :key="i"
        class="h-40 animate-pulse rounded-2xl border border-gray-200/80 bg-white"
      />
    </div>

    <!-- Empty -->
    <div
      v-else-if="schedules.length === 0"
      class="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center shadow-2xs"
    >
      <div class="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-gray-50">
        <CalendarIcon class="h-6 w-6 text-gray-400" />
      </div>
      <p class="mb-1 text-sm font-bold text-gray-800">
        Belum ada jadwal ujian
      </p>
      <p class="mb-5 text-xs text-gray-500">
        Buat jadwal dari soal ujian yang sudah dipublish, atau buat soal dadakan.
      </p>
      <button
        type="button"
        @click="goToCreate"
        class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700"
      >
        <PlusIcon class="h-4 w-4" /> Buat Jadwal Pertama
      </button>
    </div>

    <!-- List -->
    <div v-else class="space-y-3">
      <ScheduleCard
        v-for="s in schedules"
        :key="s.id"
        :schedule="s"
        :open-menu-id="openMenuId"
        @toggle-menu="toggleMenu"
        @close-menu="closeMenu"
        @monitor="router.push(`/school-admin/dashboard/exam-schedules/${s.id}/monitor`)"
        @detail="router.push(`/school-admin/dashboard/exam-schedules/${s.id}`)"
        @edit="router.push(`/school-admin/dashboard/exam-schedules/${s.id}/edit`)"
        @grades="router.push(`/school-admin/dashboard/exam-schedules/${s.id}/grades`)"
        @cancel="openCancelModal(s)"
      />
    </div>

    <!-- Modal Batalkan Jadwal -->
    <div v-if="cancelTarget" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        class="absolute inset-0 bg-black/40 backdrop-blur-xs"
        @click="closeCancelModal"
      />
      <div class="relative w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xl">
        <div class="mb-4 flex items-start gap-3">
          <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-100">
            <ExclamationTriangleIcon class="h-5 w-5 text-rose-600" />
          </div>
          <div>
            <h3 class="text-base font-bold text-gray-800">
              Batalkan Jadwal?
            </h3>
            <p class="text-xs text-gray-500">
              Jadwal ini akan dibatalkan dan tidak bisa diaktifkan kembali.
            </p>
          </div>
        </div>

        <!-- Info jadwal -->
        <div class="mb-4 rounded-xl border border-gray-200/70 bg-gray-50/70 p-3">
          <p class="text-xs leading-relaxed text-gray-600">
            <b class="text-gray-800">{{ cancelTarget.exam_title }}</b>
            <br />
            {{ cancelTarget.subject }} •
            {{ cancelTarget.class_sub_group_name || 'Semua kelas' }}
            <br />
            {{ formatFullDate(cancelTarget.schedule_date) }} •
            {{ cancelTarget.start_time?.slice(0, 5) }} -
            {{ cancelTarget.end_time?.slice(0, 5) }}
          </p>
        </div>

        <!-- Warning -->
        <div class="mb-4 rounded-xl border border-amber-200/80 bg-amber-50 p-3">
          <p class="text-[11px] leading-relaxed text-amber-800">
            <b>Hanya bisa dibatalkan</b> kalau belum ada siswa yang
            mengerjakan. Kalau sudah berjalan, gunakan <b>Tutup Sesi</b> di
            halaman Monitor.
          </p>
        </div>

        <!-- Reason -->
        <label class="mb-1.5 block text-xs font-semibold text-gray-800">
          Alasan pembatalan (opsional)
        </label>
        <textarea
          ref="cancelReasonRef"
          v-model="cancelReason"
          rows="2"
          placeholder="Contoh: Ujian diundur karena libur nasional"
          class="w-full resize-none rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-rose-500"
        />

        <!-- Actions -->
        <div class="mt-5 flex gap-3">
          <button
            type="button"
            :disabled="cancelling"
            @click="closeCancelModal"
            class="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="cancelling"
            @click="handleCancel"
            class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
          >
            <ArrowPathIcon v-if="cancelling" class="h-3.5 w-3.5 animate-spin" />
            {{ cancelling ? 'Membatalkan...' : 'Ya, Batalkan' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>