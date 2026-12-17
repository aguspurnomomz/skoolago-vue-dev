// src/features/personal-exam/api.js
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL

function authHeaders(token) {
  return { Authorization: `Bearer ${token}` }
}

// =====================================================================
// Personal Students (teacher)
// =====================================================================
export const personalStudentApi = {
  async list(token, params) {
    const res = await axios.get(
      `${API_URL}/api/teacher/personal-students`,
      {
        headers: authHeaders(token),
        params: {
          search: params?.search,
          active_only: params?.active_only !== false ? 'true' : 'false',
        },
      }
    )
    return res.data
  },

  async get(token, id) {
    const res = await axios.get(
      `${API_URL}/api/teacher/personal-students/${id}`,
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async create(token, payload) {
    const res = await axios.post(
      `${API_URL}/api/teacher/personal-students`,
      payload,
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async update(token, id, payload) {
    const res = await axios.put(
      `${API_URL}/api/teacher/personal-students/${id}`,
      payload,
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async delete(token, id) {
    const res = await axios.delete(
      `${API_URL}/api/teacher/personal-students/${id}`,
      { headers: authHeaders(token) }
    )
    return res.data
  },
}

// =====================================================================
// Personal Exams (teacher)
// =====================================================================
export const personalExamApi = {
  async list(token, params) {
    const res = await axios.get(
      `${API_URL}/api/teacher/personal-exams`,
      { headers: authHeaders(token), params }
    )
    return res.data
  },

  async get(token, id) {
    const res = await axios.get(
      `${API_URL}/api/teacher/personal-exams/${id}`,
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async create(token, payload) {
    const res = await axios.post(
      `${API_URL}/api/teacher/personal-exams`,
      payload,
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async update(token, id, payload) {
    const res = await axios.put(
      `${API_URL}/api/teacher/personal-exams/${id}`,
      payload,
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async calculateCost(token, id) {
    const res = await axios.post(
      `${API_URL}/api/teacher/personal-exams/${id}/calculate-cost`,
      {},
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async publish(token, id) {
    const res = await axios.patch(
      `${API_URL}/api/teacher/personal-exams/${id}/publish`,
      {},
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async archive(token, id) {
    const res = await axios.patch(
      `${API_URL}/api/teacher/personal-exams/${id}/archive`,
      {},
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async delete(token, id) {
    const res = await axios.delete(
      `${API_URL}/api/teacher/personal-exams/${id}`,
      { headers: authHeaders(token) }
    )
    return res.data
  },
}

// =====================================================================
// Exam Participants (teacher)
// =====================================================================
export const examParticipantApi = {
  async list(token, examId) {
    const res = await axios.get(
      `${API_URL}/api/teacher/personal-exams/${examId}/participants`,
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async assign(token, examId, payload) {
    const res = await axios.post(
      `${API_URL}/api/teacher/personal-exams/${examId}/participants`,
      payload,
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async remove(token, examId, participantId) {
    const res = await axios.delete(
      `${API_URL}/api/teacher/personal-exams/${examId}/participants/${participantId}`,
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async generateCodes(token, examId, payload) {
    const res = await axios.post(
      `${API_URL}/api/teacher/personal-exams/${examId}/generate-access-codes`,
      payload || {},
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async regenerateCode(token, examId, participantId) {
    const res = await axios.post(
      `${API_URL}/api/teacher/personal-exams/${examId}/participants/${participantId}/regenerate-code`,
      {},
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async qrSheet(token, examId) {
    const res = await axios.get(
      `${API_URL}/api/teacher/personal-exams/${examId}/qr-sheet`,
      { headers: authHeaders(token) }
    )
    return res.data
  },
}

// =====================================================================
// Token (teacher)
// =====================================================================
export const tokenApi = {
  async balance(token) {
    const res = await axios.get(
      `${API_URL}/api/teacher/token-balance`,
      { headers: authHeaders(token) }
    )
    return res.data
  },

  async transactions(token, params) {
    const res = await axios.get(
      `${API_URL}/api/teacher/token-transactions`,
      { headers: authHeaders(token), params }
    )
    return res.data
  },

  async pricing(token) {
    const res = await axios.get(
      `${API_URL}/api/teacher/token-pricing`,
      { headers: authHeaders(token) }
    )
    return res.data
  },
}

// =====================================================================
// AI (teacher)
// =====================================================================
export const aiApi = {
  async generateCost(token, numberOfQ) {
    const res = await axios.get(
      `${API_URL}/api/teacher/ai/generate-cost`,
      {
        headers: authHeaders(token),
        params: { number_of_q: numberOfQ },
      }
    )
    return res.data
  },

  async generate(token, payload) {
    const res = await axios.post(
      `${API_URL}/api/teacher/ai/generate-questions`,
      payload,
      { headers: authHeaders(token) }
    )
    return res.data
  },
}

// =====================================================================
// Public Exam (siswa — tanpa login)
// =====================================================================
export const publicExamApi = {
  async getByCode(code) {
    const res = await axios.get(
      `${API_URL}/api/public/personal-exam/access/${code}`
    )
    return res.data
  },

  async start(accessCode) {
    const res = await axios.post(
      `${API_URL}/api/public/personal-exam/start`,
      { access_code: accessCode }
    )
    return res.data
  },

  async submit(payload) {
    const res = await axios.post(
      `${API_URL}/api/public/personal-exam/submit`,
      payload
    )
    return res.data
  },

  async result(sessionToken) {
    const res = await axios.get(
      `${API_URL}/api/public/personal-exam/result/${sessionToken}`
    )
    return res.data
  },
}