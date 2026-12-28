import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from '@tanstack/react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { PartPage } from './parts.$partId'
import { openMenu } from '../test-menu'
import { strings } from '../lib/strings'
import type { PartDetail } from '../lib/types'

/**
 * The part page, which is where `CLAUDE.md`'s measurement rules actually reach a screen.
 *
 * Most of these assert a refusal rather than a rendering: no volume for an open mesh, no
 * figure without its provenance, no "approximate" on an analytic value. Those are the
 * cases a page that simply printed its JSON would get wrong while looking entirely
 * correct, and none of them is visible from the API tests — the route hands back `null`
 * and it is this component that decides whether `null` reads as zero, as blank, or as a
 * sentence.
 */

const PART: PartDetail = {
  yours: true,
  id: '01931b6e-0000-7000-8000-00000000aaaa',
  library: '01931b6e-0000-7000-8000-000000000001',
  revision: '01931b6e-0000-7000-8000-00000000bbbb',
  revLabel: '1',
  name: 'Bearing block, 608ZZ',
  partNumber: 'LP-1042-03',
  creator: null,
  tags: [],
  materials: [],
  materialsTyped: false,
  custom: {},
  sourcePath: 'brackets/steel/LP-1042-03.stl',
  triangleCount: 48112,
  isWatertight: true,
  bboxMm: { value: [61, 42, 18.5], approximate: true },
  volumeMm3: { value: 21478.5, approximate: true },
  surfaceAreaMm2: { value: 9804.25, approximate: true },
  massG: null,
  sourceHash: '2222222222222222222222222222222222222222222222222222222222222222',
  sourceFormat: 'stl',
  sourceBytes: 204800,
  storedBytes: 91204,
  compressed: true,
  pack: null,
  directory: 'libraries/default/Brackets/nema-17-motor-mount',
  storagePath: 'libraries/default/Brackets/nema-17-motor-mount/nema-17-motor-mount.stl',
  fileRoot: 'store',
  createdAt: '2026-09-06T10:00:00Z',
  updatedAt: '2026-09-06T10:00:00Z',
}

beforeEach(() => {
  vi.unstubAllGlobals()
})

/** A fetch that answers the detail route with `part`, or a status when given a number. */
/**
 * Answers the detail route with `part`, or with a status when given a number.
 *
 * URL-aware, and it has to be: the page fetches its gallery as well now, and a stub that
 * answered every request with a `PartDetail` handed `[].map` an object. That did not fail
 * these tests — the gallery query had not resolved by the time they asserted — which is the
 * kind of latent flake worth closing at the stub rather than discovering later.
 */
function stub(
  part: PartDetail | number,
  images: unknown[] = [],
  /** Which of the page's two secondary fetches should fail, for the tests that need one to. */
  broken: { images?: boolean; sources?: boolean } = {},
) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/images')) {
        if (broken.images) return { ok: false, status: 503, json: async () => ({}) }
        return { ok: true, status: 200, json: async () => images }
      }
      // And its history, for the same reason: one revision, so no History section.
      // And the library's custom fields, which the page lists beside the tags.
      if (url.endsWith('/revisions') || url.endsWith('/api/libraries') || url.endsWith('/fields')) return { ok: true, status: 200, json: async () => [] }
      // The page reads its sources too. Same reason as the gallery above: a stub that
      // answered this with a `PartDetail` would hand `[].map` an object.
      if (url.endsWith('/sources')) {
        if (broken.sources) return { ok: false, status: 503, json: async () => ({}) }
        return { ok: true, status: 200, json: async () => [] }
      }
      return typeof part === 'number'
        ? { ok: false, status: part, json: async () => ({}) }
        : { ok: true, status: 200, json: async () => part }
    }),
  )
}

/** The page needs a router in scope: it renders a `<Link to="/">` back to the grid. */
function renderPage() {
  const rootRoute = createRootRoute({ component: () => <PartPage partId={PART.id} /> })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  )
}

/** The row whose `<dt>` is `label`, so an assertion names the figure it means. */
async function row(label: string): Promise<HTMLElement> {
  const term = await screen.findByText(label)
  const value = term.nextElementSibling
  expect(value).not.toBeNull()
  return value as HTMLElement
}

test('a tessellated figure is labelled and an analytic one is not', async () => {
  // The Phase 2 shape, and the reason the badge is per figure rather than per page: one
  // revision carrying an analytic volume beside a tessellated surface area. A page-level
  // badge is wrong about one of them whichever way it is set.
  stub({
    ...PART,
    volumeMm3: { value: 21478.5, approximate: false },
    surfaceAreaMm2: { value: 9804.25, approximate: true },
  })
  renderPage()

  const volume = await row(strings.detail.volume)
  expect(within(volume).queryByText(strings.detail.approximate)).toBeNull()
  const area = await row(strings.detail.surfaceArea)
  expect(within(area).getByText(strings.detail.approximate)).toBeDefined()
})

