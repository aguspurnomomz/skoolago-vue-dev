<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import api from '@/lib/api'
import { exportTimetableToExcel, exportTimetableToPDF } from '@/lib/exportHelpers'
import {
  ArrowLeftIcon,
  ArrowDownTrayIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  XMarkIcon,
  BookOpenIcon,
  UserIcon,
  MapPinIcon,
  ComputerDesktopIcon,
  CheckIcon,
  DocumentArrowDownIcon,
  DocumentTextIcon,
  ArrowPathIcon,
  TrashIcon,
  PencilIcon,
} from '@heroicons/vue/24/outline'

const router = useRouter()
const route = useRoute()
const timetableId = route.params.timetableId

const DAYS = [
  { id: 1, label: 'Senin' }, { id: 2, label: 'Selasa' }, { id: 3, label: 'Rabu' },
  { id: 4, label: 'Kamis' }, { id: 5, label: 'Jumat' }, { id: 6, label: 'Sabtu' },
]
const PERIODS = Array.from({ length: 10 }, (_, i) => i + 1)

// --- State ---
const header = ref(null)
const entries = ref([])
const subjects = ref([])
const teachers = ref([])

const loading = ref(true)
const error = ref(null)

// Edit cell modal
const editing = ref(null)
const form = ref({ subject_id: '', teacher_id: '', room: '', notes: '', period_span: 1 })
const saving = ref(false)
const saveError = ref(null)

// Validation
const validating = ref(false)
const conflicts = ref(null)

// Time Slots
const timeSlotsByDay = ref({})
const defaultTimeSlots = ref([])

// Actions State
const activating = ref(false)
const exportingExcel = ref(false)
const exportingPdf = ref(false)

// --- Fetch ---
const fetchData = async () => {
  if (!timetableId) return
  loading.value = true
  error.value = null
  try {
    const [ttRes, subjRes, teachRes] = await Promise.all([
      api.get(`/api/school-admin/timetables/${timetableId}`),
      api.get('/api/school-admin/subjects?is_active=true'),
      api.get('/api/school-admin/teachers'),
    ])
    header.value = ttRes.data.timetable
    entries.value = ttRes.data.entries || []
    subjects.value = subjRes.data.subjects || []
    teachers.value = teachRes.data.teachers || []
    defaultTimeSlots.value = ttRes.data.time_slots || []
    timeSlotsByDay.value = ttRes.data.time_slots_by_day || {}
  } catch (err) {
    error.value = err.response?.data?.error || 'Gagal memuat jadwal'
  } finally {
    loading.value = false
  }
}

onMounted(fetchData)

// --- Actions ---
const handleActivate = async () => {
  if (!confirm('Aktifkan jadwal ini? Jadwal yang sudah aktif tidak dapat diedit lagi.')) return
  activating.value = true
  try {
    await api.patch(`/api/school-admin/timetables/${timetableId}/activate`, {})
    await fetchData()
  } catch (err) {
    alert(err.response?.data?.error || 'Gagal mengaktifkan jadwal')
  } finally {
    activating.value = false
  }
}

const handleExportExcel = async () => {
  if (!header.value) return
  exportingExcel.value = true
  try {
    await exportTimetableToExcel({
      entries: entries.value.map((e) => ({
        day_of_week: e.day_of_week,
        period_start: e.period_start,
        period_end: e.period_end,
        subject_name: e.subject_name_snapshot,
        teacher_name: e.teacher_name,
        room: e.room,
      })),
      defaultTimeSlots: defaultTimeSlots.value,
      timeSlotsByDay: timeSlotsByDay.value,
      days: DAYS,
      periods: PERIODS,
      className: header.value.class_sub_group_id || 'Kelas',
      semester: header.value.semester || '-',
      academicYear: header.value.academic_year_id || '-',
    })
  } catch (err) {
    alert('Gagal export Excel: ' + err)
  } finally {
    exportingExcel.value = false
  }
}

const handleExportPdf = async () => {
  if (!header.value) return
  exportingPdf.value = true
  try {
    await exportTimetableToPDF('timetable-grid', `Jadwal-${header.value.semester || 'Pelajaran'}.pdf`)
  } catch (err) {
    alert('Gagal export PDF: ' + err)
  } finally {
    exportingPdf.value = false
  }
}

const editLabel = computed(() => {
  if (!editing.value) return ''
  const dayName = DAYS.find((d) => d.id === editing.value.day)?.label || ''
  const time = getPeriodLabel(editing.value.day, editing.value.period).time
  return `${dayName}, ${time}`
})

// Grid Map
const grid = computed(() => {
  const map = {}
  for (const day of DAYS) {
    for (const p of PERIODS) map[`${day.id}-${p}`] = null
  }
  for (const e of entries.value) {
    for (let p = e.period_start; p <= e.period_end; p++) {
      map[`${e.day_of_week}-${p}`] = e
    }
  }
  return map
})

