import { openMenu } from "../test-menu";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { beforeEach, expect, test, vi } from "vitest";
import { useState } from "react";
import { Index, Route } from "./index";
import {
  densityFor,
  layoutFor,
  pageSizeFor,
  setLayout,
  setPageSize,
  setSort,
  sortFor,
} from "../lib/preferences";
import { routeTree } from "../routeTree.gen";
import { DEFAULT_LIBRARY_ID } from "../lib/api";
import { strings } from "../lib/strings";
import { importBundle, uploadFiles } from "../lib/upload";

// jsdom's `File` has no `.stream()`, which `hashFile` reads through — `upload.test.ts`
// runs the transfer engine under node for exactly that reason. What this file owns is
// what the page does with the answer, so the engine answers directly.
vi.mock("../lib/upload", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/upload")>()),
  uploadFiles: vi.fn(),
  importBundle: vi.fn(),
}));
import type {
  BatchStatus,
  FilterSearch,
  FolderNode,
  LibraryStorage,
  PartCard,
  PartImage,
  PartImageId,
  PartsPage,
} from "../lib/types";

/**
 * `Index` takes the batch as a prop rather than reading the search param itself, which is
 * what lets these tests drive it directly; the route component does the `useSearch()`
 * half, see `index.tsx`.
 *
 * A router is in scope all the same, because the card's name is a `<Link>` to the detail
 * route and `<Link>` reads router context — without a provider every one of these tests
 * renders an empty body. The tree is synthetic rather than the real `routeTree.gen`: these
 * tests want to hand `Index` a batch directly, and going through the real route would mean
 * spelling it as a search param in forty places to test something `index.tsx` already
 * covers. The detail route is stubbed so the link has a real target to resolve against.
 */
function renderIndex(
  props: {
    batch?: string;
    folderId?: string;
    q?: string;
    /** Defaults to the seeded library, which is what every test before this one meant. */
    library?: string;
    onSelectFolder?: (folder: string | null) => void;
    onSearch?: (query: string) => void;
    format?: string;
    onSelectFormat?: (format: string | null) => void;
    part?: string;
    onOpenPart?: (part: string | null) => void;
    material?: string;
    onSelectMaterial?: (material: string | null) => void;
    tag?: string;
    onSelectTag?: (tag: string | null) => void;
    onApplyFilter?: (search: FilterSearch) => void;
    field?: string;
    fieldValue?: string;
    fieldMin?: string;
    fieldMax?: string;
    onSelectField?: (field: string | null, value: string | null, range?: { min?: string; max?: string }) => void;
    creator?: string;
    onSelectCreator?: (creator: string | null) => void;
    client?: QueryClient;
  } = {},
) {
  const onSelectFolder = props.onSelectFolder ?? vi.fn();
  const client = props.client ?? newClient();
  const rootRoute = createRootRoute({
    component: () => (
      <Index
        batch={props.batch}
        folderId={props.folderId}
        q={props.q}
        library={props.library ?? DEFAULT_LIBRARY_ID}
        onSelectFolder={onSelectFolder}
        onSearch={props.onSearch}
        format={props.format}
        onSelectFormat={props.onSelectFormat}
        part={props.part}
        onOpenPart={props.onOpenPart}
        material={props.material}
        onSelectMaterial={props.onSelectMaterial}
        tag={props.tag}
        onSelectTag={props.onSelectTag}
        onApplyFilter={props.onApplyFilter}
        field={props.field}
        fieldValue={props.fieldValue}
        fieldMin={props.fieldMin}
        fieldMax={props.fieldMax}
        onSelectField={props.onSelectField}
        creator={props.creator}
        onSelectCreator={props.onSelectCreator}
      />
    ),
  });
  const detailRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/parts/$partId",
    component: () => null,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([detailRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  const rendered = render(
    <QueryClientProvider client={client}>
      {/* The synthetic tree is not the registered one, so its types do not line up with
          the global router registration. The cast is confined to this one line. */}
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );
  return { ...rendered, onSelectFolder };
}

/**
 * Taken as a parameter so a test can spy on the client's `invalidateQueries` *before* the
 * component mounts, rather than racing the first effect.
 */
function newClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

/** The subset of `Response` these tests hand back. */
type StubResponse = {
  ok: boolean;
  status?: number;
  json?: () => Promise<unknown>;
};

/** Never settles, which holds the query that made the request in its pending state. */
const pending = () => new Promise<StubResponse>(() => {});

const ok = (body: unknown) => async (): Promise<StubResponse> => ({
  ok: true,
  json: async () => body,
});

/**
 * An empty list. The default for a part's gallery and its sources, because "this part has
 * no pictures and nothing recorded about where it came from" is what almost every test in
 * this file means — and unlike `pending`, it lets the panel finish rendering.
 */
const empty = ok([]);

/**
 * The page makes two requests through one `fetch`, so a blanket mock would feed the
 * healthz body to the parts query and vice versa. Dispatch on the URL instead. Routes
 * left unstubbed hang rather than resolve, so a test never accidentally asserts against
 * a body it did not ask for, and an unrecognised path rejects loudly instead of quietly
 * pending forever.
 */
function stubFetch(routes: {
  healthz?: () => Promise<StubResponse>;
  parts?: () => Promise<StubResponse>;
  batch?: () => Promise<StubResponse>;
  library?: () => Promise<StubResponse>;
  storage?: () => Promise<StubResponse>;
  settings?: () => Promise<StubResponse>;
  sweep?: () => Promise<StubResponse>;
  partThumbnail?: () => Promise<StubResponse>;
  scan?: () => Promise<StubResponse>;
  folders?: () => Promise<StubResponse>;
  move?: () => Promise<StubResponse>;
  folderDelete?: () => Promise<StubResponse>;
  instanceStorage?: () => Promise<StubResponse>;
  /** `POST /api/storage/render-cache`, "free cache space". */
  freeCache?: () => Promise<StubResponse>;
  /** `POST /api/libraries/{id}/bundle/plan`. */
  bundlePlan?: () => Promise<StubResponse>;
  partDetail?: (url?: string) => Promise<StubResponse>;
  partImages?: () => Promise<StubResponse>;
  partSources?: () => Promise<StubResponse>;
  partRevisions?: () => Promise<StubResponse>;
  libraries?: () => Promise<StubResponse>;
  libraryCreate?: () => Promise<StubResponse>;
  facets?: () => Promise<StubResponse>;
  creator?: (url: string) => Promise<StubResponse>;
  /** `GET /api/libraries/{id}/fields`: the library's custom fields. */
  fields?: () => Promise<StubResponse>;
  retry?: () => Promise<StubResponse>;
  failures?: () => Promise<StubResponse>;
  partRemove?: (url?: string) => Promise<StubResponse>;
  /** `PUT /api/parts/{id}/creator` (C1). */
  partCreator?: (url: string, init?: { method?: string; body?: string }) => Promise<StubResponse>;
  blob?: () => Promise<StubResponse>;
  /** The library's saved filters: listed by GET, saved by POST, removed by DELETE. */
  filters?: (url: string, init?: { method?: string; body?: string }) => Promise<StubResponse>;
}) {
  const fetchMock = vi.fn((url: string, init?: { method?: string; body?: string }) => {
    if (url.startsWith("/api/healthz")) return (routes.healthz ?? pending)();
    if (url.startsWith("/api/creators/")) return (routes.creator ?? pending)(url);
    if (url.startsWith("/api/blob/")) return (routes.blob ?? pending)();
    if (url.endsWith("/bundle/plan")) return (routes.bundlePlan ?? pending)();
    if (init?.method === "DELETE" && url.startsWith("/api/parts/"))
      return (routes.partRemove ?? pending)(url);
    if (init?.method === "PUT" && url.startsWith("/api/parts/") && url.endsWith("/creator"))
      return (routes.partCreator ?? pending)(url, init);
    // Above the batch rule further down, which every job route contains.
    if (url.includes("/jobs/") && url.includes("/retry")) return (routes.retry ?? pending)();
    if (url.includes("/jobs/") && url.includes("/failed")) return (routes.failures ?? pending)();
    // The library set, not any one library — above the `/api/libraries/{id}` rules below,
    // which would otherwise claim this path too.
    if (url === "/api/libraries" && init?.method === "POST")
      return (routes.libraryCreate ?? pending)();
    if (url === "/api/libraries") return (routes.libraries ?? pending)();
    // Before the per-library storage rule: this one has no library in its path, and the
    // two would otherwise be told apart only by which substring was tested first.
    if (url === "/api/storage/render-cache" && init?.method === "POST")
      return (routes.freeCache ?? pending)();
    if (url.startsWith("/api/storage"))
      return (routes.instanceStorage ?? pending)();
    // Above the settings rule below, which claims every `PATCH` there is. The move is a
    // `PATCH` too, and answering it with a `LibrarySettings` body would leave a move test
    // asserting against a shape it never asked for.
    if (init?.method === "PATCH" && url.startsWith("/api/parts/"))
      return (routes.move ?? pending)();
    // **Above the bare-GET rule below, and that rule is why.** `Detail` reads a gallery and
    // a list of sources as well as the part, all three by GET under `/api/parts/`, so the
    // one rule answered all three with a `PartDetail` — and a component that does `.map`
    // over an object throws. It did not fail anything only because those queries had not
    // resolved by the time the assertions ran, which is a flake waiting rather than a pass.
    // They default to empty rather than `pending`: a panel with no pictures and no recorded
    // source is what almost every test here means.
    if (url.startsWith("/api/parts/") && url.endsWith("/images"))
      return (routes.partImages ?? empty)();
    if (url.startsWith("/api/parts/") && url.endsWith("/sources"))
      return (routes.partSources ?? empty)();
    // The history, for the same reason: a part with no second revision is what almost every
    // test here means, and the History section draws nothing for it.
    if (url.startsWith("/api/parts/") && url.endsWith("/revisions"))
      return (routes.partRevisions ?? empty)();
    // A bare GET of one part: what the quick-look and the detail page both ask for, under
    // the same query key. Below the PATCH rule so a move is never answered with a detail.
    if (url.startsWith("/api/parts/") && init?.method === undefined)
      // The url is passed so a test with two parts on screen can answer for each of them.
      // Without it every panel showed the first part's numbers, which is an assertion that
      // passes for the wrong reason in the most literal way available.
      return (routes.partDetail ?? pending)(url);
    if (url.startsWith("/api/folders/"))
      return (routes.folderDelete ?? pending)();
    // The library's custom fields. Unstubbed it is none, which is what almost every test here means.
    if (url.endsWith("/fields")) return (routes.fields ?? empty)();
    // Every method on it, above the settings rule below, which would claim the list as a library.
    // Unstubbed it is an empty list, which is what almost every test here means.
    if (url.includes("/filters"))
      return routes.filters ? routes.filters(url, init) : empty();
    // The one route distinguished by method rather than path: `PATCH /api/libraries/{id}`
    // is a prefix of every other library route.
    if (init?.method === "PATCH") return (routes.settings ?? pending)();
    // Order matters twice over. `/thumbnails` is a suffix of nothing else but `/thumbnail`
    // is a suffix of it, and the per-card route is `/api/parts/{id}/thumbnail` — which the
    // earlier `includes('/parts')` rule would have answered with a page of the grid.
    if (url.endsWith("/thumbnails")) return (routes.sweep ?? pending)();
    if (url.endsWith("/thumbnail")) return (routes.partThumbnail ?? pending)();
    // `endsWith` alone stops matching the moment the grid filters by a category, and the
    // request then falls through to the bare-library rule — a settings body where a page
    // of parts was expected.
    // A facet read carries the grid's query and category too, so it is told apart by its
    // own path rather than by any parameter.
    if (url.includes("/facets")) return (routes.facets ?? pending)();
    if (url.endsWith("/parts") || url.includes("/parts?"))
      return (routes.parts ?? pending)();
    if (url.endsWith("/scan")) return (routes.scan ?? pending)();
    // Before the bare-library rule, which every library route is a prefix of.
    if (url.endsWith("/folders")) return (routes.folders ?? pending)();
    // Before the bare-library rule below, which every library route is a prefix of.
    if (url.endsWith("/storage")) return (routes.storage ?? pending)();
    // Same, and it carries a `since` parameter, so `includes` rather than `endsWith`.
    if (url.includes("/jobs/")) return (routes.batch ?? pending)();
    // Last of the library routes, because the settings read is the bare path every one of
    // the others is built on. Unstubbed it hangs like the rest, which is what leaves the
    // toggle in its unknown state for every test that is not about it.
    // The one-way switch, before the bare-library rule it is a prefix of.
    if (url.startsWith("/api/libraries/")) return (routes.library ?? pending)();
    return Promise.reject(new Error(`unstubbed request: ${url}`));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** A batch id shaped like the uuid v7 `enqueue_scan` issues. */
const BATCH_ID = "01a0699a-9ece-7073-a74b-c977ee7335ff";

/**
 * The batch id a trigger route hands back. Deliberately not `BATCH_ID`: the assertions
 * below check that the id from the `202` is the one polled, which cannot fail if the
 * page could have got the same id from anywhere else.
 */
const RENDER_BATCH_ID = "01a069c4-1d3e-7a10-b6f2-4f0c8b2d5e91";

/** The same, for the scan button, and distinct for the same reason. */
const SCAN_BATCH_ID = "01a06a11-77b2-7c4d-9f18-2ab6e0c31d45";

/** The same, for an upload's commit. */
const UPLOAD_BATCH_ID = "01a09a05-f2ec-7bd0-87d6-f6d36cda6f6c";

/** A `BatchStatus` as the API sends it, with the counters a test cares about overridden. */
const batchStatus = (over: Partial<BatchStatus> = {}): BatchStatus => ({
  batchId: BATCH_ID,
  libraryId: DEFAULT_LIBRARY_ID,
  total: 6,
  scanned: 0,
  pending: 6,
  running: 0,
  ingested: 0,
  skipped: 0,
  rendered: 0,
  revised: 0,
  migrated: 0,
  migrating: 0,
  failedTotal: 0,
  failed: [],
  startedAt: "2026-09-03T23:28:56.014618Z",
  finishedAt: null,
  ...over,
});

/**
 * Two real lossless WebPs — 2x2 blue and 4x2 orange — base64'd exactly as a card's inline
 * `PartImage.src` carries them. They differ deliberately: when every fixture shared one payload,
 * `src === part.image.src` compared identical strings, so a card rendering `parts[0]`'s picture
 * for every part — every user seeing the wrong one — passed the whole suite. Distinct bytes are
 * what make the card-to-picture association testable.
 *
 * They were `PartCard.thumbnail` until R3 stopped rendering; a card's picture is the part's own
 * `part_image` now, and these are what an inline one looks like on the wire.
 */
const WEBP_BLUE =
  "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAdQ1LrVv/+BiOh/AAA=";
const WEBP_ORANGE =
  "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvA0AAAAdQvJoXpf+BiOh/AAA=";

/** One stored picture, framed as `0019`'s defaults frame an unadjusted one. */
function picture(src: string): PartImage {
  return {
    id: "01931b6e-0000-7000-8000-0000000c0001" as PartImageId,
    src,
    origin: "uploaded",
    sourceUrl: null,
    fit: "cover",
    focusX: 0.5,
    focusY: 0.5,
  };
}

const MOTOR_MOUNT: PartCard = {
  id: "01931b6e-0000-7000-8000-0000000a0001",
  library: DEFAULT_LIBRARY_ID,
  revision: "01931b6e-0000-7000-8000-0000000b0001",
  name: "NEMA 17 motor mount, 42 mm face",
  sourcePath: "motors/nema17/LP-3105-A-mount.stl",
  partNumber: "LP-3105-A",
  sourceFormat: "stl",
  image: picture(WEBP_BLUE),
  imageCount: 1,
  triangleCount: 12486,
  approximate: true,
  sourceHash:
    "33237f7971cb1497a5417c667e9a459c240943c7378b44fcd4f6404590363895",
  sourceBytes: 624_384,
  storedBytes: 197_012,
  compressed: true,
  directory: "libraries/default/Motors/NEMA 17 motor mount, 42 mm face",
  storagePath: "libraries/default/Motors/NEMA 17 motor mount, 42 mm face/NEMA 17 motor mount, 42 mm face.stl",
  fileRoot: 'store',
  createdAt: "2026-08-14T09:12:44Z",
  updatedAt: "2026-08-14T09:12:44Z",
};

const HEX_NUT: PartCard = {
  id: "01931b6e-0000-7000-8000-0000000a0002",
  library: DEFAULT_LIBRARY_ID,
  revision: "01931b6e-0000-7000-8000-0000000b0002",
  name: "Hex nut M8, DIN 934",
  sourcePath: "fasteners/nuts/DIN934-M8-A2.stl",
  partNumber: "DIN934-M8-A2",
  sourceFormat: "stl",
  image: picture(WEBP_ORANGE),
  imageCount: 1,
  triangleCount: 1984,
  approximate: true,
  sourceHash:
    "a0763a33d499b598864ddd26eeca15f6d9794ce44185883fd969888941de365d",
  sourceBytes: 99_284,
  storedBytes: 26_741,
  compressed: true,
  directory: "libraries/default/Fasteners/Hex nut M8, DIN 934",
  storagePath: "libraries/default/Fasteners/Hex nut M8, DIN 934/Hex nut M8, DIN 934.stl",
  fileRoot: 'store',
  createdAt: "2026-08-14T09:12:51Z",
  updatedAt: "2026-08-14T09:12:51Z",
};

/**
 * Ingested, and nobody has given it a picture. Also
 * the only 3MF of the three, so it is the fixture that carries the `AsIs` storage
 * shape: a 3MF is already a zip, the ingest policy stores it uncompressed, and its two
 * sizes agree. The other two would let a card that rendered `sourceBytes` where
 * `storedBytes` belongs pass unnoticed.
 */
const SHAFT_COUPLER: PartCard = {
  id: "01931b6e-0000-7000-8000-0000000a0003",
  library: DEFAULT_LIBRARY_ID,
  revision: "01931b6e-0000-7000-8000-0000000b0003",
  name: "Flexible shaft coupler, 5 mm to 8 mm",
  sourcePath: "couplers/LP-4420-B.stl",
  partNumber: "LP-4420-B",
  sourceFormat: "3mf",
  image: null,
  imageCount: 0,
  triangleCount: 7320,
  approximate: true,
  sourceHash:
    "c6b1d88498005800fb68ccc2f54588d00bbc1603243fcef5ef8f8000d1be2a70",
  sourceBytes: 148_930,
  storedBytes: 148_930,
  compressed: false,
  directory: "libraries/default/Couplers/Flexible shaft coupler, 5 mm to 8 mm",
  storagePath: "libraries/default/Couplers/Flexible shaft coupler, 5 mm to 8 mm/Flexible shaft coupler, 5 mm to 8 mm.stl",
  fileRoot: 'store',
  createdAt: "2026-08-14T09:13:02Z",
  updatedAt: "2026-08-14T09:13:02Z",
};

const page = (parts: PartCard[]): PartsPage => ({ parts, next: null });

/**
 * The sentinel's observers, in the order the grid created them. jsdom implements no
 * `IntersectionObserver` at all, so without this stub the grid throws on mount and every
 * test in this file renders an error boundary — which is how it was found.
 *
 * Recorded rather than merely silenced: `scrollToEnd` below fires the callback, which is
 * the only way to test that scrolling to the bottom fetches the next page. A stub that
 * did nothing would let the paging break silently.
 */
let observers: {
  callback: IntersectionObserverCallback;
  disconnected: boolean;
}[] = [];

/** What the observer reports when its target scrolls into view. */
function scrollToEnd() {
  for (const observer of observers) {
    if (!observer.disconnected) {
      observer.callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        null as never,
      );
    }
  }
}

/**
 * The batch streams the page has opened. jsdom implements no `EventSource`, so without
 * this the progress stream is a code path no test in this file can reach — and the first
 * version of it shipped behind a `typeof EventSource === 'undefined'` guard that made the
 * whole thing quietly inert here.
 */
let streams: {
  url: string;
  onmessage: ((event: { data: string }) => void) | null;
  onerror: (() => void) | null;
  closed: boolean;
}[] = [];

/** What the server sends down an open stream. */
function pushStatus(status: unknown) {
  for (const stream of streams) {
    if (!stream.closed) {
      stream.onmessage?.({ data: JSON.stringify(status) });
    }
  }
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observers = [];
  streams = [];
  vi.stubGlobal(
    "EventSource",
    class {
      onmessage: ((event: { data: string }) => void) | null = null;
      onerror: (() => void) | null = null;
      private entry: (typeof streams)[number];
      constructor(url: string) {
        this.entry = { url, onmessage: null, onerror: null, closed: false };
        streams.push(this.entry);
        // The handlers are assigned after construction, so the record reads them back
        // off this object rather than copying them once.
        Object.defineProperty(this.entry, "onmessage", {
          get: () => this.onmessage,
        });
        Object.defineProperty(this.entry, "onerror", {
          get: () => this.onerror,
        });
      }
      close() {
        this.entry.closed = true;
      }
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      private entry: {
        callback: IntersectionObserverCallback;
        disconnected: boolean;
      };
      constructor(callback: IntersectionObserverCallback) {
        this.entry = { callback, disconnected: false };
        observers.push(this.entry);
      }
      observe() {}
      unobserve() {}
      // Honoured, not ignored: the grid disconnects on cleanup, and an observer that
      // kept firing after that would let a real leak pass this suite.
      disconnect() {
        this.entry.disconnected = true;
      }
      takeRecords() {
        return [];
      }
    },
  );
});

// For these health-check states, the expected text is written out literally rather than
// read from strings.ts. Asserting against the same constant the component renders from
// would pass even if the string were corrupted, because both sides would move together.
test("renders the connected state from a healthy response", async () => {
  const fetchMock = stubFetch({
    healthz: ok({ status: "ok", database: { major: 18, reachable: true } }),
  });
  renderIndex();
  expect(await screen.findByText("Connected — PostgreSQL 18")).toBeDefined();
  // Pin the endpoint. The stub resolves regardless of what it is called with, so without
  // this a typo in the path would be invisible.
  expect(fetchMock).toHaveBeenCalledWith("/api/healthz");
});

test("renders the checking state while the request is in flight", async () => {
  // `findBy`, not `getBy`: the page mounts inside a RouterProvider, which resolves the
  // route on a tick before anything paints — the same tick production has always had,
  // since `main.tsx` has always rendered through one. The stub never settles, so the
  // pending state this asserts persists indefinitely and awaiting it weakens nothing.
  stubFetch({});
  renderIndex();
  expect(await screen.findByText("Checking the server…")).toBeDefined();
});

test("renders an actionable message when the server is unreachable", async () => {
  stubFetch({ healthz: async () => ({ ok: false, status: 503 }) });
  renderIndex();
  expect(
    await screen.findByText(
      "Could not reach the server. Check that the api and db services are running.",
    ),
  ).toBeDefined();
});

// Asserted against the strings.ts constant, not a literal: React Testing Library compares
// rendered text, not import provenance, so this still passes if the component is hardcoded
// to today's copy. It catches the component drifting from strings.ts later, when the copy
// next changes and the component does not follow — a wiring test, not a content pin.
// Provenance itself is enforced at the source level, in no-bare-strings.test.ts.
/**
 * **Nothing happens because a pointer crossed a card** (R1).
 *
 * What stood here was the opposite test: the grid warmed the viewer when the browser went idle,
 * and hovering a card fetched its L0 rung and compiled the renderer's shaders. The owner's
 * decision makes all of that wrong — a card shows a picture, and a mesh is fetched when somebody
 * presses **view**. Fifty hovered cards were fifty original files.
 *
 * Asserted as "no further request of any kind", not "no blob request": the reason this is cheap to
 * get wrong again is that the next warm would be a prefetch of something else. `requestIdleCallback`
 * is stubbed and must stay unasked for the same reason — that was the other half of the warm.
 */
test("hovering a card fetches nothing and starts no renderer", async () => {
  const idle = vi.fn(() => 1);
  vi.stubGlobal("requestIdleCallback", idle);
  vi.stubGlobal("cancelIdleCallback", vi.fn());
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, HEX_NUT])),
    folders: ok([]),
    storage: ok(LIBRARY_STORAGE),
  });
  renderIndex();

  const mount = await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(0));
  const settled = fetchMock.mock.calls.length;

  fireEvent.mouseEnter(mount);
  fireEvent.focus(within(mount).getByRole("link", { name: MOTOR_MOUNT.name }));
  // Past the 150 ms the spin used to wait for, so this is not simply testing that it is early.
  await new Promise((resolve) => setTimeout(resolve, 300));

  expect(fetchMock.mock.calls.length).toBe(settled);
  expect(idle).not.toHaveBeenCalled();
  expect(document.querySelector("canvas")).toBeNull();
  vi.unstubAllGlobals();
});