test('a tessellated figure says approximate in words, on screen and to a screen reader', async () => {
  // `CLAUDE.md`: mesh-derived measurements are labelled "approximate", always. A bare ≈
  // with a tooltip is a symbol to learn on screen and, to a screen reader, a title
  // attribute it may never announce.
  stub({
    ...PART,
    volumeMm3: { value: 21478.5, approximate: false },
    surfaceAreaMm2: { value: 9804.25, approximate: true },
  })
  renderPage()

  expect(await screen.findByText(strings.detail.approximateKey)).toBeDefined()
  const area = await row(strings.detail.surfaceArea)
  expect(within(area).getByText(strings.detail.approximateSpoken.trim())).toBeDefined()
  expect(within(area).getByText(strings.detail.approximate).getAttribute('aria-hidden')).toBe(
    'true',
  )
  const volume = await row(strings.detail.volume)
  expect(within(volume).queryByText(strings.detail.approximateSpoken.trim())).toBeNull()
})

test('the triangle count carries the ≈ its mesh-read neighbours do, and not beside analytic ones', async () => {
  // CLAUDE.md: a triangle count is read off the mesh like the box, the volume and the area, so it is labelled (A25).
  stub(PART)
  renderPage()
  const triangles = await row(strings.detail.triangles)
  expect(within(triangles).getByText(strings.detail.approximate)).toBeDefined()
  expect(await screen.findByText(strings.detail.approximateKey)).toBeDefined()
})

test('a part whose figures are all analytic shows no approximate key', async () => {
  // The key explains a mark. With no mark on the page it would be a claim about nothing.
  stub({
    ...PART,
    bboxMm: null,
    volumeMm3: { value: 21478.5, approximate: false },
    surfaceAreaMm2: { value: 9804.25, approximate: false },
  })
  renderPage()

  await row(strings.detail.surfaceArea)
  expect(screen.queryByText(strings.detail.approximateKey)).toBeNull()
  expect(within(await row(strings.detail.triangles)).queryByText(strings.detail.approximate)).toBeNull()
})

test('a mass carries the approximate key even where every measured figure is analytic', async () => {
  // L3, item 3. A density is typed by a person and never measured, so the product is approximate
  // however the volume was read. This is the case the key could be forgotten in: on a mesh the
  // volume already prints a ≈, so a mesh page passes whether or not `massG` is counted.
  stub({
    ...PART,
    materials: ['C93200 bronze'],
    materialsTyped: true,
    bboxMm: { value: [61, 42, 18.5], approximate: false },
    volumeMm3: { value: 21478.5, approximate: false },
    surfaceAreaMm2: { value: 9804.25, approximate: false },
    massG: { value: 191.8, approximate: true },
  })
  renderPage()

  const mass = await row(strings.detail.mass)
  expect(within(mass).getByText(strings.detail.approximateSpoken.trim())).toBeDefined()
  expect(within(mass).getByText(strings.detail.massSource('C93200 bronze'))).toBeDefined()
  expect(screen.getByText(strings.detail.approximateKey)).toBeDefined()
  const volume = await row(strings.detail.volume)
  expect(within(volume).queryByText(strings.detail.approximateSpoken.trim())).toBeNull()
})

test('a part with no mass says which of the reasons it is', async () => {
  // Four reasons, and a blank would read as "weighs nothing" for all four. Three of them are
  // something the reader can act on, which is why each is said in its own words.
  for (const [part, said] of [
    // No volume first: an open mesh told to set a density would still have no mass after setting one.
    [{ isWatertight: false, volumeMm3: null }, strings.detail.massNoVolume],
    // And a part somebody has just said holds no material must not be told to give it one.
    [{ materials: [], materialsTyped: true }, strings.detail.massHoldsNone],
    [{ materials: [] }, strings.detail.massNoMaterial],
    [
      { materials: ['C93200 bronze', 'PTFE'], materialsTyped: true },
      strings.detail.massSeveralMaterials,
    ],
    [
      { materials: ['C93200 bronze'], materialsTyped: true },
      strings.detail.massNoDensity('C93200 bronze'),
    ],
  ] satisfies [Partial<PartDetail>, string][]) {
    stub({ ...PART, massG: null, ...part })
    const view = renderPage()
    const mass = await row(strings.detail.mass)
    expect(within(mass).getByText(said)).toBeDefined()
    view.unmount()
  }
})

