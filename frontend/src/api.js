const BASE = '/api'

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export const api = {
  getMenu: (minutes) => req('GET', `/menu/today${minutes ? `?minutes=${minutes}` : ''}`),
  getRecovery: () => req('GET', '/recovery'),
  getGoal: () => req('GET', '/goal'),
  putGoal: (body) => req('PUT', '/goal', body),
  getExercises: () => req('GET', '/exercises'),
  getExercise: (id) => req('GET', `/exercises/${id}`),
  getFormCard: (id) => req('GET', `/exercises/${id}/form`),
  postSet: (body) => req('POST', '/sets', body),
  getSets: (date) => req('GET', `/sets${date ? `?date=${date}` : ''}`),
  postBodylog: (body) => req('POST', '/bodylog', body),
  get1rmHistory: (exerciseId) => req('GET', `/progress/1rm/${exerciseId}`),
  getVolume: (weeks) => req('GET', `/progress/volume?weeks=${weeks}`),
  getBodylog: () => req('GET', '/progress/bodylog'),
  getCalendar: (month) => req('GET', `/calendar?month=${month}`),
  getDayDetail: (day) => req('GET', `/calendar/day/${day}`),
  getRecommend: (exerciseId) => req('GET', `/recommend/${exerciseId}`),
  substitute: (exerciseId, reason) => req('POST', '/substitute', { exercise_id: exerciseId, reason }),
  putExercise: (id, body) => req('PUT', `/exercises/${id}`, body),
}