/**
 * Saved filters, in the rail above the facets: the grid's filters saved under a name, listed, put
 * back in one step, marked while they are what the grid shows, and removed.
 */
test("the grid's filters are saved under a name, put back from the list, and removed", async () => {
  let saved: unknown[] = [];
  const posted: unknown[] = [];
  stubFetch({
    parts: ok(page([])),
    filters: async (_url, init) => {
      if (init?.method === "POST") {
        const body = JSON.parse(init.body ?? "null") as { name: string; search: FilterSearch };
        posted.push(body);
        const filter = { id: "01a0a1b2-0000-7000-8000-000000000001", ...body };
        saved = [filter];
        return { ok: true, status: 201, json: async () => filter };
      }
      if (init?.method === "DELETE") {
        saved = [];
        return { ok: true, status: 204, json: async () => null };
      }
      return { ok: true, status: 200, json: async () => saved };
    },
  });
  const onApplyFilter = vi.fn();
  renderIndex({ format: "stl", tag: "stock", onApplyFilter });

  fireEvent.click(await screen.findByRole("button", { name: strings.savedFilters.saveThis }));
  fireEvent.change(screen.getByLabelText(strings.savedFilters.name), {
    target: { value: "Stock STL" },
  });
  fireEvent.click(screen.getByRole("button", { name: strings.savedFilters.save }));

  const filter = await screen.findByRole("button", { name: "Stock STL" });
  expect(posted).toEqual([{ name: "Stock STL", search: { format: "stl", tag: "stock" } }]);
  // The grid shows exactly these filters, so the list marks the one that keeps them.
  expect(filter.getAttribute("aria-current")).toBe("true");
  fireEvent.click(filter);
  expect(onApplyFilter).toHaveBeenCalledWith({ format: "stl", tag: "stock" });

  fireEvent.click(screen.getByRole("button", { name: strings.savedFilters.remove("Stock STL") }));
  await waitFor(() => expect(screen.queryByRole("button", { name: "Stock STL" })).toBeNull());
});

/**
 * Saved filters are renamed where they are listed and moved one place at a time, and a filter whose
 * category was deleted says so in the list.
 */
test("a saved filter is renamed, moved, and marked when its category is gone", async () => {
  const requests: { method: string; url: string; body: unknown }[] = [];
  const listed = [
    {
      id: "01a0a1b2-0000-7000-8000-000000000001",
      name: "Stock STL",
      search: { format: "stl" },
      folderGone: false,
    },
    {
      id: "01a0a1b2-0000-7000-8000-000000000002",
      name: "Terrain",
      search: { folderId: "01a0a1b2-0000-7000-8000-00000000f001" },
      folderGone: true,
    },
  ];
  stubFetch({
    parts: ok(page([])),
    filters: async (url, init) => {
      if (init?.method !== undefined) {
        requests.push({ method: init.method, url, body: JSON.parse(init.body ?? "null") });
        return { ok: true, status: 204, json: async () => null };
      }
      return { ok: true, status: 200, json: async () => listed };
    },
  });
  renderIndex();

  const mark = await screen.findByText(strings.savedFilters.folderGone);
  expect(mark.closest("button")?.textContent).toContain("Terrain");
  const moveUp = (name: string) =>
    screen.getByRole("button", { name: strings.savedFilters.moveUp(name) }) as HTMLButtonElement;
  const moveDown = (name: string) =>
    screen.getByRole("button", { name: strings.savedFilters.moveDown(name) }) as HTMLButtonElement;
  expect(moveUp("Stock STL").disabled).toBe(true);
  expect(moveDown("Terrain").disabled).toBe(true);

  fireEvent.click(moveUp("Terrain"));
  await waitFor(() => expect(requests).toHaveLength(1));
  fireEvent.click(screen.getByRole("button", { name: strings.savedFilters.rename("Stock STL") }));
  fireEvent.change(screen.getByLabelText(strings.savedFilters.renameLabel), {
    target: { value: "Stock meshes" },
  });
  fireEvent.click(screen.getByRole("button", { name: strings.savedFilters.renameConfirm }));

  const base = "/api/libraries/01931b6e-0000-7000-8000-000000000001/filters";
  await waitFor(() =>
    expect(requests).toEqual([
      {
        method: "POST",
        url: `${base}/01a0a1b2-0000-7000-8000-000000000002/move`,
        body: { direction: "up" },
      },
      {
        method: "PATCH",
        url: `${base}/01a0a1b2-0000-7000-8000-000000000001`,
        body: { name: "Stock meshes" },
      },
    ]),
  );
});

test("a saved filter's move or remove that fails says so rather than going quiet", async () => {
  const listed = [
    { id: "01a0a1b2-0000-7000-8000-000000000001", name: "Stock STL", search: { format: "stl" }, folderGone: false },
    { id: "01a0a1b2-0000-7000-8000-000000000002", name: "PETG brackets", search: { material: "PETG" }, folderGone: false },
  ];
  stubFetch({
    parts: ok(page([])),
    filters: async (_url, init) =>
      init?.method !== undefined
        ? { ok: false, status: 500 }
        : { ok: true, status: 200, json: async () => listed },
  });
  renderIndex();

  fireEvent.click(await screen.findByRole("button", { name: strings.savedFilters.moveDown("Stock STL") }));
  expect(await screen.findByText(strings.savedFilters.moveFailed)).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: strings.savedFilters.remove("PETG brackets") }));
  expect(await screen.findByText(strings.savedFilters.removeFailed)).toBeDefined();
});

/**
 * A grid opened on a category deleted since a saved filter or a link named it says so, where an empty
 * grid would have said nothing is filed there yet, and offers the same filters without the category.
 */
test("a grid opened on a deleted category says so and offers the same filters without it", async () => {
  stubFetch({ parts: ok(page([])), folders: ok([]) });
  const onSelectFolder = vi.fn();
  renderIndex({ folderId: "01a0a1b2-0000-7000-8000-00000000f001", format: "stl", onSelectFolder });

  expect(await screen.findByText(strings.categoryGone.title)).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: strings.categoryGone.widen }));
  expect(onSelectFolder).toHaveBeenCalledWith(null);
});

/**
 * A grid opened on a field filter the library no longer takes, by a saved filter or a link, says so where
 * "check that the api service is running" would be untrue, and offers the same filters without the field.
 */
test("a grid opened on a field filter the library no longer offers says so and offers the same filters without it", async () => {
  const refused = async () => ({
    ok: false,
    status: 400,
    json: async () => ({
      reason: "notAFilter",
      message: "`supplier` is not a field this library offers as a filter.",
    }),
  });
  // The facets route refuses the same filter, and the rail stays quiet rather than saying to reload.
  const facets = vi.fn(refused);
  stubFetch({ parts: refused, facets, folders: ok([]) });
  const onSelectField = vi.fn();
  renderIndex({ field: "supplier", fieldValue: "Misumi", format: "stl", onSelectField });

  expect(await screen.findByText(strings.fieldGone.title)).toBeDefined();
  expect(screen.queryByText(strings.parts.failed)).toBeNull();
  await waitFor(() => expect(facets).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(screen.queryByText(strings.facets.failed)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: strings.fieldGone.widen }));
  expect(onSelectField).toHaveBeenCalledWith(null, null);
});

/**
 * A number field offered as a filter is two boxes, from and to, starting from the range the URL holds, and
 * the grid asks for that range. Typed backwards, a range is written the other way round; emptied, it is gone.
 */
test("a number field's two boxes write a range, and the grid asks for the one it is given", async () => {
  const fetchMock = stubFetch({
    parts: ok(page([])),
    folders: ok([]),
    facets: ok({ formats: [], materials: [], tags: [] }),
    fields: ok([{ key: "bore_mm", label: "Bore", kind: "number", options: [], indexed: true }]),
  });
  const onSelectField = vi.fn();
  renderIndex({ field: "bore_mm", fieldMin: "8", onSelectField });

  const from = await screen.findByRole("textbox", { name: strings.fields.filterFrom("Bore") });
  const to = screen.getByRole("textbox", { name: strings.fields.filterTo("Bore") });
  expect((from as HTMLInputElement).value).toBe("8");
  expect((to as HTMLInputElement).value).toBe("");
  expect(
    fetchMock.mock.calls.some(([url]) => String(url).includes("/parts?") && String(url).includes("field=bore_mm&fieldMin=8")),
  ).toBe(true);

  fireEvent.change(from, { target: { value: "22" } });
  fireEvent.change(to, { target: { value: "8" } });
  fireEvent.click(screen.getByRole("button", { name: strings.fields.filterApply }));
  expect(onSelectField).toHaveBeenLastCalledWith("bore_mm", null, { min: "8", max: "22" });

  fireEvent.change(from, { target: { value: "" } });
  fireEvent.change(to, { target: { value: " " } });
  fireEvent.click(screen.getByRole("button", { name: strings.fields.filterApply }));
  expect(onSelectField).toHaveBeenLastCalledWith(null, null, undefined);
});

/** Each option of a choice field offered as a filter says how many of the grid's parts hold it, none included. */
test("a choice field's options show how many parts hold each", async () => {
  stubFetch({
    parts: ok(page([])),
    folders: ok([]),
    facets: ok({
      formats: [],
      materials: [],
      tags: [],
      fields: [{ key: "supplier", values: [{ value: "Hoffmann", count: 1 }, { value: "Misumi", count: 2 }] }],
    }),
    fields: ok([{ key: "supplier", label: "Supplier", kind: "choice", options: ["Hoffmann", "Misumi", "Norelem"], indexed: true }]),
  });
  renderIndex();

  expect(await screen.findByRole("button", { name: strings.fields.choiceOption("Misumi", 2) })).toBeDefined();
  expect(screen.getByRole("button", { name: strings.fields.choiceOption("Hoffmann", 1) })).toBeDefined();
  expect(screen.getByRole("button", { name: strings.fields.choiceOption("Norelem", 0) })).toBeDefined();
  expect(strings.fields.choiceOption("Misumi", 2)).toBe("Misumi, 2 parts");
});

/** Past the server's threshold every count is withheld, and an option no part holds shows no number either. */
test("a choice field's counts withheld past the threshold leave every option without a number", async () => {
  stubFetch({
    parts: ok(page([])),
    folders: ok([]),
    facets: ok({ formats: [], materials: [], tags: [], fields: [{ key: "supplier", values: [{ value: "Misumi", count: null }] }] }),
    fields: ok([{ key: "supplier", label: "Supplier", kind: "choice", options: ["Hoffmann", "Misumi"], indexed: true }]),
  });
  renderIndex();

  expect(await screen.findByRole("button", { name: strings.fields.choiceOption("Misumi", null) })).toBeDefined();
  expect(screen.getByRole("button", { name: strings.fields.choiceOption("Hoffmann", null) })).toBeDefined();
});

/** A bound typed into the range boxes that is not a number is named as that, not as a field gone. */
test("a range bound the server cannot read says the filter is unusable, not that the field is gone", async () => {
  stubFetch({
    parts: async () => ({
      ok: false,
      status: 400,
      json: async () => ({ reason: "wrongType", message: "“Bore” is a number field, and “abc” is not a number." }),
    }),
    folders: ok([]),
  });
  renderIndex({ field: "bore_mm", fieldMin: "abc" });

  expect(await screen.findByText(strings.fieldUnreadable.title)).toBeDefined();
  expect(screen.queryByText(strings.fieldGone.title)).toBeNull();
});

/** Any other failure of the facets while a field filter is set still says the facets could not load. */
test("a facets failure that is not the field filter's still says so", async () => {
  stubFetch({
    parts: ok(page([])),
    folders: ok([]),
    facets: async () => ({ ok: false, status: 500, json: async () => ({ message: "internal error" }) }),
  });
  renderIndex({ field: "supplier", fieldValue: "Misumi" });

  expect(await screen.findByText(strings.facets.failed)).toBeDefined();
});

test("with no filter set and none saved, the rail offers nothing to save", async () => {
  stubFetch({ parts: ok(page([])) });
  renderIndex();
  expect(await screen.findByText(strings.emptyLibrary.title)).toBeDefined();
  expect(screen.queryByRole("button", { name: strings.savedFilters.saveThis })).toBeNull();
  expect(screen.queryByRole("heading", { name: strings.savedFilters.title })).toBeNull();
});

test("renders the empty-library copy from strings.ts", async () => {
  stubFetch({ parts: ok(page([])) });
  renderIndex();
  expect(await screen.findByText(strings.emptyLibrary.title)).toBeDefined();
  expect(screen.getByText(strings.emptyLibrary.body)).toBeDefined();
});

// This test used to assert the opposite, and its inversion is the point of slice 6a task
// 3. It read: "the empty state points at no upload control, because there is none" —
// correct while ingest was only a server-side scan over a mounted directory, when copy
// sending the user looking for a file picker was a wrong instruction rather than a
// harmless flourish.
//
// There is one now, so the invariant flips rather than being deleted: an empty library
// must offer BOTH ways in, and neither may be promised without the control that keeps the
// promise. Read out of the DOM rather than off the constants, so a component that renders
// the words without wiring the input is still caught.
test("the empty state offers both ways in, and each has a control behind it", async () => {
  stubFetch({ parts: ok(page([])) });
  renderIndex();
  await openMenu(strings.toolbar.library);
  await screen.findByText(strings.emptyLibrary.body);
  const rendered = (document.body.textContent ?? "").toLowerCase();
  expect(rendered).toContain("drop");
  expect(rendered).toContain("scan");

  // The folder picker, which is what makes the drop copy true for a user who cannot drag
  // — and `webkitdirectory`, because a plain multi-file input cannot take a folder at all
  // and would make the word "folder" a lie in the one place it is spelled out.
  const picker = document.querySelector('input[type="file"]');
  expect(picker).not.toBeNull();
  expect(picker?.hasAttribute("webkitdirectory")).toBe(true);
  expect(picker?.hasAttribute("multiple")).toBe(true);

  // And the scan trigger is still there: the mounted directory did not go away because a
  // second way in arrived.
  expect(
    screen.queryAllByRole("button").some((control) => {
      const name =
        control.getAttribute("aria-label") ?? control.textContent ?? "";
      return name === strings.scan.start;
    }),
  ).toBe(true);
});

// "We have not asked yet" and "we asked and there is nothing" are different facts, and
// only the second one is the empty state. Without this, a component that renders the
// empty state during the request still passes every other test here, because the pages
// they mock all resolve.
test("does not claim the library is empty while the request is still in flight", async () => {
  stubFetch({});
  renderIndex();
  expect(await screen.findByText(strings.parts.loading)).toBeDefined();
  expect(screen.queryByText(strings.emptyLibrary.title)).toBeNull();
});

test("does not show the empty state when the library has parts", async () => {
  stubFetch({ parts: ok(page([MOTOR_MOUNT])) });
  renderIndex();
  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  expect(screen.queryByText(strings.emptyLibrary.title)).toBeNull();
  expect(screen.queryByText(strings.emptyLibrary.body)).toBeNull();
});

test("renders a card per part with that part own picture inline", async () => {
  const fetchMock = stubFetch({ parts: ok(page([MOTOR_MOUNT, HEX_NUT])) });
  renderIndex();

  const mount = await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  const nut = screen.getByRole("article", { name: HEX_NUT.name });
  expect(within(mount).getByText(MOTOR_MOUNT.partNumber!)).toBeDefined();
  expect(within(nut).getByText(HEX_NUT.partNumber!)).toBeDefined();

  // The two payloads differ, so this is an association assertion and not merely a
  // presence one: a card wired to the first part's picture fails on the second card.
  expect(within(mount).getByRole("img").getAttribute("src")).toBe(WEBP_BLUE);
  expect(within(nut).getByRole("img").getAttribute("src")).toBe(WEBP_ORANGE);
  for (const card of [mount, nut]) {
    expect(within(card).getByRole("img").getAttribute("src")).toMatch(
      /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/,
    );
  }

  // Alt text literal, not read back from strings.ts: an alt of '' or 'image' would still
  // satisfy the constant-based form, and the description is what a screen-reader user
  // gets instead of the picture.
  expect(within(mount).getByRole("img").getAttribute("alt")).toBe(
    "Picture of NEMA 17 motor mount, 42 mm face",
  );
  expect(within(nut).getByRole("img").getAttribute("alt")).toBe(
    "Picture of Hex nut M8, DIN 934",
  );

  // The library in the path, and the page size the grid asked for. `limit` is always sent
  // rather than omitted when it matches the route's default: omitting it would mean this
  // client holding a second copy of the server's default, in another language.
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/libraries/01931b6e-0000-7000-8000-000000000001/parts?limit=50",
  );
});

test("shows a placeholder instead of an empty image when a part has no thumbnail", async () => {
  stubFetch({ parts: ok(page([SHAFT_COUPLER])) });
  renderIndex();
  const card = await screen.findByRole("article", { name: SHAFT_COUPLER.name });
  expect(within(card).queryByRole("img")).toBeNull();
  expect(within(card).getByText(strings.parts.noPicture("3mf"))).toBeDefined();
});

// A page is a mix in practice — some parts have a photograph and some do not — and the two cases
// were only ever rendered alone. A part with no picture must not shift the neighbouring card's
// bytes onto the wrong part, nor suppress the picture of the part that does have one.
test("renders a part with a picture and a part without one side by side", async () => {
  stubFetch({ parts: ok(page([SHAFT_COUPLER, HEX_NUT])) });
  renderIndex();

  const coupler = await screen.findByRole("article", {
    name: SHAFT_COUPLER.name,
  });
  const nut = screen.getByRole("article", { name: HEX_NUT.name });
  expect(within(coupler).queryByRole("img")).toBeNull();
  expect(within(coupler).getByText(strings.parts.noPicture("3mf"))).toBeDefined();
  expect(within(nut).getByRole("img").getAttribute("src")).toBe(WEBP_ORANGE);
  expect(within(nut).queryByText(strings.parts.noPicture("3mf"))).toBeNull();
  expect(screen.getAllByRole("img")).toHaveLength(1);
});

// CLAUDE.md: mesh-derived measurements are labelled "approximate" in the UI, always. The
// triangle count is tessellation-derived by construction, so it must never appear
// unlabelled. Both strings are literals: this is the exact wording the non-negotiable
// exists to produce, and a badge reading "Exact" over a mesh figure is the failure mode.
test("shows the triangle count only alongside the approximate label", async () => {
  stubFetch({ parts: ok(page([MOTOR_MOUNT])) });
  renderIndex();
  const card = await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  expect(within(card).getByText("12,486 triangles")).toBeDefined();
  // Heard as the word, seen as the ≈ before the count (A21), whose title says what it means.
  expect(within(card).getByText("approximate")).toBeDefined();
  const badge = within(card).getByText("≈");
  expect(badge.getAttribute("title")).toBe(
    "At least one figure on this part is measured from tessellated geometry rather than from analytic CAD entities.",
  );
});

// The one case that made the rule an accident rather than a guarantee: a part carrying a
// triangle count while the wire says approximate=false. No fixture paired those, and the
// count and the badge were independent conditionals, so the count rendered unlabelled —
// latent only because the ingest path currently hardcodes the flag to true. A triangle
// count IS a mesh-derived figure, so the label is not optional here; the component makes
// the pair indivisible rather than trusting the flag.
test("labels a triangle count even when the wire claims the part is not approximate", async () => {
  const inconsistent: PartCard = { ...MOTOR_MOUNT, approximate: false };
  stubFetch({ parts: ok(page([inconsistent])) });
  renderIndex();
  const card = await screen.findByRole("article", { name: inconsistent.name });
  expect(within(card).getByText("12,486 triangles")).toBeDefined();
  expect(within(card).getByText("approximate")).toBeDefined();
});