test('an open mesh says why it has no volume rather than showing a blank', async () => {
  // "Measurement must not lie" includes declining to measure. A blank here reads as zero,
  // and zero is a number this part does not have.
  stub({ ...PART, isWatertight: false, volumeMm3: null })
  renderPage()

  const volume = await row(strings.detail.volume)
  expect(within(volume).getByText(strings.detail.volumeUnavailable)).toBeDefined()
})

test('a missing volume on a closed mesh is unknown, not a refusal to measure', async () => {
  // The other `null`. "Not available — the mesh is not closed" would be a false
  // explanation for a watertight part whose figure simply was not recorded.
  stub({ ...PART, isWatertight: true, volumeMm3: null })
  renderPage()

  const volume = await row(strings.detail.volume)
  expect(within(volume).getByText(strings.detail.unknown)).toBeDefined()
  expect(within(volume).queryByText(strings.detail.volumeUnavailable)).toBeNull()
})

test('the path is shown, because it is what tells two parts of the same name apart', async () => {
  // Slice 6a moved identity from the name to the path. Two parts called `bracket` in two
  // folders are one part and one silent skip without it, so a page that omitted it could
  // not answer "which bracket is this".
  stub(PART)
  renderPage()

  const path = await row(strings.detail.sourcePath)
  expect(within(path).getByText('brackets/steel/LP-1042-03.stl')).toBeDefined()
})

test('a part that is gone shows one actionable message', async () => {
  // A 404 and an unreachable api land here alike: this page was reached from a grid that
  // may be stale, and going back is what refreshes it either way.
  stub(404)
  renderPage()

  expect(await screen.findByText(strings.detail.failed)).toBeDefined()
})

/**
 * A photograph appears **above** the render rather than instead of it. The generated view is
 * the honest picture of the geometry and stays; the photograph is what the geometry cannot
 * show. `part_image`'s ordering column exists so both can, which was an owner decision.
 */
test('shows the pictures attached to a part, alongside the render', async () => {
  stub(PART, [
    {
      id: '01a07c10-0000-7000-8000-000000000001',
      src: 'data:image/webp;base64,UklGRg==',
      origin: 'uploaded',
      sourceUrl: null,
      fit: 'cover',
      focusX: 0.5,
      focusY: 0.5,
    },
  ])
  renderPage()

  const picture = await screen.findByAltText(strings.images.alt(PART.name, 0))
  expect(picture.getAttribute('src')).toBe('data:image/webp;base64,UklGRg==')
})

/**
 * A refused file keeps the server's own sentence, which names the limit that was broken.
 * A generic "upload failed" would drop the one thing the person who picked the file needs.
 */
test('a refused picture shows the reason the server gave', async () => {
  stub(PART)
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string }) => {
      if (url.endsWith('/images') && init?.method === 'POST') {
        return {
          ok: false,
          status: 422,
          json: async () => ({
            message: 'That image is 16×16, and the smallest side must be at least 64 pixels.',
          }),
        }
      }
      if (url.endsWith('/images')) return { ok: true, status: 200, json: async () => [] }
      if (url.endsWith('/sources') || url.endsWith('/revisions') || url.endsWith('/api/libraries') || url.endsWith('/fields'))
        return { ok: true, status: 200, json: async () => [] }
      return { ok: true, status: 200, json: async () => PART }
    }),
  )
  renderPage()

  const picker = await screen.findByRole('button', { name: strings.images.add })
  const input = picker.previousElementSibling as HTMLInputElement
  fireEvent.change(input, {
    target: { files: [new File(['not really a png'], 'icon.png', { type: 'image/png' })] },
  })

  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    'That image is 16×16, and the smallest side must be at least 64 pixels.',
  )
})

/**
 * The other way in, end to end through the client: the address goes to `/from-url` as JSON
 * and the gallery is re-read. What this pins down is the *route* — sending the URL to the
 * upload route as a raw body would reach a server that tried to decode it as an image and
 * refused it with a sentence about file formats, which is a confusing way to be told the
 * client posted to the wrong place.
 */
