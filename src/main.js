import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router/index.js'
import { useAuthStore } from './stores/auth.ts'
import './style.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)

// Init auth store sebelum mount
const auth = useAuthStore()
auth.init().finally(() => {
  app.mount('#app')
})