// strings.parts.triangles has a singular branch, and nothing exercised it: every fixture
// carried a plural count, so inlining the formatter as
// `{n.toLocaleString('en-US')} triangles` would render "1 triangles" to a user with all
// tests green. A single-facet mesh is what a conformance probe looks like in a real
// library, so the fixture is not contrived.
test("renders the singular form for a one-triangle mesh", async () => {
  const singleFacet: PartCard = {
    ...MOTOR_MOUNT,
    id: "01931b6e-0000-7000-8000-0000000a0005",
    name: "STL conformance probe, single facet",
    partNumber: "LP-0001-T",
    triangleCount: 1,
  };
  stubFetch({ parts: ok(page([singleFacet])) });
  renderIndex();
  const card = await screen.findByRole("article", { name: singleFacet.name });
  expect(within(card).getByText("1 triangle")).toBeDefined();
  expect(within(card).queryByText("1 triangles")).toBeNull();
  expect(within(card).getByText("approximate")).toBeDefined();
});

// The binding says `number | null`, but fetchParts casts the response rather than
// validating it, so a field the server stops sending arrives as undefined and reaches
// the formatter. The card must degrade to "no count" rather than throwing the whole grid
// away; the cast here is the point of the test, not an oversight.
test("survives a triangle count the server stopped sending", async () => {
  const drifted = {
    ...MOTOR_MOUNT,
    triangleCount: undefined,
  } as unknown as PartCard;
  stubFetch({ parts: ok(page([drifted])) });
  renderIndex();
  const card = await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  expect(within(card).queryByText(/triangle/)).toBeNull();
  expect(within(card).getByText("approximate")).toBeDefined();
});

// The flag means "any figure on this part is mesh-derived", so a part can be approximate
// with no count on the card at all. Both fixtures here withhold the count, which is what
// distinguishes the two mistakes: keying the label to triangleCount alone would drop it
// from the first card, and keying it to nothing would add it to the second.
test("labels a mesh-derived part approximate and leaves an analytic one unlabelled", async () => {
  const meshDerived: PartCard = {
    ...SHAFT_COUPLER,
    name: "Bearing block SK8, 8 mm shaft",
    partNumber: "SK8-01",
    triangleCount: null,
    approximate: true,
  };
  const analytic: PartCard = {
    ...SHAFT_COUPLER,
    id: "01931b6e-0000-7000-8000-0000000a0004",
    name: "Sensor bracket, 20 x 40 extrusion",
    partNumber: "LP-2210-C",
    triangleCount: null,
    approximate: false,
  };
  stubFetch({ parts: ok(page([meshDerived, analytic])) });
  renderIndex();

  const mesh = await screen.findByRole("article", { name: meshDerived.name });
  const brep = screen.getByRole("article", { name: analytic.name });
  expect(within(mesh).getByText("approximate")).toBeDefined();
  expect(within(brep).queryByText("approximate")).toBeNull();
});

// Literal, not the constant, for the same reason the health failure above is literal:
// this copy has to say what broke *and* what to do about it, and an assertion that reads
// from strings.ts moves with any edit that guts it.
test("renders an actionable message when the parts request fails", async () => {
  stubFetch({ parts: async () => ({ ok: false, status: 500 }) });
  renderIndex();
  expect(
    await screen.findByText(
      "Could not load the parts in this library. Check that the api service is running, then reload.",
    ),
  ).toBeDefined();
});

// The grid asks for one page and the server caps it at 50, so a user who scans 200 STLs
// sees 50 cards. Nothing on the page said so: they scroll to the bottom, do not find the
// part they came for, and conclude it was never ingested. Literals, not the constants —
// this copy exists to state a specific fact, and reading it back from strings.ts would
// pass just as happily against wording that no longer states it.
test("says how much of the library is on screen when the whole of it fits", async () => {
  stubFetch({ parts: ok(page([MOTOR_MOUNT, HEX_NUT])) });
  renderIndex();
  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  expect(screen.getByText("Showing all 2 parts.")).toBeDefined();
});

test("says how many parts are loaded so far when the server hands back another cursor", async () => {
  // The copy this replaces said paging "arrives with the virtualized grid". It has
  // arrived, so the sentence changed rather than the assertion being deleted: what a
  // truncated grid must still never do is claim to be showing the whole library.
  //
  // `next` non-null is the server's own "there is more behind this page" — a full page
  // hands back a cursor, a short one hands back null.
  const truncated: PartsPage = {
    parts: [MOTOR_MOUNT, HEX_NUT],
    next: "01931b6e-0000-7000-8000-0000000a0002",
  };
  stubFetch({ parts: ok(truncated) });
  renderIndex();
  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  expect(screen.getByText(strings.parts.showingSoFar(2))).toBeDefined();
  expect(screen.queryByText(strings.parts.showingAll(2))).toBeNull();
  // And there is a way to get the rest, for a keyboard user as well as a scrolling one.
  expect(
    screen.getByRole("button", { name: strings.parts.loadMore }),
  ).toBeDefined();
});

test("scrolling to the end asks the server for the page after the cursor", async () => {
  // The gap this whole change closes: `fetchParts` used to ask for one page and never
  // ask for another, so a library of 1,000 showed 50 and the rest were unreachable. The
  // assertion is on the URL, because "it fetched again" is also true of a refetch of the
  // same page — what proves paging is that the second request carries the first page's
  // cursor.
  const cursor = "01931b6e-0000-7000-8000-0000000a0002";
  const fetchMock = vi.fn(async (url: string) => {
    if (url.startsWith("/api/libraries") && url.includes("/parts")) {
      return url.includes("after=")
        ? { ok: true, json: async () => page([HEX_NUT]) }
        : {
            ok: true,
            json: async () => ({ parts: [MOTOR_MOUNT], next: cursor }),
          };
    }
    if (url.includes("/healthz"))
      return { ok: true, json: async () => HEALTHY };
    return { ok: false, status: 404, json: async () => ({}) };
  });
  vi.stubGlobal("fetch", fetchMock);

  renderIndex();
  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  scrollToEnd();

  await screen.findByRole("article", { name: HEX_NUT.name });
  expect(
    fetchMock.mock.calls.some(([url]) =>
      String(url).includes(`after=${cursor}`),
    ),
    `expected a request carrying the cursor, got: ${fetchMock.mock.calls.map(([u]) => u).join(", ")}`,
  ).toBe(true);
  // Both pages on screen at once, not the second replacing the first.
  expect(screen.getByRole("article", { name: MOTOR_MOUNT.name })).toBeDefined();
  expect(screen.getByText(strings.parts.showingAll(2))).toBeDefined();
});

test("a next page that fails keeps the pages already loaded and offers to try again", async () => {
  // TanStack sets `isError` on a failed `fetchNextPage` as well, and the grid used to swap every
  // card it held for the full-page "could not load" sentence.
  const cursor = "01931b6e-0000-7000-8000-0000000a0002";
  let failNext = true;
  let call = 0;
  stubFetch({
    healthz: ok(HEALTHY),
    parts: async () => {
      call += 1;
      if (call === 1) return { ok: true, json: async () => ({ parts: [MOTOR_MOUNT], next: cursor }) };
      if (failNext) return { ok: false, status: 500 };
      return { ok: true, json: async () => page([HEX_NUT]) };
    },
  });

  renderIndex();
  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  scrollToEnd();

  expect(await screen.findByText(strings.parts.moreFailed)).toBeDefined();
  expect(screen.getByRole("article", { name: MOTOR_MOUNT.name })).toBeDefined();
  expect(screen.queryByText(strings.parts.failed)).toBeNull();

  failNext = false;
  fireEvent.click(screen.getByRole("button", { name: strings.parts.retry }));
  await screen.findByRole("article", { name: HEX_NUT.name });
  expect(screen.queryByText(strings.parts.moreFailed)).toBeNull();
});

test("does not count parts before the page has arrived, or when there are none", async () => {
  // A count rendered against a pending or empty page is a claim about a library nothing
  // has looked at yet. The empty state already says what is true there.
  stubFetch({});
  const pendingRender = renderIndex();
  expect(screen.queryByText(/^Showing/)).toBeNull();
  pendingRender.unmount();

  stubFetch({ parts: ok(page([])) });
  renderIndex();
  await screen.findByText(strings.emptyLibrary.title);
  expect(screen.queryByText(/^Showing/)).toBeNull();
});

const HEALTHY = { status: "ok", database: { major: 18, reachable: true } };

test("shows how far a running scan has got", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    // Seven jobs: the walk, which is done, and the six files it found.
    batch: ok(
      batchStatus({
        total: 7,
        scanned: 1,
        pending: 3,
        running: 1,
        ingested: 2,
      }),
    ),
  });
  renderIndex({ batch: BATCH_ID });

  // Literal, never `strings.scan.running(2, 6)`: an assertion built from the same
  // template it is checking compares the template against itself and passes whatever
  // numbers, nouns or word order the template grows. That is how "1 of 4 files" for a
  // three-file folder survived a green suite.
  expect(await screen.findByText("Scanning — 2 of 6 files.")).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledWith(
    `/api/libraries/${DEFAULT_LIBRARY_ID}/jobs/${BATCH_ID}`,
  );
});

test("reports files that could not be read alongside the progress", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(
      batchStatus({
        total: 6,
        pending: 0,
        ingested: 5,
        failedTotal: 1,
        failed: [
          {
            job: "0193a0f0-0000-7000-8000-00000000f001",
            path: "truncated-lp-9999-00.stl",
            reason: "truncated",
            attempts: 1,
          },
        ],
        finishedAt: "2026-09-03T23:28:56.086374Z",
      }),
    ),
  });
  renderIndex({ batch: BATCH_ID });

  // The count and the reason are different claims and both belong on screen — see the
  // test below for why the reason is the one that cannot be dropped.
  expect(await screen.findByText(strings.scan.failed(1))).toBeTruthy();
});

// What makes moving the directory walk into a job honest rather than merely convenient.
// The walk used to run inside the request, so an unreadable `/ingest` mount answered the
// operator with a 500 naming the mount; it now fails a job in this batch instead, and
// `batch_status` has carried that message in `failures[].last_error` since slice 2 with
// nothing rendering it. A count alone ("1 file could not be read") cannot tell anyone the
// mount is missing, which is the failure this whole shape has to stay visible for.
test("a failed job shows the reason it failed, not only that it failed", async () => {
  const reason =
    "Could not read the ingest directory /ingest: No such file or directory (os error 2). " +
    "Check that the mount is present and readable on the worker, then start the scan again.";
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(
      batchStatus({
        total: 1,
        pending: 0,
        failedTotal: 1,
        // A `scan_directory` job has no path: it is the directory that failed, and the
        // reason names it. `COALESCE(payload->>'path', p.name, '')` gives back `''`.
        failed: [{ job: "0193a0f0-0000-7000-8000-00000000f002", path: "", reason, attempts: 1 }],
        finishedAt: "2026-09-05T09:14:02.114Z",
      }),
    ),
  });
  renderIndex({ batch: BATCH_ID });

  // `findByText` throws when absent, so this cannot pass for a reason that never rendered.
  expect(await screen.findByText(reason)).toBeTruthy();
});

// A per-file failure keeps its path, and the two halves must both reach the screen: the
// reason alone does not say which file, and slice 2's `path` column exists for that.
test("a per-file failure names the file alongside the reason", async () => {
  const failure = {
    job: "0193a0f0-0000-7000-8000-00000000f003",
    path: "spacer-lp-2001-00.stl",
    reason:
      "Could not read this STL — it declares 24 facets but the file ends after 11. " +
      "Re-export from your CAD tool and retry.",
    attempts: 3,
  };
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(
      batchStatus({
        total: 2,
        pending: 0,
        ingested: 1,
        failedTotal: 1,
        failed: [failure],
        finishedAt: "2026-09-05T09:14:02.114Z",
      }),
    ),
  });
  renderIndex({ batch: BATCH_ID });

  expect(
    await screen.findByText(strings.failure.line(failure.path, failure.reason)),
  ).toBeTruthy();
});

// The server caps `failed` at 100 while `failedTotal` is the real number. A list that
// simply stops is a measurement that lies by omission — the same fault `showingSoFar`
// avoids on the grid by saying there is more rather than letting a page read as the whole
// library.
test("a failure list capped by the server says how many it is not showing", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(
      batchStatus({
        total: 150,
        pending: 0,
        ingested: 30,
        failedTotal: 120,
        failed: [
          {
            job: "0193a0f0-0000-7000-8000-00000000f004",
            path: "vee-block-lp-4410-01.stl",
            reason: "not watertight",
            attempts: 1,
          },
        ],
        finishedAt: "2026-09-05T09:14:02.114Z",
      }),
    ),
  });
  renderIndex({ batch: BATCH_ID });

  expect(await screen.findByText(strings.failure.more(119))).toBeTruthy();
});

const FAILED_SPACER = {
  job: "0193a0f0-0000-7000-8000-00000000f0a1",
  path: "spacer-lp-2001-00.stl",
  reason:
    "Could not read this STL — it declares 24 facets but the file ends after 11. " +
    "Re-export from your CAD tool and retry.",
  attempts: 3,
};
const FAILED_VEE_BLOCK = {
  job: "0193a0f0-0000-7000-8000-00000000f0a2",
  path: "vee-block-lp-4410-01.stl",
  reason: "Could not read this STL — the file is empty. Re-export from your CAD tool and retry.",
  attempts: 3,
};

/**
 * Retry names the job, and the page reads the batch again afterwards: the server reopened it,
 * and the poll had stopped on the finished status it held.
 */
test("retrying one failed file asks for that job and reads the batch again", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(
      batchStatus({
        total: 3,
        pending: 0,
        ingested: 1,
        failedTotal: 2,
        failed: [FAILED_SPACER, FAILED_VEE_BLOCK],
        finishedAt: "2026-09-05T09:14:02.114Z",
      }),
    ),
    retry: ok({ retried: 1 }),
  });
  renderIndex({ batch: BATCH_ID });
  const statusUrl = `/api/libraries/${DEFAULT_LIBRARY_ID}/jobs/${BATCH_ID}`;
  const button = await screen.findByRole("button", {
    name: strings.failure.retryOne(FAILED_SPACER.path),
  });
  const readsBefore = fetchMock.mock.calls.filter(([url]) => url === statusUrl).length;

  fireEvent.click(button);

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(`${statusUrl}/retry?job=${FAILED_SPACER.job}`, {
      method: "POST",
    }),
  );
  await waitFor(() =>
    expect(fetchMock.mock.calls.filter(([url]) => url === statusUrl).length).toBeGreaterThan(
      readsBefore,
    ),
  );
});

test("retry all asks for the whole batch", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(
      batchStatus({
        total: 3,
        pending: 0,
        ingested: 1,
        failedTotal: 2,
        failed: [FAILED_SPACER, FAILED_VEE_BLOCK],
        finishedAt: "2026-09-05T09:14:02.114Z",
      }),
    ),
    retry: ok({ retried: 2 }),
  });
  renderIndex({ batch: BATCH_ID });

  fireEvent.click(await screen.findByRole("button", { name: strings.failure.retryAll(2) }));

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/libraries/${DEFAULT_LIBRARY_ID}/jobs/${BATCH_ID}/retry`,
      { method: "POST" },
    ),
  );
});

/** The failures past the server's sample are one press away, fetched after the last listed. */
test("showing more lists the failures past the sample", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(
      batchStatus({
        total: 150,
        pending: 0,
        ingested: 30,
        failedTotal: 2,
        failed: [FAILED_SPACER],
        finishedAt: "2026-09-05T09:14:02.114Z",
      }),
    ),
    failures: ok({ failed: [FAILED_VEE_BLOCK], next: null }),
  });
  renderIndex({ batch: BATCH_ID });

  fireEvent.click(await screen.findByRole("button", { name: strings.failure.more(1) }));

  expect(
    await screen.findByText(strings.failure.line(FAILED_VEE_BLOCK.path, FAILED_VEE_BLOCK.reason)),
  ).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledWith(
    `/api/libraries/${DEFAULT_LIBRARY_ID}/jobs/${BATCH_ID}/failed?after=${FAILED_SPACER.job}`,
  );
  expect(screen.queryByRole("button", { name: strings.failure.more(1) })).toBeNull();
});

test("the failures one batch fetched are not listed under the next batch", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(
      batchStatus({
        total: 150,
        pending: 0,
        ingested: 30,
        failedTotal: 2,
        failed: [FAILED_SPACER],
        finishedAt: "2026-09-05T09:14:02.114Z",
      }),
    ),
    failures: ok({ failed: [FAILED_VEE_BLOCK], next: null }),
  });
  let watch: (batch: string) => void = () => {};
  function Watching() {
    const [batch, setBatch] = useState(BATCH_ID);
    watch = setBatch;
    return <Index library={DEFAULT_LIBRARY_ID} batch={batch} onSelectFolder={vi.fn()} />;
  }
  const rootRoute = createRootRoute({ component: Watching });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  render(
    <QueryClientProvider client={newClient()}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );
  const veeBlock = strings.failure.line(FAILED_VEE_BLOCK.path, FAILED_VEE_BLOCK.reason);
  fireEvent.click(await screen.findByRole("button", { name: strings.failure.more(1) }));
  await screen.findByText(veeBlock);

  act(() => watch(SCAN_BATCH_ID));

  expect(await screen.findByRole("button", { name: strings.failure.more(1) })).toBeDefined();
  expect(screen.queryByText(veeBlock)).toBeNull();
});

test("stops polling once the batch reports it finished", async () => {
  // Mutation guard for spec §11's last risk. With `refetchInterval` left as a constant
  // instead of returning false on `finishedAt`, the count keeps climbing after the batch
  // is done and a backgrounded tab asks about a completed scan forever.
  let calls = 0;
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: async () => {
      calls += 1;
      return {
        ok: true,
        json: async () =>
          calls === 1
            ? batchStatus({ pending: 4, ingested: 2 })
            : batchStatus({
                pending: 0,
                ingested: 6,
                finishedAt: "2026-09-03T23:28:56.086374Z",
              }),
      };
    },
  });
  renderIndex({ batch: BATCH_ID });

  // Testing Library's default findBy timeout is 1000ms, exactly the poll interval, so the
  // second poll and the timeout race each other. Give it headroom rather than shortening
  // the interval, which is the thing under test.
  await screen.findByText(strings.scan.finished(6, 0), undefined, {
    timeout: 4000,
  });
  const afterFinish = calls;

  // Longer than the 1000ms poll interval, so a poll that never stopped would show up here.
  await new Promise((resolve) => setTimeout(resolve, 1400));
  expect(calls).toBe(afterFinish);
});

test("does not ask about a batch when the URL names none", async () => {
  const fetchMock = stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])) });
  renderIndex();

  await screen.findByText(strings.emptyLibrary.title);
  const asked = fetchMock.mock.calls.some(([url]) => url.includes("/jobs/"));
  expect(asked).toBe(false);
});

test("says so when the batch in the URL is not one this library can show", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: async () => ({ ok: false, status: 404 }),
  });
  renderIndex({ batch: BATCH_ID });

  // An alert: this replaces the progress line, so a poll that fails must not leave the page
  // silent about a batch somebody just started.
  expect((await screen.findByText(strings.scan.unknown)).getAttribute("role")).toBe(
    "alert",
  );
});

test("refetches the grid as the worker commits parts", async () => {
  // "The grid fills in as the worker commits parts" (spec §10) is a claim about two
  // queries, not one: the batch poll sees progress, and the parts query — a separate
  // cache entry that nothing else would invalidate — has to be told the library changed
  // underneath it. Without that, a scan finishes and the grid still says empty until the
  // user reloads.
  let partsCalls = 0;
  let batchCalls = 0;
  stubFetch({
    healthz: ok(HEALTHY),
    parts: async () => {
      partsCalls += 1;
      return {
        ok: true,
        json: async () => (partsCalls === 1 ? page([]) : page([MOTOR_MOUNT])),
      };
    },
    batch: async () => {
      batchCalls += 1;
      return {
        ok: true,
        json: async () =>
          batchCalls === 1
            ? batchStatus({ pending: 6, ingested: 0 })
            : batchStatus({ pending: 4, ingested: 2 }),
      };
    },
  });
  renderIndex({ batch: BATCH_ID });

  // Nothing has settled on the first poll, so the grid is left alone and stays empty.
  await screen.findByText(strings.emptyLibrary.title);
  expect(partsCalls).toBe(1);

  // The second poll reports two files in, and the card arrives without a reload.
  expect(
    await screen.findByRole(
      "article",
      { name: MOTOR_MOUNT.name },
      { timeout: 4000 },
    ),
  ).toBeTruthy();
  expect(partsCalls).toBeGreaterThan(1);
});

/**
 * The blind window this fix round closes. `migrating` counts ROWS of kind
 * `migrate_storage`, not settled outcomes, so it is already 1 the instant the worker's
 * startup enqueue creates the batch — before anything has run. The worker queues a
 * migration on its own at startup, so this IS the ordinary shape of a migration batch
 * this page ever learns about, not an edge case: `migrated` (settled outcomes) would
 * still read 0 here, and if `kind` fell through to that, an operator watching their
 * files get relocated would see "Reading the folder…" for the whole first run —
 * worst on a large corpus, where that first run is slowest.
 */
test("a migration batch reads as a migration before its first job has settled", async () => {
  const running = batchStatus({
    total: 1,
    pending: 0,
    running: 1,
    migrating: 1,
    migrated: 0,
  });
  expect(running.finishedAt).toBeNull();

  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(running),
  });

  renderIndex({ batch: BATCH_ID });

  expect(await screen.findByText(strings.migrate.running)).toBeTruthy();
  expect(screen.queryByText("Reading the folder…")).toBeNull();
});

/**
 * The regression this task exists to close. Nothing on this page starts a migration —
 * the worker queues it on its own at startup — so the only way this page ever learns
 * about one is a batch id it never clicked into, exactly like the render sweep's own
 * `curl` gap above. Before `migrating` existed on `BatchStatus`, this batch's `rendered`
 * count was 0 just like a scan's, so `kind` fell through to `'scan'` and an operator
 * watching their files get relocated read "Scan complete — 3 added." over three files
 * that were only moved, not added.
 */
test("a batch whose jobs all settle as migrated reads as a migration, not a scan", async () => {
  const migrated = batchStatus({
    total: 3,
    pending: 0,
    running: 0,
    migrating: 3,
    migrated: 3,
    finishedAt: "2026-09-06T10:14:02.116Z",
  });
  expect(
    migrated.ingested +
      migrated.skipped +
      migrated.rendered +
      migrated.failedTotal,
  ).toBe(0);

  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(migrated),
  });

  renderIndex({ batch: BATCH_ID });

  expect(await screen.findByText(strings.migrate.finished(0))).toBeTruthy();
  // The other kind's copy did not leak in: `scan.finished` would call three moved files
  // "added".
  expect(screen.queryByText(/Scan complete/)).toBeNull();
});

/**
 * The copy a migration failure gets, and the copy it must never get.
 *
 * `strings.migrate` used to carry only `running` and `finished`, so a `migrate_storage`
 * job that failed fell through to `strings.scan` and told an operator that "1 file could
 * not be read. It will not appear in the grid" — about a model that already exists, is
 * already in the grid, and whose bytes were never touched. A migration relocates a file a
 * part already has; the worst a failure can do is leave it where it was. Wording a
 * non-destructive failure as data loss is the one class of copy mistake this product
 * treats as a correctness bug, so both halves are pinned here: the migration wording
 * present, and the scan wording absent.
 *
 * The completion line is checked in the same test because the two are one sentence to a
 * reader: `finished` asserted "this library's files are now in their model folders"
 * regardless of `failedTotal`, so a migration that moved four steps out of five claimed
 * every file was home directly beside a line saying one was not.
 */
test("a failed migration is not described in the words a failed scan uses", async () => {
  const reason =
    "The stored copy of Basalt cliff face, 180 mm span does not match the hash recorded \
for it — it reads as 4f6a91c2… where the database says 8b30d5ae… . The blob may have been \
corrupted or written by something other than Lapidary; re-scan this part from its source \
file. Nothing was moved or removed.";
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(
      batchStatus({
        total: 5,
        pending: 0,
        running: 0,
        migrating: 5,
        migrated: 4,
        failedTotal: 1,
        failed: [{ job: "0193a0f0-0000-7000-8000-00000000f005", path: "", reason, attempts: 3 }],
        finishedAt: "2026-09-06T10:14:02.116Z",
      }),
    ),
  });
  renderIndex({ batch: BATCH_ID });

  expect(await screen.findByText(strings.migrate.failed())).toBeTruthy();
  // The sentence this whole finding is about: existing models described as about to
  // vanish from a grid they are already in.
  expect(screen.queryByText(strings.scan.failed(1))).toBeNull();
  // And the completion line qualified by the failure rather than talking over it.
  expect(screen.getByText(strings.migrate.finished(1))).toBeTruthy();
  expect(screen.queryByText(strings.migrate.finished(0))).toBeNull();
  // The reason itself still reaches the screen, which is where "1 step" gets its detail.
  expect(screen.getByText(strings.failure.line("", reason))).toBeTruthy();
});

/**
 * The other half of the same fall-through. A status poll that stops answering rendered
 * `scan.unknown` — "No scan with that id has run in this library" — to an operator who
 * never started a scan: nothing on this page can start a migration, the worker queues it
 * at boot, and the batch is one this browser was only ever watching.
 *
 * The poll has to succeed once before it can fail as a migration: `kind` is read off the
 * counters, so a first request that errors has nothing to read and falls back to `scan`,
 * which is correct there — a mistyped `?batch=` id genuinely is a scan id as far as
 * anything here can tell.
 */
test("a migration whose status stops answering does not report a scan nobody started", async () => {
  let calls = 0;
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: async () => {
      calls += 1;
      return calls === 1
        ? {
            ok: true,
            json: async () =>
              batchStatus({ total: 4, pending: 3, running: 1, migrating: 4 }),
          }
        : { ok: false, status: 404 };
    },
  });
  renderIndex({ batch: BATCH_ID });

  expect(await screen.findByText(strings.migrate.running)).toBeTruthy();
  // Past the 1000 ms poll interval: the second request is the one that fails.
  expect(
    await screen.findByText(strings.migrate.unknown, {}, { timeout: 4000 }),
  ).toBeTruthy();
  expect(screen.queryByText(strings.scan.unknown)).toBeNull();
});

// The converse, pinned beside the test above so the two cannot drift: adding a third
// batch kind must not change how an ordinary scan, with no jobs of either other kind
// settled, reads. `migrating` and `migrated` both default to 0 in every fixture already
// — this is what proves that default keeps the scan path silent rather than merely
// asserting it does.
test("a batch with nothing migrating or rendered still reads as a scan", async () => {
  const scanned = batchStatus({
    total: 4,
    scanned: 1,
    pending: 0,
    running: 0,
    ingested: 3,
    finishedAt: "2026-09-06T10:14:02.116Z",
  });
  expect(scanned.migrating).toBe(0);
  expect(scanned.migrated).toBe(0);
  expect(scanned.rendered).toBe(0);

  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: ok(scanned),
  });

  renderIndex({ batch: BATCH_ID });

  expect(await screen.findByText(strings.scan.finished(3, 0))).toBeTruthy();
  expect(screen.queryByText(/Move complete/)).toBeNull();
});

/**
 * The test this whole slice-4 addendum exists for. A library switched off has to render
 * off — the failure it replaces is a toggle that showed design §3.2's default and told an
 * owner who had turned rendering off that it was on.
 *
 * `checked === false` alone does not say that: an unknown toggle is unchecked too. So the
 * mixed state is asserted first, while the read is in flight, and its absence is asserted
 * after — otherwise a component that never resolved anything would pass the one assertion
 * this test is named for.
 */
/**
 * The task's own exit criterion: a scan started from the browser, no terminal.
 *
 * Two claims, and the second is the one that would have been missed. The route it POSTs
 * to is `/api/libraries/{id}/scan` on the api service — `deploy/web/Caddyfile` proxies
 * `/api/*` there and to nothing else, so a route mounted under `Role::Worker` is a button
 * that cannot work. And the batch it polls has to read as a *scan*: the progress copy is
 * picked from what was clicked, not from the counters.
 */