test('pasting an address posts it to the fetch route and shows the picture', async () => {
  stub(PART)
  let posted: { url: string } | null = null
  let gallery: unknown[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      if (url.endsWith('/images/from-url')) {
        posted = JSON.parse(init?.body ?? '{}') as { url: string }
        gallery = [
          {
            id: '01931b6e-0000-7000-8000-0000000000ff',
            src: 'data:image/webp;base64,UklGRg==',
            origin: 'url_supplied',
            sourceUrl: posted.url,
            fit: 'cover',
            focusX: 0.5,
            focusY: 0.5,
          },
        ]
        return { ok: true, status: 201, json: async () => ({ id: 'x', width: 900, height: 600 }) }
      }
      if (url.endsWith('/images')) return { ok: true, status: 200, json: async () => gallery }
      if (url.endsWith('/sources') || url.endsWith('/revisions') || url.endsWith('/api/libraries') || url.endsWith('/fields'))
        return { ok: true, status: 200, json: async () => [] }
      return { ok: true, status: 200, json: async () => PART }
    }),
  )
  renderPage()

  fireEvent.click(await screen.findByRole('button', { name: strings.images.addFromUrl }))
  fireEvent.change(screen.getByRole('textbox', { name: strings.images.urlLabel }), {
    target: { value: 'https://example.com/idler-pulley.jpg' },
  })
  fireEvent.click(screen.getByRole('button', { name: strings.images.fetch }))

  const picture = await screen.findByAltText(strings.images.alt(PART.name, 0))
  expect(picture.getAttribute('title')).toBe(
    strings.images.from('https://example.com/idler-pulley.jpg'),
  )
  expect(posted).toEqual({ url: 'https://example.com/idler-pulley.jpg' })
})

/**
 * **The refusal a person will actually hit**, and the reason `uploadPartImage` treats these
 * statuses as answers rather than failures: the server's sentence explains that the address
 * points inside a private network, which "the picture could not be stored" could not.
 */
test('an address the server will not fetch from keeps the explanation it gave', async () => {
  stub(PART)
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/images/from-url')) {
        return {
          ok: false,
          status: 422,
          json: async () => ({
            message: 'That address is not one this server will fetch from.',
          }),
        }
      }
      if (url.endsWith('/images')) return { ok: true, status: 200, json: async () => [] }
      if (url.endsWith('/sources') || url.endsWith('/revisions') || url.endsWith('/api/libraries') || url.endsWith('/fields'))
        return { ok: true, status: 200, json: async () => [] }
      return { ok: true, status: 200, json: async () => PART }
    }),
  )
  renderPage()

  fireEvent.click(await screen.findByRole('button', { name: strings.images.addFromUrl }))
  fireEvent.change(screen.getByRole('textbox', { name: strings.images.urlLabel }), {
    target: { value: 'http://169.254.169.254/latest/meta-data/' },
  })
  fireEvent.click(screen.getByRole('button', { name: strings.images.fetch }))

  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    'That address is not one this server will fetch from.',
  )
})

/**
 * **The framing is CSS, and this is the assertion that says so.** A version that cropped by
 * re-encoding, or by computing a transform in JavaScript, would fail here — the `src` is
 * untouched and the framing is two style properties the browser applies.
 */
test('a picture is framed by its row rather than by its bytes', async () => {
  stub(PART, [
    {
      id: '01931b6e-0000-7000-8000-0000000000aa',
      src: 'data:image/webp;base64,UklGRg==',
      origin: 'uploaded',
      sourceUrl: null,
      fit: 'contain',
      focusX: 0.25,
      focusY: 0.75,
    },
  ])
  renderPage()

  const picture = await screen.findByAltText(strings.images.alt(PART.name, 0))
  expect(picture.style.objectFit).toBe('contain')
  expect(picture.style.objectPosition).toBe('25% 75%')
})

/** Clicking the picture chooses what stays in frame, and sends it as fractions of an edge. */
test('clicking a picture sets its focal point', async () => {
  const image = {
    id: '01931b6e-0000-7000-8000-0000000000aa',
    src: 'data:image/webp;base64,UklGRg==',
    origin: 'uploaded' as const,
    sourceUrl: null,
    fit: 'cover' as const,
    focusX: 0.5,
    focusY: 0.5,
  }
  let patched: { fit: string; focusX: number; focusY: number } | null = null
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      if (init?.method === 'PATCH') {
        patched = JSON.parse(init.body ?? '{}') as typeof patched
        return { ok: true, status: 204, json: async () => ({}) }
      }
      if (url.endsWith('/images')) return { ok: true, status: 200, json: async () => [image] }
      if (url.endsWith('/sources') || url.endsWith('/revisions') || url.endsWith('/api/libraries') || url.endsWith('/fields'))
        return { ok: true, status: 200, json: async () => [] }
      return { ok: true, status: 200, json: async () => PART }
    }),
  )
  renderPage()

  const control = await screen.findByRole('button', {
    name: strings.images.focusLabel(strings.images.alt(PART.name, 0)),
  })
  // jsdom gives every element a zero-sized box, so a click's coordinates cannot be turned
  // into a fraction. The keyboard path is the same code with a known step, and it is the
  // path somebody without a pointer uses anyway.
  fireEvent.keyDown(control, { key: 'ArrowRight' })

  await waitFor(() => expect(patched).not.toBeNull())
  expect(patched).toEqual({ fit: 'cover', focusX: 0.6, focusY: 0.5 })
})

