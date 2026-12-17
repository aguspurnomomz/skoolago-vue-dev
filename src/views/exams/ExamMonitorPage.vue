<script>
import axios from 'axios'
import { supabase } from '@/lib/supabase'
import { broadcastExamControl } from '@/lib/examControlChannel'
import {
  ArrowLeftIcon,
  MagnifyingGlassIcon,
  ArrowPathIcon,
  ClockIcon,
  UsersIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
  MinusCircleIcon,
  FlagIcon,
  EyeIcon,
  FunnelIcon,
  ArrowDownTrayIcon,
  LockClosedIcon,
  MapPinIcon,
  UserIcon,
  KeyIcon,
  ArrowTrendingUpIcon,
  ExclamationCircleIcon,
  WifiIcon,
  LockOpenIcon,
  MegaphoneIcon,
} from '@heroicons/vue/24/outline'

const STATUS_CONFIG = {
  not_started: {
    label: 'Belum Mulai', bg: 'bg-slate-100', text: 'text-slate-600',
    dot: 'bg-slate-400', icon: 'MinusCircleIcon',
  },
  in_progress: {
    label: 'Mengerjakan', bg: 'bg-blue-50', text: 'text-blue-700',
    dot: 'bg-blue-500 animate-pulse', icon: 'ClockIcon',
  },
  submitted: {
    label: 'Selesai', bg: 'bg-emerald-50', text: 'text-emerald-700',
    dot: 'bg-emerald-500', icon: 'CheckCircleIcon',
  },
  graded: {
    label: 'Sudah Dinilai', bg: 'bg-green-50', text: 'text-green-700',
    dot: 'bg-green-600', icon: 'CheckCircleIcon',
  },
  graded_with_pending: {
    label: 'Nilai Parsial', bg: 'bg-amber-50', text: 'text-amber-700',
    dot: 'bg-amber-500', icon: 'ExclamationTriangleIcon',
  },
}

const TONE_CLASS = {
  slate: 'bg-white shadow-2xs',
  blue: 'bg-blue-50/50 shadow-2xs',
  emerald: 'bg-emerald-50/50 shadow-2xs',
  amber: 'bg-amber-50/50 shadow-2xs',
  rose: 'bg-rose-50/50 shadow-2xs',
}

