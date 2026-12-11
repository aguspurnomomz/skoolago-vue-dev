<script>
import {
  XMarkIcon,
  MagnifyingGlassIcon,
  ArrowUpTrayIcon,
  TrashIcon,
  CheckIcon,
  PhotoIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'
import {
  listLibraryImages,
  deleteLibraryImage,
  getStorageUsage,
} from '../imageLibraryApi'
import { uploadImage, validateImageFile } from '../imageUploadHelper'

const PAGE_SIZE = 24

const formatSize = (b) => {
  if (b >= 1024 ** 3) return `${(b / 1024 ** 3).toFixed(2)} GB`
  if (b >= 1024 ** 2) return `${(b / 1024 ** 2).toFixed(1)} MB`
  return `${Math.max(1, Math.round(b / 1024))} KB`
}

export default {
  name: 'ImageLibraryModal',

  components: {
    XMarkIcon,
    MagnifyingGlassIcon,
    ArrowUpTrayIcon,
    TrashIcon,
    CheckIcon,
    PhotoIcon,
    ArrowPathIcon,
  },

  props: {
    open: {
      type: Boolean,
      default: false,
    },
    allowSchoolTab: {
      type: Boolean,
      default: true,
    },
  },

  emits: ['close', 'select'],

  data() {
    return {
      scope: 'mine',
      search: '',
      debouncedSearch: '',
      items: [],
      page: 1,
      hasMore: false,
      loading: false,
      selected: null,
      confirmDeleteId: null,
      deletingId: null,
      uploadingCount: 0,
      dragging: false,
      error: '',
      usage: null,

      // Non-reaktif untuk request tracking & debounce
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
    tabs() {
      const list = [{ key: 'mine', label: 'Gambar saya' }]
      if (this.allowSchoolTab) {
        list.push({ key: 'school', label: 'Gambar sekolah' })
      }
      return list
    },
  },

  watch: {
    search(newVal) {
      clearTimeout(this.searchTimeout)
      this.searchTimeout = setTimeout(() => {
        this.debouncedSearch = String(newVal || '').trim()
      }, 350)
    },
    debouncedSearch() {
      if (this.open) {
        this.load(1, true)
      }
    },
    scope() {
      if (this.open) {
        this.selected = null
        this.confirmDeleteId = null
        this.load(1, true)
      }
    },
    allowSchoolTab(allowed) {
      if (!allowed && this.scope === 'school') {
        this.scope = 'mine'
      }
    },
    open(isOpen) {
      if (isOpen) {
        this.selected = null
        this.confirmDeleteId = null
        this.error = ''
        this.loadUsage()
        this.load(1, true)
        document.addEventListener('keydown', this.handleKeyDown)
      } else {
        this.dragging = false
        document.removeEventListener('keydown', this.handleKeyDown)
      }
    },
  },

  beforeUnmount() {
    clearTimeout(this.searchTimeout)
    document.removeEventListener('keydown', this.handleKeyDown)
  },

  methods: {
    formatSize,

    handleKeyDown(e) {
      if (e.key === 'Escape') {
        this.$emit('close')
      }
    },

    async load(p, replace) {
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
          this.error = e?.message || 'Gagal memuat gambar'
        }
      } finally {
        if (rid === this.requestId) {
          this.loading = false
        }
      }
    },

    async loadUsage() {
      try {
        this.usage = await getStorageUsage()
      } catch {
        // Bar kuota bersifat tambahan
      }
    },

    async handleFiles(files) {
      const list = Array.from(files || [])
      if (!list.length) return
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
          errors.push(`${file.name}: ${e?.message || 'gagal upload'}`)
        } finally {
          this.uploadingCount--
        }
      }

      if (errors.length) {
        this.error = errors.join('\n')
      }
      this.loadUsage()
      if (this.scope !== 'mine') {
        this.scope = 'mine'
      } else {
        this.load(1, true)
      }
    },

    async handleDelete(img) {
      this.deletingId = img.id
      this.error = ''
      try {
        await deleteLibraryImage(img.id)
        this.items = this.items.filter((i) => i.id !== img.id)
        if (this.selected?.id === img.id) {
          this.selected = null
        }
        this.loadUsage()
      } catch (e) {
        this.error = e?.message || 'Gagal menghapus gambar'
      } finally {
        this.deletingId = null
        this.confirmDeleteId = null
      }
    },

    insert(img) {
      this.$emit('select', img.url, img)
      this.$emit('close')
    },

    onFileInputChange(event) {
      if (event.target.files) {
        this.handleFiles(event.target.files)
      }
      event.target.value = ''
    },

    onDragLeave(event) {
      if (event.currentTarget === event.target) {
        this.dragging = false
      }
    },

    onDropFiles(event) {
      this.dragging = false
      if (event.dataTransfer?.files) {
        this.handleFiles(event.dataTransfer.files)
      }
    },
  },
}
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 sm:items-center sm:p-6"
    role="dialog"
    aria-modal="true"
    aria-label="Pustaka gambar"
    @mousedown.self="$emit('close')"
  >
    <div
      class="relative flex h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-gray-200/80 bg-white shadow-xl sm:h-[80vh] sm:rounded-2xl"
      @dragover.prevent="dragging = true"
      @dragleave="onDragLeave"
      @drop.prevent="onDropFiles"
    >
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-gray-100 px-5 py-3.5">
        <h2 class="text-sm font-bold text-gray-800">Sisipkan gambar</h2>
        <button
          type="button"
          @click="$emit('close')"
          class="grid h-8 w-8 place-items-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
          aria-label="Tutup"
        >
          <XMarkIcon class="h-4 w-4" />
        </button>
      </div>

      <!-- Tab + pencarian + upload -->
      <div class="flex flex-wrap items-center gap-3 border-b border-gray-100 px-5 py-3">
        <div class="flex rounded-lg bg-gray-100 p-0.5">
          <button
            v-for="t in tabs"
            :key="t.key"
            type="button"
            @click="scope = t.key"
            class="rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
            :class="
              scope === t.key
                ? 'bg-white text-gray-800 shadow-2xs'
                : 'text-gray-500 hover:text-gray-800'
            "
          >
            {{ t.label }}
          </button>
        </div>

        <div class="relative min-w-[160px] flex-1">
          <MagnifyingGlassIcon
            class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          />
          <input
            v-model="search"
            type="text"
            placeholder="Cari nama file..."
            class="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-xs text-gray-800 outline-none transition-colors focus:border-green-500 focus:ring-2 focus:ring-green-500/15"
          />
        </div>

        <input
          ref="fileRef"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          class="hidden"
          @change="onFileInputChange"
        />

        <button
          type="button"
          @click="$refs.fileRef?.click()"
          :disabled="uploadingCount > 0 || quotaFull"
          class="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <ArrowPathIcon v-if="uploadingCount > 0" class="h-3.5 w-3.5 animate-spin" />
          <ArrowUpTrayIcon v-else class="h-3.5 w-3.5" />
          {{ uploadingCount > 0 ? `Mengunggah ${uploadingCount}...` : 'Unggah baru' }}
        </button>
      </div>

      <!-- Bar Kuota -->
      <div
        v-if="usage?.has_quota && quotaMax > 0"
        class="border-b border-gray-100 px-5 py-2.5"
      >
        <div class="mb-1 flex items-center justify-between text-[11px] text-gray-500">
          <span>Penyimpanan sekolah</span>
          <span>{{ formatSize(quotaUsed) }} dari {{ formatSize(quotaMax) }}</span>
        </div>
        <div class="h-1.5 overflow-hidden rounded-full bg-gray-100">
          <div
            class="h-full rounded-full transition-all"
            :class="quotaPct >= 90 ? 'bg-rose-500' : quotaPct >= 70 ? 'bg-amber-500' : 'bg-green-600'"
            :style="{ width: `${quotaPct}%` }"
          />
        </div>
        <p v-if="quotaFull" class="mt-1 text-[11px] text-rose-600">
          Penyimpanan penuh. Hapus gambar yang tidak dipakai atau hubungi admin untuk menambah kuota.
        </p>
      </div>

      <!-- Error -->
      <div
        v-if="error"
        class="whitespace-pre-line border-b border-rose-200/80 bg-rose-50 px-5 py-2 text-xs text-rose-600"
      >
        {{ error }}
      </div>

      <!-- Grid -->
      <div class="flex-1 overflow-y-auto p-5">
        <div v-if="items.length === 0 && !loading" class="grid h-full place-items-center text-center">
          <div>
            <PhotoIcon class="mx-auto mb-2 h-7 w-7 text-gray-400" />
            <p class="text-sm font-medium text-gray-800">
              {{
                debouncedSearch
                  ? 'Tidak ada gambar yang cocok'
                  : scope === 'mine'
                  ? 'Kamu belum mengunggah gambar'
                  : 'Belum ada gambar di sekolah ini'
              }}
            </p>
            <p class="mt-1 text-xs text-gray-500">
              Seret gambar ke sini atau klik “Unggah baru”.
            </p>
          </div>
        </div>

        <template v-else>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            <div
              v-for="img in items"
              :key="img.id"
              class="group relative aspect-square overflow-hidden rounded-xl border bg-gray-50 transition-colors"
              :class="
                selected?.id === img.id
                  ? 'border-2 border-green-600'
                  : 'border-gray-200/75 hover:border-green-500/40'
              "
            >
              <button
                type="button"
                @click="selected = img"
                @dblclick="insert(img)"
                class="block h-full w-full"
                :title="img.original_name || 'Gambar'"
              >
                <img
                  :src="img.url"
                  :alt="img.original_name || ''"
                  loading="lazy"
                  class="h-full w-full object-cover"
                />
              </button>

              <span
                v-if="selected?.id === img.id"
                class="absolute left-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-green-600 text-white"
              >
                <CheckIcon class="h-3 w-3" />
              </span>

              <div class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-6 text-[10px] text-white">
                <p class="truncate">{{ img.original_name || 'Tanpa nama' }}</p>
                <p class="opacity-80">{{ formatSize(img.size_bytes) }}</p>
              </div>

              <!-- Hapus: hanya untuk pemilik -->
              <button
                v-if="img.is_owner && confirmDeleteId !== img.id"
                type="button"
                @click="confirmDeleteId = img.id"
                class="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-lg border border-gray-200/70 bg-white/95 text-rose-500 opacity-100 shadow-2xs transition-opacity hover:bg-rose-50 sm:opacity-0 sm:group-hover:opacity-100"
                aria-label="Hapus gambar"
              >
                <TrashIcon class="h-3.5 w-3.5" />
              </button>

              <div
                v-if="confirmDeleteId === img.id"
                class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/95 p-3 text-center"
              >
                <p class="text-xs font-medium text-gray-800">Hapus gambar ini?</p>
                <p class="text-[10px] text-gray-500">
                  File dihapus permanen dari penyimpanan.
                </p>
                <div class="flex gap-2">
                  <button
                    type="button"
                    @click="confirmDeleteId = null"
                    class="rounded-md border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-medium text-gray-600 hover:bg-gray-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    @click="handleDelete(img)"
                    :disabled="deletingId === img.id"
                    class="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    <ArrowPathIcon v-if="deletingId === img.id" class="h-3 w-3 animate-spin" />
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div v-if="hasMore" class="mt-4 text-center">
            <button
              type="button"
              @click="load(page + 1, false)"
              :disabled="loading"
              class="rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-600 transition-colors hover:border-green-500 hover:text-green-600 disabled:opacity-60"
            >
              {{ loading ? 'Memuat...' : 'Muat lebih banyak' }}
            </button>
          </div>
        </template>

        <div v-if="loading && items.length === 0" class="grid h-full place-items-center">
          <ArrowPathIcon class="h-5 w-5 animate-spin text-gray-400" />
        </div>
      </div>

      <!-- Footer -->
      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-5 py-3">
        <div class="min-w-0 flex-1">
          <p class="truncate text-xs text-gray-500">
            {{
              selected
                ? selected.original_name || 'Gambar dipilih'
                : 'Klik gambar untuk memilih, klik dua kali untuk langsung menyisipkan.'
            }}
          </p>
          <a
            href="/exam-image-terms"
            target="_blank"
            rel="noopener noreferrer"
            class="mt-0.5 inline-block text-[11px] font-medium text-green-600 hover:underline"
          >
            Baca syarat dan ketentuan unggah gambar
          </a>
        </div>

        <div class="flex shrink-0 gap-2">
          <button
            type="button"
            @click="$emit('close')"
            class="rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            type="button"
            @click="selected && insert(selected)"
            :disabled="!selected"
            class="rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Sisipkan
          </button>
        </div>
      </div>

      <!-- Overlay drag & drop -->
      <div
        v-if="dragging"
        class="pointer-events-none absolute inset-0 grid place-items-center rounded-2xl border-2 border-dashed border-green-600 bg-green-600/10"
      >
        <p class="rounded-lg bg-white px-4 py-2 text-sm font-medium text-green-700 shadow">
          Lepaskan untuk mengunggah
        </p>
      </div>
    </div>
  </div>
</template>