/**
 * A refused re-frame says so. The picture only changes once the server accepts, so a
 * failure with no message is a control that silently does nothing — which is how a live
 * stack's failed requests looked from the page.
 */
test('a re-frame the server refuses says so and leaves the picture as it was', async () => {
  const image = {
    id: '01931b6e-0000-7000-8000-0000000000aa',
    src: 'data:image/webp;base64,UklGRg==',
    origin: 'uploaded' as const,
    sourceUrl: null,
    fit: 'cover' as const,
    focusX: 0.5,
    focusY: 0.5,
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string }) => {
      if (init?.method === 'PATCH') return { ok: false, status: 503, json: async () => ({}) }
      if (url.endsWith('/images')) return { ok: true, status: 200, json: async () => [image] }
      if (url.endsWith('/sources') || url.endsWith('/revisions') || url.endsWith('/api/libraries') || url.endsWith('/fields'))
        return { ok: true, status: 200, json: async () => [] }
      return { ok: true, status: 200, json: async () => PART }
    }),
  )
  renderPage()

  const control = await screen.findByRole('button', {
    name: strings.images.focusLabel(strings.images.alt(PART.name, 0)),
  })
  fireEvent.keyDown(control, { key: 'ArrowRight' })

  const said = await screen.findByText(strings.images.reframeFailed)
  expect(said.getAttribute('role')).toBe('alert')
  const picture = screen.getByAltText(strings.images.alt(PART.name, 0))
  expect(picture.style.objectPosition).toBe('50% 50%')
})

/**
 * A recorded source, shown whole — the licence especially, which is the field this section
 * exists for: somebody selling prints has to see a model was non-commercial before printing.
 */
test('a recorded source shows its licence and its price', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/images') || url.endsWith('/revisions') || url.endsWith('/api/libraries') || url.endsWith('/fields'))
        return { ok: true, status: 200, json: async () => [] }
      if (url.endsWith('/sources')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: '01931b6e-0000-7000-8000-0000000000bb',
              url: 'https://www.printables.com/model/482910',
              vendor: 'Printables',
              externalId: '482910',
              title: 'Idler pulley, 20 tooth',
              license: 'CC-BY-NC-SA 4.0',
              priceMinor: 0,
              currency: 'USD',
            },
          ],
        }
      }
      return { ok: true, status: 200, json: async () => PART }
    }),
  )
  renderPage()

  const link = await screen.findByRole('link', { name: 'Idler pulley, 20 tooth' })
  expect(link.getAttribute('href')).toBe('https://www.printables.com/model/482910')
  // `noreferrer` as well as `noopener`: this address came from somewhere else, and where a
  // private parts library lives is not something to hand back to it.
  expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  expect(await screen.findByText(/CC-BY-NC-SA 4\.0/)).toBeTruthy()
})

/**
 * The price the form sends. A decimal is how a price is written and minor units are how it
 * is stored, and `12.34 * 100` is `1233.9999999999998` — a price that rounds down by a penny
 * on the way in is a bug nobody would ever find by looking at it.
 */
test('a price typed as a decimal is sent as exact minor units', async () => {
  let posted: { priceMinor: number | null; license: string | null } | null = null
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      if (url.endsWith('/sources') && init?.method === 'POST') {
        posted = JSON.parse(init.body ?? '{}') as typeof posted
        return { ok: true, status: 201, json: async () => ({}) }
      }
      if (url.endsWith('/images')) return { ok: true, status: 200, json: async () => [] }
      if (url.endsWith('/sources') || url.endsWith('/revisions') || url.endsWith('/api/libraries') || url.endsWith('/fields'))
        return { ok: true, status: 200, json: async () => [] }
      return { ok: true, status: 200, json: async () => PART }
    }),
  )
  renderPage()

  fireEvent.click(await screen.findByRole('button', { name: strings.sources.add }))
  fireEvent.change(screen.getByLabelText(strings.sources.priceField), {
    target: { value: '12.34' },
  })
  fireEvent.change(screen.getByLabelText(strings.sources.license), {
    target: { value: 'CC-BY 4.0' },
  })
  fireEvent.click(screen.getByRole('button', { name: strings.sources.save }))

  // Asserted on the object rather than through `posted?.priceMinor`: the variable is only
  // ever assigned inside the stub's closure, so TypeScript's flow analysis has it as `null`
  // at this point and an optional chain off it narrows to `never`.
  await waitFor(() => expect(posted).not.toBeNull())
  expect(posted).toMatchObject({ priceMinor: 1234, license: 'CC-BY 4.0' })
})

