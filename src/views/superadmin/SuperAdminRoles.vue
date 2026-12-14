<script>
import { api } from '../../lib/axiosSuperadmin'
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  XMarkIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  PowerIcon,
  LockClosedIcon,
} from '@heroicons/vue/24/outline'

export default {
  name: 'SuperAdminRoles',

  components: {
    PlusIcon,
    PencilIcon,
    TrashIcon,
    XMarkIcon,
    ArrowPathIcon,
    CheckCircleIcon,
    ShieldCheckIcon,
    PowerIcon,
    LockClosedIcon,
  },

  data() {
    return {
      roles: [],
      loading: true,
      errorMsg: '',
      successMsg: '',

      isModalOpen: false,
      editingRole: null,
      formCode: '',
      formLabel: '',
      formDescription: '',
      formSortOrder: 0,
      formIsActive: true,
      submitting: false,
      formError: '',

      permissions: [],
      selectedRoleForPerm: null,
      rolePermissionIDs: [],
      initialPermIDs: [],
      isPermModalOpen: false,
      loadingPerm: false,
      savingPerm: false,
      permError: '',

      successTimer: null,
      errorTimer: null,
    }
  },

  computed: {
    activeCount() {
      return this.roles.filter((r) => r.is_active).length
    },
    groupedPermissions() {
      return this.permissions.reduce((acc, p) => {
        if (!acc[p.module]) acc[p.module] = []
        acc[p.module].push(p)
        return acc
      }, {})
    },
    isPermDirty() {
      if (this.rolePermissionIDs.length !== this.initialPermIDs.length) return true
      const set = new Set(this.initialPermIDs)
      return this.rolePermissionIDs.some((id) => !set.has(id))
    },
  },

  mounted() {
    this.fetchRoles()
    window.addEventListener('keydown', this.handleKeyDown)
  },

  beforeUnmount() {
    window.removeEventListener('keydown', this.handleKeyDown)
    if (this.successTimer) clearTimeout(this.successTimer)
    if (this.errorTimer) clearTimeout(this.errorTimer)
  },

  methods: {
    authHeaders() {
      const token = localStorage.getItem('superadmin_token')
      return { Authorization: `Bearer ${token}` }
    },

    showSuccess(msg) {
      if (this.successTimer) clearTimeout(this.successTimer)
      this.successMsg = msg
      this.successTimer = setTimeout(() => {
        this.successMsg = ''
      }, 4000)
    },

    showError(msg) {
      if (this.errorTimer) clearTimeout(this.errorTimer)
      this.errorMsg = msg
      this.errorTimer = setTimeout(() => {
        this.errorMsg = ''
      }, 5000)
    },

    async fetchRoles() {
      this.loading = true
      this.errorMsg = ''
      try {
        const headers = this.authHeaders()
        const [rolesRes, permsRes] = await Promise.all([
          api.get('/api/superadmin/school-roles?include_inactive=true', { headers }),
          api.get('/api/superadmin/permissions', { headers }),
        ])

        this.roles = rolesRes.data?.roles ?? []
        this.permissions = permsRes.data?.permissions ?? []
      } catch (err) {
        console.error(err)
        this.errorMsg = 'Gagal memuat daftar peran.'
      } finally {
        this.loading = false
      }
    },

    openAddModal() {
      this.editingRole = null
      this.formCode = ''
      this.formLabel = ''
      this.formDescription = ''
      this.formSortOrder = this.roles.length + 1
      this.formIsActive = true
      this.formError = ''
      this.isModalOpen = true
      this.$nextTick(() => {
        this.$refs.roleLabelInput?.focus()
      })
    },

    openEditModal(role) {
      this.editingRole = role
      this.formCode = role.code
      this.formLabel = role.label
      this.formDescription = role.description || ''
      this.formSortOrder = role.sort_order ?? 0
      this.formIsActive = Boolean(role.is_active)
      this.formError = ''
      this.isModalOpen = true
      this.$nextTick(() => {
        this.$refs.roleLabelInput?.focus()
      })
    },

    async handleSubmit() {
      this.formError = ''

      if (!this.formLabel.trim()) {
        this.formError = 'Nama peran wajib diisi.'
        return
      }
      if (!this.editingRole && !this.formCode.trim()) {
        this.formError = 'Kode peran wajib diisi.'
        return
      }

      this.submitting = true
      try {
        const headers = this.authHeaders()
        if (this.editingRole) {
          await api.put(
            `/api/superadmin/school-roles/${this.editingRole.id}`,
            {
              label: this.formLabel.trim(),
              description: this.formDescription.trim(),
              sort_order: Number(this.formSortOrder),
              is_active: this.formIsActive,
            },
            { headers }
          )
          this.showSuccess('Peran berhasil diperbarui.')
        } else {
          await api.post(
            '/api/superadmin/school-roles',
            {
              code: this.formCode.trim(),
              label: this.formLabel.trim(),
              description: this.formDescription.trim(),
              sort_order: Number(this.formSortOrder),
              is_active: this.formIsActive,
            },
            { headers }
          )
          this.showSuccess('Peran berhasil ditambahkan.')
        }

        this.isModalOpen = false
        await this.fetchRoles()
      } catch (err) {
        this.formError =
          err?.response?.data?.error || err?.message || 'Terjadi kesalahan.'
      } finally {
        this.submitting = false
      }
    },

    async handleToggleActive(role) {
      try {
        await api.put(
          `/api/superadmin/school-roles/${role.id}`,
          { is_active: !role.is_active },
          { headers: this.authHeaders() }
        )
        this.showSuccess(
          `Peran "${role.label}" ${role.is_active ? 'dinonaktifkan' : 'diaktifkan'}.`
        )
        await this.fetchRoles()
      } catch (err) {
        this.showError(
          err?.response?.data?.error || 'Gagal mengubah status peran.'
        )
      }
    },

    async handleDelete(role) {
      if (
        !window.confirm(
          `Yakin ingin menghapus peran "${role.label}"?\n\nPeran yang masih dipakai tidak bisa dihapus — nonaktifkan saja.`
        )
      ) {
        return
      }
      try {
        await api.delete(`/api/superadmin/school-roles/${role.id}`, {
          headers: this.authHeaders(),
        })
        this.showSuccess('Peran berhasil dihapus.')
        await this.fetchRoles()
      } catch (err) {
        this.showError(err?.response?.data?.error || 'Gagal menghapus peran.')
      }
    },

    async handleOpenPermModal(role) {
      this.rolePermissionIDs = []
      this.initialPermIDs = []
      this.permError = ''
      this.selectedRoleForPerm = role
      this.loadingPerm = true
      this.isPermModalOpen = true

      try {
        const res = await api.get(
          `/api/superadmin/school-roles/${role.id}/permissions`,
          { headers: this.authHeaders() }
        )
        const ids = res.data?.permission_ids || []
        this.rolePermissionIDs = [...ids]
        this.initialPermIDs = [...ids]
      } catch (err) {
        this.isPermModalOpen = false
        this.selectedRoleForPerm = null
        this.showError(
          err?.response?.data?.error || 'Gagal memuat permission role.'
        )
      } finally {
        this.loadingPerm = false
      }
    },

    handleTogglePerm(pid) {
      this.rolePermissionIDs = this.rolePermissionIDs.includes(pid)
        ? this.rolePermissionIDs.filter((id) => id !== pid)
        : [...this.rolePermissionIDs, pid]
    },

    async handleSavePermissions() {
      if (!this.selectedRoleForPerm) return
      this.savingPerm = true
      this.permError = ''
      try {
        await api.put(
          `/api/superadmin/school-roles/${this.selectedRoleForPerm.id}/permissions`,
          { permission_ids: this.rolePermissionIDs },
          { headers: this.authHeaders() }
        )
        this.initialPermIDs = [...this.rolePermissionIDs]
        this.showSuccess('Permission berhasil disimpan.')
        this.isPermModalOpen = false
        this.selectedRoleForPerm = null
      } catch (err) {
        this.permError =
          err?.response?.data?.error || 'Gagal menyimpan permission'
      } finally {
        this.savingPerm = false
      }
    },

    closePermModal() {
      if (this.savingPerm || this.loadingPerm) return
      if (
        this.isPermDirty &&
        !window.confirm('Perubahan permission belum disimpan. Yakin tutup?')
      ) {
        return
      }
      this.isPermModalOpen = false
      this.selectedRoleForPerm = null
    },

    handleKeyDown(e) {
      if (e.key !== 'Escape') return
      if (this.isPermModalOpen) {
        this.closePermModal()
      } else if (this.isModalOpen && !this.submitting) {
        this.isModalOpen = false
      }
    },
  },
}
</script>

