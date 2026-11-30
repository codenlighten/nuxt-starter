import { createNoteFromRequest } from '~~/shared/core/api'
import { getStore } from '~~/shared/core/instance'

export default defineEventHandler(async (event) => {
  const r = await createNoteFromRequest(getStore(), toWebRequest(event))
  setResponseStatus(event, r.status)
  return r.body
})
