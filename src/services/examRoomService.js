// src/services/examRoomService.js
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL

const authHeaders = (token) => ({
  headers: { Authorization: `Bearer ${token}` },
})

// ============ MASTER RUANGAN ============
export const listExamRooms = async (token) => {
  const res = await axios.get(
    `${API_URL}/api/school-admin/exam-rooms`,
    authHeaders(token)
  )
  return res.data.rooms
}

export const createExamRoom = async (token, data) => {
  const res = await axios.post(
    `${API_URL}/api/school-admin/exam-rooms`,
    data,
    authHeaders(token)
  )
  return res.data
}

export const updateExamRoom = async (token, id, data) => {
  const res = await axios.put(
    `${API_URL}/api/school-admin/exam-rooms/${id}`,
    data,
    authHeaders(token)
  )
  return res.data
}

export const deleteExamRoom = async (token, id) => {
  const res = await axios.delete(
    `${API_URL}/api/school-admin/exam-rooms/${id}`,
    authHeaders(token)
  )
  return res.data
}

// ============ PLOTTING ============
export const getStudentsPlacement = async (token, scheduleId) => {
  const res = await axios.get(
    `${API_URL}/api/school-admin/exam-schedules/${scheduleId}/students-placement`,
    authHeaders(token)
  )
  return res.data
  // { unassigned_students: StudentItem[], assigned_students: AssignedStudent[] }
}

export const assignStudentsToRoom = async (token, scheduleId, roomId, studentIds) => {
  const res = await axios.post(
    `${API_URL}/api/school-admin/exam-schedules/${scheduleId}/assign-room`,
    { room_id: roomId, student_ids: studentIds },
    authHeaders(token)
  )
  return res.data
}

export const autoAssignRooms = async (token, scheduleId) => {
  const res = await axios.post(
    `${API_URL}/api/school-admin/exam-schedules/${scheduleId}/auto-assign-rooms`,
    {},
    authHeaders(token)
  )
  return res.data
}

export const removeStudentFromRoom = async (token, scheduleId, roomId, studentId) => {
  const res = await axios.delete(
    `${API_URL}/api/school-admin/exam-schedules/${scheduleId}/rooms/${roomId}/students/${studentId}`,
    authHeaders(token)
  )
  return res.data
}

// ============ KARTU UJIAN ============
export const getExamCards = async (token, scheduleId, roomId) => {
  const params = roomId ? { room_id: roomId } : {}
  const res = await axios.get(
    `${API_URL}/api/school-admin/exam-schedules/${scheduleId}/cards`,
    { ...authHeaders(token), params }
  )
  return res.data
}