<template>
  <div class="space-y-6">
    <!-- HEADER -->
    <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h1 class="mb-1 text-2xl font-bold tracking-tight text-gray-800 sm:text-[28px]">
          Peran di Sekolah
        </h1>
        <p class="text-sm text-gray-500">
          Kelola daftar peran yang bisa dipilih saat menambahkan guru di sekolah.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          @click="fetchRoles"
          class="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
        >
          <ArrowPathIcon class="h-3.5 w-3.5" /> Muat Ulang
        </button>
        <button
          type="button"
          @click="openAddModal"
          class="inline-flex h-10 items-center gap-2 rounded-xl bg-green-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-green-700"
        >
          <PlusIcon class="h-4 w-4" /> Tambah Peran
        </button>
      </div>
    </div>

    <div
      v-if="successMsg"
      class="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900"
    >
      <CheckCircleIcon class="h-4 w-4 shrink-0" />
      <span class="text-xs font-semibold">{{ successMsg }}</span>
    </div>

    <div
      v-if="errorMsg"
      class="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-red-900"
    >
      <XMarkIcon class="h-4 w-4 shrink-0" />
      <span class="text-xs font-semibold">{{ errorMsg }}</span>
    </div>

    <!-- STATS -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div class="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
        <p class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
          Total Peran
        </p>
        <p class="mt-1 text-2xl font-bold text-gray-800">{{ roles.length }}</p>
      </div>
      <div class="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-2xs">
        <p class="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
          Aktif
        </p>
        <p class="mt-1 text-2xl font-bold text-emerald-900">{{ activeCount }}</p>
      </div>
      <div class="rounded-2xl border border-gray-200 bg-gray-50 p-4 shadow-2xs">
        <p class="text-[10px] font-semibold uppercase tracking-wider text-gray-600">
          Nonaktif
        </p>
        <p class="mt-1 text-2xl font-bold text-gray-800">
          {{ roles.length - activeCount }}
        </p>
      </div>
    </div>

    <!-- TABEL -->
    <div class="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-gray-200/80 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
            <tr>
              <th class="w-12 px-6 py-4">#</th>
              <th class="px-6 py-4">Nama Peran</th>
              <th class="px-6 py-4">Kode</th>
              <th class="px-6 py-4">Deskripsi</th>
              <th class="px-6 py-4 text-center">Urutan</th>
              <th class="px-6 py-4 text-center">Status</th>
              <th class="px-6 py-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200/70">
            <tr v-if="loading">
              <td colspan="7" class="px-6 py-12 text-center text-gray-500">
                Memuat daftar peran...
              </td>
            </tr>
            <tr v-else-if="roles.length === 0">
              <td colspan="7" class="px-6 py-12 text-center text-gray-500">
                Belum ada peran. Klik "Tambah Peran".
              </td>
            </tr>
            <tr
              v-for="(r, idx) in roles"
              :key="r.id"
              class="transition-colors hover:bg-gray-50/60"
            >
              <td class="px-6 py-4 text-xs text-gray-500">{{ idx + 1 }}</td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-2">
                  <ShieldCheckIcon class="h-4 w-4 shrink-0 text-green-600" />
                  <span class="font-semibold text-gray-800">{{ r.label }}</span>
                </div>
              </td>
              <td class="px-6 py-4">
                <code class="rounded bg-gray-100 px-2 py-1 font-mono text-xs text-gray-600">
                  {{ r.code }}
                </code>
              </td>
              <td class="max-w-[280px] px-6 py-4 text-xs text-gray-500">
                <span v-if="r.description">{{ r.description }}</span>
                <span v-else class="italic text-gray-400">—</span>
              </td>
              <td class="px-6 py-4 text-center font-mono text-xs text-gray-700">
                {{ r.sort_order }}
              </td>
              <td class="px-6 py-4 text-center">
                <span
                  v-if="r.is_active"
                  class="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
                >
                  Aktif
                </span>
                <span
                  v-else
                  class="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600"
                >
                  Nonaktif
                </span>
              </td>
              <td class="px-6 py-4 text-right">
                <div class="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    @click="handleOpenPermModal(r)"
                    class="rounded-lg p-2 text-purple-500 transition-colors hover:bg-purple-50"
                    title="Atur Hak Akses"
                  >
                    <LockClosedIcon class="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    @click="handleToggleActive(r)"
                    class="rounded-lg p-2 transition-colors"
                    :class="
                      r.is_active
                        ? 'text-amber-500 hover:bg-amber-50'
                        : 'text-emerald-500 hover:bg-emerald-50'
                    "
                    :title="r.is_active ? 'Nonaktifkan' : 'Aktifkan'"
                  >
                    <PowerIcon class="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    @click="openEditModal(r)"
                    class="rounded-lg p-2 text-blue-500 transition-colors hover:bg-blue-50"
                    title="Edit"
                  >
                    <PencilIcon class="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    @click="handleDelete(r)"
                    class="rounded-lg p-2 text-red-500 transition-colors hover:bg-red-50"
                    title="Hapus"
                  >
                    <TrashIcon class="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- MODAL EDIT / TAMBAH -->
    <div
      v-if="isModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div class="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xl">
        <div class="flex items-center justify-between border-b border-gray-200/80 pb-3">
          <h3 class="flex items-center gap-2 text-sm font-bold text-gray-800">
            <PencilIcon v-if="editingRole" class="h-4 w-4 text-blue-500" />
            <PlusIcon v-else class="h-4 w-4 text-green-600" />
            {{ editingRole ? 'Edit Peran' : 'Tambah Peran Baru' }}
          </h3>
          <button
            type="button"
            :disabled="submitting"
            @click="isModalOpen = false"
            class="text-gray-400 transition-colors hover:text-gray-700 disabled:opacity-50"
          >
            <XMarkIcon class="h-5 w-5" />
          </button>
        </div>

        <div
          v-if="formError"
          class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3"
        >
          <XMarkIcon class="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
          <span class="text-[11px] font-medium text-red-800">{{ formError }}</span>
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-600">
              Nama Peran *
            </label>
            <input
              ref="roleLabelInput"
              v-model="formLabel"
              type="text"
              required
              placeholder="Contoh: Wali Kelas"
              class="h-10 w-full rounded-xl border border-gray-200 px-3.5 text-sm text-gray-800 outline-none focus:border-green-500"
            />
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-600">
              Kode {{ editingRole ? '(tidak dapat diubah)' : '*' }}
            </label>
            <input
              v-model="formCode"
              type="text"
              :disabled="Boolean(editingRole)"
              :required="!editingRole"
              placeholder="contoh: homeroom_teacher"
              class="h-10 w-full rounded-xl border border-gray-200 px-3.5 font-mono text-sm text-gray-800 outline-none focus:border-green-500 disabled:bg-gray-100 disabled:text-gray-500"
            />
            <p class="mt-1 text-[10px] text-gray-500">
              Kode unik untuk internal sistem (huruf kecil, tanpa spasi).
            </p>
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-600">
              Deskripsi
            </label>
            <textarea
              v-model="formDescription"
              rows="3"
              placeholder="Penjelasan singkat tentang peran ini..."
              class="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-green-500"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-semibold text-gray-600">
                Urutan
              </label>
              <input
                v-model.number="formSortOrder"
                type="number"
                min="0"
                class="h-10 w-full rounded-xl border border-gray-200 px-3.5 text-sm text-gray-800 outline-none focus:border-green-500"
              />
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold text-gray-600">
                Status
              </label>
              <div class="flex gap-2">
                <button
                  type="button"
                  @click="formIsActive = true"
                  class="flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors"
                  :class="
                    formIsActive
                      ? 'border-green-600 bg-green-600 text-white'
                      : 'border-gray-200 bg-white text-gray-600'
                  "
                >
                  Aktif
                </button>
                <button
                  type="button"
                  @click="formIsActive = false"
                  class="flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors"
                  :class="
                    !formIsActive
                      ? 'border-gray-500 bg-gray-500 text-white'
                      : 'border-gray-200 bg-white text-gray-600'
                  "
                >
                  Nonaktif
                </button>
              </div>
            </div>
          </div>

          <div class="flex justify-end gap-3 pt-2">
            <button
              type="button"
              :disabled="submitting"
              @click="isModalOpen = false"
              class="h-10 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="submitting"
              class="inline-flex h-10 items-center gap-2 rounded-xl bg-green-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
            >
              <ArrowPathIcon v-if="submitting" class="h-3.5 w-3.5 animate-spin" />
              {{ submitting ? 'Menyimpan...' : 'Simpan' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL ATUR PERMISSION -->
    <div
      v-if="isPermModalOpen && selectedRoleForPerm"
      class="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        class="absolute inset-0 bg-black/50 backdrop-blur-xs"
        @click="closePermModal"
      />

      <div class="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-gray-200/80 bg-white shadow-2xl">
        <div class="flex items-center justify-between border-b border-gray-200/80 p-6">
          <div>
            <h3 class="flex items-center gap-2 text-lg font-bold text-gray-800">
              <LockClosedIcon class="h-5 w-5 text-purple-500" />
              Atur Akses: {{ selectedRoleForPerm.label }}
            </h3>
            <p class="text-xs text-gray-500">
              Centang menu/aksi yang diizinkan untuk peran ini.
            </p>
          </div>
          <button
            type="button"
            :disabled="savingPerm || loadingPerm"
            @click="closePermModal"
            class="text-gray-400 transition-colors hover:text-gray-700 disabled:opacity-50"
          >
            <XMarkIcon class="h-5 w-5" />
          </button>
        </div>

        <div
          v-if="permError"
          class="mx-6 mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          {{ permError }}
        </div>

        <div class="min-h-[140px] space-y-6 overflow-y-auto p-6">
          <div
            v-if="loadingPerm"
            class="flex items-center justify-center gap-2 py-8 text-sm text-gray-500"
          >
            <ArrowPathIcon class="h-4 w-4 animate-spin" />
            Memuat permission...
          </div>
          <p
            v-else-if="Object.keys(groupedPermissions).length === 0"
            class="text-center text-sm text-gray-500"
          >
            Belum ada data permission di database.
          </p>
          <div
            v-for="(perms, moduleName) in groupedPermissions"
            v-else
            :key="moduleName"
            class="space-y-3"
          >
            <h4 class="border-b border-gray-200/80 pb-1 text-sm font-semibold uppercase tracking-wider text-green-700">
              {{ moduleName }}
            </h4>
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label
                v-for="p in perms"
                :key="p.id"
                class="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200/80 p-3 transition-colors hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  :checked="rolePermissionIDs.includes(p.id)"
                  @change="handleTogglePerm(p.id)"
                  class="mt-0.5 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-600"
                />
                <div>
                  <div class="text-sm font-medium text-gray-800">{{ p.label }}</div>
                  <div class="font-mono text-[11px] text-gray-500">{{ p.code }}</div>
                </div>
              </label>
            </div>
          </div>
        </div>

        <div class="flex justify-end gap-3 rounded-b-2xl border-t border-gray-200/80 bg-gray-50 p-6">
          <button
            type="button"
            :disabled="savingPerm || loadingPerm"
            @click="closePermModal"
            class="h-10 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="savingPerm || loadingPerm"
            @click="handleSavePermissions"
            class="inline-flex h-10 items-center gap-2 rounded-xl bg-green-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
          >
            <ArrowPathIcon v-if="savingPerm" class="h-3.5 w-3.5 animate-spin" />
            Simpan Perubahan
          </button>
        </div>
      </div>
    </div>
  </div>
</template>