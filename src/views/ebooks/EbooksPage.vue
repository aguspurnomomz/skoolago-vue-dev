<script>
import axios from 'axios'
import { supabase } from '../../lib/supabase'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Card, CardContent } from '../../components/ui/card'
import {
  MagnifyingGlassIcon,
  BookOpenIcon,
  InformationCircleIcon,
} from '@heroicons/vue/24/outline'
import EbookCover from '@/components/ebooks/EbookCover.vue'

const PAGE_SIZE = 9
const JENJANG_OPTIONS = ['SD/MI', 'SMP/MTs', 'SMA/MA', 'SMA/MA/SMK/MAK']
const KATEGORI_OPTIONS = ['Kurikulum Merdeka', 'Kurikulum 2013', 'Nonteks']

let fetchPromise = null

export default {
  name: 'EbooksPage',

  components: {
    Button,
    Input,
    Card,
    CardContent,
    MagnifyingGlassIcon,
    BookOpenIcon,
    InformationCircleIcon,
    EbookCover,
  },

  data() {
    return {
      ebooks: [],
      loading: true,
      searchQuery: '',
      selectedJenjang: [],
      selectedKategori: [],
      currentPage: 1,

      JENJANG_OPTIONS,
      KATEGORI_OPTIONS,
      PAGE_SIZE,

      apiUrl: import.meta.env.VITE_API_URL,
    }
  },

  computed: {
    filteredEbooks() {
      const q = this.searchQuery.trim().toLowerCase()
      return this.ebooks.filter((book) => {
        const matchesSearch =
          !q ||
          book.judul?.toLowerCase().includes(q) ||
          book.mata_pelajaran?.toLowerCase().includes(q)

        const matchesJenjang =
          this.selectedJenjang.length === 0 ||
          this.selectedJenjang.includes(book.jenjang)

        const matchesKategori =
          this.selectedKategori.length === 0 ||
          this.selectedKategori.includes(book.kategori)

        return matchesSearch && matchesJenjang && matchesKategori
      })
    },

    totalPages() {
      return Math.max(1, Math.ceil(this.filteredEbooks.length / this.PAGE_SIZE))
    },

    safePage() {
      return Math.min(this.currentPage, this.totalPages)
    },

    paginatedEbooks() {
      const start = (this.safePage - 1) * this.PAGE_SIZE
      return this.filteredEbooks.slice(start, start + this.PAGE_SIZE)
    },

    pageNumbers() {
      const pages = []
      const maxButtons = 5
      let start = Math.max(1, this.safePage - Math.floor(maxButtons / 2))
      let end = Math.min(this.totalPages, start + maxButtons - 1)
      start = Math.max(1, end - maxButtons + 1)
      for (let i = start; i <= end; i++) pages.push(i)
      return pages
    },
  },

  watch: {
    searchQuery() {
      this.currentPage = 1
    },
    selectedJenjang() {
      this.currentPage = 1
    },
    selectedKategori() {
      this.currentPage = 1
    },
  },

  mounted() {
    this.fetchEbooks()
  },

  methods: {
    async fetchEbooks() {
      if (this.loading) return;
      try {
        this.loading = true
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!fetchPromise) {
          fetchPromise = axios.get(`${this.apiUrl}/api/ebooks-list`, {
            headers: { Authorization: `Bearer ${session?.access_token}` },
          })
        }

        const res = await fetchPromise
        this.ebooks = res.data.ebooks || []
      } catch (err) {
        console.error('Gagal memuat e-book:', err)
        fetchPromise = null
        this.ebooks = []
      } finally {
        this.loading = false
      }
    },

    handleAccessBook(_ebookId, _actionType, fileUrl) {
      if (!fileUrl) return
      window.open(fileUrl, '_blank', 'noopener,noreferrer')
    },

    handleJenjangChange(jenjang) {
      this.selectedJenjang = this.selectedJenjang.includes(jenjang)
        ? this.selectedJenjang.filter((j) => j !== jenjang)
        : [...this.selectedJenjang, jenjang]
    },

    handleKategoriChange(kategori) {
      this.selectedKategori = this.selectedKategori.includes(kategori)
        ? this.selectedKategori.filter((k) => k !== kategori)
        : [...this.selectedKategori, kategori]
    },
  },
}
</script>