const openEditCell = (day, period) => {
  if (header.value?.status !== 'draft') return
  
  const existing = grid.value[`${day}-${period}`] ?? null 
  
  editing.value = { day, period, entry: existing }
  saveError.value = null
  
  if (existing) {
    form.value = {
      subject_id: existing.subject_id || '',
      teacher_id: existing.teacher_id || '',
      room: existing.room || '',
      notes: existing.notes || '',
      period_span: existing.period_end - existing.period_start + 1,
    }
  } else {
    form.value = { subject_id: '', teacher_id: '', room: '', notes: '', period_span: 1 }
  }
}

const handleSaveCell = async () => {
  if (!editing.value) return
  if (!form.value.subject_id) { saveError.value = 'Mata pelajaran wajib dipilih'; return }

  saving.value = true
  saveError.value = null
  try {
    const periodEnd = editing.value.period + form.value.period_span - 1

    if (editing.value.entry) {
      await api.delete(`/api/school-admin/timetables/${timetableId}/entries/${editing.value.entry.id}`)
    }

    for (let p = editing.value.period; p <= periodEnd; p++) {
      const occupied = grid.value[`${editing.value.day}-${p}`]
      if (occupied && occupied.id !== editing.value.entry?.id) {
        saveError.value = `Slot hari ${DAYS.find((d) => d.id === editing.value.day)?.label} jam ${p} sudah terisi.`
        saving.value = false
        return
      }
    }

    await api.post(`/api/school-admin/timetables/${timetableId}/entries`, {
      timetable_id: timetableId,
      day_of_week: editing.value.day,
      period_start: editing.value.period,
      period_end: periodEnd,
      subject_id: form.value.subject_id,
      teacher_id: form.value.teacher_id,
      room: form.value.room,
      notes: form.value.notes,
    })

    editing.value = null
    await fetchData()
  } catch (err) {
    saveError.value = err.response?.data?.error || 'Gagal menyimpan'
  } finally {
    saving.value = false
  }
}

const handleDeleteEntry = async () => {
  if (!editing.value?.entry) return
  if (!confirm('Hapus baris jadwal ini?')) return

  saving.value = true
  saveError.value = null
  try {
    await api.delete(`/api/school-admin/timetables/${timetableId}/entries/${editing.value.entry.id}`)
    editing.value = null
    await fetchData()
  } catch (err) {
    saveError.value = err.response?.data?.error || 'Gagal menghapus'
  } finally {
    saving.value = false
  }
}

const handleValidate = async () => {
  validating.value = true
  conflicts.value = null
  try {
    const res = await api.post(`/api/school-admin/timetables/${timetableId}/validate`, {})
    conflicts.value = res.data.conflicts || []
  } catch (err) {
    alert(err.response?.data?.error || 'Gagal validasi')
  } finally {
    validating.value = false
  }
}

