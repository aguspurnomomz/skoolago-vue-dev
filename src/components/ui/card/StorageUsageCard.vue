<script>
import { CircleStackIcon } from '@heroicons/vue/24/outline'
import axios from 'axios'
import { supabase } from '../../../lib/supabase'

export function formatBytes(b) {
  const nf = (n, d) => n.toLocaleString('id-ID', { maximumFractionDigits: d })
  if (b >= 1024 ** 3) return `${nf(b / 1024 ** 3, 2)} GB`
  if (b >= 1024 ** 2) return `${nf(b / 1024 ** 2, 1)} MB`
  if (b >= 1024) return `${nf(b / 1024, 0)} KB`
  return `${b} B`
}

const barColor = (pct) =>
  pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-500' : 'bg-tp-green'

export default {
  name: 'StorageUsageCard',
  components: {
    CircleStackIcon,
  },
  props: {
    variant: { type: String, default: 'card' },
    refreshKey: { type: Number, default: 0 },
  },
  data() {
    return {
      usage: null,
      loading: true,
      failed: false,
      apiUrl: import.meta.env.VITE_API_URL,
    }
  },
  computed: {
    active() {
      return !!this.usage?.has_quota && (this.usage.quota_bytes ?? 0) > 0
    },
    used() {
      return this.usage?.used_bytes ?? 0
    },
    quota() {
      return this.usage?.quota_bytes ?? 0
    },
    pct() {
      return this.active ? Math.min(100, Math.round((this.used / this.quota) * 100)) : 0
    },
    remaining() {
      return Math.max(0, this.quota - this.used)
    },
  },
  watch: {
    refreshKey: {
      handler() {
        this.load()
      },
    },
  },
  mounted() {
    this.load()
  },
  methods: {
    formatBytes,
    barColor,
    async load() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (!session) return
        const res = await axios.get(`${this.apiUrl}/api/upload/storage-usage`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
        this.usage = res.data
        this.failed = false
      } catch (e) {
        console.error('Gagal memuat penyimpanan:', e)
        this.failed = true
      } finally {
        this.loading = false
      }
    },
  },
}
</script>

<template>
  <!-- ---------- compact ---------- -->
  <div
    v-if="variant === 'compact' && !loading && !failed && active"
    class="inline-flex items-center gap-2.5 rounded-xl border border-tp-border bg-white px-3 py-2"
    :title="`Sisa ${formatBytes(remaining)}`"
  >
    <CircleStackIcon class="w-3.5 h-3.5 text-tp-muted" />
    <div class="text-[11px] leading-tight">
      <p class="font-semibold text-tp-text">
        {{ formatBytes(used) }} <span class="font-normal text-tp-muted">/ {{ formatBytes(quota) }}</span>
      </p>
      <p class="text-tp-muted">Sisa {{ formatBytes(remaining) }}</p>
    </div>
    <div class="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
      <div class="h-full rounded-full" :class="barColor(pct)" :style="{ width: `${pct}%` }"></div>
    </div>
  </div>

  <!-- ---------- card ---------- -->
  <div v-else-if="variant === 'card'" class="rounded-2xl border border-tp-border bg-white p-6 shadow-sm">
    <div class="mb-4 flex items-center justify-between">
      <span class="text-xs font-semibold uppercase text-tp-muted">Total Penyimpanan</span>
      <CircleStackIcon class="w-5 h-5 text-tp-green" />
    </div>

    <h2 v-if="loading" class="text-3xl font-bold text-tp-text">...</h2>
    
    <p v-else-if="failed" class="text-xs text-rose-500">Gagal memuat data penyimpanan.</p>
    
    <template v-else-if="!active">
      <h2 class="text-xl font-bold text-tp-muted">-</h2>
      <p class="mt-1 text-xs text-tp-muted">Kuota penyimpanan belum aktif untuk akun ini.</p>
    </template>
    
    <template v-else>
      <h2 class="text-3xl font-bold text-tp-text">{{ formatBytes(used) }}</h2>
      <p class="mt-1 text-xs text-tp-muted">
        dari {{ formatBytes(quota) }} · sisa {{ formatBytes(remaining) }}
      </p>
      <div class="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          class="h-full rounded-full transition-all"
          :class="barColor(pct)"
          :style="{ width: `${pct}%` }"
        ></div>
      </div>
      <p class="mt-1.5 text-[11px] font-medium text-tp-faint">{{ pct }}% terpakai</p>
      <p v-if="pct >= 90" class="mt-1 text-[11px] text-rose-600">
        Hampir penuh. Hapus gambar yang tidak dipakai atau hubungi admin untuk menambah kuota.
      </p>
    </template>
  </div>
</template>