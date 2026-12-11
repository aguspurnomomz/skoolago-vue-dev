<script>
import {
  MagnifyingGlassIcon,
  ArrowUpTrayIcon,
  TrashIcon,
  DocumentDuplicateIcon,
  CheckIcon,
  PhotoIcon,
  ArrowPathIcon,
  CodeBracketIcon,
} from '@heroicons/vue/24/outline'
import {
  listLibraryImages,
  deleteLibraryImage,
  getStorageUsage,
} from './components/imageLibraryApi'
import {
  uploadImage,
  validateImageFile,
} from './components/imageUploadHelper'

const PAGE_SIZE = 24

const formatSize = (b) => {
  if (b >= 1024 ** 3) return `${(b / 1024 ** 3).toFixed(2)} GB`
  if (b >= 1024 ** 2) return `${(b / 1024 ** 2).toFixed(1)} MB`
  return `${Math.max(1, Math.round(b / 1024))} KB`
}

export default {
  name: 'ExamImagesPage',

  components: {
    MagnifyingGlassIcon,
    ArrowUpTrayIcon,
    TrashIcon,
    DocumentDuplicateIcon,
    CheckIcon,
    PhotoIcon,
    ArrowPathIcon,
    CodeBracketIcon,
  },

  data() {
    return {
      scope: 'mine',
      search: '',
      debouncedSearch: '',
      items: [],
      page: 1,
      hasMore: false,
      loading: false,
      uploadingCount: 0,
      confirmDeleteId: null,
      deletingId: null,
      copiedKey: null,
      error: '',
      usage: null,

      // Variabel non-reaktif untuk melacak request & timer
      requestId: 0,
      searchTimeout: null,
    }
  },

  computed: {
    quotaUsed() {
      return this.usage?.used_bytes ?? 0
    },
    quotaMax() {
      return this.usage?.quota_bytes ?? 0
    },
    quotaPct() {
      return this.usage?.has_quota && this.quotaMax > 0
        ? Math.min(100, Math.round((this.quotaUsed / this.quotaMax) * 100))
        : 0
    },
    quotaFull() {
      return !!this.usage?.has_quota && this.quotaMax > 0 && this.quotaUsed >= this.quotaMax
    },
  },

  watch: {
    search(newVal) {
      clearTimeout(this.searchTimeout)
      this.searchTimeout = setTimeout(() => {
        this.debouncedSearch = newVal.trim()
      }, 350)
    },
    debouncedSearch() {
      this.loadImages(1, true)
    },
    scope() {
      this.confirmDeleteId = null
      this.loadImages(1, true)
    },
  },

  mounted() {
    this.loadUsage()
    this.loadImages(1, true)
  },

  beforeUnmount() {
    clearTimeout(this.searchTimeout)
  },

  methods: {
    formatSize,

    async loadUsage() {
      try {
        this.usage = await getStorageUsage()
      } catch {
        // Abaikan error usage
      }
    },

    async loadImages(p, replace) {
      const rid = ++this.requestId
      this.loading = true
      this.error = ''
      try {
        const res = await listLibraryImages({
          scope: this.scope,
          q: this.debouncedSearch,
          page: p,
          limit: PAGE_SIZE,
        })
        if (rid !== this.requestId) return
        this.items = replace ? res.items : [...this.items, ...res.items]
        this.hasMore = res.has_more
        this.page = p
      } catch (e) {
        if (rid === this.requestId) {
          this.error = e.message || 'Gagal memuat daftar gambar ujian'
        }
      } finally {
        if (rid === this.requestId) this.loading = false
      }
    },

    async handleFiles(event) {
      const files = event.target.files
      if (!files || !files.length) return

      const list = Array.from(files)
      this.error = ''
      const errors = []

      for (const file of list) {
        const invalid = validateImageFile(file)
        if (invalid) {
          errors.push(`${file.name}: ${invalid}`)
          continue
        }
        this.uploadingCount++
        try {
          await uploadImage(file)
        } catch (e) {
          errors.push(`${file.name}: ${e.message || 'Gagal mengunggah'}`)
        } finally {
          this.uploadingCount--
        }
      }

      if (errors.length) this.error = errors.join('\n')
      this.loadUsage()

      if (this.scope !== 'mine') {
        this.scope = 'mine'
      } else {
        this.loadImages(1, true)
      }

      // Reset input file agar file yang sama bisa diupload lagi
      event.target.value = ''
    },

    triggerUpload() {
      this.$refs.fileRef?.click()
    },

    async handleDelete(img) {
      this.deletingId = img.id
      this.error = ''
      try {
        await deleteLibraryImage(img.id)
        this.items = this.items.filter((i) => i.id !== img.id)
        this.loadUsage()
      } catch (e) {
        this.error = e.message || 'Gagal menghapus gambar'
      } finally {
        this.deletingId = null
        this.confirmDeleteId = null
      }
    },

    async copyValue(text, marker) {
      try {
        await navigator.clipboard.writeText(text)
        this.copiedKey = marker
        setTimeout(() => {
          if (this.copiedKey === marker) this.copiedKey = null
        }, 1500)
      } catch {
        this.error = 'Gagal menyalin ke clipboard'
      }
    },

    getImgTag(img) {
      return `<img src="${img.url}" alt="${img.original_name || 'Gambar soal'}" />`
    },
  },
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-start justify-between gap-4">
      <div class="min-w-0 flex-1">
        <h1 class="text-xl font-bold text-gray-800">Gambar Ujian</h1>
        <p class="mt-1 text-xs text-gray-500">
          Kelola aset gambar dan salin URL atau tag HTML untuk ditempelkan ke soal ujian.
          <a
            href="/exam-image-terms"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-green-600 hover:text-green-700 hover:underline"
          >
            Baca syarat dan ketentuan unggah gambar
          </a>
        </p>
      </div>

      <div class="shrink-0">
        <input
          ref="fileRef"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          class="hidden"
          @change="handleFiles"
        />
        <button
          type="button"
          @click="triggerUpload"
          :disabled="uploadingCount > 0 || quotaFull"
          class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <ArrowPathIcon v-if="uploadingCount > 0" class="h-4 w-4 animate-spin" />
          <ArrowUpTrayIcon v-else class="h-4 w-4" />
          {{ uploadingCount > 0 ? `Mengunggah ${uploadingCount}...` : 'Unggah gambar' }}
        </button>
      </div>
    </div>

    <!-- Progress Bar Kuota -->
    <div
      v-if="usage?.has_quota && quotaMax > 0"
      class="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm"
    >
      <div class="mb-2 flex items-center justify-between gap-2 text-xs text-gray-500">
        <span>Penyimpanan gambar sekolah</span>
        <span class="font-medium text-gray-700">
          {{ formatSize(quotaUsed) }} dari {{ formatSize(quotaMax) }} ({{ quotaPct }}%)
        </span>
      </div>
      <div class="h-2 overflow-hidden rounded-full bg-gray-100">
        <div
          class="h-full rounded-full transition-all duration-300"
          :class="quotaPct >= 90 ? 'bg-rose-500' : quotaPct >= 70 ? 'bg-amber-500' : 'bg-green-600'"
          :style="{ width: `${quotaPct}%` }"
        ></div>
      </div>
    </div>

    <!-- Konten Utama -->
    <div class="space-y-4 rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <!-- Tabs Scope -->
        <div class="inline-flex rounded-xl bg-gray-100 p-1">
          <button
            type="button"
            @click="scope = 'mine'"
            class="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
            :class="scope === 'mine' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
          >
            Gambar saya
          </button>
          <button
            type="button"
            @click="scope = 'school'"
            class="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
            :class="scope === 'school' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
          >
            Gambar sekolah
          </button>
        </div>

        <!-- Search -->
        <div class="relative w-full sm:w-72">
          <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            v-model="search"
            type="text"
            placeholder="Cari nama file..."
            class="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-xs text-gray-700 outline-none transition-colors focus:border-green-500"
          />
        </div>
      </div>

      <!-- Error -->
      <div
        v-if="error"
        class="whitespace-pre-line rounded-xl border border-rose-200/80 bg-rose-50 px-4 py-3 text-xs text-rose-700"
      >
        {{ error }}
      </div>

      <!-- Loading State (First load) -->
      <div v-if="loading && items.length === 0" class="grid place-items-center py-12">
        <ArrowPathIcon class="h-5 w-5 animate-spin text-gray-400" />
      </div>

      <!-- Empty State -->
      <div v-else-if="items.length === 0 && !loading" class="py-14 text-center">
        <PhotoIcon class="mx-auto mb-2 h-7 w-7 text-gray-400" />
        <p class="text-sm font-medium text-gray-800">Belum ada gambar</p>
        <p class="mt-1 text-xs text-gray-500">
          Klik “Unggah gambar” untuk menambahkan aset gambar ujian.
        </p>
      </div>

      <!-- Grid Gambar -->
      <div v-else>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          <div
            v-for="img in items"
            :key="img.id"
            class="flex flex-col overflow-hidden rounded-xl border border-gray-200/75 bg-white shadow-2xs transition-colors hover:border-gray-300"
          >
            <div class="relative aspect-video bg-gray-100">
              <img
                :src="img.url"
                :alt="img.original_name || ''"
                loading="lazy"
                class="h-full w-full object-cover"
              />

              <button
                v-if="img.is_owner && confirmDeleteId !== img.id"
                type="button"
                @click="confirmDeleteId = img.id"
                class="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-lg border border-gray-200/80 bg-white/95 text-rose-500 shadow-2xs transition-colors hover:bg-rose-50"
                aria-label="Hapus gambar"
              >
                <TrashIcon class="h-3.5 w-3.5" />
              </button>

              <div
                v-if="confirmDeleteId === img.id"
                class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/95 p-3 text-center"
              >
                <p class="text-xs font-medium text-gray-800">Hapus gambar ini?</p>
                <div class="flex gap-2">
                  <button
                    type="button"
                    @click="confirmDeleteId = null"
                    class="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-medium text-gray-600 hover:bg-gray-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    @click="handleDelete(img)"
                    :disabled="deletingId === img.id"
                    class="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    {{ deletingId === img.id ? 'Menghapus...' : 'Hapus' }}
                  </button>
                </div>
              </div>
            </div>

            <div class="flex flex-1 flex-col justify-between gap-3 border-t border-gray-100 bg-white p-3">
              <div class="min-w-0">
                <p class="truncate text-xs font-medium text-gray-800">
                  {{ img.original_name || 'Tanpa nama' }}
                </p>
                <p class="mt-0.5 text-[11px] text-gray-500">{{ formatSize(img.size_bytes) }}</p>
              </div>

              <div class="flex gap-1.5">
                <button
                  type="button"
                  @click="copyValue(img.url, `url-${img.id}`)"
                  class="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-gray-200 px-2 py-1.5 text-[11px] font-medium text-gray-700 transition-colors hover:border-green-500 hover:text-green-600"
                >
                  <CheckIcon v-if="copiedKey === `url-${img.id}`" class="h-3.5 w-3.5 text-green-600" />
                  <DocumentDuplicateIcon v-else class="h-3.5 w-3.5" />
                  {{ copiedKey === `url-${img.id}` ? 'URL disalin' : 'Salin URL' }}
                </button>
                <button
                  type="button"
                  @click="copyValue(getImgTag(img), `tag-${img.id}`)"
                  class="inline-flex items-center justify-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-[11px] font-medium text-gray-600 transition-colors hover:border-green-500 hover:text-green-600"
                  title="Salin tag HTML <img>"
                >
                  <CheckIcon v-if="copiedKey === `tag-${img.id}`" class="h-3.5 w-3.5 text-green-600" />
                  <CodeBracketIcon v-else class="h-3.5 w-3.5" />
                  HTML
                </button>
              </div>
            </div>
          </div>
        </div>

        <div v-if="hasMore" class="mt-5 text-center">
          <button
            type="button"
            @click="loadImages(page + 1, false)"
            :disabled="loading"
            class="rounded-xl border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 transition-colors hover:border-green-500 hover:text-green-600 disabled:opacity-60"
          >
            {{ loading ? 'Memuat...' : 'Muat lebih banyak' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>