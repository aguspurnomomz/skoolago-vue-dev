<script>
import axios from 'axios'
import { supabase } from '@/lib/supabase'
import {
  ArrowLeftIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  UsersIcon,
  TrophyIcon,
  ArrowTrendingUpIcon,
  MagnifyingGlassIcon,
  ArrowDownTrayIcon,
  EyeIcon,
  PencilSquareIcon,
  ExclamationTriangleIcon,
  ChartBarIcon,
} from '@heroicons/vue/24/outline'

const STATUS_STYLE = {
  not_started: {
    label: 'Belum Mulai',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    icon: 'ClockIcon',
  },
  in_progress: {
    label: 'Mengerjakan',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    icon: 'ClockIcon',
  },
  submitted: {
    label: 'Selesai',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    icon: 'CheckCircleIcon',
  },
  graded: {
    label: 'Sudah Dinilai',
    bg: 'bg-green-50',
    text: 'text-green-700',
    icon: 'CheckCircleIcon',
  },
  graded_with_pending: {
    label: 'Pending',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    icon: 'ExclamationTriangleIcon',
  },
}

export default {
  name: 'ExamGradesPage',
  components: {
    ArrowLeftIcon,
    ExclamationCircleIcon,
    ArrowPathIcon,
    CheckCircleIcon,
    XCircleIcon,
    ClockIcon,
    UsersIcon,
    TrophyIcon,
    ArrowTrendingUpIcon,
    MagnifyingGlassIcon,
    ArrowDownTrayIcon,
    EyeIcon,
    PencilSquareIcon,
    ExclamationTriangleIcon,
    ChartBarIcon,
  },

  data() {
    return {
      data: null,
      loading: true,
      error: null,
      search: '',
      filter: 'all',
      sortBy: 'name',
      apiUrl: import.meta.env.VITE_API_URL,
      STATUS_STYLE,
    }
  },

  computed: {
    scheduleId() {
      return this.$route.params.scheduleId
    },
    filteredStudents() {
      if (!this.data) return []
      let list = [...this.data.students]

      if (this.filter !== 'all') {
        list = list.filter((s) => {
          if (this.filter === 'graded') return s.status === 'graded'
          if (this.filter === 'pending') return s.status === 'graded_with_pending'
          if (this.filter === 'passed') return s.is_passed === true
          if (this.filter === 'failed') return s.is_passed === false
          if (this.filter === 'not_started') return s.status === 'not_started'
          if (this.filter === 'flagged') return s.is_flagged
          return true
        })
      }

      if (this.search.trim()) {
        const q = this.search.trim().toLowerCase()
        list = list.filter(
          (s) =>
            s.student_name.toLowerCase().includes(q) ||
            s.student_nisn.toLowerCase().includes(q) ||
            s.student_number.toLowerCase().includes(q)
        )
      }

      list.sort((a, b) => {
        if (this.sortBy === 'name') {
          return a.student_name.localeCompare(b.student_name)
        }
        if (this.sortBy === 'score_high') {
          return (b.percentage ?? -1) - (a.percentage ?? -1)
        }
        if (this.sortBy === 'score_low') {
          return (a.percentage ?? 101) - (b.percentage ?? 101)
        }
        if (this.sortBy === 'recent') {
          const aT = a.submitted_at ? new Date(a.submitted_at).getTime() : 0
          const bT = b.submitted_at ? new Date(b.submitted_at).getTime() : 0
          return bT - aT
        }
        return 0
      })

      return list
    },
  },

  mounted() {
    this.fetchData()
  },

  methods: {
    getErrorMessage(e) {
      if (axios.isAxiosError(e)) {
        return e.response?.data?.error || e.message
      }
      if (e instanceof Error) return e.message
      return String(e)
    },
    formatDate(dateStr) {
      const d = new Date(dateStr)
      return d.toLocaleDateString('id-ID', {
        weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
      })
    },
    formatDateTime(iso) {
      const d = new Date(iso)
      return d.toLocaleString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
    },

    async fetchData() {
      if (!this.scheduleId) return
      this.loading = true
      this.error = null
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const res = await axios.get(
          `${this.apiUrl}/api/school-admin/exam-schedules/${this.scheduleId}/grades`,
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        this.data = res.data
      } catch (e) {
        this.error = this.getErrorMessage(e)
      } finally {
        this.loading = false
      }
    },

    handleExportCSV() {
      if (!this.data) return
      const headers = [
        'No', 'Nama', 'NISN', 'Nomor Induk', 'Sub Kelas',
        'Status', 'Skor', 'Max', 'Persentase', 'Lulus',
        'Waktu Submit', 'Durasi (mnt)', 'Tab Switch', 'Flagged',
      ]
      const rows = this.data.students.map((s, i) => [
        i + 1,
        s.student_name,
        s.student_nisn,
        s.student_number,
        s.class_sub_group_name,
        this.STATUS_STYLE[s.status].label,
        s.total_score ?? '-',
        s.max_score ?? '-',
        s.percentage != null ? `${s.percentage.toFixed(1)}%` : '-',
        s.is_passed == null ? '-' : s.is_passed ? 'Ya' : 'Tidak',
        s.submitted_at ? this.formatDateTime(s.submitted_at) : '-',
        s.time_spent_seconds ? Math.round(s.time_spent_seconds / 60) : '-',
        s.tab_switch_count,
        s.is_flagged ? 'Ya' : 'Tidak',
      ])
      const csv = [
        headers.join(','),
        ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
      ].join('\n')
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `nilai_${this.data.schedule.exam_title.replace(/[^a-z0-9]/gi, '_')}.csv`
      a.click()
      URL.revokeObjectURL(url)
    },

    goBack() {
      this.$router.go(-1)
    },
    goToSubmission(submissionId) {
      this.$router.push(
        `/exam-schedules/${this.scheduleId}/submissions/${submissionId}`
      )
    },
  },
}
</script>