<template>
  <div class="p-4 sm:p-6 space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-tp-text">Katalog E-Book & Referensi Mengajar</h1>
      <p class="text-sm text-tp-muted">
        Akses buku teks kurikulum dan referensi literasi untuk mendukung kegiatan belajar mengajar.
      </p>
    </div>

    <div class="flex flex-col gap-6 lg:flex-row">
      <!-- Sidebar Filter -->
      <aside class="flex w-full shrink-0 flex-col gap-6 lg:w-72">
        <Card class="rounded-2xl border-tp-border bg-white shadow-sm">
          <CardContent class="p-5">
            <h3 class="mb-3 text-sm font-bold uppercase tracking-wider text-tp-text">Jenjang</h3>
            <div class="flex flex-col gap-2.5 text-sm text-tp-muted">
              <label
                v-for="jenjang in JENJANG_OPTIONS"
                :key="jenjang"
                class="flex cursor-pointer select-none items-center gap-2.5 hover:text-tp-text"
              >
                <input
                  type="checkbox"
                  :checked="selectedJenjang.includes(jenjang)"
                  @change="handleJenjangChange(jenjang)"
                  class="h-4 w-4 rounded border-gray-300 text-tp-green focus:ring-tp-green"
                />
                {{ jenjang }}
              </label>
            </div>
          </CardContent>
        </Card>

        <Card class="rounded-2xl border-tp-border bg-white shadow-sm">
          <CardContent class="p-5">
            <h3 class="mb-3 text-sm font-bold uppercase tracking-wider text-tp-text">Kategori Buku</h3>
            <div class="flex flex-col gap-2.5 text-sm text-tp-muted">
              <label
                v-for="kat in KATEGORI_OPTIONS"
                :key="kat"
                class="flex cursor-pointer select-none items-center gap-2.5 hover:text-tp-text"
              >
                <input
                  type="checkbox"
                  :checked="selectedKategori.includes(kat)"
                  @change="handleKategoriChange(kat)"
                  class="h-4 w-4 rounded border-gray-300 text-tp-green focus:ring-tp-green"
                />
                {{ kat }}
              </label>
            </div>
          </CardContent>
        </Card>

        <!-- Kartu Informasi Hak Cipta -->
        <Card class="rounded-2xl border-tp-border bg-gray-50/70 shadow-sm">
          <CardContent class="p-5 space-y-2">
            <div class="flex items-center gap-2">
              <InformationCircleIcon class="h-4 w-4 text-tp-green shrink-0" />
              <h4 class="text-xs font-bold uppercase tracking-wider text-tp-text">Sumber & Hak Cipta</h4>
            </div>
            <p class="text-xs leading-relaxed text-tp-muted">
              Materi buku referensi dikurasi dari
              <span class="font-semibold text-tp-text">Sistem Informasi Perbukuan Indonesia (SIBI)</span>
              Kementerian Pendidikan Dasar dan Menengah Republik Indonesia. Hak cipta dokumen dilindungi undang-undang dan disediakan untuk mendukung pembelajaran guru secara gratis.
            </p>
          </CardContent>
        </Card>
      </aside>

      <!-- Konten Utama Katalog -->
      <div class="flex flex-1 flex-col gap-4">
        <div class="flex items-center gap-3 rounded-2xl border border-tp-border bg-white px-4 py-2.5 shadow-sm">
          <MagnifyingGlassIcon class="h-5 w-5 shrink-0 text-tp-muted" />
          <Input
            type="search"
            placeholder="Cari judul buku atau mata pelajaran..."
            v-model="searchQuery"
            class="..."
          />
        </div>

        <div class="flex items-center justify-between px-1 text-xs text-tp-muted">
          <span>
            Menampilkan {{ paginatedEbooks.length }} dari {{ filteredEbooks.length }} buku
            <template v-if="filteredEbooks.length > 0">
              · Halaman {{ safePage }}/{{ totalPages }}
            </template>
          </span>
        </div>

        <Card v-if="loading" class="rounded-2xl border-tp-border bg-white shadow-sm">
          <CardContent class="p-12 text-center text-sm text-tp-muted">
            Memuat katalog e-book...
          </CardContent>
        </Card>

        <Card
          v-else-if="filteredEbooks.length === 0"
          class="rounded-2xl border-tp-border bg-white shadow-sm"
        >
          <CardContent class="p-12 text-center text-sm text-tp-muted">
            Tidak ada e-book yang cocok dengan filter atau pencarian Anda.
          </CardContent>
        </Card>

        <template v-else>
          <div class="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-3">
            <article
              v-for="book in paginatedEbooks"
              :key="book.id"
              class="group flex flex-col justify-between rounded-2xl border border-tp-border bg-white p-4 shadow-sm h-full"
            >
              <div>
                <button
                  type="button"
                  @click="handleAccessBook(book.id, 'view', book.file_url)"
                  class="w-full text-left transition group-hover:-translate-y-0.5"
                  :aria-label="`Buka ${book.judul}`"
                >
                  <EbookCover :src="book.cover_url" :alt="`Cover ${book.judul}`" />
                </button>

                <div class="mt-3 flex flex-wrap items-center gap-1.5">
                  <span class="inline-flex items-center rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
                    PDF
                  </span>
                  <span class="inline-flex items-center rounded-full bg-gray-600 px-2.5 py-0.5 text-[11px] font-medium text-white">
                    {{ book.jenjang || 'Umum' }}
                  </span>
                </div>

                <!-- Judul dibatasi maksimal 2 baris dengan ellipsis -->
                <h3
                  class="mt-2 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-gray-900 md:text-[15px]"
                  :title="book.judul"
                >
                  {{ book.judul }}
                </h3>
                <p v-if="book.mata_pelajaran" class="mt-1 text-xs text-tp-muted line-clamp-1">
                  {{ book.mata_pelajaran }}
                </p>
              </div>

              <!-- Tombol dipaksa rata di bagian bawah card -->
              <div class="mt-4 pt-2">
                <Button
                  type="button"
                  @click="handleAccessBook(book.id, 'view', book.file_url)"
                  class="w-full bg-tp-green hover:bg-tp-green-hover text-white text-xs font-semibold rounded-xl"
                >
                  Baca / Lihat PDF
                </Button>
              </div>
            </article>
          </div>

          <nav
            v-if="totalPages > 1"
            class="mt-4 flex flex-wrap items-center justify-center gap-2"
            aria-label="Pagination e-book"
          >
            <Button
              type="button"
              variant="outline"
              :disabled="safePage <= 1"
              @click="currentPage = Math.max(1, currentPage - 1)"
              class="rounded-xl border-tp-border bg-white text-xs font-semibold text-tp-text hover:bg-gray-50 disabled:opacity-40"
            >
              Sebelumnya
            </Button>

            <Button
              v-for="page in pageNumbers"
              :key="page"
              type="button"
              :variant="page === safePage ? 'default' : 'outline'"
              @click="currentPage = page"
              :class="[
                'min-w-9 rounded-xl text-xs font-semibold',
                page === safePage
                  ? 'bg-tp-green hover:bg-tp-green-hover text-white'
                  : 'border-tp-border bg-white text-tp-text hover:bg-gray-50',
              ]"
            >
              {{ page }}
            </Button>

            <Button
              type="button"
              variant="outline"
              :disabled="safePage >= totalPages"
              @click="currentPage = Math.min(totalPages, currentPage + 1)"
              class="rounded-xl border-tp-border bg-white text-xs font-semibold text-tp-text hover:bg-gray-50 disabled:opacity-40"
            >
              Berikutnya
            </Button>
          </nav>
        </template>
      </div>
    </div>
  </div>
</template>