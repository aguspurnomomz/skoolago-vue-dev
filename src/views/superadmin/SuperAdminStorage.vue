<script>
import { api } from '../../lib/axiosSuperadmin'
import {
  ArrowPathIcon,
  ServerStackIcon,
  PencilIcon,
  CheckIcon,
  XMarkIcon,
  MagnifyingGlassIcon,
} from '@heroicons/vue/24/outline'

const GB = 1024 ** 3

function fmtBytes(bytes) {
  const b = Number(bytes) || 0
  const nf = (n, d) => n.toLocaleString('id-ID', { maximumFractionDigits: d })
  if (b >= GB) return `${nf(b / GB, 2)} GB`
  if (b >= 1024 ** 2) return `${nf(b / 1024 ** 2, 1)} MB`
  if (b >= 1024) return `${nf(b / 1024, 0)} KB`
  return `${b} B`
}

function barColor(pct) {
  if (pct >= 90) return 'bg-rose-500'
  if (pct >= 70) return 'bg-amber-500'
  return 'bg-green-600'
}

function schoolId(s) {
  return String(s?.id ?? s?.school_id ?? '')
}

function schoolName(s) {
  return (
    s?.name ??
    s?.nama_sekolah ??
    s?.school_name ??
    s?.nama ??
    'Sekolah tanpa nama'
  )
}

export default {
  name: 'SuperAdminStorage',

  components: {
    ArrowPathIcon,
    ServerStackIcon,
    PencilIcon,
    CheckIcon,
    XMarkIcon,
    MagnifyingGlassIcon,
  },

  data() {
    return {
      rows: [],
      defaultQuota: GB,
      loading: true,
      error: '',
      search: '',
      editingId: null,
      gbInput: '',
      saving: false,
      presetQuotas: [1, 2, 5, 10],
    }
  },

  computed: {
    filteredRows() {
      const q = this.search.trim().toLowerCase()
      return q
        ? this.rows.filter((r) => r.name.toLowerCase().includes(q))
        : this.rows
    },
    totals() {
      return {
        used: this.rows.reduce((sum, r) => sum + r.used, 0),
        near: this.rows.filter((r) => r.quota > 0 && r.used / r.quota >= 0.9)
          .length,
      }
    },
  },

  mounted() {
    this.load()
  },

  methods: {
    fmtBytes,
    barColor,

    authHeaders() {
      const token = localStorage.getItem('superadmin_token')
      return { headers: { Authorization: `Bearer ${token}` } }
    },

    getUsagePercent(row) {
      if (!row?.quota || row.quota <= 0) return 0
      return Math.min(100, Math.round((row.used / row.quota) * 100))
    },

    async load() {
      this.loading = true
      this.error = ''
      try {
        const headers = this.authHeaders()
        const [stRes, scRes] = await Promise.all([
          api.get('/api/superadmin/storage', headers),
          api.get('/api/superadmin/schools', headers),
        ])

        const def = stRes.data?.default_quota_bytes || GB
        const items = stRes.data?.items || []
        const byId = new Map(items.map((i) => [i.school_id, i]))

        const raw = scRes.data
        const schools = Array.isArray(raw)
          ? raw
          : raw?.schools || raw?.data || []

        const merged = schools
          .filter((s) => Boolean(schoolId(s)))
          .map((s) => {
            const id = schoolId(s)
            const st = byId.get(id)
            byId.delete(id)
            return {
              id,
              name: schoolName(s),
              used: st?.used_bytes ?? 0,
              quota: st?.quota_bytes ?? def,
              custom: Boolean(st) && st.quota_bytes !== def,
            }
          })

        byId.forEach((st) => {
          merged.push({
            id: st.school_id,
            name: '(sekolah tidak dikenal)',
            used: st.used_bytes,
            quota: st.quota_bytes,
            custom: st.quota_bytes !== def,
          })
        })

        merged.sort(
          (a, b) => b.used - a.used || a.name.localeCompare(b.name)
        )
        this.defaultQuota = def
        this.rows = merged
      } catch (e) {
        if (e?.name !== 'CanceledError' && e?.code !== 'ERR_CANCELED') {
          this.error = 'Gagal memuat data penyimpanan.'
          console.error(e)
        }
      } finally {
        this.loading = false
      }
    },

    startEdit(row) {
      this.editingId = row.id
      this.gbInput = String(Math.round((row.quota / GB) * 100) / 100)
      this.error = ''
    },

    cancelEdit() {
      this.editingId = null
    },

    async saveQuota(row) {
      const gb = Number(String(this.gbInput || '').replace(',', '.'))
      if (!Number.isFinite(gb) || gb <= 0) {
        this.error = 'Isi kuota dengan angka GB yang lebih dari 0.'
        return
      }

      this.saving = true
      this.error = ''
      try {
        await api.put(
          `/api/superadmin/schools/${row.id}/storage-quota`,
          { quota_mb: Math.round(gb * 1024) },
          this.authHeaders()
        )
        this.editingId = null
        await this.load()
      } catch (e) {
        this.error = e?.response?.data?.error || 'Gagal menyimpan kuota.'
      } finally {
        this.saving = false
      }
    },
  },
}
</script>

