<script setup lang="ts">
import type { Note } from '~~/shared/core/schema'

type FormState = { errors: Record<string, string>; values: { title: string; body: string } }

// Rendered per request: Nuxt server-renders every page unless routeRules opt into caching or prerendering.
const { data, refresh } = await useFetch<{ notes: Note[] }>('/api/notes', { query: { limit: 20 } })

// Without JavaScript the form posts to /notes, which redirects back with the outcome in a short-lived cookie.
const flash = useCookie<FormState | null>('notes_form', { default: () => null })
const state = reactive<FormState>(flash.value ?? { errors: {}, values: { title: '', body: '' } })
if (flash.value) flash.value = null

const pending = ref(false)

async function submit() {
  pending.value = true
  try {
    await $fetch('/api/notes', { method: 'POST', body: { title: state.values.title, body: state.values.body } })
    state.errors = {}
    state.values = { title: '', body: '' }
    await refresh()
  } catch (e) {
    const issues = (e as { data?: { issues?: { path: (string | number)[]; message: string }[] } }).data?.issues ?? []
    state.errors = {}
    for (const i of issues) state.errors[String(i.path[0] ?? 'form')] ??= i.message
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <main>
    <h1>Notes</h1>
    <form method="post" action="/notes" novalidate @submit.prevent="submit">
      <label>
        Title
        <input v-model="state.values.title" name="title" maxlength="120" :aria-invalid="!!state.errors.title">
        <span v-if="state.errors.title" class="error">{{ state.errors.title }}</span>
      </label>
      <label>
        Body
        <textarea v-model="state.values.body" name="body" rows="3" />
        <span v-if="state.errors.body" class="error">{{ state.errors.body }}</span>
      </label>
      <button type="submit" :disabled="pending">Add note</button>
    </form>

    <p v-if="!data?.notes.length" class="empty">No notes yet.</p>
    <ul v-else>
      <li v-for="n in data.notes" :key="n.id">
        <h2>{{ n.title }}</h2>
        <p v-if="n.body">{{ n.body }}</p>
        <time :datetime="n.createdAt">{{ n.createdAt.slice(0, 16).replace('T', ' ') }}</time>
      </li>
    </ul>
  </main>
</template>