test("the scan button starts a scan and watches it as a scan", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    // What the route really answers: one job, the walk. The files it finds join this same
    // batch afterwards, which is why `total` is 1 on the first poll and climbs later.
    scan: ok({ batchId: SCAN_BATCH_ID, queued: 1 }),
    batch: ok(
      batchStatus({ batchId: SCAN_BATCH_ID, total: 1, pending: 0, running: 1 }),
    ),
  });
  renderIndex();
  await openMenu(strings.toolbar.library);

  fireEvent.click(
    await screen.findByRole("button", { name: strings.scan.start }),
  );

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/libraries/${DEFAULT_LIBRARY_ID}/scan`,
      {
        method: "POST",
      },
    ),
  );
  // The walk has not finished, so the batch holds one job and zero known files. The old
  // line read "Scanning — 0 of 1 files.", counting the walk as a file.
  expect(await screen.findByText("Reading the folder…")).toBeTruthy();
  expect(screen.queryByText(/of 1 files/)).toBeNull();
  expect(fetchMock).toHaveBeenCalledWith(
    `/api/libraries/${DEFAULT_LIBRARY_ID}/jobs/${SCAN_BATCH_ID}`,
  );
});

/**
 * `Index` under a library that changes without remounting it — the way the switcher
 * changes it, and the way component state like the batch this page started survives.
 */
function renderSwitchableIndex(first: string) {
  let select: (library: string) => void = () => {};
  function Switchable() {
    const [library, setLibrary] = useState(first);
    select = setLibrary;
    return <Index library={library} onSelectFolder={vi.fn()} />;
  }
  const rootRoute = createRootRoute({ component: Switchable });
  const detailRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/parts/$partId",
    component: () => null,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([detailRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  render(
    <QueryClientProvider client={newClient()}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );
  return (library: string) => act(() => select(library));
}

test("a scan started in one library is not polled under the next one", async () => {
  // A live stack asked `/api/libraries/<new>/jobs/<the old scan>` twice after a library
  // was created and switched to, and got 404 both times: the batch this page started is
  // component state, and it outlived the library it belonged to.
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    libraries: ok(LIBRARIES),
    scan: ok({ batchId: SCAN_BATCH_ID, queued: 1 }),
    batch: ok(
      batchStatus({ batchId: SCAN_BATCH_ID, total: 1, pending: 0, running: 1 }),
    ),
  });
  const switchTo = renderSwitchableIndex(DEFAULT_LIBRARY_ID);
  await openMenu(strings.toolbar.library);
  fireEvent.click(
    await screen.findByRole("button", { name: strings.scan.start }),
  );
  // A live region, so a scan that is running is announced and not only drawn. On the line
  // alone — the failure list below it must not be re-read on every poll.
  expect((await screen.findByText(strings.scan.walking)).closest("[role=status]")).not.toBeNull();

  switchTo(SECOND_LIBRARY_ROW.id);

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/libraries/${SECOND_LIBRARY_ROW.id}/parts?limit=50`,
    ),
  );
  expect(fetchMock).not.toHaveBeenCalledWith(
    `/api/libraries/${SECOND_LIBRARY_ROW.id}/jobs/${SCAN_BATCH_ID}`,
  );
  expect(screen.queryByText(strings.scan.walking)).toBeNull();
});

test("a second upload while one is running is refused with a sentence, not started", async () => {
  vi.mocked(uploadFiles).mockReset();
  vi.mocked(uploadFiles).mockReturnValue(new Promise(() => {}));
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])) });
  renderIndex();
  await waitFor(() => expect(document.querySelector("input[webkitdirectory]")).not.toBeNull());
  const pick = (name: string) =>
    fireEvent.change(document.querySelector("input[webkitdirectory]") as HTMLInputElement, {
      target: { files: [new File(["solid vee\nendsolid vee\n"], name)] },
    });

  pick("vee-block-40x30-vb-4012.stl");
  await waitFor(() => expect(uploadFiles).toHaveBeenCalledTimes(1));
  pick("parallel-bar-150x25x8-lp-6620-00.stl");

  expect(await screen.findByText(strings.upload.busy)).toBeDefined();
  expect(uploadFiles).toHaveBeenCalledTimes(1);
  vi.mocked(uploadFiles).mockReset();
});

/** C1: who made these, typed in the Upload menu, goes with the next upload only, trimmed, and the field clears. */
test("the Upload menu's creator goes with the next upload and no later one", async () => {
  vi.mocked(uploadFiles).mockReset();
  vi.mocked(uploadFiles).mockResolvedValue({ accepted: { batchId: UPLOAD_BATCH_ID, queued: 0 }, alreadyHere: 1 });
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])) });
  renderIndex();
  await waitFor(() => expect(document.querySelector("input[webkitdirectory]")).not.toBeNull());
  const pick = (name: string) =>
    fireEvent.change(document.querySelector("input[webkitdirectory]") as HTMLInputElement, {
      target: { files: [new File(["solid lancer\nendsolid lancer\n"], name)] },
    });
  const field = screen.getByLabelText(strings.creator.whoMadeThese, { exact: false }) as HTMLInputElement;
  fireEvent.change(field, { target: { value: " Loot Studios " } });

  pick("knight-lancer-32mm.stl");
  await waitFor(() => expect(uploadFiles).toHaveBeenCalledTimes(1));
  expect(vi.mocked(uploadFiles).mock.calls[0]?.[3]).toBe("Loot Studios");
  expect(field.value).toBe("");
  await screen.findByText(strings.upload.nothingToDo);

  pick("knight-base-32mm.stl");
  await waitFor(() => expect(uploadFiles).toHaveBeenCalledTimes(2));
  expect(vi.mocked(uploadFiles).mock.calls[1]?.[3]).toBeUndefined();
  vi.mocked(uploadFiles).mockReset();
});

test("an upload's batch reads as an upload, not as a scan", async () => {
  // An upload's batch has no walk job, so the scan copy said "Reading the folder…" for as
  // long as the files were adding, then "Scan complete" over files nobody scanned.
  vi.mocked(uploadFiles).mockResolvedValue({
    accepted: { batchId: UPLOAD_BATCH_ID, queued: 3 },
    alreadyHere: 0,
  });
  let calls = 0;
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: async () => {
      calls += 1;
      return {
        ok: true,
        json: async () =>
          calls === 1
            ? batchStatus({ batchId: UPLOAD_BATCH_ID, total: 3, pending: 2, running: 1 })
            : batchStatus({
                batchId: UPLOAD_BATCH_ID,
                total: 3,
                pending: 0,
                ingested: 3,
                finishedAt: "2026-09-13T09:30:00.000Z",
              }),
      };
    },
  });
  renderIndex();
  await waitFor(() =>
    expect(document.querySelector("input[webkitdirectory]")).not.toBeNull(),
  );

  fireEvent.change(document.querySelector("input[webkitdirectory]") as HTMLInputElement, {
    target: {
      files: [
        new File(["solid parallel-bar\nendsolid parallel-bar\n"], "parallel-bar-150x25x8-lp-6620-00.stl"),
      ],
    },
  });

  expect(await screen.findByText(strings.upload.batchRunning(0, 3))).toBeTruthy();
  expect(screen.queryByText(strings.scan.walking)).toBeNull();
  expect(
    await screen.findByText(strings.upload.batchFinished(3, 0), undefined, {
      timeout: 4000,
    }),
  ).toBeTruthy();
  expect(screen.queryByText(/Scan complete/)).toBeNull();
});

// The batch a scan grows under the poll. `batch_status` computes `total` by counting rows
// with that `batch_id` and stores no total, so the walk enqueueing its files into its own
// batch is what the progress line reads — and the alternative, a fresh batch for the
// files, would leave this line saying `1 of 1` while 150 files were still queued.
test("the progress line follows a batch whose total grows after the first poll", async () => {
  let polls = 0;
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: async () => {
      polls += 1;
      return {
        ok: true,
        json: async () =>
          polls === 1
            ? // The walk itself, still running.
              batchStatus({ total: 1, scanned: 0, pending: 0, running: 1 })
            : // It found three files and put them in this batch; it is done itself.
              batchStatus({ total: 4, scanned: 1, pending: 3, running: 0 }),
      };
    },
  });
  renderIndex({ batch: BATCH_ID });

  expect(await screen.findByText("Reading the folder…")).toBeTruthy();
  // Three files found, none settled — not "1 of 4", which counted the finished walk as a
  // settled file and the walk job as a fourth file.
  expect(
    await screen.findByText("Scanning — 0 of 3 files.", undefined, {
      timeout: 4000,
    }),
  ).toBeTruthy();
});

const RECOVERED_BRACKET: PartCard = {
  ...SHAFT_COUPLER,
  id: "01931b6e-0000-7000-8000-0000000a0006",
  revision: "01931b6e-0000-7000-8000-0000000b0006",
  name: "Angle bracket, 40 x 40 x 3 mm",
  partNumber: "LP-1042-03",
  sourceHash: null,
  sourceBytes: null,
  storedBytes: null,
  compressed: null,
};

/**
 * A library's totals as the API sends them. The numbers are slice 4's own measured ones —
 * 5,718,866 bytes of inline previews over 151 parts — so the ratio on screen is a figure
 * that was actually observed rather than one invented to round nicely.
 */
const LIBRARY_STORAGE: LibraryStorage = {
  sourceBytes: 12_480_000,
  derivativeBytes: 5_718_866,
  derivativeRatio: 5_718_866 / 12_480_000,
};

// The download is a plain anchor on purpose: the browser reads `Content-Disposition`,
// which is where the RFC 5987 filename lives, and a fetch into a blob URL would rename
// every file. Two cards, and both are asserted, so a link wired to `parts[0].revision` —
// every user downloading the same part — fails on the second.
test("each card links to its own revision and asks for the original bytes", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, HEX_NUT])),
    partDetail: detailByPart(MOTOR_MOUNT, HEX_NUT),
  });
  renderIndex();

  const mount = await openPanel(MOTOR_MOUNT.name);
  const mountLinkHref = within(mount)
    .getByRole("link", { name: strings.download.original })
    .getAttribute("href");
  await closePanel();
  const nut = await openPanel(HEX_NUT.name);

  // `getByRole` throws when there is no link, so this cannot pass over a card that
  // renders no download control at all — which is the shape slice 4's SET-B ruling
  // caught, an assertion equally true of an element that is not there.
  const mountLink = within(nut).getByRole("link", {
    name: strings.download.original,
  });
  const nutLink = mountLink;

  // The revision, never the part: a download URL names a revision, and every fixture
  // here carries a revision id that differs from its part id so that a link built from
  // the wrong one cannot pass.
  expect(mountLinkHref).toBe(
    `/api/revisions/${MOTOR_MOUNT.revision}/download?variant=original`,
  );
  expect(nutLink.getAttribute("href")).toBe(
    `/api/revisions/${HEX_NUT.revision}/download?variant=original`,
  );
  // Called out on its own as well: the route 400s without `variant`, and a URL that
  // dropped it would still carry the revision id and still look entirely plausible.
  expect(mountLinkHref).toContain("variant=original");
  // An anchor the browser treats as a download, not a navigation.
  expect(mountLink.getAttribute("download")).not.toBeNull();
  // And nothing fetched it. A `fetch` here would discard `Content-Disposition` and hand
  // the user a file named after the revision id.
  expect(
    fetchMock.mock.calls.some(([url]) => String(url).includes("/download")),
  ).toBe(false);

  // The panel prints the whole digest rather than the tile's twelve characters — it is
  // what a person checks a downloaded file against (DATA.md §5.1), so it is selectable and
  // complete rather than elided.
  expect(within(nut).getByText(HEX_NUT.sourceHash!)).toBeDefined();
});

// Literals, not the constants: this copy exists to state two specific facts — what the
// file occupies, and whether zstd bought anything — and reading it back from strings.ts
// would pass just as happily against wording that states neither. The pair of fixtures is
// the point: the compressed one and the `AsIs` one take different branches.
test("the card says what the file costs on disk and whether it was compressed", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, SHAFT_COUPLER])),
    partDetail: detailByPart(MOTOR_MOUNT, SHAFT_COUPLER),
  });
  renderIndex();

  const mount = await openPanel(MOTOR_MOUNT.name);
  expect(
    within(mount).getByText("197 kB on disk, compressed from 624.4 kB"),
  ).toBeDefined();
  await closePanel();

  const coupler = await openPanel(SHAFT_COUPLER.name);
  expect(
    within(coupler).getByText("148.9 kB on disk, stored uncompressed"),
  ).toBeDefined();
});

// Four nulls. The card must still render, and the download must not look available.
test("a revision with no source file keeps its card and offers no download", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([RECOVERED_BRACKET, HEX_NUT])),
    partDetail: detailByPart(RECOVERED_BRACKET, HEX_NUT),
  });
  renderIndex();

  // In this order, and all three. "There is no link on this card" is also true of a card
  // that never rendered, so the card and its message are asserted first — otherwise this
  // test passes over a grid that dropped the part entirely, which is the failure it
  // exists to forbid.
  const card = await openPanel(RECOVERED_BRACKET.name);
  expect(within(card).getByText(strings.download.noSource)).toBeDefined();
  // The DOWNLOAD link, by its accessible name, not "any link on this card": the card's
  // name became a link to the part's detail page, so a bare `queryByRole('link')` now
  // finds that one and would fail here for a reason that has nothing to do with sources.
  expect(
    within(card).queryByRole("link", {
      name: strings.download.original,
    }),
  ).toBeNull();
  // No size line invented out of nulls either.
  expect(within(card).queryByText(/on disk/)).toBeNull();

  // And the neighbouring part still has its link, so the absence above is this card's
  // and not the page failing to render links at all.
  await closePanel();
  const nut = await openPanel(HEX_NUT.name);
  expect(
    within(nut).getByRole("link", {
      name: strings.download.original,
    }),
  ).toBeDefined();
});

// Spec §4: source total, derivative total, and the ratio between them — the figure that
// made slice 4's 92.5% drop legible, for a user's own library. Literal again, because the
// direction of the ratio is the whole meaning and a line reading "273% of source" would
// satisfy any assertion built out of the same constant.
test("the library totals report both storage classes and the ratio between them", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    storage: ok(LIBRARY_STORAGE),
  });
  renderIndex();

  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  expect(
    await screen.findByText(
      "Models 12.5 MB, in your folders · files made for other tools 5.7 MB, 45.8% of the models.",
    ),
  ).toBeDefined();
  expect(fetchMock).toHaveBeenCalledWith(
    `/api/libraries/${DEFAULT_LIBRARY_ID}/storage`,
  );
});

// The combination with no honest sentence: the row says compressed, and the size it was
// compressed from did not arrive. `storedCompressed` cannot be built without the second
// figure, and `storedRaw` would print "stored uncompressed" over a row that says the
// opposite — a false claim, not a cautious one, against CLAUDE.md's measurement rule.
// The card states the size and says nothing about compression.
test("a compressed part whose ingested size is missing claims no compression state", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(
      page([{ ...MOTOR_MOUNT, sourceBytes: null } as unknown as PartCard]),
    ),
    partDetail: detailByPart({
      ...MOTOR_MOUNT,
      sourceBytes: null,
    } as unknown as typeof MOTOR_MOUNT),
    storage: ok(LIBRARY_STORAGE),
  });
  renderIndex();

  const card = await openPanel(MOTOR_MOUNT.name);
  // The size is still stated — a card that dropped the line entirely would satisfy the
  // absence assertion below while telling the user less than it knows.
  expect(within(card).getByText("197 kB on disk")).toBeDefined();
  expect(within(card).queryByText(/stored uncompressed/)).toBeNull();
  expect(within(card).queryByText(/compressed from/)).toBeNull();
});

// A library whose parts all lack a source row divides by nothing, so the server sends
// `derivativeRatio: null` and the sentence has to stop after the two totals. The
// percentage clause is not merely redundant there — collapsing the branch renders
// `NaN% of source`, which is a figure rather than an omission and reads as a real one.
test("a library with no source bytes reports its totals without a ratio", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    storage: ok({
      sourceBytes: 0,
      derivativeBytes: 40_960,
      derivativeRatio: null,
    }),
  });
  renderIndex();

  expect(
    await screen.findByText("Models 0 B, in your folders · files made for other tools 41 kB."),
  ).toBeDefined();
  expect(screen.queryByText(/NaN/)).toBeNull();
  expect(screen.queryByText(/% of source/)).toBeNull();
});

