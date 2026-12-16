<script>
import { mapStores } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useTheme } from '@/composables/useTheme'
import ToastContainer from '@/components/ToastContainer.vue'

export default {
  name: 'App',

  components: {
    ToastContainer,
  },

  computed: {
    ...mapStores(useAuthStore),
  },

  watch: {
    'authStore.isAuthenticated'(isAuth) {
      if (isAuth && this.shouldRedirectFromCurrentRoute()) {
        this.$router.push({ name: 'dashboard' })
      }
    },
  },

  async mounted() {
    useTheme()
    
    if (this.authStore.loading) {
      await this.authStore.init()
    }
    if (this.authStore.isAuthenticated && this.shouldRedirectFromCurrentRoute()) {
      this.$router.push({ name: 'dashboard' })
    }
  },

  methods: {
    shouldRedirectFromCurrentRoute() {
      const path = this.$route?.path || '/'
      return path === '/' || path.includes('login') || path === '/pilih-portal'
    },
  },
}
</script>

<template>
  <RouterView />
  <ToastContainer />
</template>