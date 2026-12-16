import { ref, watch, onMounted, onBeforeUnmount } from 'vue'

const THEME_KEY = 'skoolago-theme'

export function useTheme() {
  const theme = ref('light')

  const applyTheme = (value) => {
    if (typeof document === 'undefined') return
    document.documentElement.classList.toggle('dark', value === 'dark')
  }

  const init = () => {
    try {
      const stored = window.localStorage.getItem(THEME_KEY)
      if (stored === 'light' || stored === 'dark') {
        theme.value = stored
        return
      }
    } catch { /* ignore */ }
    theme.value = window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  }

  const toggleTheme = () => {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
    try {
      window.localStorage.setItem(THEME_KEY, theme.value)
    } catch { /* ignore */ }
  }

  watch(theme, applyTheme, { immediate: true })

  onMounted(() => {
    init()
    applyTheme(theme.value)
  })

  // Bersihkan class dark saat komponen unmount
  onBeforeUnmount(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('dark')
    }
  })

  return { theme, toggleTheme }
}