// The panel reads one field the response is not validated against, so the same drift
// `SourceFile` narrows for reaches it too: `=== null` waves `undefined` through into
// `(undefined * 100)`. Asserting the absence of `NaN` alone would pass against a panel
// that rendered nothing at all, so the totals themselves are asserted first.
test("a ratio the server stopped sending renders as no ratio, not as NaN", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    storage: ok({ sourceBytes: 12_480_000, derivativeBytes: 5_718_866 }),
  });
  renderIndex();

  expect(
    await screen.findByText("Models 12.5 MB, in your folders · files made for other tools 5.7 MB."),
  ).toBeDefined();
  expect(screen.queryByText(/NaN/)).toBeNull();
});

// A total that cannot be read is not a total of zero, and silence is what a reader would
// take it for. The grid still renders, because one failed panel must not take the page
// with it — which is why the card is asserted before the message.
test("a storage read that fails says so instead of going quiet", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    storage: () => Promise.reject(new Error("api unreachable")),
  });
  renderIndex();

  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  expect(
    await screen.findByText(
      "Could not read what this library occupies. Check that the api service is running, then reload.",
    ),
  ).toBeDefined();
});

// The totals move when the library does. A scan that adds parts and leaves the panel
// showing the pre-scan figures is worse than a panel that never rendered: the number is
// there, it is wrong, and nothing about it looks stale.
test("finishing a scan re-reads what the library occupies", async () => {
  let storageReads = 0;
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    storage: () => {
      storageReads += 1;
      return ok(LIBRARY_STORAGE)();
    },
    scan: ok({ batchId: SCAN_BATCH_ID, queued: 1 }),
    batch: ok(
      batchStatus({
        batchId: SCAN_BATCH_ID,
        total: 1,
        pending: 0,
        ingested: 1,
      }),
    ),
  });
  renderIndex();
  await openMenu(strings.toolbar.library);

  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  const before = storageReads;
  fireEvent.click(
    await screen.findByRole("button", { name: strings.scan.start }),
  );

  await waitFor(() => expect(storageReads).toBeGreaterThan(before));
});

test("a deep-scrolled grid does not refetch every page on every settle tick", async () => {
  // Measured in Chrome against a 1,000-part library before this guard existed: eleven
  // pages loaded meant eleven requests per tick, roughly 4.7 MB a second during a scan.
  // And it bought nothing — each page keeps its own cursor, and parts arrive newest-first
  // ahead of every cursor already held, so only the first page can gain anything.
  const cursor = "01931b6e-0000-7000-8000-0000000a0002";
  let partsRequests = 0;
  // The count climbs on every poll, which is what a running scan looks like and what
  // makes the settle-effect fire again and again. A fixed count would make this test
  // pass with the guard removed, because the effect would never re-run.
  let ingested = 100;
  const running = () => ({
    batchId: "01931b6e-0000-7000-8000-0000000b0001",
    libraryId: DEFAULT_LIBRARY_ID,
    total: 400,
    pending: 400 - (ingested += 10),
    running: 1,
    ingested,
    skipped: 0,
    rendered: 0,
    scanned: 0,
    failedTotal: 0,
    failed: [],
    startedAt: "2026-09-06T10:00:00Z",
    finishedAt: null,
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.includes("/jobs/"))
        return { ok: true, json: async () => running() };
      if (url.includes("/parts")) {
        partsRequests++;
        return url.includes("after=")
          ? { ok: true, json: async () => page([HEX_NUT]) }
          : {
              ok: true,
              json: async () => ({ parts: [MOTOR_MOUNT], next: cursor }),
            };
      }
      if (url.includes("/healthz"))
        return { ok: true, json: async () => HEALTHY };
      return { ok: false, status: 404, json: async () => ({}) };
    }),
  );

  renderIndex({ batch: "01931b6e-0000-7000-8000-0000000b0001" });
  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  scrollToEnd();
  await screen.findByRole("article", { name: HEX_NUT.name });

  // Two pages are loaded and the batch is still running. Every further poll settles more
  // jobs, and none of them may pull page two again.
  // Let several polls land, each settling more jobs than the last.
  await new Promise((resolve) => setTimeout(resolve, 400));
  const afterPaging = partsRequests;
  await new Promise((resolve) => setTimeout(resolve, 2500));
  expect(
    partsRequests - afterPaging,
    "a running batch must not refetch a grid the user has paged into",
  ).toBe(0);
});

test("a running scan refreshes the counts beside the grid at most every five seconds", async () => {
  // A34: facets and storage each read the whole library, and at 20,000 parts a scan asked
  // for both again on every poll that settled a job.
  let facetRequests = 0;
  let ingested = 100;
  const running = () => ({
    batchId: "01931b6e-0000-7000-8000-0000000b0001",
    libraryId: DEFAULT_LIBRARY_ID,
    total: 400,
    pending: 400 - (ingested += 10),
    running: 1,
    ingested,
    skipped: 0,
    rendered: 0,
    scanned: 0,
    failedTotal: 0,
    failed: [],
    startedAt: "2026-09-06T10:00:00Z",
    finishedAt: null,
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.includes("/jobs/"))
        return { ok: true, json: async () => running() };
      if (url.includes("/facets")) {
        facetRequests++;
        return { ok: true, json: async () => ({ formats: [], materials: [], tags: [], fields: [] }) };
      }
      if (url.includes("/parts"))
        return { ok: true, json: async () => page([MOTOR_MOUNT]) };
      if (url.includes("/healthz"))
        return { ok: true, json: async () => HEALTHY };
      return { ok: false, status: 404, json: async () => ({}) };
    }),
  );

  renderIndex({ batch: "01931b6e-0000-7000-8000-0000000b0001" });
  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  const first = facetRequests;
  await new Promise((resolve) => setTimeout(resolve, 3000));
  expect(
    facetRequests - first,
    "several polls settled jobs, and the counts followed at most once",
  ).toBeLessThanOrEqual(1);
});

test("a finished batch refreshes the grid once, not on every page that lands after it", async () => {
  // A40: `finishedAt` stays set while the page holds the batch, so each next page re-ran the
  // settle effect and refetched every page held.
  const cursor = "01931b6e-0000-7000-8000-0000000a0002";
  let firstPages = 0;
  let laterPages = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.includes("/jobs/"))
        return {
          ok: true,
          json: async () => ({
            batchId: "01931b6e-0000-7000-8000-0000000b0001",
            libraryId: DEFAULT_LIBRARY_ID,
            total: 3,
            pending: 0,
            running: 0,
            ingested: 2,
            skipped: 0,
            rendered: 0,
            scanned: 1,
            failedTotal: 0,
            failed: [],
            startedAt: "2026-09-06T10:00:00Z",
            finishedAt: "2026-09-06T10:00:09Z",
          }),
        };
      if (url.includes("/parts")) {
        if (url.includes("after=")) {
          laterPages++;
          return { ok: true, json: async () => ({ parts: [HEX_NUT], next: cursor }) };
        }
        firstPages++;
        return { ok: true, json: async () => ({ parts: [MOTOR_MOUNT], next: cursor }) };
      }
      if (url.includes("/healthz"))
        return { ok: true, json: async () => HEALTHY };
      return { ok: false, status: 404, json: async () => ({}) };
    }),
  );
  renderIndex({ batch: "01931b6e-0000-7000-8000-0000000b0001" });
  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  await new Promise((resolve) => setTimeout(resolve, 300));
  const settledFirst = firstPages;
  scrollToEnd();
  await waitFor(() => expect(laterPages).toBeGreaterThan(0));
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(firstPages, "the first page is not fetched again because a later one landed").toBe(settledFirst);
});

test("a batch that finishes again after a retry refreshes the grid again", async () => {
  // The once-per-batch guard (A40) kept the id of the first finish, so the same batch finishing
  // again after Retry never refreshed the grid.
  const cursor = "01931b6e-0000-7000-8000-0000000a0002";
  stubFetch({
    healthz: ok(HEALTHY),
    // Held, so the status is only what the test writes into the cache.
    batch: pending,
    parts: async () => ({ ok: true, json: async () => ({ parts: [MOTOR_MOUNT], next: cursor }) }),
  });
  const client = newClient();
  renderIndex({ batch: BATCH_ID, client });
  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  // Two pages held, so only a finish refreshes the grid, never a settle tick.
  scrollToEnd();
  await waitFor(() => expect(client.getQueryData<{ pages: unknown[] }>(["parts", DEFAULT_LIBRARY_ID, null, null, 50, null, null, null, null, null, null, null, null, "newest"])?.pages.length).toBe(2));
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const gridRefreshes = () =>
    invalidate.mock.calls.filter(([filters]) => JSON.stringify(filters?.queryKey) === JSON.stringify(["parts", DEFAULT_LIBRARY_ID])).length;
  // Each status rendered before the next is written: the cache tells its observers on a later tick.
  const write = (status: BatchStatus) =>
    act(async () => {
      client.setQueryData(["batch", DEFAULT_LIBRARY_ID, BATCH_ID], status);
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  const finished = batchStatus({ pending: 0, ingested: 5, failedTotal: 1, finishedAt: "2026-09-03T23:29:40Z" });

  await write(finished);
  await waitFor(() => expect(gridRefreshes()).toBe(1));
  await write(batchStatus({ pending: 0, running: 1, ingested: 5 }));
  await write({ ...finished, ingested: 6, failedTotal: 0 });
  await waitFor(() => expect(gridRefreshes()).toBe(2));
});

test("the progress line moves from the stream, which is what a hidden tab still gets", async () => {
  // The freeze slice 5's handoff recorded: react-query does not poll a hidden document,
  // so a user who dropped a thousand files and switched tabs came back to a line stopped
  // where they left it. The assertion is that a status arriving down the stream — with no
  // poll response behind it — moves the line.
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    // The poll never answers. Anything on screen came from the stream.
    batch: () => new Promise(() => {}),
  });
  renderIndex({ batch: "01931b6e-0000-7000-8000-0000000b0001" });
  await waitFor(() => expect(streams.length).toBe(1));
  expect(streams[0]?.url).toContain(
    "/jobs/01931b6e-0000-7000-8000-0000000b0001/events",
  );

  pushStatus({
    batchId: "01931b6e-0000-7000-8000-0000000b0001",
    libraryId: DEFAULT_LIBRARY_ID,
    total: 400,
    pending: 250,
    running: 1,
    ingested: 149,
    skipped: 0,
    rendered: 0,
    scanned: 1,
    failedTotal: 0,
    failed: [],
    startedAt: "2026-09-06T10:00:00Z",
    finishedAt: null,
  });

  expect(await screen.findByText(strings.scan.running(148, 399))).toBeDefined();
});

test("a finished status closes the stream, so the browser does not re-open it forever", async () => {
  // `EventSource` reconnects on its own, so a server that closes after the last event and
  // a client that does not close in response is a connection re-opened forever against a
  // batch that will never change again. Same hazard `refetchInterval` returning `false`
  // closed for the poll, one layer down.
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([])),
    batch: () => new Promise(() => {}),
  });
  renderIndex({ batch: "01931b6e-0000-7000-8000-0000000b0001" });
  await waitFor(() => expect(streams.length).toBe(1));

  pushStatus({
    batchId: "01931b6e-0000-7000-8000-0000000b0001",
    libraryId: DEFAULT_LIBRARY_ID,
    total: 3,
    pending: 0,
    running: 0,
    ingested: 3,
    skipped: 0,
    rendered: 0,
    scanned: 0,
    failedTotal: 0,
    failed: [],
    startedAt: "2026-09-06T10:00:00Z",
    finishedAt: "2026-09-06T10:00:09Z",
  });

  await waitFor(() => expect(streams[0]?.closed).toBe(true));
});

/**
 * The category tree beside the grid, and the one half of it that needs a real router: the
 * selection is a search param, so proving it lands in the URL means rendering the route
 * rather than the component. `FolderTree.test.tsx` covers everything that does not need
 * one.
 *
 * `createMemoryHistory` rather than a stub: `routeTree.gen.ts` imports its routes plainly
 * and `vitest.config.ts` does not load the router plugin, so the generated tree renders
 * here as it ships.
 */
function renderApp(client: QueryClient = newClient()) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

const TERRAIN: FolderNode = {
  id: "01a06b30-4c11-7a92-8f03-6d1e5c9a0001",
  parentId: null,
  name: "Terrain",
  slug: "Terain",
  partCount: 34,
};
const ROCKS: FolderNode = {
  id: "01a06b30-4c11-7a92-8f03-6d1e5c9a0002",
  parentId: TERRAIN.id,
  name: "Rocks",
  slug: "Rocks",
  partCount: 12,
};

/**
 * A card as it arrives once a model has its own directory. The intersection narrows
 * `PartCard.directory` from `string | null` to the one case each fixture is for, so the
 * assertions below can name `CLIFF_FACE.directory` directly instead of re-narrowing a
 * value the fixture already fixed.
 *
 * The path is the server's, verbatim, and store-relative — it names a place inside the
 * storage volume, not a path on the reader's machine, because the api serving it is in a
 * container and does not know what that volume is mounted as outside one. It is never
 * rebuilt here from category names either: the server disambiguates colliding directory
 * names and a client cannot know when it did.
 */
const CLIFF_FACE: PartCard & { directory: string } = {
  id: "01931b6e-0000-7000-8000-0000000a0007",
  library: DEFAULT_LIBRARY_ID,
  revision: "01931b6e-0000-7000-8000-0000000b0007",
  name: "Basalt cliff face, 180 mm span",
  sourcePath: "Terrain/Rocks/basalt-cliff-face.stl",
  partNumber: "LP-7710-C",
  sourceFormat: "stl",
  image: null,
  imageCount: 0,
  triangleCount: 148_302,
  approximate: true,
  sourceHash:
    "5b8c1f2e9a47d0c3b6154e88f0a2d97361cc4e5b0f18a7d2946b3e5107cd82af",
  sourceBytes: 7_412_880,
  storedBytes: 2_104_331,
  compressed: true,
  createdAt: "2026-08-30T11:04:19Z",
  updatedAt: "2026-08-30T11:04:19Z",
  directory: "libraries/default/Terrain/Rocks/basalt_cliff_face",
  storagePath: "libraries/default/Terrain/Rocks/basalt_cliff_face/basalt_cliff_face.stl",
  fileRoot: 'store',
};

/** Ingested before the folder layout existed, so it is still in the shared store. */
const OLD_BRACKET: PartCard & { directory: null } = {
  id: "01931b6e-0000-7000-8000-0000000a0008",
  library: DEFAULT_LIBRARY_ID,
  revision: "01931b6e-0000-7000-8000-0000000b0008",
  name: "Corner bracket, 40 x 40 mm, 4 mm wall",
  sourcePath: "brackets/corner-bracket-40x40.stl",
  partNumber: "LP-2280-A",
  sourceFormat: "stl",
  image: null,
  imageCount: 0,
  triangleCount: 3204,
  approximate: true,
  sourceHash:
    "e41d2b7c05986aa3f0d4b8172c9e5a63d081fb42c7e9503a186dd47b2c9f0e35",
  sourceBytes: 212_004,
  storedBytes: 64_118,
  compressed: true,
  createdAt: "2026-05-02T08:41:07Z",
  updatedAt: "2026-05-02T08:41:07Z",
  directory: null,
  storagePath: null,
  fileRoot: 'store',
};

test("selecting a category puts it in the URL and asks the grid for that category", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    folders: ok([TERRAIN, ROCKS]),
    storage: ok(LIBRARY_STORAGE),
  });
  const router = renderApp();

  // Rocks sits under Terrain, and a branch's rows are drawn once it is opened.
  fireEvent.click(
    await screen.findByRole("button", {
      name: strings.folders.showSubcategories("Terrain"),
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Rocks" }));

  // In the URL, not in component state: the filter survives a reload and is a link
  // someone can send.
  await waitFor(() =>
    expect(router.state.location.searchStr).toContain(`folderId=${ROCKS.id}`),
  );
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/libraries/${DEFAULT_LIBRARY_ID}/parts?folderId=${ROCKS.id}&limit=50`,
    ),
  );

  fireEvent.click(screen.getByRole("button", { name: strings.folders.root }));
  // Cleared means absent, never `?folderId=`: an absent parameter is what the route reads
  // as the whole library.
  await waitFor(() =>
    expect(router.state.location.searchStr).not.toContain("folderId"),
  );
});

test("a category in the URL filters the first request the grid makes", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    folders: ok([TERRAIN, ROCKS]),
    storage: ok(LIBRARY_STORAGE),
  });
  renderIndex({ folderId: ROCKS.id });

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/libraries/${DEFAULT_LIBRARY_ID}/parts?folderId=${ROCKS.id}&limit=50`,
    ),
  );
  // Unfiltered is a different request, not this one with an empty parameter.
  expect(fetchMock).not.toHaveBeenCalledWith(
    `/api/libraries/${DEFAULT_LIBRARY_ID}/parts?limit=50`,
  );
});

/**
 * The store-relative case: the deployment has not said where the store is, so the path
 * shown is the one within it, and the copy says how to get the rest.
 *
 * The **file**, not its directory. "Where is this model" is answered by the path to the
 * model — and the filename is the half a client cannot reconstruct, because the server
 * disambiguates a colliding model name and only it knows when it did.
 */
test("show in folder reveals the model's own path as copyable text and opens nothing", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([CLIFF_FACE])),
    partDetail: ok(detailFor(CLIFF_FACE)),
    folders: ok([TERRAIN]),
    instanceStorage: ok(instanceStorage(null)),
  });
  renderIndex();

  const card = await openPanel(CLIFF_FACE.name);
  fireEvent.click(
    within(card).getByRole("button", {
      name: strings.folders.showInFolderFor(CLIFF_FACE.name),
    }),
  );

  expect(within(card).getByText(cliffPath())).toBeDefined();
  expect(within(card).getByText(strings.folders.directoryHint)).toBeDefined();
  // The one sentence that says what to change to get a full path. Shown only here.
  expect(within(card).getByText(strings.folders.directoryPartial(strings.folders.rootFolder.store, "LAPIDARY_STORAGE_ROOT"))).toBeDefined();
  // No browser opens a host file manager, and `file://` navigation from a page is blocked
  // everywhere — so nothing here pretends to. The path is text, and there is no link.
  expect(document.querySelector('a[href^="file:"]')).toBeNull();

  // jsdom has no clipboard, which is the same shape as an insecure context: the copy
  // control must not throw there, and the path stays on screen either way.
  fireEvent.click(
    within(card).getByRole("button", { name: strings.folders.copyPath }),
  );
  expect(within(card).getByText(cliffPath())).toBeDefined();
});

/**
 * And the case the whole feature is for: the deployment named an absolute host root, so
 * what is on screen is a path that will actually open.
 *
 * The prefix is joined once, here, from a value the server sent — never assembled from
 * category names, which is the mistake `ShowInFolder`'s own doc has always refused.
 */
test("a deployment that says where the store is gets the full path on the card", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([CLIFF_FACE])),
    partDetail: ok(detailFor(CLIFF_FACE)),
    folders: ok([TERRAIN]),
    instanceStorage: ok(instanceStorage("/srv/lapidary-storage")),
  });
  renderIndex();

  const card = await openPanel(CLIFF_FACE.name);
  fireEvent.click(
    within(card).getByRole("button", {
      name: strings.folders.showInFolderFor(CLIFF_FACE.name),
    }),
  );

  expect(
    await within(card).findByText(`/srv/lapidary-storage/${cliffPath()}`),
  ).toBeDefined();
  expect(within(card).getByText(strings.folders.directoryHintAbsolute)).toBeDefined();
  // The "set the variable" sentence is about a state this deployment is not in.
  expect(within(card).queryByText(strings.folders.directoryPartial(strings.folders.rootFolder.store, "LAPIDARY_STORAGE_ROOT"))).toBeNull();
});

/** A trailing slash on the root must not produce a doubled separator in the path. */
test("a host root with a trailing slash still joins to one separator", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([CLIFF_FACE])),
    partDetail: ok(detailFor(CLIFF_FACE)),
    folders: ok([TERRAIN]),
    instanceStorage: ok(instanceStorage("/srv/lapidary-storage/")),
  });
  renderIndex();

  const card = await openPanel(CLIFF_FACE.name);
  fireEvent.click(
    within(card).getByRole("button", {
      name: strings.folders.showInFolderFor(CLIFF_FACE.name),
    }),
  );
  expect(
    await within(card).findByText(`/srv/lapidary-storage/${cliffPath()}`),
  ).toBeDefined();
});

test("a model whose file is in the store under its hash says so rather than showing an invented path", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([OLD_BRACKET])),
    partDetail: ok(detailFor(OLD_BRACKET)),
    folders: ok([TERRAIN]),
  });
  renderIndex();

  // A move is a database change since M4, so even a part with no folder to show moves.
  const tile = await screen.findByRole("article", { name: OLD_BRACKET.name });
  expect(tile.getAttribute("draggable")).toBe("true");

  const card = await openPanel(OLD_BRACKET.name);
  fireEvent.click(
    within(card).getByRole("button", {
      name: strings.folders.showInFolderFor(OLD_BRACKET.name),
    }),
  );

  expect(
    within(card).getByText(strings.folders.directoryPending),
  ).toBeDefined();
  expect(
    within(card).getByRole("button", {
      name: strings.folders.moveToFor(OLD_BRACKET.name),
    }),
  ).toBeDefined();
});

/** A file in the owner's folders is shown under where those folders are on the host (M4). */
test("a file in your folders is shown under your folders' host path", async () => {
  const inFolders = { ...CLIFF_FACE, fileRoot: "library" as const, storagePath: "Terrain/Rocks/basalt-cliff-face.stl" };
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([inFolders])),
    partDetail: ok(detailFor(inFolders)),
    folders: ok([TERRAIN]),
    instanceStorage: ok({ ...instanceStorage("/srv/lapidary-storage"), hostIngestRoot: "/srv/parts" }),
  });
  renderIndex();

  const card = await openPanel(inFolders.name);
  fireEvent.click(
    within(card).getByRole("button", {
      name: strings.folders.showInFolderFor(inFolders.name),
    }),
  );
  expect(
    await within(card).findByText("/srv/parts/Terrain/Rocks/basalt-cliff-face.stl"),
  ).toBeDefined();
});

