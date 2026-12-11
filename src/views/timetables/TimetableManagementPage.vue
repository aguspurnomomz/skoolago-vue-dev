<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/lib/api'
import {
  CalendarIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  PencilIcon,
  TrashIcon,
  XMarkIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'

// --- State ---
const router = useRouter()
const timetables = ref([])
const academicYears = ref([])
const subClasses = ref([])
const loading = ref(true)
const error = ref(null)
const search = ref('')
const filterAcademicYear = ref('')

// Modal Create
const showCreate = ref(false)
const creating = ref(false)
const createError = ref(null)
const formData = ref({ class_sub_group_id: '', academic_year_id: '', notes: '' })

// Delete
const deleteTarget = ref(null)
const deleting = ref(false)

// --- Fetch Data ---
const fetchData = async () => {
  loading.value = true
  error.value = null
  try {
    const [ttRes, ayRes, scRes] = await Promise.all([
      api.get('/api/school-admin/timetables'),
      api.get('/api/school-admin/academic-years'),
      api.get('/api/school-admin/sub-classes'),
    ])
    timetables.value = ttRes.data.timetables || []
    academicYears.value = ayRes.data.academic_years || []
    subClasses.value = scRes.data.sub_classes || []
  } catch (err) {
    error.value = err.response?.data?.error || err.message || 'Gagal memuat data'
  } finally {
    loading.value = false
  }
}

onMounted(fetchData)

// --- Computed ---
const filteredTimetables = computed(() => {
  return timetables.value.filter((t) => {
    if (search.value) {
      const q = search.value.toLowerCase()
      if (
        !t.class_sub_group_name?.toLowerCase().includes(q) &&
        !t.class_group_name?.toLowerCase().includes(q) &&
        !t.academic_year_name?.toLowerCase().includes(q)
      ) return false
    }
    if (filterAcademicYear.value && t.academic_year_id !== filterAcademicYear.value) return false
    return true
  })
})

// --- Actions ---
const handleCreate = async () => {
  if (!formData.value.class_sub_group_id || !formData.value.academic_year_id) {
    createError.value = 'Sub kelas dan tahun akademik wajib diisi'
    return
  }
  creating.value = true
  createError.value = null
  try {
    const subClass = subClasses.value.find((s) => s.id === formData.value.class_sub_group_id)
    const selectedAcademicYear = academicYears.value.find((ay) => ay.id === formData.value.academic_year_id)

    const res = await api.post('/api/school-admin/timetables', {
      class_sub_group_id: formData.value.class_sub_group_id,
      class_group_id: subClass?.class_group_id || '',
      academic_year_id: formData.value.academic_year_id,
      semester: selectedAcademicYear?.semester || 'Ganjil',
      notes: formData.value.notes,
    })

    showCreate.value = false
    formData.value = { class_sub_group_id: '', academic_year_id: '', notes: '' }
    router.push(`/school-admin/dashboard/timetables/${res.data.id}`)
  } catch (err) {
    createError.value = err.response?.data?.error || 'Gagal membuat jadwal'
  } finally {
    creating.value = false
  }
}

const handleDelete = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await api.delete(`/api/school-admin/timetables/${deleteTarget.value.id}`)
    deleteTarget.value = null
    fetchData()
  } catch (err) {
    alert(err.response?.data?.error || 'Gagal menghapus jadwal')
  } finally {
    deleting.value = false
  }
}

const statusBadge = (status) => {
  const map = {
    draft: 'bg-amber-100 text-amber-700',
    active: 'bg-emerald-100 text-emerald-700',
    archived: 'bg-slate-100 text-slate-600',
  }
  return map[status] || 'bg-slate-100 text-slate-600'
}

