import { listNotes } from '~~/shared/core/api'
import { getStore } from '~~/shared/core/instance'

export default defineEventHandler((event) => {
  const r = listNotes(getStore(), new URLSearchParams(getQuery(event) as Record<string, string>))
  setResponseStatus(event, r.status)
  return r.body
})
