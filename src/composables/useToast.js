import { ref, onBeforeUnmount } from 'vue'

// State global (singleton) 
const toasts = ref([])
let nextId = 1
const timers = new Map()

const DEFAULT_DURATION = 4000

const remove = (id) => {
  const idx = toasts.value.findIndex((t) => t.id === id)
  if (idx !== -1) toasts.value.splice(idx, 1)
  const timer = timers.get(id)
  if (timer) {
    clearTimeout(timer)
    timers.delete(id)
  }
}

const push = (type, message, duration = DEFAULT_DURATION) => {
  const id = nextId++
  toasts.value.push({ id, type, message })
  if (duration > 0) {
    timers.set(id, setTimeout(() => remove(id), duration))
  }
  return id
}

export function useToast() {
  // Cleanup hanya saat root component unmount 
  onBeforeUnmount(() => {
  })

  return {
    toasts,
    success: (msg, duration) => push('success', msg, duration),
    error: (msg, duration) => push('error', msg, duration),
    info: (msg, duration) => push('info', msg, duration),
    remove,
  }
}