test("a card offers the move chooser, and is draggable for the tree to catch", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([CLIFF_FACE])),
    partDetail: ok(detailFor(CLIFF_FACE)),
    folders: ok([TERRAIN, ROCKS]),
  });
  renderIndex();

  // Dragging is the tile's; the chooser is the panel's. Two handles, because they are two
  // different objects since the tools moved off the card.
  const tile = await screen.findByRole("article", { name: CLIFF_FACE.name });
  expect(tile.getAttribute("draggable")).toBe("true");

  const panel = await openPanel(CLIFF_FACE.name);
  fireEvent.click(
    within(panel).getByRole("button", {
      name: strings.folders.moveToFor(CLIFF_FACE.name),
    }),
  );
  // Two dialogs are stacked here — the panel, and the move chooser it opened. The chooser
  // is the last one mounted.
  const dialogs = await screen.findAllByRole("dialog");
  const dialog = dialogs[dialogs.length - 1] as HTMLElement;
  expect(
    within(dialog).getByText(strings.folders.moveTitle(CLIFF_FACE.name)),
  ).toBeDefined();
  expect(
    within(dialog).getByRole("button", {
      name: strings.folders.moveInto(ROCKS.name),
    }),
  ).toBeDefined();
});

/**
 * Right-click belongs to the browser again.
 *
 * The card used to `preventDefault` it and open the move chooser, which took "open in a new
 * tab" away from a person whose whole workflow is opening parts in Orca and Blender. The
 * control it shadowed now lives in the panel, and a hidden gesture whose visible twin has
 * moved is worse than no gesture.
 */
test("right-clicking a card leaves the browser's own menu alone", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT])) });
  renderIndex();

  const card = await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
  card.dispatchEvent(event);

  expect(event.defaultPrevented).toBe(false);
  expect(screen.queryByRole("dialog")).toBeNull();
});

/**
 * An empty **category** is not an empty library, and the grid used to say it was.
 *
 * Reachable before this only through a scan that found an empty directory; reachable in two
 * clicks once categories became something a person could create. The consequence is not
 * cosmetic: somebody makes `Rocks`, looks at it, and is told the library holding their 156
 * models is empty and that they should drop a folder to add some. The models are fine and
 * the sentence says they are gone.
 */
test("an empty category says the category is empty, not the library", async () => {
  stubFetch({ parts: ok(page([])), folders: ok([TERRAIN, ROCKS]) });
  renderIndex({ folderId: ROCKS.id });

  expect(await screen.findByText(strings.emptyLibrary.categoryTitle)).toBeDefined();
  expect(screen.getByText(strings.emptyLibrary.categoryBody("Rocks"))).toBeDefined();
  // The claim that would be false. Asserted as absent rather than trusting the branch: this
  // is the string the bug rendered, and its absence is the whole fix.
  expect(screen.queryByText(strings.emptyLibrary.body)).toBeNull();
});

/**
 * The tree is a second query, so a page can know the category is empty before it knows what
 * the category is called. It must not fall back to "this library is empty" in that window —
 * which is what a component inferring "no category" from a missing name would do.
 */
test("an empty category with its name not loaded still does not claim the library is empty", async () => {
  stubFetch({ parts: ok(page([])) });
  renderIndex({ folderId: ROCKS.id });

  expect(await screen.findByText(strings.emptyLibrary.categoryTitle)).toBeDefined();
  expect(screen.getByText(strings.emptyLibrary.categoryBody(null))).toBeDefined();
});

/** `GET /api/storage`'s body, with only the field these tests care about varied. */
function instanceStorage(hostStorageRoot: string | null) {
  return {
    sourceBytes: 150406654,
    derivativeBytes: 7555924,
    quarantinedBytes: 0,
    onDiskBytes: null,
    hostStorageRoot,
    hostIngestRoot: null,
    hostInboxRoot: null,
  };
}

/**
 * `CLIFF_FACE.storagePath` narrowed once. The field is nullable on the wire — a part that
 * predates the folder layout has neither a path nor a directory — and this fixture is not
 * one, so the assertion says so here instead of at four call sites.
 */
function cliffPath(): string {
  const path = CLIFF_FACE.storagePath;
  if (path === null) throw new Error("the CLIFF_FACE fixture has a storage path");
  return path;
}

/**
 * The whole store, under the one library's line — including the two figures no per-library
 * panel can carry.
 *
 * `quarantinedBytes` is the one that matters: those bytes belong to no library and appear in
 * no other number this application renders. They are on the disk for thirty days regardless,
 * and a storage panel that could not mention them was under-reporting by every thumbnail and
 * rung Lapidary deleted on its own behalf since R4's `0055`.
 */
test("the instance panel reports quarantined bytes, which no library total can", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    storage: ok({
      sourceBytes: 9684,
      derivativeBytes: 4096,
      derivativeRatio: 0.42,
    }),
    instanceStorage: ok({
      sourceBytes: 9684,
      derivativeBytes: 4096,
      quarantinedBytes: 12976,
      onDiskBytes: null,
      hostStorageRoot: null,
    }),
  });
  renderIndex();

  expect(
    await screen.findByText(strings.storage.everything(9684, 4096, 12976)),
  ).toBeDefined();
  // And the library's own line still says nothing about them, which is why the other exists.
  expect(screen.getByText(strings.storage.totals(9684, 4096, 0.42))).toBeDefined();
});

/**
 * The walk is opt-in, and its answer names the gap rather than leaving it to be found.
 *
 * `metadata.json` sits beside every model and is deliberately counted by nothing, so the
 * disk figure is legitimately larger than the tracked one. A panel showing both without
 * saying why would just relocate the confusion it exists to prevent.
 */
test("measuring the disk asks the server to walk it and explains the difference", async () => {
  const tracked = {
    sourceBytes: 9684,
    derivativeBytes: 4096,
    quarantinedBytes: 0,
    hostStorageRoot: null,
  };
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    // First call has no walk; the second, after the button, carries one.
    // One response per call, in order: the first load asks for no walk, and the click
    // re-queries with one. A single stub could not tell the two apart.
    instanceStorage: (() => {
      const bodies = [
        { ...tracked, onDiskBytes: null },
        { ...tracked, onDiskBytes: 9684 + 4096 + 918 },
      ];
      let call = 0;
      return async (): Promise<StubResponse> => ({
        ok: true,
        json: async () => bodies[Math.min(call++, bodies.length - 1)],
      });
    })(),
  });
  renderIndex();

  fireEvent.click(
    await screen.findByRole("button", { name: strings.storage.measureOnDisk }),
  );

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith("/api/storage?onDisk=true"),
  );
  expect(
    await screen.findByText(strings.storage.onDisk(9684 + 4096 + 918, 9684 + 4096)),
  ).toBeDefined();
});

/** What `GET /api/parts/{id}` answers for the card these tests click. */
/**
 * A `PartDetail` built from a card, so any test can open a card's panel.
 *
 * The panel is where the per-part tools live since 2026-09-08 — render, move, the download
 * and the storage path all moved off the tile, because a control that covers the render is
 * a control fighting the one job this product has. A test that wants one of them opens the
 * panel first, which is also what a user now does.
 */
function detailFor(card: typeof MOTOR_MOUNT) {
  return {
    id: card.id,
    library: card.library,
    revision: card.revision,
    revLabel: "1",
    name: card.name,
    partNumber: card.partNumber,
    tags: [],
    sourcePath: card.sourcePath,
    triangleCount: card.triangleCount,
    isWatertight: true,
    bboxMm: { value: [61, 42, 18.5], approximate: true },
    volumeMm3: { value: 21478.5, approximate: true },
    surfaceAreaMm2: { value: 9804.25, approximate: true },
    sourceHash: card.sourceHash,
    sourceFormat: "stl",
    sourceBytes: card.sourceBytes,
    storedBytes: card.storedBytes,
    compressed: card.compressed,
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
  };
}

/** A url-aware `partDetail` responder, so two parts on screen each answer for themselves. */
function detailByPart(first: typeof MOTOR_MOUNT, ...rest: (typeof MOTOR_MOUNT)[]) {
  const cards = [first, ...rest];
  return async (url?: string): Promise<StubResponse> => {
    // Falls back to the first rather than throwing: a test that opens one panel should not
    // have to care that the url carries an id at all.
    const card = cards.find((c) => (url ?? "").includes(c.id)) ?? first;
    return { ok: true, status: 200, json: async () => detailFor(card) };
  };
}

/** Click a card, wait for its panel, and hand back the dialog to assert inside. */
async function openPanel(name: string) {
  fireEvent.click(await screen.findByRole("article", { name }));
  const dialog = await screen.findByRole("dialog");
  // The panel fetches its own detail; the tools only exist once it lands.
  await within(dialog).findByText(strings.detail.geometry);
  return dialog;
}

/** Open a panel, assert inside it, and close it again — for a test that opens two. */
async function closePanel() {
  const open = screen.queryByRole("dialog");
  if (open === null) return;
  fireEvent.click(within(open).getByRole("button", { name: strings.dialog.close }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

const MOTOR_MOUNT_DETAIL = {
  id: MOTOR_MOUNT.id,
  library: MOTOR_MOUNT.library,
  revision: MOTOR_MOUNT.revision,
  revLabel: "1",
  name: MOTOR_MOUNT.name,
  partNumber: MOTOR_MOUNT.partNumber,
  tags: [],
  sourcePath: MOTOR_MOUNT.sourcePath,
  triangleCount: MOTOR_MOUNT.triangleCount,
  isWatertight: true,
  // Mesh-derived, so `Figure` must label it — which is what proves the dialog renders the
  // detail page's own component rather than a second `<dl>` of its own.
  bboxMm: { value: [61, 42, 18.5], approximate: true },
  volumeMm3: { value: 21478.5, approximate: true },
  surfaceAreaMm2: { value: 9804.25, approximate: true },
  sourceHash: MOTOR_MOUNT.sourceHash,
  sourceFormat: "stl",
  sourceBytes: MOTOR_MOUNT.sourceBytes,
  storedBytes: MOTOR_MOUNT.storedBytes,
  compressed: MOTOR_MOUNT.compressed,
  createdAt: MOTOR_MOUNT.createdAt,
  updatedAt: MOTOR_MOUNT.updatedAt,
};

/**
 * Clicking a card opens it in place, and what opens is the detail page's own article —
 * asserted through the approximate label, which only `Figure` renders. A dialog with its
 * own `<dl>` would pass a "shows the volume" test and fail this one.
 */
test("clicking a card opens the part in place, rendered by the detail page's own component", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    partDetail: ok(MOTOR_MOUNT_DETAIL),
  });
  renderIndex();

  const card = await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  fireEvent.click(card);

  const dialog = await screen.findByRole("dialog");
  // `find`, not `get`: the panel opens immediately and fills when the detail arrives, which
  // is the point of opening it immediately.
  expect((await within(dialog).findAllByText(strings.detail.approximate)).length).toBeGreaterThan(0);
  expect(
    within(dialog).getByRole("link", { name: strings.quickLook.fullPage }),
  ).toBeDefined();
});

/**
 * The card is not an anchor and its click is filtered rather than its markup reshaped, so
 * every control it already carries has to keep working. This is the assertion that the
 * filter is real: pressing a button inside the card must do that button's job and nothing
 * else.
 *
 * `closest` and not a target comparison, because a click can land on a label inside a
 * button — which is a click on the button as far as the user is concerned.
 */
test("a control inside a card does its own job and does not open the panel", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    partThumbnail: ok({ batchId: "01931b6e-0000-7000-8000-0000000000ff" }),
  });
  renderIndex();

  // The name is the one control left on a tile, and it is a link to the part's own page.
  // A click on it belongs to it: the card's handler filters anything inside an `a`, which
  // is what stops the panel opening under a navigation the user asked for.
  const card = await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  fireEvent.click(within(card).getByRole("link", { name: MOTOR_MOUNT.name }));

  expect(screen.queryByRole("dialog")).toBeNull();
});

/** The name is still a real link, so a keyboard and a middle click both still reach the page. */
test("the card's name is still a link to the full page", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT])) });
  renderIndex();

  const card = await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  const link = within(card).getByRole("link", { name: MOTOR_MOUNT.name });
  expect(link.getAttribute("href")).toBe(`/parts/${MOTOR_MOUNT.id}`);
});

/**
 * The panel shows the part; it does not offer to change it.
 *
 * `Detail` is shared with the page, and the page hands it a delete button through the
 * `actions` slot. This asserts the slot is genuinely how that arrives, so the quick-look never
 * offers to delete a part.
 */
test("the quick-look shows the part without offering to delete it", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    partDetail: ok(MOTOR_MOUNT_DETAIL),
  });
  renderIndex();

  fireEvent.click(await screen.findByRole("article", { name: MOTOR_MOUNT.name }));
  const dialog = await screen.findByRole("dialog");
  // Waited for, so the assertion is about a filled panel and not an empty one.
  await within(dialog).findAllByText(strings.detail.approximate);

  expect(within(dialog).queryByRole("button", { name: strings.removal.remove })).toBeNull();
});

/**
 * Typing searches, and the URL is what carries it — so a result set is a link.
 *
 * Debounced, so the assertion waits: `navigate` per keystroke would render the route per
 * character and put every character in the back button's history.
 */
test("typing a query sends it to the server and puts it in the query key", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
  });
  renderIndex({ q: "flange" });

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/libraries/${DEFAULT_LIBRARY_ID}/parts?q=flange&limit=50`,
    ),
  );
});

/**
 * **A search that finds nothing is not an empty library.**
 *
 * `emptyLibrary.body` says "This library is empty. Drop a folder of models above to add
 * them" — false over a library of 1,700 parts, and an instruction for a problem the user
 * does not have. They did not empty anything; they typed something.
 */
test("a query that matches nothing says so, and does not claim the library is empty", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])) });
  renderIndex({ q: "nonesuch" });

  expect(await screen.findByText(strings.search.noMatches("nonesuch"))).toBeDefined();
  expect(screen.queryByText(strings.emptyLibrary.body)).toBeNull();
});

test("filters that leave nothing say so, not that the library is empty, and clear in one press", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])), facets: ok({ formats: [], materials: [], tags: [] }) });
  const onApplyFilter = vi.fn();
  renderIndex({ format: "obj", material: "PETG", onApplyFilter });

  expect(await screen.findByText(strings.search.noFilterMatchesTitle)).toBeDefined();
  expect(screen.queryByText(strings.emptyLibrary.title)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: strings.search.clearFilters }));
  expect(onApplyFilter).toHaveBeenCalledWith({});
});

test("clearing a search that found nothing under filters clears the filters too", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])), facets: ok({ formats: [], materials: [], tags: [] }) });
  const onApplyFilter = vi.fn();
  const onSearch = vi.fn();
  renderIndex({ q: "bracket", tag: "fixtures", onApplyFilter, onSearch });

  fireEvent.click(await screen.findByRole("button", { name: strings.search.clearSearchAndFilters }));
  expect(onApplyFilter).toHaveBeenCalledWith({});
  expect(onSearch).not.toHaveBeenCalled();
});

/**
 * The narrowed case, which is the one that matters: a query finding nothing *inside a
 * category* has to say it was narrowed, or the reasonable conclusion is that the part is
 * not in the library — and the way out has to be one press rather than a deduction about
 * the sidebar.
 */
test("a query that matches nothing in a category names the category and offers to widen", async () => {
  const { onSelectFolder } = renderIndexWithFolders({ q: "flange", folderId: ROCKS.id });

  expect(
    await screen.findByText(strings.search.noMatchesInCategory("flange", "Rocks")),
  ).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: strings.search.widen }));
  expect(onSelectFolder).toHaveBeenCalledWith(null);
});

/**
 * The chip is a disclosure, not a control that narrows — the sidebar already narrowed the
 * grid. Dismissing it widens and **keeps the query**, which is the half that would be easy
 * to get wrong.
 */
test("the scope chip widens the search without clearing it", async () => {
  const { onSelectFolder } = renderIndexWithFolders({
    q: "flange",
    folderId: ROCKS.id,
    parts: [MOTOR_MOUNT],
  });

  const chip = await screen.findByTitle(strings.search.widen);
  // Waited for: the category's name comes from the folder tree, a different query from the
  // grid's, so the chip exists before it can name anything.
  await waitFor(() => expect(chip.textContent).toContain("Rocks"));
  fireEvent.click(chip);
  expect(onSelectFolder).toHaveBeenCalledWith(null);
  // The box still holds it: widening is about where to look, not about what to look for.
  expect(
    (screen.getByRole("searchbox", { name: strings.search.label }) as HTMLInputElement).value,
  ).toBe("flange");
});

/** A trigram is three characters, so one is a sequential scan by construction. */
test("a single character waits rather than searching", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT])) });
  renderIndex();

  const box = await screen.findByRole("searchbox", { name: strings.search.label });
  fireEvent.change(box, { target: { value: "f" } });
  expect(screen.getByText(strings.search.keepTyping)).toBeDefined();
});

/** A grid with a selected category and a query, with the folder tree answered. */
function renderIndexWithFolders(props: {
  q: string;
  folderId: string;
  parts?: PartCard[];
}) {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page(props.parts ?? [])),
    folders: ok([TERRAIN, ROCKS]),
  });
  return renderIndex({ q: props.q, folderId: props.folderId });
}

/**
 * **A hand-written or shared `?q=3310` must search.**
 *
 * TanStack parses search params as JSON: it *writes* `?q="3310"` and reads that back as a
 * string, so typing in the box works. But a link somebody shares or edits says `?q=3310`,
 * and that parses as the number 3310 — which a `typeof === 'string'` check drops, showing
 * the whole library for a URL that plainly asks for a search.
 *
 * `folderId` never meets this because a UUID is not valid JSON. Digits are, and part
 * numbers are digits.
 */
test("a numeric query in the URL is still a search", () => {
  const validate = Route.options.validateSearch as (
    search: Record<string, unknown>,
  ) => { q?: string };

  expect(validate({ q: 3310 })).toEqual({ q: "3310" });
  expect(validate({ q: "3310" })).toEqual({ q: "3310" });
  expect(validate({})).toEqual({});
  expect(validate({ q: "" })).toEqual({});
});

/** A field key may be all digits (`^[a-z0-9_]{1,40}$`), and the router hands one back as a number. */
test("a field whose key is all digits keeps its filter in the URL", () => {
  const validate = Route.options.validateSearch as (
    search: Record<string, unknown>,
  ) => { field?: string; fieldValue?: string };

  expect(validate({ field: 2024, fieldValue: "A" })).toEqual({ field: "2024", fieldValue: "A" });
  expect(validate({ field: "finish", fieldValue: 12 })).toEqual({ field: "finish", fieldValue: "12" });
  expect(validate({ field: 2024 })).toEqual({});
});

/** A range's bounds can be all digits, negative or decimal, and each rides with its field or not at all. */
test("a number field's range keeps its bounds in the URL", () => {
  const validate = Route.options.validateSearch as (
    search: Record<string, unknown>,
  ) => { field?: string; fieldMin?: string; fieldMax?: string };

  expect(validate({ field: "bore_mm", fieldMin: 8, fieldMax: 22.5 })).toEqual({ field: "bore_mm", fieldMin: "8", fieldMax: "22.5" });
  expect(validate({ field: "bore_mm", fieldMin: -2.5 })).toEqual({ field: "bore_mm", fieldMin: "-2.5" });
  expect(validate({ field: 2024, fieldMax: 0 })).toEqual({ field: "2024", fieldMax: "0" });
  expect(validate({ fieldMin: 8 })).toEqual({});
});

/**
 * Changing the page size changes what the grid asks for, and is remembered.
 *
 * `localStorage` keyed by library, because there is no user table and no auth in Phase 1 —
 * a column would make one operator's choice everybody's. `FEATURES.md` says "per viewer,
 * per library" now, which is what this is.
 */
test("choosing a page size asks for it and remembers it", async () => {
  window.localStorage.clear();
  const fetchMock = stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT])) });
  renderIndex();
  await openMenu(strings.toolbar.view);

  fireEvent.change(await screen.findByRole("combobox", { name: strings.grid.pageSize }), {
    target: { value: "250" },
  });

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/libraries/${DEFAULT_LIBRARY_ID}/parts?limit=250`,
    ),
  );
  // The next visit starts where this one left off — which is the whole point of storing it.
  expect(pageSizeFor(DEFAULT_LIBRARY_ID)).toBe(250);
});

/**
 * The order is remembered per library like the page size, and rides to the route as `sort` —
 * omitted for newest, so every URL the grid sent before keeps its shape.
 */
test("switching libraries reads the next library's own page size", async () => {
  // The component is not remounted on a switch, so lazy state kept the first library's choice.
  window.localStorage.clear();
  setPageSize(DEFAULT_LIBRARY_ID, 250);
  const fetchMock = stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT])) });
  const switchTo = renderSwitchableIndex(DEFAULT_LIBRARY_ID);
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(`/api/libraries/${DEFAULT_LIBRARY_ID}/parts?limit=250`),
  );

  switchTo(SECOND_LIBRARY_ROW.id);

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(`/api/libraries/${SECOND_LIBRARY_ROW.id}/parts?limit=50`),
  );
  expect(fetchMock).not.toHaveBeenCalledWith(`/api/libraries/${SECOND_LIBRARY_ROW.id}/parts?limit=250`);
});

test("choosing an order asks for it and remembers it", async () => {
  window.localStorage.clear();
  const fetchMock = stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT])) });
  renderIndex();
  await openMenu(strings.toolbar.view);

  fireEvent.change(await screen.findByRole("combobox", { name: strings.grid.sort }), {
    target: { value: "volume" },
  });

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/libraries/${DEFAULT_LIBRARY_ID}/parts?limit=50&sort=volume`,
    ),
  );
  expect(sortFor(DEFAULT_LIBRARY_ID)).toBe("volume");
});

/** A search is in relevance order, so the order control sits out, says why, and is not sent. */
test("a search sets the order aside and says why", async () => {
  window.localStorage.clear();
  setSort(DEFAULT_LIBRARY_ID, "volume");
  const fetchMock = stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT])) });
  renderIndex({ q: "bracket" });
  await openMenu(strings.toolbar.view);

  const order = await screen.findByRole("combobox", { name: strings.grid.sort });
  expect((order as HTMLSelectElement).disabled).toBe(true);
  const description = order.getAttribute("aria-describedby") ?? "";
  expect(document.getElementById(description)?.textContent).toBe(strings.grid.sortWhileSearching);
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/libraries/${DEFAULT_LIBRARY_ID}/parts?q=bracket&limit=50`,
    ),
  );
  expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining("sort="));
});