/**
 * **Every per-part function is reachable without a mouse, and this is the test that says so.**
 *
 * WCAG 2.2 SC 2.1.1 is Level A and it is about whether a *function* is available from a
 * keyboard at all — not about which surface offers it. For a while three were not: Render
 * preview, Move to… and Show storage path lived only in the grid's quick-look panel, and the
 * panel opens on a click of a tile that carries no `role`, no `tabIndex` and no key handler.
 * The card's name is a real link and it comes here, so here is where they have to be.
 *
 * Asserted by role and accessible name rather than by class, so a restyle cannot break it and
 * a control that stops being a button will.
 */
test('every per-part action is reachable on the page a keyboard can get to', async () => {
  stub(PART)
  renderPage()

  // Download stands on the page; the rest are rows of the ⋯ menu, reached through the button's
  // own `popovertarget` — so a menu wired to nothing fails here rather than passing on controls
  // nobody can open.
  const download = await screen.findByRole('link', { name: strings.download.original })
  const menu = await openMenu(strings.detail.more)
  for (const name of [
    strings.folders.moveTo,
    strings.folders.showInFolderFor(PART.name),
    strings.removal.remove,
  ]) {
    // `hidden: false`: none of them behind an inert wrapper. A control that exists but is
    // `aria-hidden` or `display:none` satisfies a query that asks only for presence.
    expect(within(menu).getByRole('button', { name, hidden: false })).toBeTruthy()
  }
  expect(menu.contains(download)).toBe(false)
})

/** Download is the page's one standing control; nothing that changes the part stands beside it. */
test('Download is the only standing action, and the rest wait in the menu', async () => {
  stub(PART)
  renderPage()
  await screen.findByRole('link', { name: strings.download.original })
  for (const name of [strings.folders.moveTo, strings.removal.remove]) {
    expect(screen.queryByRole('button', { name })).toBeNull()
  }
})

/** The storage path is a disclosure, so the button has to actually reveal something. */
test('show storage path reveals the part path on the detail page', async () => {
  stub(PART)
  renderPage()

  const menu = await openMenu(strings.detail.more)
  fireEvent.click(within(menu).getByRole('button', { name: strings.folders.showInFolderFor(PART.name) }))
  expect(await screen.findByText(PART.storagePath as string)).toBeTruthy()
})


/**
 * SC 2.4.2, Level A. `index.html` ships one static `<title>` for the whole application,
 * and `document.title` reads the *first* title in tree order — so this seeds that tag
 * before rendering. Without it the assertion passes in an empty jsdom head whether the
 * route sets a title or not, which is a check that cannot fail.
 */
test('the tab carries the part name, not the application name', async () => {
  document.head.innerHTML = '<title>Lapidary</title>'
  stub(PART)
  renderPage()

  await waitFor(() => expect(document.title).toBe('Bearing block, 608ZZ — Lapidary'))
})

/** A part page that has not resolved yet must not name a part it does not have. */
test('the tab does not guess a name before the page has one', async () => {
  document.head.innerHTML = '<title>Lapidary</title>'
  stub(404)
  renderPage()

  await screen.findByText(strings.detail.failed)
  expect(document.title).toBe('Part — Lapidary')
})

/**
 * `sources.data ?? []` reads a failed fetch as a part with nothing recorded. The licence
 * is the field this section exists for — `docs/DATA.md` is emphatic that somebody selling
 * prints needs to see a non-commercial licence before they print — so "we could not load
 * it" and "there is none" have to be different sentences.
 */
test('sources that could not be loaded do not read as sources that do not exist', async () => {
  stub(PART, [], { sources: true })
  renderPage()

  await screen.findByText(strings.sources.failed)
})

test('a gallery that could not be loaded does not read as a part with no pictures', async () => {
  stub(PART, [], { images: true })
  renderPage()

  await screen.findByText(strings.images.galleryFailed)
})

/**
 * The index under the studio links only sections that rendered, each to its own heading's words:
 * a mesh with one revision has a file and an identity and nothing else to link.
 */
test('the section index links the sections that are on the page, and only those', async () => {
  stub(PART)
  renderPage()
  const index = await screen.findByRole('navigation', { name: strings.detail.sections })
  const links = within(index).getAllByRole('link')
  expect(links.map((link) => link.textContent)).toEqual([
    strings.detail.file,
    strings.detail.identity,
  ])
  for (const link of links) {
    const target = document.getElementById((link.getAttribute('href') ?? '').slice(1))
    expect(target?.querySelector('h3')?.textContent).toBe(link.textContent)
  }
})

