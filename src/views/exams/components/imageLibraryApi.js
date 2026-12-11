import { supabase } from '../../../lib/supabase'

const API_URL = import.meta.env.VITE_API_URL

async function authFetch(path, init = {}) {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.access_token) {
    throw new Error('Sesi tidak valid. Silakan login ulang.')
  }
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
      Authorization: `Bearer ${session.access_token}`,
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Permintaan gagal (${res.status})`)
  }
  return res.json()
}

export async function listLibraryImages(params) {
  const qs = new URLSearchParams({
    scope: params.scope,
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 24),
  })
  if (params.q) qs.set('q', params.q)
  return authFetch(`/api/upload/images?${qs.toString()}`)
}

export async function deleteLibraryImage(id) {
  await authFetch(`/api/upload/images/${id}`, { method: 'DELETE' })
}

export async function confirmUpload(input) {
  return authFetch('/api/upload/images/confirm', {
    method: 'POST',
    body: JSON.stringify({
      object_key: input.objectKey,
      original_name: input.originalName || '',
    }),
  })
}

export async function getStorageUsage() {
  return authFetch('/api/upload/storage-usage')
}