/**
 * Density is a viewport preference and never had a server side, so it changes the grid and
 * nothing else. Asserted through the column template rather than a class name, because that
 * is the thing that actually makes cards smaller.
 */
test("choosing a compact density packs the grid tighter and remembers it", async () => {
  window.localStorage.clear();
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT])) });
  renderIndex();
  await openMenu(strings.toolbar.view);

  fireEvent.change(await screen.findByRole("combobox", { name: strings.grid.density }), {
    target: { value: "compact" },
  });

  const list = document.querySelector("ul.grid");
  expect(list?.className).toContain("minmax(8rem,1fr)");
  expect(densityFor(DEFAULT_LIBRARY_ID)).toBe("compact");
});

/**
 * A stored value a person has edited by hand is not trusted: `localStorage` is theirs to
 * change, and a page size nobody offered should not reach a route that would clamp it into
 * something else anyway.
 */
test("a stored page size that is not one of the offered sizes falls back to the default", () => {
  window.localStorage.setItem(
    "lapidary.grid.v1." + DEFAULT_LIBRARY_ID,
    JSON.stringify({ pageSize: 37, density: "enormous" }),
  );
  expect(pageSizeFor(DEFAULT_LIBRARY_ID)).toBe(50);
  expect(densityFor(DEFAULT_LIBRARY_ID)).toBe("comfortable");
  window.localStorage.clear();
});

/**
 * **Storage that throws must not take the grid with it.** In a private window or with site
 * data blocked, the accessor itself throws rather than returning null — so an unguarded read
 * during render would fail the page for somebody who has cookies turned off.
 */
test("preferences survive storage being unavailable", () => {
  const real = window.localStorage;
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    get() {
      throw new Error("The operation is insecure.");
    },
  });
  try {
    expect(pageSizeFor(DEFAULT_LIBRARY_ID)).toBe(50);
    expect(densityFor(DEFAULT_LIBRARY_ID)).toBe("comfortable");
    // And writing is a no-op rather than a throw: the setting still applies for this
    // session, it simply will not be there next time.
    expect(() => setPageSize(DEFAULT_LIBRARY_ID, 250)).not.toThrow();
  } finally {
    Object.defineProperty(window, "localStorage", { configurable: true, value: real });
  }
});

/**
 * `GET /api/libraries`, as the switcher reads it. Named rather than indexed at the call
 * sites, so `noUncheckedIndexedAccess` has nothing to complain about and the tests read as
 * what they mean.
 */
const SEEDED_LIBRARY_ROW = {
  id: DEFAULT_LIBRARY_ID,
  name: "Default",
  partCount: 156,
};
const SECOND_LIBRARY_ROW = {
  id: "01a07c40-0000-7000-8000-000000000002",
  name: "Tabletop terrain",
  partCount: 0,
};
const LIBRARIES = [SEEDED_LIBRARY_ROW, SECOND_LIBRARY_ROW];



/**
 * **One library means no switcher.** A control offering a single choice explains nothing
 * and takes a row of the screen to do it — and that is every deployment until somebody
 * makes a second. The button that makes one stays, because that is how they do.
 */
test("the library switcher is hidden until there is more than one library", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    libraries: ok([SEEDED_LIBRARY_ROW]),
  });
  renderIndex();
  await openMenu(strings.toolbar.library);

  expect(await screen.findByRole("button", { name: strings.libraries.create })).toBeDefined();
  expect(screen.queryByRole("combobox", { name: strings.libraries.label })).toBeNull();
});

/**
 * C2: a creator is the person's in every library, so switching library keeps it; the format, a word about the old
 * library's files, goes with everything else below the library.
 */
test("switching library keeps the chosen creator and drops the rest", async () => {
  const FOTIS = "01a2bde5-4d9b-7231-8d3a-b6ecd36f9102";
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])), libraries: ok(LIBRARIES), facets: ok({ formats: [], materials: [], tags: [] }) });
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [`/?creator=${FOTIS}&format=stl`] }),
  });
  render(
    <QueryClientProvider client={newClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  await openMenu(strings.toolbar.library);
  fireEvent.change(await screen.findByRole("combobox", { name: strings.libraries.label }), {
    target: { value: SECOND_LIBRARY_ROW.id },
  });
  await waitFor(() => expect(router.state.location.search).toEqual({ library: SECOND_LIBRARY_ROW.id, creator: FOTIS }));
});

/** With two, it appears — and says how many models each holds, so it points somewhere. */
test("with two libraries the switcher appears and names what is in each", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    libraries: ok(LIBRARIES),
  });
  renderIndex();
  await openMenu(strings.toolbar.library);

  const switcher = await screen.findByRole("combobox", { name: strings.libraries.label });
  expect(switcher.textContent).toContain(strings.libraries.option("Default", 156));
  expect(switcher.textContent).toContain(strings.libraries.option("Tabletop terrain", 0));
});

/**
 * **A screen belongs to its library, and everything under it does too.**
 *
 * Every query is keyed by the library, so switching asks for the other one's parts rather
 * than showing the first one's under a new name.
 */