test('a field value that is not a number is refused in the server’s words, and a number is kept', async () => {
  const refusal = '“Stock count” takes a number, and "twelve" is not one.'
  const puts: unknown[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      if (init?.method === 'PUT' && url.endsWith('/fields/stock_count')) {
        const { value } = JSON.parse(init.body ?? '{}') as { value: unknown }
        puts.push(value)
        return typeof value === 'number'
          ? { ok: true, status: 204, json: async () => ({}) }
          : { ok: false, status: 400, json: async () => ({ reason: 'wrongType', message: refusal }) }
      }
      if (url.endsWith('/fields')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            { key: 'stock_count', label: 'Stock count', kind: 'number', options: [], indexed: false },
          ],
        }
      }
      if (url.endsWith('/images') || url.endsWith('/sources') || url.endsWith('/revisions') || url.endsWith('/api/libraries')) {
        return { ok: true, status: 200, json: async () => [] }
      }
      return { ok: true, status: 200, json: async () => PART }
    }),
  )
  renderPage()

  const box = await screen.findByLabelText('Stock count')
  fireEvent.change(box, { target: { value: 'twelve' } })
  fireEvent.keyDown(box, { key: 'Enter' })
  expect(await screen.findByText(refusal)).toBeTruthy()

  fireEvent.change(box, { target: { value: '12' } })
  fireEvent.keyDown(box, { key: 'Enter' })
  await waitFor(() => expect(puts).toEqual(['twelve', 12]))
})

test('a field value changed elsewhere replaces what the box shows when the part is read again', async () => {
  let custom: Record<string, unknown> = { stock_count: 5 }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string }) => {
      if (init?.method === 'PUT' && url.endsWith('/fields/bin')) {
        // Someone else set the stock count to 7 meanwhile; this read is the first to see it.
        custom = { stock_count: 7, bin: 'B-14' }
        return { ok: true, status: 204, json: async () => ({}) }
      }
      if (url.endsWith('/fields')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            { key: 'stock_count', label: 'Stock count', kind: 'number', options: [], indexed: false },
            { key: 'bin', label: 'Bin', kind: 'text', options: [], indexed: false },
          ],
        }
      }
      if (url.endsWith('/images') || url.endsWith('/sources') || url.endsWith('/revisions') || url.endsWith('/api/libraries')) {
        return { ok: true, status: 200, json: async () => [] }
      }
      return { ok: true, status: 200, json: async () => ({ ...PART, custom }) }
    }),
  )
  renderPage()

  const stock = (await screen.findByLabelText('Stock count')) as HTMLInputElement
  expect(stock.value).toBe('5')
  const bin = screen.getByLabelText('Bin')
  fireEvent.change(bin, { target: { value: 'B-14' } })
  fireEvent.keyDown(bin, { key: 'Enter' })
  await waitFor(() => expect(stock.value).toBe('7'))
})

/**
 * Delete is final (owner, 2026-10-17), so it asks first, and the question says the file on
 * disk is left alone. Confirmed, the part is gone and the page leaves for the grid; cancelled,
 * nothing is sent.
 */
test('delete asks first, says the file stays on disk, and leaves the page once done', async () => {
  stub(PART)
  const rootRoute = createRootRoute({ component: () => <PartPage partId={PART.id} /> })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: [`/parts/${PART.id}`] }),
  })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  )

  const menu = await openMenu(strings.detail.more)
  fireEvent.click(within(menu).getByRole('button', { name: strings.removal.remove }))
  const dialog = await screen.findByRole('dialog', { name: strings.removal.confirmTitle(PART.name) })
  expect(dialog.textContent).toContain('moved into _removed in your models folder, never deleted')
  expect(dialog.textContent).toContain('cannot be undone')

  fireEvent.click(within(dialog).getByRole('button', { name: strings.removal.confirm }))
  await waitFor(() =>
    expect(fetch).toHaveBeenCalledWith(`/api/parts/${PART.id}`, { method: 'DELETE' }),
  )
  await waitFor(() => expect(router.state.location.pathname).toBe('/'))
})

test('cancelling the delete sends nothing', async () => {
  stub(PART)
  renderPage()

  const menu = await openMenu(strings.detail.more)
  fireEvent.click(within(menu).getByRole('button', { name: strings.removal.remove }))
  const dialog = await screen.findByRole('dialog', { name: strings.removal.confirmTitle(PART.name) })
  fireEvent.click(within(dialog).getByRole('button', { name: strings.folders.cancel }))

  expect(screen.queryByRole('dialog')).toBeNull()
  const calls = vi.mocked(fetch).mock.calls as unknown as [string, RequestInit | undefined][]
  expect(calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)
})

