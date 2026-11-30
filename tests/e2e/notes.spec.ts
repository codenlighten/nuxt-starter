import { expect, test } from "@playwright/test";

// The same suite runs against all three starters' production builds.
const unique = (label: string) => `${label} ${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

test("health answers ok", async ({ request }) => {
  const r = await request.get("/api/health");
  expect(r.status()).toBe(200);
  expect(await r.json()).toEqual({ ok: true });
});

test("the JSON API follows the contract", async ({ request, baseURL }) => {
  const title = unique("api");
  const created = await request.post("/api/notes", { data: { title: `  ${title}  `, body: "b" } });
  expect(created.status()).toBe(201);
  expect(await created.json()).toMatchObject({ title, body: "b" });

  const listed = await request.get("/api/notes?limit=50");
  expect(listed.status()).toBe(200);
  const page1 = (await listed.json()) as { notes: { title: string }[] };
  expect(page1.notes.map((n) => n.title)).toContain(title);

  expect((await request.post("/api/notes", { headers: { "content-type": "text/plain", origin: baseURL! }, data: "{}" })).status()).toBe(415);
  expect((await request.post("/api/notes", { data: { title: "" } })).status()).toBe(400);
  expect((await request.post("/api/notes", { data: { title: "x", extra: 1 } })).status()).toBe(400);
  expect((await request.post("/api/notes", { data: { title: "x", body: "y".repeat(20000) } })).status()).toBe(413);
  expect((await request.get("/api/notes?limit=0")).status()).toBe(400);
});

test("the page is rendered per request", async ({ page, request }) => {
  const title = unique("fresh");
  await page.goto("/");
  await expect(page.getByText(title)).toHaveCount(0);
  await request.post("/api/notes", { data: { title } });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

test("security headers are set", async ({ request }) => {
  const r = await request.get("/");
  expect(r.headers()["x-content-type-options"]).toBe("nosniff");
  expect(r.headers()["referrer-policy"]).toBe("same-origin");
  expect(r.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
});

test("adding a note with JavaScript", async ({ page }) => {
  const title = unique("js");
  await page.goto("/");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Body").fill("written in the browser");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("a validation error is shown, and what was typed is kept", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Body").fill("kept");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("Title is required")).toBeVisible();
  await expect(page.getByLabel("Body")).toHaveValue("kept");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the form still adds a note", async ({ page }) => {
    const title = unique("nojs");
    await page.goto("/");
    await page.getByLabel("Title").fill(title);
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  });

  test("and shows a validation error", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Title is required")).toBeVisible();
  });
});
