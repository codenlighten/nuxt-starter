import { expect, test } from '@playwright/test'

// Nuxt-only: the plain form route must refuse a cross-site post (Next.js and SvelteKit check this themselves).
test('a cross-site form post is refused and adds nothing', async ({ request }) => {
  const title = `csrf ${Date.now()}`
  const r = await request.post('/notes', {
    headers: { origin: 'https://evil.example', 'content-type': 'application/x-www-form-urlencoded' },
    data: `title=${encodeURIComponent(title)}`,
    maxRedirects: 0,
  })
  expect(r.status()).toBe(403)
  const list = (await (await request.get('/api/notes?limit=50')).json()) as { notes: { title: string }[] }
  expect(list.notes.map((n) => n.title)).not.toContain(title)
})

test('a same-origin form post is accepted', async ({ request, baseURL }) => {
  const r = await request.post('/notes', {
    headers: { origin: baseURL!, 'content-type': 'application/x-www-form-urlencoded' },
    data: 'title=same-origin',
    maxRedirects: 0,
  })
  expect(r.status()).toBe(303)
})