const getPeriodLabel = (dayId, period) => {
  const daySlots = timeSlotsByDay.value[String(dayId)] || []
  const slot = daySlots.find((s) => s.period_number === period)
  if (slot) return { time: `${slot.start_time} - ${slot.end_time}`, isBreak: slot.is_break, isOverride: slot.is_override }
  
  const defSlot = defaultTimeSlots.value.find((s) => s.period_number === period)
  if (defSlot) return { time: `${defSlot.start_time} - ${defSlot.end_time}`, isBreak: defSlot.is_break, isOverride: false }
  
  return { time: `Jam ${period}`, isBreak: false, isOverride: false }
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <!-- Loading -->
    <div v-if="loading" class="flex items-center justify-center p-12">
      <ArrowPathIcon class="w-8 h-8 animate-spin text-green-600" />
    </div>

    <!-- Error -->
    <div v-else-if="error || !header" class="flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
      <ExclamationCircleIcon class="w-8 h-8 text-rose-600" />
      <p class="text-sm font-medium text-rose-700">{{ error || 'Jadwal tidak ditemukan' }}</p>
      <button @click="router.push('/dashboard/timetables-management/timetables')" class="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white">Kembali</button>
    </div>

    <!-- Content -->
    <template v-else>
      <!-- Header -->
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-3">
          <button @click="router.push('/dashboard/timetables-management/timetables')" class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50">
            <ArrowLeftIcon class="w-5 h-5" />
          </button>
          <div>
            <h1 class="text-lg font-bold text-gray-800 sm:text-xl">Editor Jadwal</h1>
            <p class="text-xs text-gray-500 flex items-center gap-2">
              Semester {{ header.semester }}
              <span class="mx-1">·</span>
              Status:
              <span :class="['px-2 py-0.5 rounded-full font-semibold', header.status === 'draft' ? 'bg-amber-100 text-amber-700' : header.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600']">
                {{ header.status.toUpperCase() }}
              </span>
            </p>
          </div>
        </div>

        <div class="flex flex-wrap gap-2">
          <button @click="handleExportExcel" :disabled="exportingExcel || loading" class="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
            <ArrowPathIcon v-if="exportingExcel" class="w-4 h-4 animate-spin" />
            <DocumentArrowDownIcon v-else class="w-4 h-4 text-emerald-600" />
            Excel
          </button>
          <button @click="handleExportPdf" :disabled="exportingPdf || loading" class="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
            <ArrowPathIcon v-if="exportingPdf" class="w-4 h-4 animate-spin" />
            <DocumentTextIcon v-else class="w-4 h-4 text-rose-600" />
            PDF
          </button>
          <button @click="handleValidate" :disabled="validating" class="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
            <ArrowPathIcon v-if="validating" class="w-4 h-4 animate-spin" />
            <CheckCircleIcon v-else class="w-4 h-4" />
            Cek Bentrok
          </button>

          <button v-if="header.status === 'draft'" @click="handleActivate" :disabled="activating" class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60">
            <ArrowPathIcon v-if="activating" class="w-4 h-4 animate-spin" />
            <CheckIcon v-else class="w-4 h-4" />
            {{ activating ? 'Memproses...' : 'Aktifkan Jadwal' }}
          </button>
        </div>
      </div>

      <!-- Validation results -->
      <div v-if="conflicts !== null" :class="['rounded-xl border p-3 text-sm', conflicts.length === 0 ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-800']">
        <div v-if="conflicts.length === 0" class="flex items-center gap-2">
          <CheckCircleIcon class="w-5 h-5" /> Tidak ada bentrok guru. Jadwal valid.
        </div>
        <div v-else>
          <p class="mb-2 flex items-center gap-2 font-semibold"><ExclamationCircleIcon class="w-5 h-5" /> {{ conflicts.length }} bentrok ditemukan:</p>
          <ul class="ml-6 list-disc space-y-1 text-xs">
            <li v-for="(c, i) in conflicts" :key="i">Hari {{ DAYS.find((d) => d.id === c.day)?.label }} jam {{ c.period }} — {{ c.message }}</li>
          </ul>
        </div>
      </div>

      <!-- Grid -->
      <div id="timetable-grid" class="overflow-hidden rounded-2xl border border-gray-200 bg-white p-4">
        <!-- Kop Cetak -->
        <div class="mb-4 border-b border-gray-200 pb-3 text-center">
          <h2 class="text-base font-bold text-gray-800">JADWAL PELAJARAN</h2>
          <p class="text-xs text-gray-500">Semester {{ header.semester }} · Tahun Pelajaran {{ header.academic_year_id || '-' }}</p>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[900px] border-collapse text-xs">
            <thead>
              <tr class="bg-gray-50/60">
                <th class="w-32 border-b border-r border-gray-200 px-2 py-2 text-left font-semibold text-gray-500">Jam</th>
                <th v-for="d in DAYS" :key="d.id" class="border-b border-r border-gray-200 px-2 py-2 text-center font-semibold text-gray-800 last:border-r-0">{{ d.label }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in PERIODS" :key="p">
                <td class="border-b border-r border-gray-200 bg-gray-50/30 px-2 py-1.5 text-center text-[11px] font-semibold text-gray-500">JP {{ p }}</td>
                <template v-for="d in DAYS" :key="`${d.id}-${p}`">
                  <!-- Skip render jika cell merupakan bagian dari rowSpan (bukan start) -->
                  <td v-if="grid[`${d.id}-${p}`] && grid[`${d.id}-${p}`].period_start !== p" style="display: none;"></td>
                  <td
                    v-else
                    :rowspan="grid[`${d.id}-${p}`] ? grid[`${d.id}-${p}`].period_end - grid[`${d.id}-${p}`].period_start + 1 : 1"
                    :class="['border-b border-r border-gray-200 p-1 align-top last:border-r-0', getPeriodLabel(d.id, p).isBreak ? 'bg-amber-50/50' : '']"
                  >
                    <div v-if="!grid[`${d.id}-${p}`]" :class="['mb-1 text-[10px] font-medium text-center', getPeriodLabel(d.id, p).isBreak ? 'text-amber-600 font-bold' : 'text-gray-500', getPeriodLabel(d.id, p).isOverride ? 'text-amber-700' : '']">
                      <ComputerDesktopIcon v-if="getPeriodLabel(d.id, p).isBreak" class="w-3 h-3 inline mr-1" />
                      {{ getPeriodLabel(d.id, p).time }}
                      <span v-if="getPeriodLabel(d.id, p).isOverride" class="ml-1 text-[8px] bg-amber-200 text-amber-800 px-1 rounded">Khusus</span>
                    </div>

                    <button
                      type="button"
                      @click="openEditCell(d.id, p)"
                      :disabled="header.status !== 'draft'"
                      :class="[
                        'flex h-full min-h-[40px] w-full flex-col items-start gap-0.5 rounded-lg p-1.5 text-left transition',
                        grid[`${d.id}-${p}`] ? 'bg-green-50/60' : getPeriodLabel(d.id, p).isBreak ? 'bg-transparent' : '',
                        header.status === 'draft' ? 'hover:bg-green-50 cursor-pointer' : 'cursor-default opacity-80'
                      ]"
                    >
                      <template v-if="grid[`${d.id}-${p}`]">
                        <div class="mb-1 flex w-full items-center justify-between text-[10px] font-medium text-green-700">
                          <span>{{ getPeriodLabel(d.id, p).time }}</span>
                          <span v-if="getPeriodLabel(d.id, p).isOverride" class="text-[8px] bg-amber-200 text-amber-800 px-1 rounded">Khusus</span>
                        </div>
                        <span class="text-[11px] font-semibold text-green-800">{{ grid[`${d.id}-${p}`].subject_name_snapshot || 'Mapel' }}</span>
                        <span v-if="grid[`${d.id}-${p}`].teacher_name" class="text-[10px] text-gray-500 line-clamp-1">{{ grid[`${d.id}-${p}`].teacher_name }}</span>
                        <span v-if="grid[`${d.id}-${p}`].room" class="flex items-center gap-0.5 text-[10px] text-gray-400">
                          <MapPinIcon class="w-3 h-3" />
                          {{ grid[`${d.id}-${p}`].room }}
                        </span>
                      </template>
                      <template v-else-if="header.status === 'draft'">
                        <span class="text-[10px] text-gray-400 mt-auto mx-auto">+ Tambah</span>
                      </template>
                    </button>
                  </td>
                </template>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ===================== MODAL EDIT CELL ===================== -->
      <div v-if="editing" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="!saving && (editing = null)" />
        <div class="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
          <button @click="!saving && (editing = null)" class="absolute right-4 top-4 text-gray-400 hover:text-gray-600">
            <XMarkIcon class="w-5 h-5" />
          </button>

          <h3 class="mb-1 text-base font-bold text-gray-800">
            {{ editing.entry ? 'Edit Jadwal' : 'Tambah Jadwal' }}
          </h3>
          <p class="mb-4 text-xs text-gray-500">
             {{ editLabel }}
          </p>

          <div v-if="saveError" class="mb-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
            <ExclamationCircleIcon class="w-4 h-4 mt-0.5 shrink-0" />
            <span>{{ saveError }}</span>
          </div>

          <div class="space-y-3">
            <div>
              <label class="mb-1 flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                <BookOpenIcon class="w-4 h-4" /> Mata Pelajaran <span class="text-rose-500">*</span>
              </label>
              <select v-model="form.subject_id" class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-500">
                <option value="">— Pilih Mapel —</option>
                <option v-for="s in subjects" :key="s.id" :value="s.id">{{ s.name }} {{ s.code ? `(${s.code})` : '' }}</option>
              </select>
            </div>

            <div>
              <label class="mb-1 flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                <UserIcon class="w-4 h-4" /> Guru (opsional)
              </label>
              <select v-model="form.teacher_id" class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-500">
                <option value="">— Pilih Guru —</option>
                <option v-for="t in teachers" :key="t.teacher_id" :value="t.teacher_id">{{ t.nama_guru }}</option>
              </select>
            </div>

            <div>
              <label class="mb-1 flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                <MapPinIcon class="w-4 h-4" /> Ruang (opsional)
              </label>
              <input v-model="form.room" type="text" placeholder="mis. Lab IPA, Ruang 6A" class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-500" />
            </div>

            <div>
              <label class="mb-1 block text-xs font-semibold text-gray-700">Durasi (JP)</label>
              <select v-model.number="form.period_span" class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-500">
                <option :value="1">1 JP</option>
                <option :value="2">2 JP (blok)</option>
                <option :value="3">3 JP (blok)</option>
              </select>
            </div>

            <div>
              <label class="mb-1 block text-xs font-semibold text-gray-700">Catatan (opsional)</label>
              <input v-model="form.notes" type="text" class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-500" />
            </div>
          </div>

          <div class="mt-5 flex gap-2">
            <button v-if="editing.entry" @click="handleDeleteEntry" :disabled="saving" class="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60">
              <TrashIcon class="w-4 h-4" /> Hapus
            </button>
            <button @click="editing = null" :disabled="saving" class="flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
              Batal
            </button>
            <button @click="handleSaveCell" :disabled="saving" class="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60">
              <ArrowPathIcon v-if="saving" class="w-4 h-4 animate-spin" />
              <CheckIcon v-else class="w-4 h-4" />
              {{ saving ? 'Menyimpan...' : 'Simpan' }}
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>