import { afterEach, expect, test, vi } from 'vitest'

// The real module: `test-setup.ts` stubs the gate for every page test.
const session = await vi.importActual<typeof import('./session')>('./session')

afterEach(() => {
  vi.unstubAllGlobals()
  session.forgetSession()
})

function answer(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

test('the gate sends nobody to setup, a stranger to sign in, and asks once for a signed-in person', async () => {
  const fetchMock = vi.fn(async () => answer(409, { code: 'setup_required' }))
  vi.stubGlobal('fetch', fetchMock)
  expect(await session.gate('/')).toBe(session.SETUP_PATH)
  // The two doorways never ask.
  expect(await session.gate(session.SETUP_PATH)).toBeNull()
  expect(fetchMock).toHaveBeenCalledTimes(1)

  fetchMock.mockImplementation(async () => answer(401, { code: 'signed_out' }))
  expect(await session.gate('/dashboard')).toBe(session.LOGIN_PATH)

  fetchMock.mockImplementation(async () =>
    answer(200, { id: '01931b6e-0000-7000-8000-00000000a001', username: 'lena', displayName: null, isAdmin: true, homeLibrary: null }),
  )
  expect(await session.gate('/')).toBeNull()
  expect(await session.gate('/tags')).toBeNull()
  expect(fetchMock).toHaveBeenCalledTimes(3)
})

/** H1: a member opened the admin's library, the seeded one, and was told it does not exist. */
test('a page opens the library the session names, and the seeded one only where nobody signed in', async () => {
  const { DEFAULT_LIBRARY_ID } = await import('./api')
  expect(session.homeLibrary()).toBe(DEFAULT_LIBRARY_ID)
  const own = '0192a8f4-7c1e-7d40-9b3a-5e2f61c0e001'
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      answer(200, { id: '0192a8f4-7c1e-7d40-9b3a-5e2f61c0d812', username: 'ayse', displayName: 'Ayşe Kaya', isAdmin: false, homeLibrary: own }),
    ),
  )
  expect(await session.gate('/')).toBeNull()
  expect(session.homeLibrary()).toBe(own)
  // Signed out, the next person's answer is asked for, not this one's kept.
  session.forgetSession()
  expect(session.homeLibrary()).toBe(DEFAULT_LIBRARY_ID)
})

test('an api answer that says the session ended sends the person to sign in', async () => {
  const go = vi.fn()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url === '/api/libraries' ? answer(401, { code: 'signed_out' }) : answer(401, { code: 'wrong_password' }),
    ),
  )
  session.watchSession(go)
  await fetch('/api/libraries')
  expect(go).toHaveBeenCalledWith(session.LOGIN_PATH)
  // A wrong password on the sign-in page is that page's to say, not a redirect.
  go.mockClear()
  await fetch('/api/session', { method: 'POST' })
  expect(go).not.toHaveBeenCalled()
})

/** A43: a session that ended mid-page came back to the grid, not to the page it ended on. */
test('the sign-in page is told where the session ended, and goes back there only on this site', async () => {
  const go = vi.fn()
  vi.stubGlobal('fetch', vi.fn(async () => answer(401, { code: 'signed_out' })))
  window.history.pushState({}, '', '/tags/dragon?format=stl')
  session.watchSession(go)
  await fetch('/api/tags')
  expect(go).toHaveBeenCalledWith('/login?next=%2Ftags%2Fdragon%3Fformat%3Dstl')
  window.history.pushState({}, '', '/')

  expect(session.afterSignIn('/tags/dragon?format=stl')).toBe('/tags/dragon?format=stl')
  const refused = [null, '', '//evil.example', '/\\evil.example', '/\t/evil.example', '/\n/evil.example']
  refused.push('https://evil.example', '/login', '/login?next=/tags')
  for (const next of refused) {
    expect(session.afterSignIn(next), String(next)).toBe('/')
  }
})

/** A43: signing out forgot the session before the server had ended it. */
test('a sign-out the server did not confirm throws', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 502 })))
  await expect(session.signOut()).rejects.toThrow()
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })))
  await expect(session.signOut()).resolves.toBeUndefined()
})

/** A43: a proxy's 502 on sign-in showed "sign-in returned 502" on the sign-in page, as a refusal. */
test('a failure without a sentence is not a refusal', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('Bad Gateway', { status: 502 })))
  const error = await session.signIn({ username: 'lena', password: 'correct horse' }).catch((e: unknown) => e)
  expect(error).toBeInstanceOf(Error)
  expect(error).not.toBeInstanceOf(session.Refused)
  vi.stubGlobal('fetch', vi.fn(async () => answer(401, { message: 'That username and password do not match.', code: 'wrong_password' })))
  const refused = await session.signIn({ username: 'lena', password: 'wrong' }).catch((e: unknown) => e)
  expect(refused).toBeInstanceOf(session.Refused)
})