test("selecting a library asks for that library's parts", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    libraries: ok(LIBRARIES),
  });
  renderIndex({ library: SECOND_LIBRARY_ROW.id });

  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/libraries/${SECOND_LIBRARY_ROW.id}/parts?limit=50`,
    ),
  );
  // And never the seeded one, which is what a hard-coded id would have asked for.
  expect(fetchMock).not.toHaveBeenCalledWith(
    `/api/libraries/${DEFAULT_LIBRARY_ID}/parts?limit=50`,
  );
});

/**
 * A refused name keeps the dialog open with what was typed — editing it is the one thing
 * the person can do, and closing would throw it away.
 */
test("a library name another library has keeps the dialog open with the reason", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    libraries: ok(LIBRARIES),
    libraryCreate: conflict("nameTaken", "A library called `Tabletop terrain` already exists."),
  });
  renderIndex();
  await openMenu(strings.toolbar.library);

  fireEvent.click(await screen.findByRole("button", { name: strings.libraries.create }));
  fireEvent.change(screen.getByRole("textbox", { name: strings.libraries.nameLabel }), {
    target: { value: "Tabletop terrain" },
  });
  fireEvent.click(screen.getByRole("button", { name: strings.libraries.createConfirm }));

  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    "A library called `Tabletop terrain` already exists.",
  );
  expect(
    (screen.getByRole("textbox", { name: strings.libraries.nameLabel }) as HTMLInputElement)
      .value,
  ).toBe("Tabletop terrain");
});

test("a failed library create is not said again when the dialog is opened afresh", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    libraries: ok(LIBRARIES),
    libraryCreate: async () => ({ ok: false, status: 500 }),
  });
  renderIndex();
  await openMenu(strings.toolbar.library);
  fireEvent.click(await screen.findByRole("button", { name: strings.libraries.create }));
  fireEvent.change(screen.getByRole("textbox", { name: strings.libraries.nameLabel }), {
    target: { value: "Workshop jigs" },
  });
  fireEvent.click(screen.getByRole("button", { name: strings.libraries.createConfirm }));
  await screen.findByText(strings.libraries.createFailed);

  fireEvent.click(screen.getByRole("button", { name: strings.folders.cancel }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  fireEvent.click(screen.getByRole("button", { name: strings.libraries.create }));

  await screen.findByRole("dialog");
  expect(screen.queryByText(strings.libraries.createFailed)).toBeNull();
});

/** A refusal that names itself, the shape `folders.rs` and `derive.rs` both answer with. */
function conflict(reason: string, message: string) {
  return async (): Promise<StubResponse> => ({
    ok: false,
    status: 409,
    json: async () => ({ reason, message }),
  });
}

/**
 * **The licence is readable from the quick-look, and the form is not offered there.**
 *
 * `PartDetail.tsx` says what changes the part stays with the page — that is why `Remove`
 * arrives through a slot. A seven-field form is the same rule one step further: the dialog
 * closes on Escape, and a half-typed source lost to a reflex is a worse outcome than one
 * more click. What the panel does carry is the reading, which is the whole reason to look:
 * somebody selling prints has to see `CC-BY-NC` before they print.
 */
test("the quick-look reads a source without offering to record one", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    partDetail: ok(MOTOR_MOUNT_DETAIL),
    partSources: ok([
      {
        id: "01931b6e-0000-7000-8000-0000000000bb",
        url: "https://www.printables.com/model/482910",
        vendor: "Printables",
        externalId: "482910",
        title: "Motor mount, NEMA 17",
        license: "CC-BY-NC-SA 4.0",
        priceMinor: null,
        currency: null,
      },
    ]),
  });
  renderIndex();

  fireEvent.click(await screen.findByRole("article", { name: MOTOR_MOUNT.name }));
  const dialog = await screen.findByRole("dialog");
  await within(dialog).findByText(/CC-BY-NC-SA 4\.0/);

  expect(
    within(dialog).queryByRole("button", { name: strings.sources.add }),
  ).toBeNull();
});

/**
 * SC 2.4.2, Level A, with `index.html`'s static tag seeded first: `document.title` reads
 * the first `<title>` in tree order, so in an empty jsdom head this passes whether or not
 * the route sets one.
 */
test("the tab says which page this is", async () => {
  document.head.innerHTML = "<title>Lapidary</title>";
  stubFetch({});
  renderIndex();

  await waitFor(() => expect(document.title).toBe(strings.titles.library));
});

/**
 * SC 2.4.1, Level A. The category tree comes before the grid in the source order and is
 * dozens of tab stops that repeat on every visit, so without this the keyboard route to
 * the first part runs through every category in the library.
 *
 * Asserted as position and target rather than as appearance: jsdom applies no stylesheet,
 * so whether the link is off-screen until focused is not a fact this environment holds. It
 * has to be the FIRST focusable element — a bypass link that is not first bypasses
 * nothing — and its target has to be focusable, since a fragment link that moves the
 * viewport without moving focus leaves a keyboard user exactly where they were.
 */
test("the first tab stop skips the category tree", async () => {
  stubFetch({});
  const { container } = renderIndex();

  await screen.findByRole("link", { name: strings.skipToParts });
  const focusable = container.querySelectorAll(
    'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
  );
  expect(focusable[0]?.textContent).toBe(strings.skipToParts);
  expect(focusable[0]?.getAttribute("href")).toBe("#parts");

  const target = container.querySelector("#parts");
  expect(target).not.toBeNull();
  expect(target?.getAttribute("tabindex")).toBe("-1");
});

/**
 * The quick-look names its part once. `Dialog` renders the name as the title
 * `aria-labelledby` points at, and `Detail` used to render the same name again as a sibling
 * `h2` — so a screen reader's heading list inside the dialog read the part twice. The
 * part's own page keeps that `h2`, because nothing else there names it.
 */
test("the quick-look names its part in one heading, not two", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    partDetail: ok(detailFor(MOTOR_MOUNT)),
  });
  renderIndex();

  const panel = await openPanel(MOTOR_MOUNT.name);

  expect(within(panel).getAllByRole("heading", { name: MOTOR_MOUNT.name })).toHaveLength(1);
});

/**
 * `CLAUDE.md`: a mesh-derived measurement is labelled approximate, always. The gallery lays
 * text over the render and the list squeezes a part into a row, and both are exactly where a
 * label drops out without anyone deciding it should — which is how "always" came to mean "on
 * hover" once already in this grid. So the label and the name link are asserted on the card in
 * every layout, not in the default one.
 */
test.each(["detail", "gallery", "list"] as const)(
  "the %s layout keeps the part's name link and its approximate label on the card",
  async (layout) => {
    window.localStorage.clear();
    setLayout(DEFAULT_LIBRARY_ID, layout);
    stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT])) });
    renderIndex();

    const card = await screen.findByRole("article", { name: MOTOR_MOUNT.name });
    expect(within(card).getByRole("link", { name: MOTOR_MOUNT.name })).toBeTruthy();
    expect(within(card).getByText(strings.parts.approximate)).toBeTruthy();
  },
);

/**
 * The layout is chosen from the View menu, marked as chosen, and remembered for the library —
 * the same per-browser, per-library scope as the page size and density beside it.
 */
test("choosing a layout marks it and remembers it for the library", async () => {
  window.localStorage.clear();
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT])) });
  renderIndex();
  await screen.findByRole("article", { name: MOTOR_MOUNT.name });

  const menu = await openMenu(strings.toolbar.view);
  const list = within(menu).getByRole("button", { name: strings.layouts.list });
  expect(list.getAttribute("aria-pressed")).toBe("false");
  expect(
    within(menu).getByRole("button", { name: strings.layouts.detail }).getAttribute("aria-pressed"),
  ).toBe("true");

  fireEvent.click(list);

  expect(list.getAttribute("aria-pressed")).toBe("true");
  expect(layoutFor(DEFAULT_LIBRARY_ID)).toBe("list");
});

/**
 * `/` to search — the shortcut every tool a power user already uses has. A library of
 * 1,700 parts is a list you search, not one you Tab through.
 */
test("/ anywhere on the grid moves focus to search", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])) });
  renderIndex();
  const box = await screen.findByRole("searchbox", { name: strings.search.label });
  expect(box.getAttribute("aria-keyshortcuts")).toBe("/");

  // `fireEvent` answers false when a handler called `preventDefault`, which is how the
  // page keeps the slash out of the field it just focused.
  const handled = !fireEvent.keyDown(document.body, { key: "/" });

  expect(handled).toBe(true);
  expect(document.activeElement).toBe(box);
});

test("/ typed into a field is a slash, not a jump to search", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])) });
  renderIndex();
  const box = await screen.findByRole("searchbox", { name: strings.search.label });
  box.focus();

  // Swallowing it would make a file path like `brackets/steel` impossible to type.
  expect(fireEvent.keyDown(box, { key: "/" })).toBe(true);
});

test("/ does nothing while a dialog is open", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])), folders: ok([]) });
  renderIndex();
  const box = await screen.findByRole("searchbox", { name: strings.search.label });
  fireEvent.click(await screen.findByRole("button", { name: strings.folders.newCategory }));
  const dialog = await screen.findByRole("dialog");

  fireEvent.keyDown(document.body, { key: "/" });

  expect(document.activeElement).not.toBe(box);
  expect(dialog.contains(document.activeElement)).toBe(true);
});

test("Escape in search hands focus back to the grid", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])) });
  renderIndex();
  const box = await screen.findByRole("searchbox", { name: strings.search.label });
  fireEvent.keyDown(document.body, { key: "/" });
  expect(document.activeElement).toBe(box);

  fireEvent.keyDown(box, { key: "Escape" });

  expect(document.activeElement).toBe(document.getElementById("parts"));
});

test("the format facet lists what the library holds with counts, and choosing one filters", async () => {
  stubFetch({
    parts: ok(page([])),
    facets: ok({
      formats: [
        { value: "step", count: 3 },
        { value: "stl", count: 1204 },
      ],
    }),
  });
  const onSelectFormat = vi.fn();
  renderIndex({ onSelectFormat });

  const step = await screen.findByRole("button", { name: strings.facets.option("step", 3) });
  expect(step.getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("button", { name: strings.facets.option("stl", 1204) })).toBeTruthy();
  fireEvent.click(step);
  expect(onSelectFormat).toHaveBeenCalledWith("step");
});

test("a chosen format rides on the grid and facets requests, and choosing it again clears it", async () => {
  const fetchMock = stubFetch({
    parts: ok(page([])),
    facets: ok({ formats: [{ value: "step", count: 3 }] }),
  });
  const onSelectFormat = vi.fn();
  renderIndex({ format: "step", onSelectFormat });

  const step = await screen.findByRole("button", { name: strings.facets.option("step", 3) });
  expect(step.getAttribute("aria-pressed")).toBe("true");
  const urls = () => fetchMock.mock.calls.map(([url]) => String(url));
  await waitFor(() =>
    expect(urls().some((url) => url.includes("/parts?") && url.includes("format=step"))).toBe(true),
  );
  // The choice rides on the facets request too, so the material list can narrow by it. Keeping the
  // format list from obeying its own choice is the server's rule, held by
  // `the_material_facet_counts_what_the_grid_shows_and_the_filter_narrows_it`.
  expect(urls().some((url) => url.includes("/facets") && url.includes("format=step"))).toBe(true);
  fireEvent.click(step);
  expect(onSelectFormat).toHaveBeenCalledWith(null);
});

/**
 * Selecting is off until asked for, so a card keeps its one tab stop; once on, a shift-click
 * takes everything from the last part toggled.
 */
test("shift-click selects a range, and the count says how many", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT, HEX_NUT, SHAFT_COUPLER])) });
  renderIndex();
  await screen.findByRole("article", { name: MOTOR_MOUNT.name });
  const box = (name: string) =>
    screen.queryByRole("checkbox", { name: strings.selection.selectPart(name) });
  expect(box(MOTOR_MOUNT.name)).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: strings.selection.toggle }));
  fireEvent.click(box(MOTOR_MOUNT.name) as HTMLElement);
  fireEvent.click(box(SHAFT_COUPLER.name) as HTMLElement, { shiftKey: true });

  expect(await screen.findByText(strings.selection.count(3))).toBeTruthy();
  for (const part of [MOTOR_MOUNT, HEX_NUT, SHAFT_COUPLER]) {
    expect((box(part.name) as HTMLInputElement).checked).toBe(true);
  }
});

/** One request per part, and the one that failed is named, with why, and left selected. */
test("deleting a selection reports the part that failed and keeps it selected", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, HEX_NUT])),
    partRemove: async (url) =>
      url?.includes(HEX_NUT.id) ? { ok: false, status: 500 } : { ok: true, status: 204 },
  });
  renderIndex();
  fireEvent.click(await screen.findByRole("button", { name: strings.selection.toggle }));
  fireEvent.click(
    await screen.findByRole("checkbox", { name: strings.selection.selectPart(MOTOR_MOUNT.name) }),
  );
  fireEvent.click(screen.getByRole("checkbox", { name: strings.selection.selectPart(HEX_NUT.name) }));
  fireEvent.click(screen.getByRole("button", { name: strings.removal.remove }));
  const confirm = await screen.findByRole("dialog", { name: strings.removal.confirmTitleMany(2) });
  fireEvent.click(within(confirm).getByRole("button", { name: strings.removal.confirm }));

  expect(
    await screen.findByText(strings.selection.failure(HEX_NUT.name, strings.removal.removeFailed)),
  ).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledWith(`/api/parts/${MOTOR_MOUNT.id}`, { method: "DELETE" });
  expect(fetchMock).toHaveBeenCalledWith(`/api/parts/${HEX_NUT.id}`, { method: "DELETE" });
  expect(screen.getByText(strings.selection.count(1))).toBeTruthy();
});

/** C1: Set creator names one creator for every selected part, one request each, and a refusal is said per part. */
test("setting the creator of a selection asks for a name and sends it for each part", async () => {
  const sent: [string, unknown][] = [];
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, HEX_NUT])),
    partCreator: async (url, init) => {
      sent.push([url, JSON.parse(String(init?.body))]);
      return url.includes(HEX_NUT.id)
        ? { ok: false, status: 404, json: async () => ({ message: "There is no model with that id." }) }
        : { ok: true, status: 200, json: async () => ({ name: "Loot Studios" }) };
    },
  });
  const client = newClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  renderIndex({ client });
  fireEvent.click(await screen.findByRole("button", { name: strings.selection.toggle }));
  fireEvent.click(
    await screen.findByRole("checkbox", { name: strings.selection.selectPart(MOTOR_MOUNT.name) }),
  );
  fireEvent.click(screen.getByRole("checkbox", { name: strings.selection.selectPart(HEX_NUT.name) }));
  fireEvent.click(screen.getByRole("button", { name: strings.creator.set }));
  const dialog = await screen.findByRole("dialog", { name: strings.creator.setTitle(2) });
  // Never a bulk clear: an empty name cannot be sent, by the button or by Enter.
  const submit = within(dialog).getByRole("button", { name: strings.creator.set }) as HTMLButtonElement;
  expect(submit.disabled).toBe(true);
  fireEvent.submit(submit.closest("form") as HTMLFormElement);
  expect(sent).toHaveLength(0);
  fireEvent.change(within(dialog).getByRole("textbox", { name: strings.creator.label }), {
    target: { value: "  loot studios " },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: strings.creator.set }));

  expect(
    await screen.findByText(strings.selection.failure(HEX_NUT.name, "There is no model with that id.")),
  ).toBeTruthy();
  expect(sent).toEqual(
    expect.arrayContaining([
      [`/api/parts/${MOTOR_MOUNT.id}/creator`, { name: "loot studios" }],
      [`/api/parts/${HEX_NUT.id}/creator`, { name: "loot studios" }],
    ]),
  );
  expect(sent).toHaveLength(2);
  expect(screen.getByText(strings.selection.count(1))).toBeTruthy();
  // The rail's creators and the creators' pages read again (C2).
  const keys = invalidate.mock.calls.map(([filters]) => JSON.stringify(filters?.queryKey));
  expect(keys).toEqual(expect.arrayContaining([JSON.stringify(["facets", DEFAULT_LIBRARY_ID]), JSON.stringify(["creators", DEFAULT_LIBRARY_ID]), JSON.stringify(["creator"])]));
});

/**
 * Delete is final, so the bar asks first: the dialog names the count and says the files stay on
 * disk, and cancelling it sends nothing.
 */
test("deleting a selection asks first, and cancelling deletes nothing", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, HEX_NUT])),
    partRemove: async () => ({ ok: true, status: 204 }),
  });
  renderIndex();
  fireEvent.click(await screen.findByRole("button", { name: strings.selection.toggle }));
  fireEvent.click(
    await screen.findByRole("checkbox", { name: strings.selection.selectPart(MOTOR_MOUNT.name) }),
  );
  fireEvent.click(screen.getByRole("checkbox", { name: strings.selection.selectPart(HEX_NUT.name) }));
  fireEvent.click(screen.getByRole("button", { name: strings.removal.remove }));

  const confirm = await screen.findByRole("dialog", { name: strings.removal.confirmTitleMany(2) });
  expect(confirm.textContent).toContain(strings.removal.confirmBodyMany(2));
  expect(confirm.textContent).toContain("moved into _removed in your models folder, never deleted");
  fireEvent.click(within(confirm).getByRole("button", { name: strings.folders.cancel }));

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(fetchMock.mock.calls.some(([, init]) => (init as RequestInit | undefined)?.method === "DELETE")).toBe(false);
  expect(screen.getByText(strings.selection.count(2))).toBeTruthy();
});

/** Ids picked in one library mean nothing in the next, even where the cards look the same. */
test("the selection clears when the library changes", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, HEX_NUT])),
    libraries: ok(LIBRARIES),
  });
  const switchTo = renderSwitchableIndex(DEFAULT_LIBRARY_ID);
  fireEvent.click(await screen.findByRole("button", { name: strings.selection.toggle }));
  fireEvent.click(
    await screen.findByRole("checkbox", { name: strings.selection.selectPart(MOTOR_MOUNT.name) }),
  );
  expect(await screen.findByText(strings.selection.count(1))).toBeTruthy();

  switchTo(SECOND_LIBRARY_ROW.id);

  expect(await screen.findByText(strings.selection.count(0))).toBeTruthy();
});

/** The open part is a search param, so a reload and a shared link keep the pane. */
test("the open part rides in the URL", () => {
  const validate = Route.options.validateSearch as (
    search: Record<string, unknown>,
  ) => { part?: string };

  expect(validate({ part: HEX_NUT.id })).toEqual({ part: HEX_NUT.id });
  expect(validate({ part: "" })).toEqual({});
});

/** A reload lands here: the part is in the URL, its card arrives, and the look opens on it. */
test("a part in the URL opens once its card loads, and closing takes it out", async () => {
  const onOpenPart = vi.fn();
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, HEX_NUT])),
    partDetail: ok(detailFor(HEX_NUT)),
  });
  renderIndex({ part: HEX_NUT.id, onOpenPart });

  const dialog = await screen.findByRole("dialog", { name: HEX_NUT.name });
  fireEvent.click(within(dialog).getByRole("button", { name: strings.dialog.close }));

  expect(onOpenPart).toHaveBeenCalledWith(null);
});

test("the stage marks a triangle count approximate and keys the mark, even with no other figure", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    partDetail: ok({ ...detailFor(MOTOR_MOUNT), bboxMm: null, volumeMm3: null }),
  });
  renderIndex();
  const link = await screen.findByRole("link", { name: MOTOR_MOUNT.name });
  link.focus();
  fireEvent.keyDown(link, { key: " " });

  const dialog = await screen.findByRole("dialog", { name: MOTOR_MOUNT.name });
  const label = await within(dialog).findByText(strings.detail.triangles);
  expect(label.nextElementSibling?.textContent).toContain(strings.detail.approximate);
  expect(within(dialog).getByText(strings.detail.approximateKey)).toBeDefined();
});

/**
 * Space on a card's name puts the part on the stage: a dialog named after it, the arrow keys
 * stepping to the next card, and Escape handing focus to the card now on screen — not to the one
 * the stage was opened from, which a person who stepped ten parts along has long left behind.
 */
test("Space on a card's name opens the stage, the arrows step, and Escape returns to the card on screen", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, HEX_NUT, SHAFT_COUPLER])),
    partDetail: detailByPart(MOTOR_MOUNT, HEX_NUT, SHAFT_COUPLER),
  });
  renderIndex();
  const link = await screen.findByRole("link", { name: MOTOR_MOUNT.name });
  link.focus();
  fireEvent.keyDown(link, { key: " " });

  expect(await screen.findByRole("dialog", { name: MOTOR_MOUNT.name })).toBeDefined();
  expect(screen.getByText(strings.quickLook.position(1, 3))).toBeDefined();

  fireEvent.keyDown(document.body, { key: "ArrowRight" });
  expect(await screen.findByRole("dialog", { name: HEX_NUT.name })).toBeDefined();
  fireEvent.keyDown(document.body, { key: "ArrowRight" });
  expect(await screen.findByRole("dialog", { name: SHAFT_COUPLER.name })).toBeDefined();
  // The last card: a further step stays put rather than wrapping or closing.
  fireEvent.keyDown(document.body, { key: "ArrowRight" });
  expect(screen.getByRole("dialog", { name: SHAFT_COUPLER.name })).toBeDefined();
  fireEvent.keyDown(document.body, { key: "ArrowLeft" });
  expect(await screen.findByRole("dialog", { name: HEX_NUT.name })).toBeDefined();

  fireEvent.keyDown(document.body, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(document.activeElement).toBe(screen.getByRole("link", { name: HEX_NUT.name }));
});

/** Space on a selection checkbox ticks it, as a checkbox does; it is not a way onto the stage. */
test("Space on a selection checkbox does not open the stage", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([MOTOR_MOUNT, HEX_NUT])) });
  renderIndex();
  fireEvent.click(await screen.findByRole("button", { name: strings.selection.toggle }));
  const checkbox = screen.getByRole("checkbox", { name: strings.selection.selectPart(MOTOR_MOUNT.name) });
  fireEvent.keyDown(checkbox, { key: " " });
  expect(screen.queryByRole("dialog")).toBeNull();
});

/**
 * At 1280px and up the look is a pane beside the grid rather than a dialog over it: the grid
 * stays usable, focus goes to the pane's Close, and Escape hands it back to the card's name.
 */
test("on a wide screen the part opens in a pane beside the grid, and Escape returns to its card", async () => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  try {
    stubFetch({
      healthz: ok(HEALTHY),
      parts: ok(page([MOTOR_MOUNT, HEX_NUT])),
      partDetail: ok(detailFor(HEX_NUT)),
    });
    renderIndex();
    fireEvent.click(await screen.findByRole("article", { name: HEX_NUT.name }));

    const pane = await screen.findByRole("complementary", { name: HEX_NUT.name });
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() =>
      expect(document.activeElement).toBe(within(pane).getByRole("button", { name: strings.dialog.close })),
    );
    expect(screen.getByRole("article", { name: MOTOR_MOUNT.name })).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() =>
      expect(screen.queryByRole("complementary", { name: HEX_NUT.name })).toBeNull(),
    );
    expect(document.activeElement).toBe(screen.getByRole("link", { name: HEX_NUT.name }));
  } finally {
    vi.unstubAllGlobals();
  }
});

/** Materials are a second list beside formats, named as the file names them. */
test("the material facet lists what files declare, and a chosen material narrows the grid", async () => {
  const fetchMock = stubFetch({
    parts: ok(page([])),
    facets: ok({
      formats: [{ value: "step", count: 3 }],
      materials: [{ value: "Stainless steel 1.4301", count: 2 }],
    }),
  });
  const onSelectMaterial = vi.fn();
  renderIndex({ material: "Stainless steel 1.4301", onSelectMaterial });

  const steel = await screen.findByRole("button", {
    name: strings.facets.materialOption("Stainless steel 1.4301", 2),
  });
  expect(steel.getAttribute("aria-pressed")).toBe("true");
  const urls = () => fetchMock.mock.calls.map(([url]) => String(url));
  await waitFor(() =>
    expect(
      urls().some(
        (url) => url.includes("/parts?") && url.includes("material=Stainless+steel+1.4301"),
      ),
    ).toBe(true),
  );
  fireEvent.click(steel);
  expect(onSelectMaterial).toHaveBeenCalledWith(null);
});

/** Where the browser cannot draw 3D, the picture stays and the missing view is explained. */
test("without WebGL the quick look keeps the rendered preview and says why", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, HEX_NUT])),
    partDetail: ok({ ...detailFor(HEX_NUT), tessellationL0: "8".repeat(64) }),
  });
  renderIndex();

  const panel = await openPanel(HEX_NUT.name);

  expect(within(panel).getByText(strings.viewer.noWebGL)).toBeTruthy();
});

/** Tags are a third list, named as people wrote them, and a chosen tag narrows the grid and the facets. */
test("the tag facet lists what people tagged, and a chosen tag narrows the grid", async () => {
  const fetchMock = stubFetch({
    parts: ok(page([])),
    facets: ok({
      formats: [{ value: "step", count: 3 }],
      materials: [],
      tags: [{ value: "welding jig", count: 2 }],
    }),
  });
  const onSelectTag = vi.fn();
  renderIndex({ tag: "welding jig", onSelectTag });

  const jig = await screen.findByRole("button", {
    name: strings.facets.tagOption("welding jig", 2),
  });
  expect(jig.getAttribute("aria-pressed")).toBe("true");
  const urls = () => fetchMock.mock.calls.map(([url]) => String(url));
  await waitFor(() =>
    expect(urls().some((url) => url.includes("/parts?") && url.includes("tag=welding+jig"))).toBe(
      true,
    ),
  );
  expect(urls().some((url) => url.includes("/facets") && url.includes("tag=welding+jig"))).toBe(true);
  fireEvent.click(jig);
  expect(onSelectTag).toHaveBeenCalledWith(null);
});

/**
 * C2: the creators, by name with the parts nobody made last, narrowed by the other filters; a chosen one rides on the
 * grid's and the facets' reads. One chosen that dropped out of the list is named by its own read, or said to be gone.
 */
test("the creator facet names each creator, and a chosen one narrows the grid", async () => {
  const FOTIS = "01a2bde5-4d9b-7231-8d3a-b6ecd36f9102";
  const fetchMock = stubFetch({
    parts: ok(page([])),
    facets: ok({
      formats: [{ value: "stl", count: 3 }],
      materials: [],
      tags: [],
      creators: [
        { value: FOTIS, count: 2, label: "Fotis Mint" },
        { value: "none", count: 1 },
      ],
    }),
  });
  const onSelectCreator = vi.fn();
  renderIndex({ creator: FOTIS, onSelectCreator });

  const fotis = await screen.findByRole("button", { name: strings.facets.creatorOption("Fotis Mint", 2) });
  expect(fotis.getAttribute("aria-pressed")).toBe("true");
  const nobody = screen.getByRole("button", { name: strings.facets.creatorOption(strings.facets.noCreator, 1) });
  const urls = () => fetchMock.mock.calls.map(([url]) => String(url));
  await waitFor(() => expect(urls().some((url) => url.includes("/parts?") && url.includes(`creator=${FOTIS}`))).toBe(true));
  expect(urls().some((url) => url.includes("/facets") && url.includes(`creator=${FOTIS}`))).toBe(true);
  expect(screen.getByRole("link", { name: strings.creators.all })).toBeDefined();
  fireEvent.click(nobody);
  expect(onSelectCreator).toHaveBeenCalledWith("none");
  fireEvent.click(fotis);
  expect(onSelectCreator).toHaveBeenCalledWith(null);
  // Its name came with the facets: nothing asked for it on its own.
  expect(urls().some((url) => url.startsWith("/api/creators/"))).toBe(false);
});

test("a chosen creator outside the facet is named by its own read, or said to be gone", async () => {
  const MERGED = "01a2bde5-4d9b-7231-8d3a-b6ecd36f9199";
  const facets = ok({ formats: [], materials: [], tags: [], creators: [{ value: "none", count: 4 }] });
  stubFetch({
    parts: ok(page([])),
    facets,
    creator: async () => ({ ok: true, status: 200, json: async () => ({ id: MERGED, name: "Loot Studios", aliases: [], sites: [], parts: 9 }) }),
  });
  const { unmount } = renderIndex({ creator: MERGED });
  expect(await screen.findByRole("button", { name: strings.facets.creatorOption("Loot Studios", 0) })).toBeDefined();
  unmount();

  stubFetch({
    parts: ok(page([])),
    facets,
    creator: async () => ({ ok: false, status: 404, json: async () => ({ reason: "noSuchCreator" }) }),
  });
  renderIndex({ creator: MERGED });
  expect(await screen.findByRole("button", { name: strings.facets.creatorOption(strings.facets.creatorGone, 0) })).toBeDefined();
});

test("a library where nobody is recorded offers no creator facet", async () => {
  stubFetch({
    parts: ok(page([])),
    facets: ok({ formats: [{ value: "stl", count: 4 }], materials: [], tags: [], creators: [{ value: "none", count: 4 }] }),
  });
  renderIndex();
  await screen.findByRole("button", { name: strings.facets.option("stl", 4) });
  expect(screen.queryByRole("heading", { name: strings.facets.creator })).toBeNull();
  expect(screen.queryByRole("link", { name: strings.creators.all })).toBeNull();
});

test("No creator, chosen where nobody is recorded, shows its real count", async () => {
  stubFetch({
    parts: ok(page([])),
    facets: ok({ formats: [{ value: "stl", count: 4 }], materials: [], tags: [], creators: [{ value: "none", count: 4 }] }),
  });
  renderIndex({ creator: "none" });
  const nobody = await screen.findByRole("button", { name: strings.facets.creatorOption(strings.facets.noCreator, 4) });
  expect(nobody.getAttribute("aria-pressed")).toBe("true");
});

/**
 * "Free cache space" asks first, says no model file is touched and that the space comes back only
 * when the quarantine ends, and then reports what it removed without calling any of it freed.
 */
test("freeing cache space asks first and reports what went into quarantine", async () => {
  const fetchMock = stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    instanceStorage: (() => {
      const bodies = [
        { ...instanceStorage(null), renderCacheBytes: 48210 },
        { ...instanceStorage(null), renderCacheBytes: 0 },
      ];
      let call = 0;
      return async (): Promise<StubResponse> => ({
        ok: true,
        json: async () => bodies[Math.min(call++, bodies.length - 1)],
      });
    })(),
    freeCache: ok({ removed: 2, quarantinedBytes: 48210 }),
  });
  renderIndex();

  expect(await screen.findByText(strings.storage.renderCache(48210))).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: strings.storage.freeCache }));
  expect(screen.getByText(strings.storage.freeCacheBody(48210))).toBeDefined();
  expect(fetchMock).not.toHaveBeenCalledWith("/api/storage/render-cache", expect.anything());

  fireEvent.click(screen.getByRole("button", { name: strings.storage.freeCacheConfirm }));
  expect(await screen.findByText(strings.storage.cacheFreed(2, 48210))).toBeDefined();
  expect(fetchMock).toHaveBeenCalledWith("/api/storage/render-cache", { method: "POST" });
  expect(strings.storage.cacheFreed(2, 48210)).not.toMatch(/freed|delet/i);
});

/** Exporting a selection plans the bundle, says what it holds, and posts the form the browser saves. */
test("exporting a selection plans the bundle, then posts the form the browser downloads", async () => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, HEX_NUT])),
    bundlePlan: ok({ parts: 2, revisions: 3, bytes: 612480 }),
  });
  const posted: { action: string; parts: string }[] = [];
  const submit = vi
    .spyOn(HTMLFormElement.prototype, "submit")
    .mockImplementation(function (this: HTMLFormElement) {
      posted.push({
        action: this.getAttribute("action") ?? "",
        parts: (this.elements.namedItem("parts") as HTMLInputElement).value,
      });
    });
  renderIndex();
  fireEvent.click(await screen.findByRole("button", { name: strings.selection.toggle }));
  fireEvent.click(
    await screen.findByRole("checkbox", { name: strings.selection.selectPart(MOTOR_MOUNT.name) }),
  );
  fireEvent.click(screen.getByRole("checkbox", { name: strings.selection.selectPart(HEX_NUT.name) }));
  fireEvent.click(screen.getByRole("button", { name: strings.selection.exportBundle }));

  expect(await screen.findByText(strings.selection.exporting(2, 3, 612480))).toBeTruthy();
  expect(posted).toHaveLength(1);
  const [form] = posted;
  expect(form?.action).toMatch(/^\/api\/libraries\/.+\/bundle$/);
  expect(form?.parts.split(",").sort()).toEqual([MOTOR_MOUNT.id, HEX_NUT.id].sort());
  submit.mockRestore();
});

test("what an export said goes once the selection changes", async () => {
  const message = "These parts come to 4400000000 bytes as a bundle, and a bundle stops short of 4 GiB. Export them in several smaller bundles.";
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT, HEX_NUT])),
    bundlePlan: async (): Promise<StubResponse> => ({ ok: false, status: 413, json: async () => ({ message }) }),
  });
  renderIndex();
  fireEvent.click(await screen.findByRole("button", { name: strings.selection.toggle }));
  fireEvent.click(await screen.findByRole("checkbox", { name: strings.selection.selectPart(MOTOR_MOUNT.name) }));
  fireEvent.click(screen.getByRole("button", { name: strings.selection.exportBundle }));
  await screen.findByText(message);

  fireEvent.click(screen.getByRole("checkbox", { name: strings.selection.selectPart(HEX_NUT.name) }));
  await waitFor(() => expect(screen.queryByText(message)).toBeNull());
});

test("a drop while a bundle imports is refused with a sentence, not uploaded beside it", async () => {
  vi.mocked(uploadFiles).mockReset();
  vi.mocked(importBundle).mockReset();
  vi.mocked(importBundle).mockReturnValue(new Promise(() => {}));
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])) });
  renderIndex();
  const bundle = await waitFor(() => {
    const input = document.querySelector('input[accept=".zip,application/zip"]');
    expect(input).not.toBeNull();
    return input as HTMLInputElement;
  });
  fireEvent.change(bundle, { target: { files: [new File(["PK"], "fixture-plates.zip")] } });
  await waitFor(() => expect(importBundle).toHaveBeenCalledTimes(1));

  // A real drop on the window, through DropOverlay's own handler, not the folder picker beside it.
  const vee = new File(["solid vee\nendsolid vee\n"], "vee-block-40x30-vb-4012.stl");
  const entry = { isFile: true, isDirectory: false, fullPath: `/${vee.name}`, file: (done: (f: File) => void) => done(vee) };
  fireEvent.drop(window, { dataTransfer: { types: ["Files"], items: [{ webkitGetAsEntry: () => entry }] } });

  expect(await screen.findByText(strings.upload.busyImport)).toBeDefined();
  expect(uploadFiles).not.toHaveBeenCalled();
  fireEvent.change(bundle, { target: { files: [new File(["PK"], "jaw-set.zip")] } });
  expect(importBundle).toHaveBeenCalledTimes(1);
  vi.mocked(importBundle).mockReset();
});

test("a bundle chosen while an upload runs is refused, and neither transfer can be opened beside the other", async () => {
  vi.mocked(uploadFiles).mockReset();
  vi.mocked(uploadFiles).mockReturnValue(new Promise(() => {}));
  vi.mocked(importBundle).mockReset();
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])) });
  renderIndex();
  await waitFor(() => expect(document.querySelector("input[webkitdirectory]")).not.toBeNull());
  fireEvent.change(document.querySelector("input[webkitdirectory]") as HTMLInputElement, {
    target: { files: [new File(["solid vee\nendsolid vee\n"], "vee-block-40x30-vb-4012.stl")] },
  });
  await waitFor(() => expect(uploadFiles).toHaveBeenCalledTimes(1));

  const menu = await openMenu(strings.toolbar.library);
  expect(within(menu).getByRole("button", { name: strings.toolbar.importBundle })).toHaveProperty("disabled", true);
  const bundle = document.querySelector('input[accept=".zip,application/zip"]') as HTMLInputElement;
  fireEvent.change(bundle, { target: { files: [new File(["PK"], "fixture-plates.zip")] } });

  expect(await screen.findByText(strings.upload.busy)).toBeDefined();
  expect(importBundle).not.toHaveBeenCalled();
  vi.mocked(uploadFiles).mockReset();
});

test("Upload cannot be opened while a bundle imports", async () => {
  vi.mocked(importBundle).mockReset();
  vi.mocked(importBundle).mockReturnValue(new Promise(() => {}));
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])) });
  renderIndex();
  const upload = await screen.findByRole("button", { name: strings.toolbar.upload });
  expect(upload).toHaveProperty("disabled", false);
  const bundle = document.querySelector('input[accept=".zip,application/zip"]') as HTMLInputElement;
  fireEvent.change(bundle, { target: { files: [new File(["PK"], "fixture-plates.zip")] } });
  await waitFor(() => expect(importBundle).toHaveBeenCalledTimes(1));

  await waitFor(() => expect(upload).toHaveProperty("disabled", true));
  vi.mocked(importBundle).mockReset();
});

test("Scan and Import bundle close the library menu, as its other entries do", async () => {
  stubFetch({ healthz: ok(HEALTHY), parts: ok(page([])), scan: pending });
  renderIndex();
  const menu = await openMenu(strings.toolbar.library);
  const hidePopover = vi.fn();
  Object.assign(menu, { hidePopover });

  fireEvent.click(within(menu).getByRole("button", { name: strings.scan.start }));
  expect(hidePopover).toHaveBeenCalledTimes(1);
  fireEvent.click(within(menu).getByRole("button", { name: strings.toolbar.importBundle }));
  expect(hidePopover).toHaveBeenCalledTimes(2);
});

/** A bundle the server will not make is refused on the grid, in its words, and nothing downloads. */
test("a bundle the server refuses says why and downloads nothing", async () => {
  const message =
    "These parts come to 4400000000 bytes as a bundle, and a bundle stops short of 4 GiB. Export them in several smaller bundles.";
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    bundlePlan: async (): Promise<StubResponse> => ({
      ok: false,
      status: 413,
      json: async () => ({ message }),
    }),
  });
  const submit = vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(() => {});
  renderIndex();
  fireEvent.click(await screen.findByRole("button", { name: strings.selection.toggle }));
  fireEvent.click(
    await screen.findByRole("checkbox", { name: strings.selection.selectPart(MOTOR_MOUNT.name) }),
  );
  fireEvent.click(screen.getByRole("button", { name: strings.selection.exportBundle }));

  expect(await screen.findByText(message)).toBeTruthy();
  expect(submit).not.toHaveBeenCalled();
  submit.mockRestore();
});

/**
 * Choosing an item that opens a dialog closes the library menu. The menu is a native popover, which a click inside
 * it never dismisses, and the dialog is drawn outside it, so the menu stayed open beside the dialog.
 */
test.each([
  strings.libraries.create,
  strings.fields.menu,
  strings.densities.menu,
])("choosing %s from the library menu closes the menu", async (item) => {
  stubFetch({
    healthz: ok(HEALTHY),
    parts: ok(page([MOTOR_MOUNT])),
    libraries: ok([SEEDED_LIBRARY_ROW]),
  });
  renderIndex();
  const menu = await openMenu(strings.toolbar.library);
  const hide = vi.fn();
  menu.hidePopover = hide;

  fireEvent.click(await within(menu).findByRole("button", { name: item }));
  expect(hide).toHaveBeenCalledTimes(1);
  expect(await screen.findByRole("dialog")).toBeDefined();
});