<template>
  <div class="space-y-5">
    <!-- Ringkasan -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
        <p class="text-xs font-semibold uppercase text-gray-500">Total Terpakai</p>
        <p class="mt-2 text-2xl font-bold text-gray-800">{{ fmtBytes(totals.used) }}</p>
      </div>
      <div class="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
        <p class="text-xs font-semibold uppercase text-gray-500">Kuota Default</p>
        <p class="mt-2 text-2xl font-bold text-gray-800">{{ fmtBytes(defaultQuota) }}</p>
        <p class="mt-0.5 text-[11px] text-gray-500">per sekolah</p>
      </div>
      <div class="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
        <p class="text-xs font-semibold uppercase text-gray-500">Hampir Penuh (≥90%)</p>
        <p
          class="mt-2 text-2xl font-bold"
          :class="totals.near ? 'text-rose-600' : 'text-gray-800'"
        >
          {{ totals.near }}
          <span class="text-sm font-medium text-gray-500">sekolah</span>
        </p>
      </div>
    </div>

    <!-- Tabel -->
    <div class="rounded-2xl border border-gray-200/80 bg-white shadow-sm">
      <div class="flex flex-wrap items-center gap-3 border-b border-gray-200/80 px-5 py-3.5">
        <div class="flex items-center gap-2">
          <ServerStackIcon class="h-4 w-4 text-green-600" />
          <h3 class="text-sm font-semibold text-gray-800">Penyimpanan per Sekolah</h3>
        </div>
        <div class="relative ml-auto min-w-[180px] flex-1 sm:max-w-xs">
          <MagnifyingGlassIcon
            class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
          />
          <input
            v-model="search"
            type="text"
            placeholder="Cari sekolah..."
            class="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-green-500/20"
          />
        </div>
        <button
          type="button"
          :disabled="loading"
          @click="load"
          class="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 transition-colors hover:border-green-600 hover:text-green-700 disabled:opacity-60"
        >
          <ArrowPathIcon
            class="h-3.5 w-3.5"
            :class="{ 'animate-spin': loading }"
          />
          Muat ulang
        </button>
      </div>

      <div
        v-if="error"
        class="border-b border-rose-100 bg-rose-50 px-5 py-2 text-xs text-rose-600"
      >
        {{ error }}
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr class="border-b border-gray-200/80 text-[11px] uppercase tracking-wide text-gray-500">
              <th class="px-5 py-3 font-semibold">Sekolah</th>
              <th class="px-3 py-3 font-semibold">Terpakai</th>
              <th class="px-3 py-3 font-semibold">Kuota</th>
              <th class="w-48 px-3 py-3 font-semibold">Penggunaan</th>
              <th class="px-5 py-3 text-right font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredRows.length === 0 && !loading">
              <td colspan="5" class="px-5 py-10 text-center text-sm text-gray-500">
                {{
                  search
                    ? 'Tidak ada sekolah yang cocok.'
                    : 'Belum ada data sekolah.'
                }}
              </td>
            </tr>
            <tr
              v-for="r in filteredRows"
              :key="r.id"
              class="border-b border-gray-200/60 last:border-0"
            >
              <td class="px-5 py-3">
                <p class="font-medium text-gray-800">{{ r.name }}</p>
                <span
                  v-if="r.custom"
                  class="mt-0.5 inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700"
                >
                  Kuota khusus
                </span>
              </td>
              <td class="px-3 py-3 text-gray-800">{{ fmtBytes(r.used) }}</td>
              <td class="px-3 py-3">
                <div v-if="editingId === r.id" class="flex flex-col gap-1.5">
                  <div class="flex items-center gap-1.5">
                    <input
                      v-model="gbInput"
                      type="text"
                      inputmode="decimal"
                      class="w-20 rounded-lg border border-gray-200 px-2 py-1.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-green-500/20"
                      @keydown.enter="saveQuota(r)"
                      @keydown.esc="cancelEdit"
                    />
                    <span class="text-xs text-gray-500">GB</span>
                  </div>
                  <div class="flex gap-1">
                    <button
                      v-for="g in presetQuotas"
                      :key="g"
                      type="button"
                      @click="gbInput = String(g)"
                      class="rounded border border-gray-200 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 hover:border-green-600 hover:text-green-700"
                    >
                      {{ g }} GB
                    </button>
                  </div>
                </div>
                <span v-else class="text-gray-800">{{ fmtBytes(r.quota) }}</span>
              </td>
              <td class="px-3 py-3">
                <div class="h-1.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    class="h-full rounded-full"
                    :class="barColor(getUsagePercent(r))"
                    :style="{ width: `${getUsagePercent(r)}%` }"
                  />
                </div>
                <p class="mt-1 text-[11px] text-gray-500">
                  {{ getUsagePercent(r) }}%
                </p>
              </td>
              <td class="px-5 py-3 text-right">
                <div v-if="editingId === r.id" class="inline-flex gap-1.5">
                  <button
                    type="button"
                    :disabled="saving"
                    aria-label="Simpan"
                    @click="saveQuota(r)"
                    class="grid h-8 w-8 place-items-center rounded-lg bg-green-600 text-white hover:opacity-90 disabled:opacity-60"
                  >
                    <CheckIcon class="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Batal"
                    @click="cancelEdit"
                    class="grid h-8 w-8 place-items-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
                  >
                    <XMarkIcon class="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  v-else
                  type="button"
                  @click="startEdit(r)"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-green-600 hover:text-green-700"
                >
                  <PencilIcon class="h-3 w-3" /> Ubah kuota
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="border-t border-gray-200/80 px-5 py-3 text-[11px] text-gray-500">
        Menurunkan kuota di bawah pemakaian tidak menghapus gambar, tetapi sekolah tidak bisa upload baru
        sampai pemakaiannya turun.
      </p>
    </div>
  </div>
</template>