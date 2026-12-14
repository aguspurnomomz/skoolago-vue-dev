import { createApp } from 'vue'
import { createPinia } from 'pinia'
import * as Sentry from '@sentry/vue'
import App from './App.vue'
import router from './router/index.js'
import { useAuthStore } from './stores/auth.ts'
import './style.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)

Sentry.init({
  app,
  dsn: import.meta.env.VITE_SENTRY_DSN,   
  environment: import.meta.env.MODE,
  integrations: [Sentry.browserTracingIntegration({ router })],
  tracesSampleRate: 0.1,
})

// Init auth store sebelum mount
const auth = useAuthStore()
auth.init().finally(() => {
  app.mount('#app')
})