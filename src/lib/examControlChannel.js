// src/lib/examControlChannel.js
import { supabase } from './supabaseClient'

/**
 * Subscribe ke channel `exam-control-{scheduleId}`.
 * Return fungsi unsubscribe.
 *
 * @param {string} scheduleId
 * @param {(event: { type: 'block'|'unblock'|'warning', student_id?: string, session_token?: string, reason?: string, message?: string }) => void} onEvent
 * @returns {() => void} unsubscribe
 */
export function subscribeExamControl(scheduleId, onEvent) {
  const channelName = `exam-control-${scheduleId}`

  const channel = supabase
    .channel(channelName, {
      config: {
        broadcast: { self: true, ack: false },
      },
    })
    .on('broadcast', { event: 'control' }, (payload) => {
      try {
        const event = payload.payload
        if (!event?.type) return
        onEvent(event)
      } catch (e) {
        console.warn('[exam-control] invalid payload', e)
      }
    })
    .subscribe((status) => {
      console.log(`[exam-control] ${channelName} status:`, status)
    })

  return () => {
    try {
      supabase.removeChannel(channel)
    } catch (e) {
      console.warn('[exam-control] failed to unsubscribe', e)
    }
  }
}

/**
 * Kirim event control ke channel. Dipakai dari frontend admin (opsional).
 * Kalau kontrol dari backend Go, lihat `sendExamBroadcast` di routes.go.
 */
export async function broadcastExamControl(scheduleId, event) {
  const channelName = `exam-control-${scheduleId}`

  const channel = supabase.channel(channelName)

  try {
    await channel.subscribe()
    await channel.send({
      type: 'broadcast',
      event: 'control',
      payload: event,
    })
  } finally {
    setTimeout(() => {
      supabase.removeChannel(channel)
    }, 500)
  }
}