<template>
  <!-- Loading -->
  <div v-if="loading" class="mx-auto max-w-6xl space-y-5">
    <div class="flex items-center gap-3">
      <button type="button" @click="goBack" class="grid h-9 w-9 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700">
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-sm font-medium text-gray-500">Rekap Nilai Ujian</h1>
      </div>
    </div>
    <div class="flex h-64 items-center justify-center rounded-2xl bg-white shadow-2xs">
      <ArrowPathIcon class="h-6 w-6 animate-spin text-green-600" />
    </div>
  </div>

  <!-- Error -->
  <div v-else-if="error || !data" class="mx-auto max-w-6xl space-y-5">
    <div class="flex items-center gap-3">
      <button type="button" @click="goBack" class="grid h-9 w-9 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700">
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-sm font-medium text-gray-500">Rekap Nilai Ujian</h1>
      </div>
    </div>
    <div class="flex items-start gap-2 rounded-2xl bg-rose-50 p-4 text-sm text-rose-700 shadow-2xs">
      <ExclamationCircleIcon class="mt-0.5 h-4 w-4 shrink-0" />
      <span>{{ error || 'Data tidak ditemukan' }}</span>
    </div>
  </div>

  <!-- Main -->
  <div v-else class="mx-auto max-w-6xl space-y-5">
    <div class="flex items-center gap-3">
      <button type="button" @click="goBack" class="grid h-9 w-9 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700">
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-sm font-medium text-gray-500">Rekap Nilai Ujian</h1>
      </div>
    </div>

    <!-- Schedule header card (Tanpa Border) -->
    <div class="rounded-2xl bg-white p-6 shadow-2xs">
      <h1 class="mb-2 text-xl font-bold text-gray-800">{{ data.schedule.exam_title }}</h1>
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-gray-500">
        <span class="rounded-md bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
          {{ data.schedule.subject }}
        </span>
        <span>•</span>
        <span>{{ formatDate(data.schedule.schedule_date) }}</span>
        <span>•</span>
        <span>{{ data.schedule.start_time }} – {{ data.schedule.end_time }}</span>
        <template v-if="data.schedule.room">
          <span>•</span>
          <span>{{ data.schedule.room }}</span>
        </template>
      </div>
    </div>

    <!-- Stats (Tanpa Border) -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <div class="rounded-2xl bg-white p-4 shadow-2xs">
        <div class="mb-1.5 flex items-center gap-2">
          <UsersIcon class="h-3.5 w-3.5 text-slate-500" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Total</span>
        </div>
        <div class="text-xl font-bold text-gray-800">{{ data.stats.total }}</div>
      </div>
      <div class="rounded-2xl bg-white p-4 shadow-2xs">
        <div class="mb-1.5 flex items-center gap-2">
          <CheckCircleIcon class="h-3.5 w-3.5 text-emerald-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Submit</span>
        </div>
        <div class="text-xl font-bold text-gray-800">{{ data.stats.submitted }}</div>
      </div>
      <div class="rounded-2xl bg-white p-4 shadow-2xs">
        <div class="mb-1.5 flex items-center gap-2">
          <CheckCircleIcon class="h-3.5 w-3.5 text-green-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Dinilai</span>
        </div>
        <div class="text-xl font-bold text-gray-800">{{ data.stats.graded }}</div>
      </div>
      <div
        class="rounded-2xl p-4 shadow-2xs"
        :class="data.stats.pending > 0 ? 'bg-amber-50/70 ring-2 ring-amber-200/80' : 'bg-white'"
      >
        <div class="mb-1.5 flex items-center gap-2">
          <ExclamationTriangleIcon class="h-3.5 w-3.5 text-amber-500" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Pending</span>
        </div>
        <div class="text-xl font-bold text-gray-800">{{ data.stats.pending }}</div>
      </div>
      <div class="rounded-2xl bg-white p-4 shadow-2xs">
        <div class="mb-1.5 flex items-center gap-2">
          <ArrowTrendingUpIcon class="h-3.5 w-3.5 text-blue-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Rata-rata</span>
        </div>
        <div class="text-xl font-bold text-gray-800">
          {{ data.stats.average != null ? data.stats.average.toFixed(1) : '—' }}
        </div>
      </div>
      <div class="rounded-2xl bg-white p-4 shadow-2xs">
        <div class="mb-1.5 flex items-center gap-2">
          <TrophyIcon class="h-3.5 w-3.5 text-purple-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Lulus</span>
        </div>
        <div class="text-xl font-bold text-gray-800">{{ data.stats.passed }}/{{ data.stats.submitted }}</div>
      </div>
    </div>

    <!-- Filters + search (Tanpa Border) -->
    <div class="rounded-2xl bg-white p-3.5 shadow-2xs">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="tab in [
            { key: 'all', label: 'Semua', count: data.stats.total },
            { key: 'graded', label: 'Dinilai', count: data.stats.graded },
            { key: 'pending', label: 'Pending', count: data.stats.pending },
            { key: 'passed', label: 'Lulus', count: data.stats.passed },
            { key: 'failed', label: 'Tidak Lulus', count: data.stats.failed },
            { key: 'not_started', label: 'Belum Mulai', count: data.stats.not_started },
            { key: 'flagged', label: 'Flagged', count: data.stats.flagged },
          ]"
          :key="tab.key"
          type="button"
          @click="filter = tab.key"
          class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition"
          :class="filter === tab.key ? 'bg-green-600 text-white' : 'bg-gray-100/80 text-gray-600 hover:bg-gray-100'"
        >
          {{ tab.label }}
          <span
            class="rounded px-1.5 text-[10px]"
            :class="filter === tab.key ? 'bg-white/25 text-white' : 'bg-white text-gray-600'"
          >
            {{ tab.count }}
          </span>
        </button>
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-2 pt-3">
        <div class="relative min-w-[200px] flex-1">
          <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            v-model="search"
            type="text"
            placeholder="Cari nama atau NISN..."
            class="w-full rounded-xl bg-slate-50/90 py-2 pl-9 pr-3 text-xs text-gray-700 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-green-500/30"
          />
        </div>

        <select
          v-model="sortBy"
          class="rounded-xl bg-slate-50/90 px-3 py-2 text-xs text-gray-700 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-green-500/30"
        >
          <option value="name">Nama (A-Z)</option>
          <option value="score_high">Skor Tertinggi</option>
          <option value="score_low">Skor Terendah</option>
          <option value="recent">Terbaru Submit</option>
        </select>

        <button
          type="button"
          @click="fetchData"
          class="grid h-9 w-9 place-items-center rounded-xl bg-slate-50/90 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
          title="Refresh"
        >
          <ArrowPathIcon class="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          @click="handleExportCSV"
          class="inline-flex items-center gap-1.5 rounded-xl bg-slate-50/90 px-3.5 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-100"
        >
          <ArrowDownTrayIcon class="h-3.5 w-3.5 text-gray-500" /> CSV
        </button>
      </div>
    </div>

    <!-- Table (Tanpa Border) -->
    <div class="overflow-hidden rounded-2xl bg-white shadow-2xs">
      <div v-if="filteredStudents.length === 0" class="p-12 text-center">
        <ChartBarIcon class="mx-auto mb-3 h-7 w-7 text-gray-300" />
        <p class="text-sm font-bold text-gray-800">Tidak ada siswa yang cocok</p>
        <p class="mt-1 text-xs text-gray-500">Coba ubah filter atau kata kunci.</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-slate-50/80">
            <tr>
              <th class="whitespace-nowrap px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Nama Siswa</th>
              <th class="whitespace-nowrap px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">NISN</th>
              <th class="whitespace-nowrap px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-gray-500">Status</th>
              <th class="whitespace-nowrap px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-gray-500">Skor</th>
              <th class="whitespace-nowrap px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-gray-500">%</th>
              <th class="whitespace-nowrap px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-gray-500">Lulus</th>
              <th class="whitespace-nowrap px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-gray-500">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr
              v-for="s in filteredStudents"
              :key="s.student_id"
              class="transition-colors hover:bg-gray-50/70"
            >
              <td class="px-4 py-3 text-left">
                <div class="flex items-center gap-2.5">
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="truncate text-sm font-semibold text-gray-800">{{ s.student_name }}</span>
                      <span v-if="s.is_flagged" title="Flagged">
                        <ExclamationTriangleIcon class="h-3.5 w-3.5 text-rose-500" />
                      </span>
                    </div>
                    <span class="text-[10px] text-gray-500">{{ s.class_sub_group_name }}</span>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 text-left">
                <code class="text-[11px] text-gray-500">{{ s.student_nisn || '—' }}</code>
              </td>
              <td class="px-4 py-3 text-center">
                <span
                  class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold"
                  :class="[STATUS_STYLE[s.status].bg, STATUS_STYLE[s.status].text]"
                >
                  <component :is="STATUS_STYLE[s.status].icon" class="h-3 w-3" />
                  {{ STATUS_STYLE[s.status].label }}
                  <span v-if="s.pending_essay_count > 0" class="ml-0.5">({{ s.pending_essay_count }})</span>
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <template v-if="s.total_score != null">
                  <span class="text-sm font-bold text-gray-800">
                    {{ s.total_score }}<span class="text-[10px] font-medium text-gray-400">/{{ s.max_score }}</span>
                  </span>
                </template>
                <span v-else class="text-[11px] text-gray-400">—</span>
              </td>
              <td class="px-4 py-3 text-right">
                <template v-if="s.percentage != null">
                  <span
                    class="text-sm font-bold"
                    :class="s.is_passed ? 'text-emerald-600' : 'text-rose-600'"
                  >
                    {{ s.percentage.toFixed(1) }}%
                  </span>
                </template>
                <span v-else class="text-[11px] text-gray-400">—</span>
              </td>
              <td class="px-4 py-3 text-center">
                <template v-if="s.is_passed === null">
                  <span class="text-[11px] text-gray-400">—</span>
                </template>
                <span
                  v-else-if="s.is_passed"
                  class="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700"
                >
                  <CheckCircleIcon class="h-3 w-3" /> LULUS
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700"
                >
                  <XCircleIcon class="h-3 w-3" /> GAGAL
                </span>
              </td>
              <td class="px-4 py-3 text-center">
                <div class="flex items-center justify-center gap-1">
                  <template v-if="s.submission_id">
                    <button
                      type="button"
                      @click="goToSubmission(s.submission_id)"
                      class="inline-grid h-7 w-7 place-items-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100"
                      title="Lihat jawaban"
                    >
                      <EyeIcon class="h-3.5 w-3.5" />
                    </button>
                    <button
                      v-if="s.pending_essay_count > 0"
                      type="button"
                      @click="goToSubmission(s.submission_id)"
                      class="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2 py-1 text-[10px] font-bold text-white transition-colors hover:bg-amber-600"
                      title="Koreksi essay"
                    >
                      <PencilSquareIcon class="h-3 w-3" /> Koreksi
                    </button>
                  </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Footer -->
      <div class="bg-slate-50/70 px-4 py-2.5 text-[11px] text-gray-500">
        Menampilkan {{ filteredStudents.length }} dari {{ data.students.length }} siswa
        <template v-if="data.stats.average != null">
          • Rata-rata: <b class="text-gray-800">{{ data.stats.average.toFixed(1) }}</b>
          <template v-if="data.stats.highest != null && data.stats.lowest != null">
            • Tertinggi: <b class="text-emerald-600">{{ data.stats.highest.toFixed(1) }}</b>
            • Terendah: <b class="text-rose-600">{{ data.stats.lowest.toFixed(1) }}</b>
          </template>
        </template>
      </div>
    </div>
  </div>
</template>