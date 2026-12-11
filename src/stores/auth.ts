import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import api from '@/lib/api'
import type { User, Session } from '@supabase/supabase-js'

let authListenerRegistered = false
let inFlightRoleCheck: Promise<string | null> | null = null

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const session = ref<Session | null>(null)
  const loading = ref(true)
  const role = ref<string | null>(null)
  const roleCheckedForUserId = ref<string | null>(null)
  const authError = ref<string | null>(null)

  const isAuthenticated = computed(() => !!session.value)

  function clearAuthState() {
    session.value = null
    user.value = null
    role.value = null
    roleCheckedForUserId.value = null
    authError.value = null
  }

  async function init() {
    if (!authListenerRegistered) {
      authListenerRegistered = true

      supabase.auth.onAuthStateChange(async (event, nextSession: Session | null) => {
        const previousUserId = user.value?.id ?? null
        session.value = nextSession
        user.value = nextSession?.user ?? null

        if (!nextSession || event === 'SIGNED_OUT') {
          role.value = null
          roleCheckedForUserId.value = null
          loading.value = false
          return
        }

        const nextUserId = nextSession.user?.id ?? null
        const userChanged = previousUserId !== nextUserId
        const alreadyChecked =
          !userChanged &&
          roleCheckedForUserId.value === nextUserId &&
          role.value !== null

        if (userChanged) {
          role.value = null
          roleCheckedForUserId.value = null
        }

        // Hindari memanggil check-role ulang saat TOKEN_REFRESHED atau pindah tab
        // jika role untuk user yang sama sudah pernah dicek.
        if (!alreadyChecked && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || !role.value)) {
          await checkRole()
        }

        loading.value = false
      })
    }

    const { data: { session: currentSession } } = await supabase.auth.getSession()
    session.value = currentSession
    user.value = currentSession?.user ?? null

    if (currentSession?.user?.id) {
      await checkRole()
    } else {
      role.value = null
      roleCheckedForUserId.value = null
    }

    loading.value = false
  }

  async function checkRole(force = false): Promise<string | null> {
    const currentUserId = user.value?.id ?? session.value?.user?.id ?? null
    if (!currentUserId) {
      role.value = null
      roleCheckedForUserId.value = null
      return null
    }

    if (
      !force &&
      role.value !== null &&
      roleCheckedForUserId.value === currentUserId
    ) {
      return role.value
    }

    if (inFlightRoleCheck) {
      return inFlightRoleCheck
    }

    inFlightRoleCheck = (async () => {
      try {
        authError.value = null
        const res = await api.get('/api/auth/check-role')
        const resolvedRole = res.data?.role ?? null
        role.value = resolvedRole
        roleCheckedForUserId.value = currentUserId
        return resolvedRole
      } catch (error: any) {
        console.error('Gagal cek role:', error.response?.data || error.message)
        authError.value = error.response?.data?.error || error.message
        role.value = null
        roleCheckedForUserId.value = null
        return null
      } finally {
        inFlightRoleCheck = null
      }
    })()

    return inFlightRoleCheck
  }

  async function loginWithEmail(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  async function loginWithGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/dashboard' },
    })
    if (error) throw error
  }

  async function logout() {
    await supabase.auth.signOut()
    clearAuthState()
  }

  return {
    user,
    session,
    loading,
    role,
    roleCheckedForUserId,
    authError,
    isAuthenticated,
    init,
    loginWithEmail,
    loginWithGoogle,
    logout,
    checkRole,
  }
})

// case sewaktu-waktu butuh menyegarkan role secara manual (misalnya setelah perubahan hak akses), cukup panggil `await authStore.checkRole(true)`.