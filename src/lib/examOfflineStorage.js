// src/lib/examOfflineStorage.js
const KEY_PREFIX = 'tp_exam_'

// ============ Snapshots ============
export function saveSnapshot(snapshot) {
  try {
    localStorage.setItem(
      `${KEY_PREFIX}snapshot_${snapshot.schedule_id}`,
      JSON.stringify(snapshot)
    )
  } catch (e) {
    console.error('Gagal simpan snapshot:', e)
  }
}

export function loadSnapshot(scheduleId) {
  try {
    const raw = localStorage.getItem(`${KEY_PREFIX}snapshot_${scheduleId}`)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function clearSnapshot(scheduleId) {
  try {
    localStorage.removeItem(`${KEY_PREFIX}snapshot_${scheduleId}`)
  } catch {
    // ignore
  }
}

// ============ Answers ============
export function saveAnswers(scheduleId, answers) {
  try {
    localStorage.setItem(
      `${KEY_PREFIX}answers_${scheduleId}`,
      JSON.stringify(answers)
    )
  } catch (e) {
    console.error('Gagal simpan jawaban:', e)
  }
}

export function loadAnswers(scheduleId) {
  try {
    const raw = localStorage.getItem(`${KEY_PREFIX}answers_${scheduleId}`)
    if (!raw) return {}
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

export function clearAnswers(scheduleId) {
  try {
    localStorage.removeItem(`${KEY_PREFIX}answers_${scheduleId}`)
  } catch {
    // ignore
  }
}

// ============ Tab switch count ============
export function saveTabSwitchCount(scheduleId, count) {
  try {
    localStorage.setItem(`${KEY_PREFIX}tabsw_${scheduleId}`, String(count))
  } catch {
    // ignore
  }
}

export function loadTabSwitchCount(scheduleId) {
  try {
    const raw = localStorage.getItem(`${KEY_PREFIX}tabsw_${scheduleId}`)
    return raw ? parseInt(raw, 10) : 0
  } catch {
    return 0
  }
}

// ============ Submit queue ============
export function queueSubmit(item) {
  try {
    const queue = loadSubmitQueue()
    queue.push(item)
    localStorage.setItem(`${KEY_PREFIX}submit_queue`, JSON.stringify(queue))
  } catch (e) {
    console.error('Gagal queue submit:', e)
  }
}

export function loadSubmitQueue() {
  try {
    const raw = localStorage.getItem(`${KEY_PREFIX}submit_queue`)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function removeFromQueue(sessionToken) {
  try {
    const queue = loadSubmitQueue().filter((q) => q.session_token !== sessionToken)
    localStorage.setItem(`${KEY_PREFIX}submit_queue`, JSON.stringify(queue))
  } catch {
    // ignore
  }
}

// ============ Clear semua data untuk schedule tertentu ============
export function clearAllForSchedule(scheduleId) {
  clearSnapshot(scheduleId)
  clearAnswers(scheduleId)
  try {
    localStorage.removeItem(`${KEY_PREFIX}tabsw_${scheduleId}`)
  } catch {
    // ignore
  }
}