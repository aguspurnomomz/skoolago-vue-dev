<script>
import axios from 'axios'
import {
  PlusIcon,
  TrashIcon,
  ArrowPathIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/vue/24/outline'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'
const ITEMS_PER_PAGE = 10

export default {
  name: 'SuperAdminEbooks',

  components: {
    PlusIcon,
    TrashIcon,
    ArrowPathIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
  },

  data() {
    return {
      ebooks: [],
      loading: true,
      showModal: false,
      currentPage: 1,
      judul: '',
      jenjang: 'SMA/MA',
      mataPelajaran: '',
      kategori: 'Kurikulum Merdeka',
      coverUrl: '',
      fileUrl: '',
      submitting: false,
    }
  },

  computed: {
    totalPages() {
      return Math.ceil(this.ebooks.length / ITEMS_PER_PAGE) || 1
    },
    startIndex() {
      return (this.currentPage - 1) * ITEMS_PER_PAGE
    },
    currentEbooks() {
      return this.ebooks.slice(this.startIndex, this.startIndex + ITEMS_PER_PAGE)
    },
    rangeEnd() {
      return Math.min(this.startIndex + ITEMS_PER_PAGE, this.ebooks.length)
    },
  },

  mounted() {
    this.fetchEbooks()
  },

  methods: {
    authHeaders() {
      const token = localStorage.getItem('superadmin_token')
      return { Authorization: `Bearer ${token}` }
    },

    resetForm() {
      this.judul = ''
      this.jenjang = 'SMA/MA'
      this.mataPelajaran = ''
      this.kategori = 'Kurikulum Merdeka'
      this.coverUrl = ''
      this.fileUrl = ''
    },

    async fetchEbooks() {
      try {
        this.loading = true
        const res = await axios.get(`${API_URL}/api/superadmin/ebooks`, {
          headers: this.authHeaders(),
        })
        this.ebooks = res.data.ebooks || []
      } catch (err) {
        console.error('Gagal memuat e-book:', err)
      } finally {
        this.loading = false
      }
    },

    async handleCreateEbook() {
      this.submitting = true
      try {
        await axios.post(
          `${API_URL}/api/superadmin/ebooks`,
          {
            judul: this.judul,
            jenjang: this.jenjang,
            mata_pelajaran: this.mataPelajaran,
            kategori: this.kategori,
            cover_url: this.coverUrl,
            file_url: this.fileUrl,
          },
          {
            headers: this.authHeaders(),
          }
        )
        window.alert('E-book berhasil ditambahkan!')
        this.showModal = false
        this.resetForm()
        await this.fetchEbooks()
      } catch (err) {
        window.alert(
          'Gagal menambah e-book: ' + (err?.response?.data?.error || err.message)
        )
      } finally {
        this.submitting = false
      }
    },

    async handleDeleteEbook(id, judulBuku) {
      if (!window.confirm(`Yakin ingin menghapus e-book "${judulBuku}"?`)) return

      try {
        await axios.delete(`${API_URL}/api/superadmin/ebooks/${id}`, {
          headers: this.authHeaders(),
        })
        window.alert('E-book berhasil dihapus.')
        await this.fetchEbooks()
      } catch (err) {
        window.alert(
          'Gagal menghapus e-book: ' + (err?.response?.data?.error || err.message)
        )
      }
    },

    handlePrevPage() {
      this.currentPage = Math.max(this.currentPage - 1, 1)
    },

    handleNextPage() {
      this.currentPage = Math.min(this.currentPage + 1, this.totalPages)
    },
  },
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h1 class="mb-1 text-2xl font-bold tracking-tight text-gray-800 sm:text-[28px]">
          Kelola E-Book
        </h1>
        <p class="text-sm text-gray-500">
          Tambah dan kelola daftar buku pegangan kurikulum untuk guru.
        </p>
      </div>
      <div class="flex gap-2">
        <button
          type="button"
          @click="showModal = true"
          class="inline-flex h-10 items-center gap-1.5 rounded-xl bg-green-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-green-700"
        >
          <PlusIcon class="h-4 w-4" /> Tambah E-Book
        </button>
        <button
          type="button"
          @click="fetchEbooks"
          class="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
        >
          <ArrowPathIcon class="h-3.5 w-3.5" /> Muat Ulang
        </button>
      </div>
    </div>

    <!-- Tabel E-Books -->
    <div class="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
      <div v-if="loading" class="p-12 text-center text-sm text-gray-500">
        Memuat data e-book...
      </div>
      <div v-else-if="ebooks.length === 0" class="p-12 text-center text-sm text-gray-500">
        Belum ada data e-book yang tersimpan.
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-gray-200/80 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
            <tr>
              <th class="px-6 py-4">Judul Buku</th>
              <th class="px-6 py-4">Jenjang</th>
              <th class="px-6 py-4">Mata Pelajaran</th>
              <th class="px-6 py-4">Kategori</th>
              <th class="px-6 py-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200/70">
            <tr
              v-for="b in currentEbooks"
              :key="b.id"
              class="transition-colors hover:bg-gray-50/60"
            >
              <td class="px-6 py-4 font-semibold text-gray-800">{{ b.judul }}</td>
              <td class="px-6 py-4 text-gray-500">{{ b.jenjang }}</td>
              <td class="px-6 py-4 text-gray-500">{{ b.mata_pelajaran }}</td>
              <td class="px-6 py-4">
                <span class="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  {{ b.kategori || 'Kurikulum Merdeka' }}
                </span>
              </td>
              <td class="px-6 py-4 text-right">
                <div class="flex items-center justify-end gap-2">
                  <a
                    :href="b.file_url"
                    target="_blank"
                    rel="noreferrer"
                    class="inline-flex h-8 items-center rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
                  >
                    Lihat PDF
                  </a>
                  <button
                    type="button"
                    @click="handleDeleteEbook(b.id, b.judul)"
                    class="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
                  >
                    <TrashIcon class="h-3.5 w-3.5" /> Hapus
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div
        v-if="!loading && ebooks.length > 0"
        class="flex items-center justify-between border-t border-gray-200/80 bg-gray-50/50 px-6 py-3.5 text-xs text-gray-500"
      >
        <div>
          Menampilkan
          <span class="font-semibold text-gray-800">{{ startIndex + 1 }}</span> -
          <span class="font-semibold text-gray-800">{{ rangeEnd }}</span>
          dari
          <span class="font-semibold text-gray-800">{{ ebooks.length }}</span>
          e-book
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            :disabled="currentPage === 1"
            @click="handlePrevPage"
            class="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ChevronLeftIcon class="h-3.5 w-3.5" /> Sebelumnya
          </button>
          <span class="px-1 font-medium text-gray-800">
            {{ currentPage }} / {{ totalPages }}
          </span>
          <button
            type="button"
            :disabled="currentPage === totalPages"
            @click="handleNextPage"
            class="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Selanjutnya <ChevronRightIcon class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Tambah E-Book -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div class="w-full max-w-lg space-y-4 rounded-3xl border border-gray-200/80 bg-white p-6 shadow-2xl">
        <h2 class="text-xl font-bold text-gray-800">Tambah E-Book Baru</h2>
        <form @submit.prevent="handleCreateEbook" class="flex flex-col gap-4">
          <div class="grid gap-1.5">
            <label class="text-xs font-medium text-gray-700">Judul Buku</label>
            <input
              v-model="judul"
              type="text"
              required
              placeholder="Contoh: Matematika Kelas X SMA"
              class="h-10 w-full rounded-xl border border-gray-200 px-3 text-sm text-gray-800 outline-none focus:border-green-500"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="grid gap-1.5">
              <label class="text-xs font-medium text-gray-700">Jenjang</label>
              <select
                v-model="jenjang"
                class="h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-green-500"
              >
                <option value="SD/MI">SD/MI</option>
                <option value="SMP/MTs">SMP/MTs</option>
                <option value="SMA/MA">SMA/MA</option>
              </select>
            </div>
            <div class="grid gap-1.5">
              <label class="text-xs font-medium text-gray-700">Mata Pelajaran</label>
              <input
                v-model="mataPelajaran"
                type="text"
                required
                placeholder="Contoh: Matematika"
                class="h-10 w-full rounded-xl border border-gray-200 px-3 text-sm text-gray-800 outline-none focus:border-green-500"
              />
            </div>
          </div>

          <div class="grid gap-1.5">
            <label class="text-xs font-medium text-gray-700">Kategori Buku</label>
            <select
              v-model="kategori"
              class="h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-green-500"
            >
              <option value="Kurikulum Merdeka">Kurikulum Merdeka</option>
              <option value="Kurikulum 2013">Kurikulum 2013</option>
              <option value="Nonteks">Nonteks (Buku Pengayaan/Literasi)</option>
            </select>
          </div>

          <div class="grid gap-1.5">
            <label class="text-xs font-medium text-gray-700">
              URL File PDF (Link Resmi / Cloudflare R2)
            </label>
            <input
              v-model="fileUrl"
              type="url"
              required
              placeholder="https://..."
              class="h-10 w-full rounded-xl border border-gray-200 px-3 text-sm text-gray-800 outline-none focus:border-green-500"
            />
          </div>

          <div class="grid gap-1.5">
            <label class="text-xs font-medium text-gray-700">URL Cover Buku (Opsional)</label>
            <input
              v-model="coverUrl"
              type="url"
              placeholder="https://..."
              class="h-10 w-full rounded-xl border border-gray-200 px-3 text-sm text-gray-800 outline-none focus:border-green-500"
            />
          </div>

          <div class="mt-4 flex justify-end gap-3">
            <button
              type="button"
              @click="showModal = false"
              class="h-10 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="submitting"
              class="h-10 rounded-xl bg-green-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
            >
              {{ submitting ? 'Menyimpan...' : 'Simpan E-Book' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>