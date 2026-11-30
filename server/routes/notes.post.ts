import { submitForm } from '~~/shared/core/api'
import { getStore } from '~~/shared/core/instance'

// The no-JavaScript path: a plain form post. On error the outcome rides back in a short-lived cookie.
export default defineEventHandler(async (event) => {
  // Nuxt has no built-in CSRF check for form posts (Next.js and SvelteKit do), so refuse cross-site ones here.
  const site = getRequestHeader(event, 'sec-fetch-site')
  const origin = getRequestHeader(event, 'origin')
  if ((site && site !== 'same-origin') || (origin && origin !== getRequestURL(event).origin)) {
    throw createError({ statusCode: 403, statusMessage: 'Cross-site form posts are refused' })
  }
  const data = await readFormData(event)
  const result = submitForm(getStore(), { title: data.get('title'), body: data.get('body') })
  if (!result.ok) {
    setCookie(event, 'notes_form', JSON.stringify({ errors: result.errors, values: result.values }), {
      httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60,
    })
  }
  return sendRedirect(event, '/', 303)
})