export default {
  name: 'ExamMonitorPage',

  components: {
    ArrowLeftIcon, MagnifyingGlassIcon, ArrowPathIcon, ClockIcon, UsersIcon,
    CheckCircleIcon, ExclamationTriangleIcon, XCircleIcon, MinusCircleIcon,
    FlagIcon, EyeIcon, FunnelIcon, ArrowDownTrayIcon, LockClosedIcon,
    MapPinIcon, UserIcon, KeyIcon, ArrowTrendingUpIcon,
    ExclamationCircleIcon, WifiIcon, LockOpenIcon, MegaphoneIcon,
  },

  data() {
    return {
      data: null,
      loading: true,
      error: null,
      search: '',
      statusFilter: 'all',
      autoRefresh: true,
      refreshInterval: 10,
      lastRefreshed: null,
      secondsUntilRefresh: 10,
      refreshing: false,
      confirmClose: false,
      closing: false,
      blockTarget: null,
      warnTarget: null,
      blockReason: '',
      warnMessage: '',
      actionLoading: null,
      apiUrl: import.meta.env.VITE_API_URL,
      STATUS_CONFIG,
      TONE_CLASS,
    }
  },

  computed: {
    scheduleId() {
      return this.$route.params.scheduleId
    },
    filteredStudents() {
      if (!this.data) return []
      let list = this.data.students
      if (this.statusFilter !== 'all') {
        if (this.statusFilter === 'flagged') {
          list = list.filter((s) => s.is_flagged)
        } else if (this.statusFilter === 'blocked') {
          list = list.filter((s) => s.is_blocked)
        } else if (this.statusFilter === 'graded') {
          list = list.filter(
            (s) => s.status === 'graded' || s.status === 'graded_with_pending'
          )
        } else {
          list = list.filter((s) => s.status === this.statusFilter)
        }
      }
      if (this.search.trim()) {
        const q = this.search.trim().toLowerCase()
        list = list.filter(
          (s) =>
            s.student_name.toLowerCase().includes(q) ||
            s.nisn.toLowerCase().includes(q) ||
            s.student_number.toLowerCase().includes(q)
        )
      }
      return list
    },
    isLive() {
      return this.data?.schedule.status === 'ongoing'
    },
    remainingTime() {
      return this.data ? this.getRemainingTime(this.data.schedule) : null
    },
  },

  mounted() {
    this.fetchData(false)
    this.startTimer()
  },

  beforeUnmount() {
    if (this._timer) clearInterval(this._timer)
  },

  watch: {
    autoRefresh() {
      this.startTimer()
    },
    scheduleId() {
      this.fetchData(false)
    },
  },

  methods: {
    // ============ Helpers ============
    getErrorMessage(e) {
      if (axios.isAxiosError(e)) {
        return e.response?.data?.error || e.message
      }
      if (e instanceof Error) return e.message
      return String(e)
    },
    formatDate(dateStr) {
      if (!dateStr) return '-'
      const d = new Date(dateStr)
      return d.toLocaleDateString('id-ID', {
        weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
      })
    },
    formatTime24(t) {
      return t?.slice(0, 5) || '-'
    },
    formatDateTime(iso) {
      const d = new Date(iso)
      return d.toLocaleString('id-ID', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
    },
    getRemainingTime(schedule) {
      if (schedule.status !== 'ongoing' && schedule.status !== 'scheduled') return null
      const today = new Date()
      const y = today.getFullYear()
      const m = today.getMonth()
      const d = today.getDate()
      const parts = schedule.end_time.split(':')
      const endH = parseInt(parts[0], 10)
      const endM = parseInt(parts[1], 10)
      const endS = parts[2] ? parseInt(parts[2], 10) : 0
      const endDate = new Date(y, m, d, endH, endM, endS)
      let diffMs = endDate.getTime() - Date.now()
      if (diffMs < 0) diffMs = 0
      const totalSec = Math.floor(diffMs / 1000)
      const hh = Math.floor(totalSec / 3600)
      const mm = Math.floor((totalSec % 3600) / 60)
      const ss = totalSec % 60
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
    },

    // ============ Fetch & polling ============
    async fetchData(silent = false) {
      if (!this.scheduleId) return
      if (!silent) this.loading = true
      this.refreshing = true
      this.error = null
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const res = await axios.get(
          `${this.apiUrl}/api/school-admin/exam-schedules/${this.scheduleId}/monitor`,
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        this.data = res.data
        this.lastRefreshed = new Date()
        this.secondsUntilRefresh = this.refreshInterval
      } catch (e) {
        this.error = this.getErrorMessage(e)
      } finally {
        if (!silent) this.loading = false
        this.refreshing = false
      }
    },

    startTimer() {
      if (this._timer) clearInterval(this._timer)
      if (!this.autoRefresh) return
      this._timer = setInterval(() => {
        if (this.secondsUntilRefresh <= 1) {
          this.fetchData(true)
          this.secondsUntilRefresh = this.refreshInterval
        } else {
          this.secondsUntilRefresh -= 1
        }
      }, 1000)
    },

    // ============ Actions ============
    async handleClose() {
      if (!this.scheduleId) return
      this.closing = true
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.patch(
          `${this.apiUrl}/api/school-admin/exam-schedules/${this.scheduleId}/close`,
          {},
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        this.confirmClose = false
        await this.fetchData(true)
      } catch (e) {
        alert(this.getErrorMessage(e))
      } finally {
        this.closing = false
      }
    },

    async handleBlock() {
      if (!this.blockTarget || !this.blockReason.trim()) return
      if (!this.blockTarget.session_id) {
        alert('Session siswa tidak ditemukan. Siswa mungkin belum mulai mengerjakan.')
        return
      }
      this.actionLoading = this.blockTarget.student_id
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.post(
          `${this.apiUrl}/api/school-admin/exam-live-sessions/${this.blockTarget.session_id}/block`,
          { reason: this.blockReason.trim() },
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        if (this.data && this.blockTarget.session_token) {
          try {
            await broadcastExamControl(this.data.schedule.id, {
              type: 'block',
              student_id: this.blockTarget.student_id,
              session_token: this.blockTarget.session_token,
              reason: this.blockReason.trim(),
            })
          } catch (bcErr) {
            console.warn('[Monitor] broadcast block failed:', bcErr)
          }
        }
        this.blockTarget = null
        this.blockReason = ''
        await this.fetchData(true)
      } catch (e) {
        alert(this.getErrorMessage(e))
      } finally {
        this.actionLoading = null
      }
    },

    async handleUnblock(s) {
      if (!s.session_id) return
      if (!confirm(`Aktifkan kembali ${s.student_name}?`)) return
      this.actionLoading = s.student_id
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.post(
          `${this.apiUrl}/api/school-admin/exam-live-sessions/${s.session_id}/unblock`,
          {},
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        if (this.data && s.session_token) {
          try {
            await broadcastExamControl(this.data.schedule.id, {
              type: 'unblock',
              student_id: s.student_id,
              session_token: s.session_token,
            })
          } catch (bcErr) {
            console.warn('[Monitor] broadcast unblock failed:', bcErr)
          }
        }
        await this.fetchData(true)
      } catch (e) {
        alert(this.getErrorMessage(e))
      } finally {
        this.actionLoading = null
      }
    },

    async handleWarn() {
      if (!this.warnTarget || !this.warnMessage.trim()) return
      if (!this.warnTarget.session_id) {
        alert('Session siswa tidak ditemukan.')
        return
      }
      this.actionLoading = this.warnTarget.student_id
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.post(
          `${this.apiUrl}/api/school-admin/exam-live-sessions/${this.warnTarget.session_id}/warn`,
          { message: this.warnMessage.trim() },
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        if (this.data && this.warnTarget.session_token) {
          try {
            await broadcastExamControl(this.data.schedule.id, {
              type: 'warning',
              student_id: this.warnTarget.student_id,
              session_token: this.warnTarget.session_token,
              message: this.warnMessage.trim(),
            })
          } catch (bcErr) {
            console.warn('[Monitor] broadcast warning failed:', bcErr)
          }
        }
        this.warnTarget = null
        this.warnMessage = ''
      } catch (e) {
        alert(this.getErrorMessage(e))
      } finally {
        this.actionLoading = null
      }
    },

    handleExportCSV() {
      if (!this.data) return
      const headers = [
        'No', 'Nama', 'NISN', 'Nomor Induk', 'Sub Kelas',
        'Status', 'Mulai', 'Submit', 'Durasi (menit)',
        'Skor', 'Persentase', 'Lulus', 'Flagged', 'Tab Switch',
        'Diblokir', 'Alasan Blokir',
      ]
      const rows = this.data.students.map((s, i) => [
        i + 1, s.student_name, s.nisn, s.student_number, s.class_sub_group_name,
        this.STATUS_CONFIG[s.status].label,
        s.started_at ? this.formatDateTime(s.started_at) : '-',
        s.submitted_at ? this.formatDateTime(s.submitted_at) : '-',
        s.time_spent_seconds ? Math.round(s.time_spent_seconds / 60) : '-',
        s.total_score ?? '-',
        s.percentage != null ? `${s.percentage.toFixed(1)}%` : '-',
        s.is_passed == null ? '-' : s.is_passed ? 'Ya' : 'Tidak',
        s.is_flagged ? 'Ya' : 'Tidak',
        s.tab_switch_count,
        s.is_blocked ? 'Ya' : 'Tidak',
        s.blocked_reason || '-',
      ])
      const csvContent = [
        headers.join(','),
        ...rows.map((r) =>
          r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')
        ),
      ].join('\n')
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `monitor_${this.data.schedule.exam_title.replace(/[^a-z0-9]/gi, '_')}_${this.data.schedule.schedule_date}.csv`
      a.click()
      URL.revokeObjectURL(url)
    },

    goBack() {
      this.$router.push('/exam-schedules')
    },
    goToSubmission(submissionId) {
      this.$router.push(`/exam-schedules/${this.scheduleId}/submissions/${submissionId}`)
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
      <h1 class="text-base font-bold text-gray-800">Memuat monitor...</h1>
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
      <h1 class="text-base font-bold text-gray-800">Gagal Memuat</h1>
    </div>
    <div class="flex items-start gap-2 rounded-2xl bg-rose-50 p-4 text-sm text-rose-700 shadow-2xs">
      <ExclamationCircleIcon class="mt-0.5 h-4 w-4 shrink-0" />
      <span>{{ error || 'Data monitor tidak ditemukan' }}</span>
    </div>
  </div>

  <!-- Main -->
  <div v-else class="mx-auto max-w-6xl space-y-5">
    <!-- Header -->
    <div class="flex flex-wrap items-center gap-3">
      <button type="button" @click="goBack" class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700">
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-base font-bold text-gray-800">Monitor Ujian</h1>
        <p class="truncate text-[11px] text-gray-500">{{ data.schedule.exam_title }}</p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="autoRefresh = !autoRefresh"
          class="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold shadow-2xs transition"
          :class="autoRefresh ? 'bg-green-50 text-green-700' : 'bg-white text-gray-500 hover:bg-gray-50'"
        >
          <WifiIcon class="h-3.5 w-3.5" :class="autoRefresh ? 'animate-pulse' : ''" />
          {{ autoRefresh ? `Auto (${secondsUntilRefresh}s)` : 'Auto: Off' }}
        </button>
        <button
          type="button"
          @click="fetchData(false)"
          :disabled="refreshing"
          class="grid h-9 w-9 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700 disabled:opacity-50"
        >
          <ArrowPathIcon class="h-4 w-4" :class="refreshing ? 'animate-spin' : ''" />
        </button>
      </div>
    </div>

    <!-- Hero card (Tanpa Border) -->
    <div class="overflow-hidden rounded-2xl bg-white shadow-2xs">
      <div class="p-6">
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <span v-if="isLive" class="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-700">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </span>
          <span v-if="data.schedule.status === 'completed'" class="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-600">Selesai</span>
          <span v-if="data.schedule.status === 'scheduled'" class="rounded-md bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase text-blue-700">Belum Dimulai</span>
          <span class="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">{{ data.schedule.subject }}</span>
        </div>

        <h2 class="mb-2 text-xl font-bold text-gray-800">{{ data.schedule.exam_title }}</h2>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-500">
          <span class="inline-flex items-center gap-1.5">
            <ClockIcon class="h-3.5 w-3.5 text-gray-400" />
            {{ formatDate(data.schedule.schedule_date) }} • {{ formatTime24(data.schedule.start_time) }} - {{ formatTime24(data.schedule.end_time) }}
          </span>
          <span v-if="data.schedule.room" class="inline-flex items-center gap-1.5">
            <MapPinIcon class="h-3.5 w-3.5 text-gray-400" /> {{ data.schedule.room }}
          </span>
          <span v-if="data.schedule.supervisor_name" class="inline-flex items-center gap-1.5">
            <UserIcon class="h-3.5 w-3.5 text-gray-400" /> {{ data.schedule.supervisor_name }}
          </span>
          <span v-if="data.schedule.access_code" class="inline-flex items-center gap-1.5 font-mono">
            <KeyIcon class="h-3.5 w-3.5 text-gray-400" />
            <b class="text-gray-800">{{ data.schedule.access_code }}</b>
          </span>
          <span v-if="data.schedule.class_sub_group_name" class="rounded-md bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
            {{ data.schedule.class_sub_group_name }}
          </span>
        </div>
      </div>

      <div v-if="isLive && remainingTime" class="bg-emerald-50/60 px-6 py-3">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-emerald-800">⏱ Sisa waktu ujian</span>
          <span class="font-mono text-lg font-bold text-emerald-700">{{ remainingTime }}</span>
        </div>
      </div>
    </div>

    <!-- Stats grid (Tanpa Border) -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <div class="rounded-2xl p-4" :class="TONE_CLASS.slate">
        <div class="mb-2 flex items-center gap-2">
          <UsersIcon class="h-4 w-4 text-slate-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Total Peserta</span>
        </div>
        <div class="text-2xl font-bold text-gray-800">{{ data.stats.total_students }}</div>
      </div>
      <div class="rounded-2xl p-4" :class="TONE_CLASS.blue">
        <div class="mb-2 flex items-center gap-2">
          <ClockIcon class="h-4 w-4 text-blue-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Mengerjakan</span>
        </div>
        <div class="text-2xl font-bold text-gray-800" :class="data.stats.in_progress > 0 ? 'animate-pulse' : ''">
          {{ data.stats.in_progress }}
        </div>
      </div>
      <div class="rounded-2xl p-4" :class="TONE_CLASS.emerald">
        <div class="mb-2 flex items-center gap-2">
          <CheckCircleIcon class="h-4 w-4 text-emerald-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Selesai</span>
        </div>
        <div class="text-2xl font-bold text-gray-800">{{ data.stats.submitted + data.stats.graded }}</div>
      </div>
      <div class="rounded-2xl p-4" :class="TONE_CLASS.slate">
        <div class="mb-2 flex items-center gap-2">
          <XCircleIcon class="h-4 w-4 text-slate-500" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Belum Mulai</span>
        </div>
        <div class="text-2xl font-bold text-gray-800">{{ data.stats.not_started }}</div>
      </div>
      <div class="rounded-2xl p-4" :class="[TONE_CLASS.rose, data.stats.blocked > 0 ? 'ring-2 ring-rose-200' : '']">
        <div class="mb-2 flex items-center gap-2">
          <LockClosedIcon class="h-4 w-4 text-rose-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Diblokir</span>
        </div>
        <div class="text-2xl font-bold text-gray-800">{{ data.stats.blocked }}</div>
      </div>
      <div class="rounded-2xl p-4" :class="TONE_CLASS.amber">
        <div class="mb-2 flex items-center gap-2">
          <ArrowTrendingUpIcon class="h-4 w-4 text-amber-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Rata-rata</span>
        </div>
        <div class="text-2xl font-bold text-gray-800">
          {{ data.stats.average_score != null ? data.stats.average_score.toFixed(1) : '—' }}
        </div>
      </div>
    </div>

    <!-- Filter bar (Tanpa Border) -->
    <div class="rounded-2xl bg-white p-3.5 shadow-2xs">
      <div class="flex flex-wrap items-center gap-2.5">
        <div class="relative min-w-[200px] flex-1">
          <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            v-model="search"
            type="text"
            placeholder="Cari nama, NISN, atau nomor induk..."
            class="w-full rounded-xl bg-slate-50/90 py-2 pl-9 pr-3 text-xs text-gray-700 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-green-500/30"
          />
        </div>

        <div class="flex items-center gap-1 overflow-x-auto">
          <button
            v-for="tab in [
              { key: 'all', label: 'Semua', count: data.stats.total_students },
              { key: 'in_progress', label: 'Mengerjakan', count: data.stats.in_progress },
              { key: 'submitted', label: 'Selesai', count: data.stats.submitted + data.stats.graded },
              { key: 'not_started', label: 'Belum', count: data.stats.not_started },
              { key: 'flagged', label: 'Flagged', count: data.stats.flagged },
              { key: 'blocked', label: 'Diblokir', count: data.stats.blocked },
            ]"
            :key="tab.key"
            type="button"
            @click="statusFilter = tab.key"
            class="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition"
            :class="statusFilter === tab.key ? 'bg-green-600 text-white' : 'bg-gray-100/80 text-gray-600 hover:bg-gray-100'"
          >
            {{ tab.label }}
            <span
              class="rounded px-1.5 text-[10px]"
              :class="statusFilter === tab.key ? 'bg-white/25 text-white' : 'bg-white text-gray-600'"
            >
              {{ tab.count }}
            </span>
          </button>
        </div>
      </div>

      <div class="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 text-[10px] text-gray-400">
        <span>
          <template v-if="lastRefreshed">
            Terakhir update: {{ lastRefreshed.toLocaleTimeString('id-ID') }}
          </template>
        </span>
        <span>
          Menampilkan {{ filteredStudents.length }} dari {{ data.students.length }} siswa
        </span>
      </div>
    </div>

    <!-- Students table (Tanpa Border) -->
    <div class="overflow-hidden rounded-2xl bg-white shadow-2xs">
      <div v-if="filteredStudents.length === 0" class="p-12 text-center">
        <div class="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-slate-50">
          <FunnelIcon class="h-5 w-5 text-slate-400" />
        </div>
        <p class="mb-1 text-sm font-bold text-gray-800">Tidak ada siswa yang cocok</p>
        <p class="text-xs text-gray-500">Coba ubah filter atau kata kunci pencarian.</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-slate-50/80">
            <tr>
              <th class="whitespace-nowrap px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Nama Siswa</th>
              <th class="whitespace-nowrap px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">NISN</th>
              <th class="whitespace-nowrap px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Sub Kelas</th>
              <th class="whitespace-nowrap px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Status</th>
              <th class="whitespace-nowrap px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Durasi</th>
              <th class="whitespace-nowrap px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-gray-500">Skor</th>
              <th class="whitespace-nowrap px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-gray-500">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr
              v-for="s in filteredStudents"
              :key="s.student_id"
              class="transition-colors"
              :class="s.is_blocked ? 'bg-rose-50/40 hover:bg-rose-50/60' : 'hover:bg-gray-50/70'"
            >
              <td class="px-4 py-3 text-left">
                <div class="flex items-center gap-2.5">
                  <span class="h-1.5 w-1.5 shrink-0 rounded-full" :class="STATUS_CONFIG[s.status].dot" />
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="truncate text-sm font-semibold text-gray-800">{{ s.student_name }}</span>
                      <span v-if="s.is_flagged" title="Flagged">
                        <FlagIcon class="h-3.5 w-3.5 text-rose-500" />
                      </span>
                      <span
                        v-if="s.is_blocked"
                        class="inline-flex items-center gap-1 rounded-md bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-700"
                        :title="s.blocked_reason || 'Diblokir'"
                      >
                        <LockClosedIcon class="h-2.5 w-2.5" /> DIBLOKIR
                      </span>
                    </div>
                    <div v-if="s.tab_switch_count > 0" class="text-[10px] text-rose-500">
                      ⚠ {{ s.tab_switch_count }}× pindah tab
                    </div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 text-left">
                <code class="text-[11px] text-gray-500">{{ s.nisn || '—' }}</code>
              </td>
              <td class="px-4 py-3 text-left">
                <span class="text-[11px] text-gray-500">{{ s.class_sub_group_name || '—' }}</span>
              </td>
              <td class="px-4 py-3 text-left">
                <span
                  class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold"
                  :class="[STATUS_CONFIG[s.status].bg, STATUS_CONFIG[s.status].text]"
                >
                  <component :is="STATUS_CONFIG[s.status].icon" class="h-2.5 w-2.5" />
                  {{ STATUS_CONFIG[s.status].label }}
                </span>
              </td>
              <td class="px-4 py-3 text-left">
                <span class="text-[11px] text-gray-500">
                  {{ s.time_spent_seconds ? Math.round(s.time_spent_seconds / 60) + 'm' : s.started_at ? '—' : '—' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <template v-if="s.total_score != null">
                  <div class="flex flex-col items-end">
                    <span
                      class="text-sm font-bold"
                      :class="s.is_passed ? 'text-emerald-600' : s.is_passed === false ? 'text-rose-600' : 'text-gray-800'"
                    >
                      {{ s.total_score }}
                    </span>
                    <span v-if="s.percentage != null" class="text-[10px] text-gray-400">
                      {{ s.percentage.toFixed(1) }}%
                    </span>
                  </div>
                </template>
                <span v-else class="text-xs text-gray-400">—</span>
              </td>
              <td class="px-4 py-3 text-center">
                <div class="flex items-center justify-center gap-1">
                  <button
                    v-if="s.submission_id"
                    type="button"
                    @click="goToSubmission(s.submission_id)"
                    class="inline-grid h-7 w-7 place-items-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100"
                    title="Lihat jawaban"
                  >
                    <EyeIcon class="h-3.5 w-3.5" />
                  </button>

                  <template v-if="s.status === 'in_progress' && s.session_id">
                    <button
                      v-if="s.is_blocked"
                      type="button"
                      :disabled="actionLoading === s.student_id"
                      @click="handleUnblock(s)"
                      class="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-200 disabled:opacity-50"
                      title="Aktifkan kembali"
                    >
                      <ArrowPathIcon v-if="actionLoading === s.student_id" class="h-2.5 w-2.5 animate-spin" />
                      <LockOpenIcon v-else class="h-2.5 w-2.5" />
                      Aktifkan
                    </button>
                    <template v-else>
                      <button
                        type="button"
                        :disabled="actionLoading === s.student_id"
                        @click="warnTarget = s"
                        class="inline-grid h-7 w-7 place-items-center rounded-lg text-amber-600 transition-colors hover:bg-amber-50 disabled:opacity-50"
                        title="Kirim peringatan"
                      >
                        <MegaphoneIcon class="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        :disabled="actionLoading === s.student_id"
                        @click="blockReason = ''; blockTarget = s"
                        class="inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2 py-1 text-[10px] font-bold text-rose-700 hover:bg-rose-200 disabled:opacity-50"
                        title="Blokir siswa"
                      >
                        <LockClosedIcon class="h-2.5 w-2.5" /> Blokir
                      </button>
                    </template>
                  </template>

                  <span
                    v-if="!(s.status === 'in_progress' && s.session_id) && !s.submission_id"
                    class="text-[10px] text-gray-400"
                  >
                    —
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Bottom actions -->
    <div class="flex flex-wrap justify-between gap-3">
      <button
        type="button"
        @click="handleExportCSV"
        class="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-2xs transition-colors hover:bg-gray-50"
      >
        <ArrowDownTrayIcon class="h-4 w-4 text-gray-500" /> Ekspor CSV
      </button>

      <button
        v-if="data.schedule.status !== 'completed' && data.schedule.status !== 'cancelled'"
        type="button"
        @click="confirmClose = true"
        class="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-rose-700"
      >
        <LockClosedIcon class="h-4 w-4" /> Tutup Sesi Sekarang
      </button>
    </div>

    <!-- Modal Confirm Close -->
    <div v-if="confirmClose" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-xs" @click="!closing && (confirmClose = false)"></div>
      <div class="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-3 flex items-start gap-3">
          <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-100">
            <LockClosedIcon class="h-5 w-5 text-rose-600" />
          </div>
          <div>
            <h3 class="text-base font-bold text-gray-800">Tutup Sesi?</h3>
            <p class="text-xs text-gray-500">Siswa yang masih mengerjakan tidak akan bisa submit lagi.</p>
          </div>
        </div>

        <div v-if="data.stats.in_progress > 0" class="mb-4 rounded-xl bg-amber-50 p-3">
          <p class="text-xs font-semibold text-amber-800">⚠ Perhatian</p>
          <p class="mt-0.5 text-[11px] text-amber-700">
            Masih ada <b>{{ data.stats.in_progress }} siswa</b> yang sedang mengerjakan.
            Pastikan mereka sudah dikonfirmasi sebelum sesi ditutup.
          </p>
        </div>

        <div class="flex gap-3">
          <button
            type="button"
            :disabled="closing"
            @click="confirmClose = false"
            class="flex-1 rounded-xl bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-200/80 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="closing"
            @click="handleClose"
            class="flex-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
          >
            {{ closing ? 'Menutup...' : 'Ya, Tutup Sesi' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Block -->
    <div v-if="blockTarget" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-xs" @click="!actionLoading && (blockTarget = null)"></div>
      <div class="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-4 flex items-start gap-3">
          <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-100">
            <LockClosedIcon class="h-5 w-5 text-rose-600" />
          </div>
          <div>
            <h3 class="text-base font-bold text-gray-800">Blokir Siswa?</h3>
            <p class="text-xs text-gray-500">Siswa akan langsung terblokir di detik ini juga (realtime).</p>
          </div>
        </div>

        <div class="mb-4 rounded-xl bg-slate-50 p-3">
          <p class="text-xs text-gray-500">
            <b class="text-gray-800">{{ blockTarget.student_name }}</b><br />
            NISN: {{ blockTarget.nisn || '—' }}
            <template v-if="blockTarget.tab_switch_count > 0">
              <br />
              <span class="text-rose-600">⚠ {{ blockTarget.tab_switch_count }}× pindah tab</span>
            </template>
          </p>
        </div>

        <label class="mb-1.5 block text-xs font-semibold text-gray-800">
          Alasan blokir <span class="text-rose-500">*</span>
        </label>
        <textarea
          v-model="blockReason"
          rows="3"
          placeholder="Contoh: Terdeteksi melihat catatan"
          class="w-full resize-none rounded-xl bg-slate-50/90 px-3 py-2 text-xs text-gray-700 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-rose-500/30"
        ></textarea>

        <div class="mt-5 flex gap-3">
          <button
            type="button"
            :disabled="!!actionLoading"
            @click="blockTarget = null; blockReason = ''"
            class="flex-1 rounded-xl bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-200/80 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="!blockReason.trim() || !!actionLoading"
            @click="handleBlock"
            class="flex-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
          >
            <template v-if="actionLoading === blockTarget.student_id">
              <ArrowPathIcon class="mr-1 inline h-3.5 w-3.5 animate-spin" /> Memblokir...
            </template>
            <template v-else>Ya, Blokir</template>
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Warn -->
    <div v-if="warnTarget" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-xs" @click="!actionLoading && (warnTarget = null)"></div>
      <div class="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-4 flex items-start gap-3">
          <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100">
            <MegaphoneIcon class="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <h3 class="text-base font-bold text-gray-800">Kirim Peringatan</h3>
            <p class="text-xs text-gray-500">Pesan akan muncul langsung di layar siswa (realtime).</p>
          </div>
        </div>

        <div class="mb-4 rounded-xl bg-slate-50 p-3">
          <p class="text-xs text-gray-500">
            Untuk: <b class="text-gray-800">{{ warnTarget.student_name }}</b>
          </p>
        </div>

        <label class="mb-1.5 block text-xs font-semibold text-gray-800">
          Pesan <span class="text-rose-500">*</span>
        </label>
        <textarea
          v-model="warnMessage"
          rows="3"
          placeholder="Contoh: Fokus ke layar, jangan melihat ke samping"
          class="w-full resize-none rounded-xl bg-slate-50/90 px-3 py-2 text-xs text-gray-700 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-amber-500/30"
        ></textarea>

        <div class="mt-3 flex flex-wrap items-center gap-1.5">
          <span class="text-[10px] text-gray-500">Template cepat:</span>
          <button
            v-for="tpl in ['Fokus ke layar ujian', 'Jangan melihat ke samping', 'Jangan berbicara dengan teman', 'Simpan alat komunikasi']"
            :key="tpl"
            type="button"
            @click="warnMessage = tpl"
            class="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600 transition-colors hover:bg-gray-200/80"
          >
            {{ tpl }}
          </button>
        </div>

        <div class="mt-5 flex gap-3">
          <button
            type="button"
            :disabled="!!actionLoading"
            @click="warnTarget = null; warnMessage = ''"
            class="flex-1 rounded-xl bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-200/80 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="!warnMessage.trim() || !!actionLoading"
            @click="handleWarn"
            class="flex-1 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
          >
            <template v-if="actionLoading === warnTarget.student_id">
              <ArrowPathIcon class="mr-1 inline h-3.5 w-3.5 animate-spin" /> Mengirim...
            </template>
            <template v-else>Kirim</template>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>