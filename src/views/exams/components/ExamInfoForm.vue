<script>
import { useRouter } from 'vue-router'
import axios from 'axios'
import {
  FlagIcon,
  ExclamationCircleIcon,
  PlusIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'
import { supabase } from '../../../lib/supabase'

const FALLBACK_SUBJECTS = [
  'Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'IPA', 'IPS',
  'PPKn', 'Seni Budaya', 'PJOK', 'Informatika', 'Prakarya',
].map((name, i) => ({
  id: `fallback-${i}`,
  name,
  code: null,
  description: '',
  category: 'wajib',
  is_active: true,
  created_at: '',
  updated_at: '',
  teacher_count: 0,
}))

const EXAM_TYPES = [
  { value: 'regular', label: 'Ulangan Harian' },
  { value: 'quiz', label: 'Quiz' },
  { value: 'uts', label: 'UTS' },
  { value: 'uas', label: 'UAS' },
  { value: 'tryout', label: 'Try Out' },
  { value: 'remedial', label: 'Remedial' },
]

const PHASES = ['Fase A', 'Fase B', 'Fase C', 'Fase D', 'Fase E', 'Fase F']

const CATEGORY_LABEL = {
  wajib: 'Wajib',
  mulok: 'Muatan Lokal',
  pilihan: 'Pilihan',
}

export default {
  name: 'ExamInfoForm',

  components: {
    FlagIcon,
    ExclamationCircleIcon,
    PlusIcon,
    ArrowPathIcon,
  },

  props: {
    data: {
      type: Object,
      required: true,
    },
  },

  emits: ['change', 'next'],

  setup() {
    const router = useRouter()
    return { router }
  },

  data() {
    return {
      apiUrl: import.meta.env.VITE_API_URL,
      classes: [],
      loadingClasses: true,
      subjects: [],
      loadingSubjects: true,
      subjectsError: null,
      usingFallback: false,

      EXAM_TYPES,
      PHASES,
      CATEGORY_LABEL,
    }
  },

  computed: {
    selectedSubject() {
      return this.subjects.find((s) => s.name === this.data.subject)
    },
    canContinue() {
      return (
        !!this.data.title?.trim() &&
        !!this.data.subject &&
        Number(this.data.duration_minutes) > 0 &&
        (this.data.targets || []).length > 0
      )
    },
    subjectsEmpty() {
      return !this.loadingSubjects && !this.usingFallback && this.subjects.length === 0
    },
  },

  watch: {
    subjects: {
      handler(list) {
        if (!this.data.subject && list.length === 1 && !this.loadingSubjects) {
          this.setField('subject', list[0].name)
        }
      },
      immediate: true,
    },
    loadingSubjects(val) {
      if (!val && !this.data.subject && this.subjects.length === 1) {
        this.setField('subject', this.subjects[0].name)
      }
    },
  },

  mounted() {
    this.fetchSubjects()
    this.fetchClasses()
  },

  methods: {
    async fetchSubjects() {
      this.loadingSubjects = true
      this.subjectsError = null
      this.usingFallback = false

      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session?.access_token) {
          throw new Error('Sesi tidak valid. Silakan login ulang.')
        }

        const res = await axios.get(`${this.apiUrl}/api/school-admin/subjects`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })

        const list = res.data?.subjects ?? []
        const active = list
          .filter((s) => s.is_active)
          .sort((a, b) => a.name.localeCompare(b.name, 'id'))

        this.subjects = active
      } catch (e) {
        console.error('[ExamInfoForm] Gagal memuat mapel:', e)
        this.subjectsError =
          e?.response?.data?.error || e?.message || 'Gagal memuat mata pelajaran'
        this.subjects = FALLBACK_SUBJECTS
        this.usingFallback = true
      } finally {
        this.loadingSubjects = false
      }
    },

    async fetchClasses() {
      this.loadingClasses = true
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const res = await axios.get(`${this.apiUrl}/api/school-admin/exams/target-options`, {
          headers: { Authorization: `Bearer ${session?.access_token}` },
        })
        this.classes = res.data.classes || []
      } catch (e) {
        console.error('Gagal memuat kelas:', e)
      } finally {
        this.loadingClasses = false
      }
    },

    setField(field, value) {
      this.$emit('change', { ...this.data, [field]: value })
    },

    toggleSubClass(classGroupID, subClassID) {
      const targets = this.data.targets || []
      const exists = targets.some(
        (t) => t.class_group_id === classGroupID && t.class_sub_group_id === subClassID
      )
      const nextTargets = exists
        ? targets.filter(
            (t) => !(t.class_group_id === classGroupID && t.class_sub_group_id === subClassID)
          )
        : [...targets, { class_group_id: classGroupID, class_sub_group_id: subClassID }]

      this.setField('targets', nextTargets)
    },

    isSubClassSelected(classGroupID, subClassID) {
      return (this.data.targets || []).some(
        (t) => t.class_group_id === classGroupID && t.class_sub_group_id === subClassID
      )
    },

    goToSubjects() {
      this.router.push('/school-admin/dashboard/subjects')
    },
  },
}
</script>