const statusLabel = (status) => {
  const map = {
    draft: 'Draft',
    active: 'Aktif',
    archived: 'Diarsipkan',
  }
  return map[status] || status
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Header -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="flex items-center gap-2 text-xl font-bold text-gray-800 sm:text-2xl">
          <CalendarIcon class="w-6 h-6 text-green-600" />
          Jadwal Pelajaran
        </h1>
        <p class="mt-1 text-sm text-gray-500">Kelola jadwal pelajaran per sub-kelas. Tambahkan mapel ke setiap slot hari × jam.</p>
      </div>
      <button @click="showCreate = true; createError = null" class="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 transition">
        <PlusIcon class="w-5 h-5" /> Buat Jadwal Baru
      </button>
    </div>

    <!-- Filter -->
    <div class="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center">
      <div class="relative flex-1">
        <MagnifyingGlassIcon class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input v-model="search" type="text" placeholder="Cari sub kelas / kelas / tahun akademik..." class="w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 py-2 text-sm outline-none focus:border-green-500" />
      </div>
      <div class="flex items-center gap-2">
        <FunnelIcon class="w-4 h-4 text-gray-500" />
        <select v-model="filterAcademicYear" class="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-500">
          <option value="">Semua Tahun</option>
          <option v-for="ay in academicYears" :key="ay.id" :value="ay.id">{{ ay.name }} — {{ ay.semester }}</option>
        </select>
      </div>
    </div>

    <!-- Error -->
    <div v-if="error" class="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
      <ExclamationCircleIcon class="w-5 h-5 shrink-0" />
      <span>{{ error }}</span>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex items-center justify-center rounded-2xl border border-gray-200 bg-white p-12">
      <ArrowPathIcon class="w-8 h-8 animate-spin text-green-600" />
    </div>

    <!-- Empty -->
    <div v-else-if="filteredTimetables.length === 0" class="flex flex-col items-center gap-3 rounded-2xl border border-gray-200 bg-white p-12 text-center">
      <CalendarIcon class="w-12 h-12 text-gray-300" />
      <p class="text-sm font-medium text-gray-800">Belum ada jadwal pelajaran</p>
      <p class="text-xs text-gray-500">Klik "Buat Jadwal Baru" untuk memulai menyusun jadwal.</p>
    </div>

    <!-- Table -->
    <div v-else class="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-gray-50/50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 border-b border-gray-200">
            <tr>
              <th class="px-4 py-3">Sub Kelas</th>
              <th class="px-4 py-3">Kelas</th>
              <th class="px-4 py-3">Tahun / Semester</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Dibuat</th>
              <th class="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="t in filteredTimetables" :key="t.id" class="hover:bg-gray-50/50">
              <td class="px-4 py-3 font-medium text-gray-800">{{ t.class_sub_group_name || '-' }}</td>
              <td class="px-4 py-3 text-gray-500">{{ t.class_group_name || '-' }}</td>
              <td class="px-4 py-3 text-gray-500">{{ t.academic_year_name || '-' }} — {{ t.semester }}</td>
              <td class="px-4 py-3">
                <span :class="['inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold', statusBadge(t.status)]">{{ statusLabel(t.status) }}</span>
              </td>
              <td class="px-4 py-3 text-xs text-gray-500">{{ new Date(t.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) }}</td>
              <td class="px-4 py-3">
                <div class="flex items-center justify-end gap-1">
                  <button 
                    @click="router.push({ name: 'TimeTableEditor', params: { timetableId: t.id } })"
                    class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-green-50 hover:text-green-600" 
                    title="Lihat / Edit"
                    >
                    <PencilIcon class="w-4 h-4" />
                  </button>
                  <button @click="deleteTarget = t" class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-rose-50 hover:text-rose-600" title="Hapus">
                    <TrashIcon class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Create -->
    <div v-if="showCreate" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="!creating && (showCreate = false)" />
      <div class="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <button @click="!creating && (showCreate = false)" class="absolute right-4 top-4 text-gray-400 hover:text-gray-600"><XMarkIcon class="w-5 h-5" /></button>
        <h3 class="mb-1 text-lg font-bold text-gray-800">Buat Jadwal Baru</h3>
        <p class="mb-5 text-sm text-gray-500">Pilih sub kelas dan tahun akademik. Anda dapat menambahkan baris jadwal setelah ini.</p>
        
        <div v-if="createError" class="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
          <ExclamationCircleIcon class="w-4 h-4 shrink-0 mt-0.5" />
          <span>{{ createError }}</span>
        </div>

        <div class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-700">Sub Kelas <span class="text-rose-500">*</span></label>
            <select v-model="formData.class_sub_group_id" class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-500">
              <option value="">— Pilih Sub Kelas —</option>
              <option v-for="s in subClasses" :key="s.id" :value="s.id">{{ s.class_group_name }} — {{ s.name }} {{ s.code ? `(${s.code})` : '' }}</option>
            </select>
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-700">Tahun Akademik <span class="text-rose-500">*</span></label>
            <select v-model="formData.academic_year_id" class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-500">
              <option value="">— Pilih Tahun Akademik —</option>
              <option v-for="ay in academicYears" :key="ay.id" :value="ay.id">{{ ay.name }} — {{ ay.semester }} {{ ay.is_active ? '(Aktif)' : '' }}</option>
            </select>
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-700">Catatan (opsional)</label>
            <textarea v-model="formData.notes" rows="2" class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-500" placeholder="Catatan tambahan..."></textarea>
          </div>
        </div>

        <div class="mt-6 flex gap-3">
          <button @click="showCreate = false" :disabled="creating" class="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">Batal</button>
          <button @click="handleCreate" :disabled="creating" class="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60">
            <ArrowPathIcon v-if="creating" class="w-4 h-4 animate-spin" />
            {{ creating ? 'Menyimpan...' : 'Buat Jadwal' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Delete -->
    <div v-if="deleteTarget" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="!deleting && (deleteTarget = null)" />
      <div class="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <h3 class="mb-2 text-lg font-bold text-gray-800">Hapus Jadwal?</h3>
        <p class="mb-6 text-sm text-gray-500">
          Jadwal untuk <strong>{{ deleteTarget.class_sub_group_name }}</strong> ({{ deleteTarget.academic_year_name }} — {{ deleteTarget.semester }}) akan dihapus beserta semua baris jadwal di dalamnya.
        </p>
        <div class="flex gap-3">
          <button @click="deleteTarget = null" :disabled="deleting" class="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">Batal</button>
          <button @click="handleDelete" :disabled="deleting" class="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60">
            <ArrowPathIcon v-if="deleting" class="w-4 h-4 animate-spin" />
            {{ deleting ? 'Menghapus...' : 'Ya, Hapus' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>