/** A15: the owner orders the pictures; a keyboard moves one with the buttons drag and drop also has. */
test('moving a picture later sends the whole gallery in its new order', async () => {
  const picture = (n: number, origin: string) => ({
    id: `01a07c10-0000-7000-8000-00000000000${n}`,
    src: 'data:image/webp;base64,UklGRg==',
    origin,
    sourceUrl: null,
    fit: 'cover',
    focusX: 0.5,
    focusY: 0.5,
  })
  const snapshot = picture(1, 'snapshot')
  const photograph = picture(2, 'url_supplied')
  stub(PART, [snapshot, photograph])
  const sent: unknown[] = []
  const answer = (globalThis.fetch as unknown as (url: string, init?: RequestInit) => Promise<unknown>).bind(globalThis)
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/images/order')) {
        sent.push(JSON.parse(String(init?.body)))
        return { ok: true, status: 204, json: async () => ({}) }
      }
      return answer(url, init)
    }),
  )
  renderPage()

  const label = strings.images.alt(PART.name, 0)
  fireEvent.click(await screen.findByRole('button', { name: strings.images.moveLater(label) }))
  await waitFor(() => expect(sent).toEqual([{ ids: [photograph.id, snapshot.id] }]))
  expect(screen.getByRole('button', { name: strings.images.moveEarlier(label) })).toHaveProperty('disabled', true)
})

/** A16: the stage shows the whole picture whatever its stored framing; the gallery keeps the framing. */
test('the part page shows its first picture whole, even one framed to fill a card', async () => {
  stub(PART, [
    {
      id: '01a07c10-0000-7000-8000-000000000001',
      src: 'data:image/webp;base64,UklGRg==',
      origin: 'url_supplied',
      sourceUrl: null,
      fit: 'cover',
      focusX: 0.2,
      focusY: 0.8,
    },
  ])
  renderPage()

  const hero = await screen.findByAltText(strings.parts.pictureAlt(PART.name))
  expect(hero.style.objectFit).toBe('contain')
  const thumb = await screen.findByAltText(strings.images.alt(PART.name, 0))
  expect(thumb.style.objectFit).toBe('cover')
})

/** A23: the filmstrip puts the chosen picture on the stage, by pointer or by the arrow keys. */
test('choosing a picture in the filmstrip puts it on the stage, and the arrow keys walk the strip', async () => {
  const picture = (n: number) => ({
    id: `01a07c10-0000-7000-8000-00000000010${n}`,
    src: `data:image/webp;base64,UklGRg${n}==`,
    origin: 'uploaded',
    sourceUrl: null,
    fit: 'cover',
    focusX: 0.5,
    focusY: 0.5,
  })
  stub(PART, [picture(1), picture(2), picture(3)])
  renderPage()

  const stage = async () => (await screen.findByAltText(strings.parts.pictureAlt(PART.name))).getAttribute('src')
  expect(await stage()).toBe(picture(1).src)
  const first = await screen.findByRole('button', { name: strings.images.alt(PART.name, 0) })
  expect(first.getAttribute('aria-current')).toBe('true')

  fireEvent.click(screen.getByRole('button', { name: strings.images.alt(PART.name, 2) }))
  await waitFor(async () => expect(await stage()).toBe(picture(3).src))

  const third = screen.getByRole('button', { name: strings.images.alt(PART.name, 2) })
  fireEvent.keyDown(third, { key: 'ArrowLeft' })
  await waitFor(async () => expect(await stage()).toBe(picture(2).src))
  const second = screen.getByRole('button', { name: strings.images.alt(PART.name, 1) })
  expect(second.getAttribute('aria-current')).toBe('true')
  expect(document.activeElement).toBe(second)
  // The card's framing follows the chosen picture.
  expect(screen.getByRole('button', { name: strings.images.focusLabel(strings.images.alt(PART.name, 1)) })).toBeTruthy()
})

/**
 * A23: the part with no picture still has a stage: an empty frame on the lamp and its format, with what View would say
 * on it. jsdom has no WebGL, so here that is the sentence saying there is no view; `PartDetail.test.tsx` presses View.
 */
test('a part with no picture shows its format on the stage, with the view control on it', async () => {
  stub({ ...PART, sourceFormat: 'stl' })
  renderPage()

  const said = await screen.findByText(strings.viewer.noWebGL)
  const stage = said.closest('figure') as HTMLElement
  expect(stage.className).toContain('stage-lamp')
  await waitFor(() => expect(within(stage).getByText('STL')).toBeTruthy())
  expect(stage.querySelector('[data-empty-frame]')).not.toBeNull()
  expect(screen.queryByAltText(strings.parts.pictureAlt(PART.name))).toBeNull()
})