<template>
  <div class="space-y-6 rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
    <!-- Judul -->
    <div>
      <label class="mb-1.5 block text-xs font-semibold text-gray-800">
        Judul Ujian <span class="text-rose-500">*</span>
      </label>
      <input
        type="text"
        :value="data.title || ''"
        @input="setField('title', $event.target.value)"
        placeholder="Contoh: UTS Matematika Kelas 8 Ganjil"
        class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500 focus:ring-2 focus:ring-green-500/15"
      />
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <!-- Mata Pelajaran -->
      <div>
        <label class="mb-1.5 flex items-center gap-1 text-xs font-semibold text-gray-800">
          Mata Pelajaran <span class="text-rose-500">*</span>
          <span
            v-if="usingFallback"
            class="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-700"
          >
            Fallback
          </span>
        </label>

        <div class="relative">
          <select
            :value="data.subject || ''"
            @change="setField('subject', $event.target.value)"
            :disabled="loadingSubjects || subjectsEmpty"
            class="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-gray-800 outline-none transition-colors focus:border-green-500 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400"
          >
            <option value="">
              {{
                loadingSubjects
                  ? 'Memuat mata pelajaran...'
                  : subjectsEmpty
                  ? 'Belum ada mata pelajaran'
                  : '-- Pilih Mata Pelajaran --'
              }}
            </option>
            <option v-for="s in subjects" :key="s.id" :value="s.name">
              {{ s.name }}{{ s.code ? ` (${s.code})` : '' }}
            </option>
          </select>

          <ArrowPathIcon
            v-if="loadingSubjects"
            class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-green-600"
          />
        </div>

        <div v-if="selectedSubject && !loadingSubjects" class="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span class="rounded bg-gray-100 px-1.5 py-0.5 text-[9px] font-semibold text-gray-600">
            {{ CATEGORY_LABEL[selectedSubject.category] || selectedSubject.category }}
          </span>
          <span v-if="selectedSubject.teacher_count > 0" class="text-[10px] text-gray-500">
            · {{ selectedSubject.teacher_count }} guru pengampu
          </span>
        </div>

        <div v-if="usingFallback" class="mt-1.5 flex items-start gap-1 text-[10px] text-amber-700">
          <ExclamationCircleIcon class="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span class="flex-1">
            {{ subjectsError || 'Gagal memuat dari server. Memakai daftar default.' }}
          </span>
          <button
            type="button"
            @click="fetchSubjects"
            class="shrink-0 font-semibold underline hover:text-amber-900"
          >
            Coba lagi
          </button>
        </div>

        <div v-if="subjectsEmpty" class="mt-1.5 rounded-lg border border-amber-200/80 bg-amber-50 p-2.5">
          <p class="text-[10px] text-amber-800">
            Sekolah Anda belum memiliki mata pelajaran.
          </p>
          <button
            type="button"
            @click="goToSubjects"
            class="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 underline hover:text-amber-900"
          >
            <PlusIcon class="h-3 w-3" /> Tambah Mata Pelajaran
          </button>
        </div>
      </div>

      <!-- Tipe Ujian -->
      <div>
        <label class="mb-1.5 block text-xs font-semibold text-gray-800">
          Tipe Ujian
        </label>
        <select
          :value="data.exam_type || 'regular'"
          @change="setField('exam_type', $event.target.value)"
          class="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
        >
          <option v-for="t in EXAM_TYPES" :key="t.value" :value="t.value">
            {{ t.label }}
          </option>
        </select>
      </div>

      <!-- Kelas -->
      <div>
        <label class="mb-1.5 block text-xs font-semibold text-gray-800">
          Kelas
        </label>
        <input
          type="text"
          :value="data.grade_level || ''"
          @input="setField('grade_level', $event.target.value)"
          placeholder="8"
          class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
        />
      </div>
    </div>

    <!-- Fase / Durasi / KKM / Tahun Akademik -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-4">
      <div>
        <label class="mb-1.5 block text-xs font-semibold text-gray-800">
          Fase
        </label>
        <select
          :value="data.phase || ''"
          @change="setField('phase', $event.target.value)"
          class="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
        >
          <option value="">-- Pilih --</option>
          <option v-for="p in PHASES" :key="p" :value="p">
            {{ p }}
          </option>
        </select>
      </div>

      <div>
        <label class="mb-1.5 block text-xs font-semibold text-gray-800">
          Durasi (menit) <span class="text-rose-500">*</span>
        </label>
        <input
          type="number"
          min="1"
          :value="data.duration_minutes || 60"
          @input="setField('duration_minutes', parseInt($event.target.value, 10) || 0)"
          class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
        />
      </div>

      <div>
        <label class="mb-1.5 block text-xs font-semibold text-gray-800">
          KKM
        </label>
        <input
          type="number"
          :value="data.passing_score ?? 70"
          @input="setField('passing_score', parseFloat($event.target.value) || 0)"
          class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
        />
      </div>

      <div>
        <label class="mb-1.5 block text-xs font-semibold text-gray-800">
          Tahun Akademik
        </label>
        <input
          type="text"
          :value="data.academic_year_id || ''"
          @input="setField('academic_year_id', $event.target.value)"
          placeholder="(opsional, isi UUID)"
          class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
        />
      </div>
    </div>

    <div>
      <label class="mb-1.5 block text-xs font-semibold text-gray-800">
        Deskripsi
      </label>
      <textarea
        rows="3"
        :value="data.description || ''"
        @input="setField('description', $event.target.value)"
        placeholder="Deskripsi singkat ujian (opsional)"
        class="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
      />
    </div>

    <!-- Target Kelas -->
    <div class="rounded-xl border border-gray-200/75 bg-gray-50/40 p-5">
      <div class="mb-4 flex items-center gap-2">
        <FlagIcon class="h-4 w-4 text-green-600" />
        <h3 class="text-sm font-bold text-gray-800">
          Target Kelas <span class="text-rose-500">*</span>
        </h3>
        <span class="text-xs text-gray-500">
          ({{ data.targets?.length || 0 }} sub kelas dipilih)
        </span>
      </div>

      <div v-if="loadingClasses" class="flex items-center justify-center gap-2 py-4 text-xs text-gray-500">
        <ArrowPathIcon class="h-4 w-4 animate-spin" />
        Memuat kelas...
      </div>

      <div v-else-if="classes.length === 0" class="rounded-xl border border-dashed border-gray-200 bg-white p-6 text-center">
        <p class="text-xs text-gray-500">
          Belum ada kelas. Tambahkan kelas terlebih dahulu di menu <b>Kelola Kelas</b>.
        </p>
      </div>

      <div v-else class="space-y-3">
        <div
          v-for="c in classes"
          :key="c.class_group_id"
          class="rounded-xl border border-gray-200/80 bg-white p-3.5 shadow-2xs"
        >
          <div class="mb-2.5 flex items-center justify-between gap-2">
            <div>
              <span class="text-sm font-semibold text-gray-800">{{ c.class_group_name }}</span>
              <span class="ml-2 rounded-md bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                {{ c.level }} • {{ c.class_type }}
              </span>
            </div>
            <span class="text-[11px] text-gray-500">
              {{ c.academic_year_name }} • {{ c.semester }}
            </span>
          </div>

          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <label
              v-for="sub in c.sub_classes || []"
              :key="sub.id"
              class="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors"
              :class="
                isSubClassSelected(c.class_group_id, sub.id)
                  ? 'border-green-500 bg-green-50/70 font-semibold text-green-700'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-green-500/40'
              "
            >
              <input
                type="checkbox"
                class="sr-only"
                :checked="isSubClassSelected(c.class_group_id, sub.id)"
                @change="toggleSubClass(c.class_group_id, sub.id)"
              />
              <span
                class="grid h-4 w-4 shrink-0 place-items-center rounded border text-[10px]"
                :class="
                  isSubClassSelected(c.class_group_id, sub.id)
                    ? 'border-green-600 bg-green-600 text-white'
                    : 'border-gray-300'
                "
              >
                <span v-if="isSubClassSelected(c.class_group_id, sub.id)">✓</span>
              </span>
              <span class="truncate">{{ sub.name }}</span>
            </label>

            <div v-if="(c.sub_classes || []).length === 0" class="col-span-full text-[11px] text-gray-400">
              Belum ada sub kelas di kelas ini.
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="flex justify-end pt-2">
      <button
        type="button"
        :disabled="!canContinue"
        @click="$emit('next')"
        class="rounded-xl bg-green-600 px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Lanjut ke Soal →
      </button>
    </div>
  </div>
</template>