import { ref, reactive } from 'vue'

const initialForm = {
  name: '',
  email: '',
  whatsapp: '',
  school: '',
  position: '',
  source: '',
}

export function useContactForm(submitHandler) {
  const formValues = reactive({ ...initialForm })
  const isSubmitting = ref(false)
  const isSubmitted = ref(false)
  const errorMessage = ref('')

  const reset = () => {
    Object.assign(formValues, initialForm)
  }

  const handleSubmit = async () => {
    if (isSubmitting.value) return // cegah kirim ganda
    errorMessage.value = ''
    isSubmitting.value = true

    try {
      if (submitHandler) {
        await submitHandler({ ...formValues })
      }
      isSubmitted.value = true
      reset()
    } catch (err) {
      errorMessage.value = 'Gagal mengirim data. Silakan coba lagi.'
      console.error(err)
    } finally {
      isSubmitting.value = false
    }
  }

  return {
    formValues,
    isSubmitting,
    isSubmitted,
    errorMessage,
    handleSubmit,
    reset,
  }
}