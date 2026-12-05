import { normalizeUsername, placeholderEmail } from './username'
import { readStoredValue, removeStoredValue, writeStoredValue } from './safe-storage'

export const SUPABASE_URL = 'https://xecdfgxbcmltubkwlbah.supabase.co'
export const SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_SST_ki3R2BGn47v-to8vOw_K3oXnM9T'

export async function createRealtimeClient() {
  const { createClient } = await import('@supabase/supabase-js')
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
    accessToken: async () => (await getSession())?.access_token ?? null,
  })
}

const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/handle-chat`
const SESSION_KEY = 'handle.supabase.session.v1'
const DEVICE_KEY = 'handle.device.installation.v2'
const APP_BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export function appPath(path: string) {
  const suffix = path.startsWith('/') ? path : `/${path}`
  return `${APP_BASE_PATH}${suffix}`
}
const MAX_MEDIA_SIZE = 50 * 1024 * 1024
const MAX_AVATAR_SIZE = 5 * 1024 * 1024

const MEDIA_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'mp4',
  'audio/mpeg': 'mpeg',
  'audio/wav': 'wav',
  'application/pdf': 'pdf',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
}

export type Profile = {
  id: string
  name: string
  username: string
  image: string | null
  about: string
  isAdmin?: boolean
}

type Session = {
  access_token: string
  refresh_token: string
  expires_at: number
  user: {
    id: string
    user_metadata?: { username?: string; name?: string }
  }
}

export class SupabaseError extends Error {
  constructor(
    public code: string,
    public status = 400,
    public details: Record<string, unknown> = {},
  ) {
    super(code)
  }
}

function getDeviceId() {
  const existing = readStoredValue(DEVICE_KEY)
  if (existing && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(existing)) {
    return existing
  }
  const id = crypto.randomUUID()
  writeStoredValue(DEVICE_KEY, id)
  return id
}

function isAuthPage(pathname: string) {
  const normalized = pathname.replace(/\/+$/, '') || '/'
  return [appPath('/sign-in'), appPath('/sign-up')].some((path) => normalized === path)
}

function redirectToSignIn() {
  if (typeof window === 'undefined') return
  removeStoredValue(SESSION_KEY)
  if (!isAuthPage(window.location.pathname)) window.location.replace(appPath('/sign-in'))
}

function redirectToRestriction(result: Record<string, unknown>) {
  if (typeof window === 'undefined') return
  const type = result.error === 'DEVICE_BANNED' ? 'device' : 'account'
  const query = new URLSearchParams({ type })
  if (typeof result.expiresAt === 'string') query.set('expiresAt', result.expiresAt)
  window.location.replace(appPath(`/blocked?${query.toString()}`))
}

function readSession(): Session | null {
  try {
    const raw = readStoredValue(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as Partial<Session>
    if (
      typeof session.access_token !== 'string' ||
      typeof session.refresh_token !== 'string' ||
      !session.user?.id
    ) {
      removeStoredValue(SESSION_KEY)
      return null
    }
    return {
      ...session,
      expires_at:
        typeof session.expires_at === 'number'
          ? session.expires_at
          : Math.floor(Date.now() / 1000) + 3600,
    } as Session
  } catch {
    removeStoredValue(SESSION_KEY)
    return null
  }
}

function saveSession(session: Omit<Session, 'expires_at'> & { expires_at?: number; expires_in?: number }) {
  const expiresAt =
    session.expires_at ??
    Math.floor(Date.now() / 1000) + (session.expires_in ?? 3600)
  writeStoredValue(SESSION_KEY, JSON.stringify({ ...session, expires_at: expiresAt }))
}

let refreshInFlight: Promise<Session | null> | null = null

const REFRESH_LOCK = 'handle.supabase.refreshLock.v1'

// Two tabs refreshing at the same moment used to rotate the refresh token twice: the
// loser got signed out. One tab refreshes, the others wait and then reuse its result.
async function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined
  if (locks?.request) return locks.request(REFRESH_LOCK, task) as Promise<T>
  const owner = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (!readStoredValue(REFRESH_LOCK)) {
      writeStoredValue(REFRESH_LOCK, owner)
      if (readStoredValue(REFRESH_LOCK) === owner) {
        try {
          return await task()
        } finally {
          if (readStoredValue(REFRESH_LOCK) === owner) removeStoredValue(REFRESH_LOCK)
        }
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
  return task()
}

async function refreshSession(session: Session): Promise<Session | null> {
  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
    {
      method: 'POST',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    },
  )
  if (!response.ok) {
    if (response.status >= 500) {
      throw new SupabaseError('SESSION_REFRESH_FAILED', response.status)
    }
    removeStoredValue(SESSION_KEY)
    return null
  }
  const renewed = await response.json()
  saveSession(renewed)
  return readSession()
}

export async function getSession(): Promise<Session | null> {
  if (!pendingRevokeChecked) {
    pendingRevokeChecked = true
    void finishPendingRevoke()
  }
  const session = readSession()
  if (!session) return null
  if (session.expires_at > Math.floor(Date.now() / 1000) + 60) return session

  if (!refreshInFlight) {
    refreshInFlight = withRefreshLock(async () => {
      const current = readSession()
      const stillValid = (candidate: Session | null) =>
        Boolean(candidate) && (candidate as Session).expires_at > Math.floor(Date.now() / 1000) + 60
      if (stillValid(current)) return current
      return refreshSession(current ?? session)
    }).finally(() => {
      refreshInFlight = null
    })
  }
  return refreshInFlight
}

export async function signOutOtherSessions() {
  const session = await getSession()
  if (!session) throw new SupabaseError('UNAUTHORIZED', 401)
  const response = await fetch(`${SUPABASE_URL}/auth/v1/logout?scope=others`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${session.access_token}`,
    },
  })
  if (!response.ok) {
    throw new SupabaseError(response.status === 401 ? 'UNAUTHORIZED' : 'GENERIC', response.status)
  }
}

async function passwordSignIn(username: string, password: string) {
  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: 'POST',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: placeholderEmail(normalizeUsername(username)),
        password,
      }),
    },
  )
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new SupabaseError('INVALID_CREDENTIALS', response.status)
  saveSession(result)
}

export async function signInWithUsername(username: string, password: string) {
  await passwordSignIn(username, password)
}

export async function createAccount(
  username: string,
  name: string,
  password: string,
) {
  const response = await fetch(FUNCTION_URL, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json',
      'x-device-id': getDeviceId(),
    },
    body: JSON.stringify({
      action: 'sign-up',
      username: normalizeUsername(username),
      name,
      password,
    }),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    if (result?.error === 'DEVICE_BANNED' || result?.error === 'ACCOUNT_BANNED') {
      redirectToRestriction(result)
    }
    throw new SupabaseError(result?.error ?? 'SIGN_UP_FAILED', response.status)
  }
  await passwordSignIn(username, password)
}

const PENDING_REVOKE_KEY = 'handle.supabase.pendingRevoke.v1'

// Revokes the refresh tokens for every session on the account, not only this browser.
// An access token that was already issued stays valid until it expires (an hour by default):
// this call does not revoke it, so it is the refresh token that is guaranteed dead.
async function revokeSession(accessToken: string): Promise<boolean> {
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/logout?scope=global`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${accessToken}`,
      },
    })
    return response.ok || response.status === 401 || response.status === 403
  } catch {
    return false
  }
}

export async function signOut() {
  let session: Session | null = null
  try {
    session = await getSession()
  } catch {
    // A stale or unreachable session must not prevent local sign-out.
  }
  if (session) {
    let revoked = await revokeSession(session.access_token)
    if (!revoked) {
      await new Promise((resolve) => setTimeout(resolve, 700))
      revoked = await revokeSession(session.access_token)
    }
    if (!revoked) {
      // Offline or the server refused: remember it and try again on the next load while
      // the token is still valid, so the server does not keep a live token behind us.
      writeStoredValue(
        PENDING_REVOKE_KEY,
        JSON.stringify({ access_token: session.access_token, expires_at: session.expires_at }),
      )
    }
  }
  removeStoredValue(SESSION_KEY)
}

let pendingRevokeChecked = false

export async function finishPendingRevoke() {
  const raw = readStoredValue(PENDING_REVOKE_KEY)
  if (!raw) return
  try {
    const pending = JSON.parse(raw) as { access_token?: string; expires_at?: number }
    if (!pending.access_token || (pending.expires_at ?? 0) < Math.floor(Date.now() / 1000)) {
      removeStoredValue(PENDING_REVOKE_KEY)
      return
    }
    if (await revokeSession(pending.access_token)) removeStoredValue(PENDING_REVOKE_KEY)
  } catch {
    removeStoredValue(PENDING_REVOKE_KEY)
  }
}

export async function edgeRequest<T>(payload: Record<string, unknown>): Promise<T> {
  const session = payload.action === 'sign-up' ? null : await getSession()
  if (payload.action !== 'sign-up' && !session) {
    redirectToSignIn()
    throw new SupabaseError('UNAUTHORIZED', 401)
  }

  const headers: Record<string, string> = {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    'Content-Type': 'application/json',
    'x-device-id': getDeviceId(),
  }
  if (session) headers.Authorization = `Bearer ${session.access_token}`

  const response = await fetch(FUNCTION_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const code = result?.error ?? 'GENERIC'
    if (code === 'DEVICE_BANNED' || code === 'ACCOUNT_BANNED') {
      redirectToRestriction(result)
    } else if (response.status === 401) {
      redirectToSignIn()
    }
    throw new SupabaseError(code, response.status, result ?? {})
  }
  return result as T
}

function encodeObjectPath(path: string) {
  return path.split('/').map(encodeURIComponent).join('/')
}

function uploadExtension(file: File, allowedTypes: string[]) {
  if (!allowedTypes.includes(file.type)) {
    throw new SupabaseError('INVALID_MEDIA', 400)
  }
  return MEDIA_EXTENSIONS[file.type]
}

function tusEndpoint() {
  const projectRef = new URL(SUPABASE_URL).hostname.split('.')[0]
  return `https://${projectRef}.storage.supabase.co/storage/v1/upload/resumable`
}

function base64Metadata(value: string) {
  return btoa(value)
}

async function uploadTusFile(file: File, path: string, session: Session) {
  const metadata = [
    `bucketName ${base64Metadata('chat-media')}`,
    `objectName ${base64Metadata(path)}`,
    `contentType ${base64Metadata(file.type)}`,
    `cacheControl ${base64Metadata('3600')}`,
  ].join(',')
  const created = await fetch(tusEndpoint(), {
    method: 'POST',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${session.access_token}`,
      'Tus-Resumable': '1.0.0',
      'Upload-Length': String(file.size),
      'Upload-Metadata': metadata,
    },
  })
  if (!created.ok) {
    throw new SupabaseError(
      created.status === 413 ? 'MEDIA_TOO_LARGE' : 'UPLOAD_FAILED',
      created.status,
    )
  }

  const location = created.headers.get('Location')
  if (!location) throw new SupabaseError('UPLOAD_FAILED', 500)
  const uploadUrl = new URL(location, tusEndpoint()).toString()
  let offset = Number(created.headers.get('Upload-Offset') ?? 0)

  while (offset < file.size) {
    const chunkEnd = Math.min(offset + 6 * 1024 * 1024, file.size)
    const response = await fetch(uploadUrl, {
      method: 'PATCH',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${session.access_token}`,
        'Tus-Resumable': '1.0.0',
        'Upload-Offset': String(offset),
        'Content-Type': 'application/offset+octet-stream',
      },
      body: file.slice(offset, chunkEnd),
    })
    if (!response.ok) {
      throw new SupabaseError(
        response.status === 413 ? 'MEDIA_TOO_LARGE' : 'UPLOAD_FAILED',
        response.status,
      )
    }
    const nextOffset = Number(response.headers.get('Upload-Offset'))
    if (!Number.isFinite(nextOffset) || nextOffset <= offset) {
      throw new SupabaseError('UPLOAD_FAILED', 500)
    }
    offset = nextOffset
  }
}

async function deleteStorageObject(
  bucket: string,
  path: string,
  session: Session,
) {
  try {
    await fetch(
      `${SUPABASE_URL}/storage/v1/object/${bucket}/${encodeObjectPath(path)}`,
      {
        method: 'DELETE',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${session.access_token}`,
        },
      },
    )
  } catch {
    // A failed cleanup does not change the message/profile request result.
  }
}

export async function sendChatMedia<T>(
  conversationId: number,
  file: File,
  body: string,
  replyToId?: number | null,
  viewOnce = false,
): Promise<T> {
  if (file.size > MAX_MEDIA_SIZE) {
    throw new SupabaseError('MEDIA_TOO_LARGE', 413)
  }
  const extension = uploadExtension(file, Object.keys(MEDIA_EXTENSIONS))
  const session = await getSession()
  if (!session) throw new SupabaseError('UNAUTHORIZED', 401)

  const mediaPath = `${conversationId}/${session.user.id}/${crypto.randomUUID()}.${extension}`
  await uploadTusFile(file, mediaPath, session)
  try {
    const result = await edgeRequest<{ message: T }>({
      action: 'send-media',
      conversationId,
      body,
      mediaPath,
      mediaType: file.type,
      mediaName: file.name.slice(0, 255),
      replyToId: replyToId ?? null,
      viewOnce,
    })
    return result.message
  } catch (error) {
    await deleteStorageObject('chat-media', mediaPath, session)
    throw error
  }
}

export async function uploadAvatar(file: File, userId: string) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new SupabaseError('INVALID_IMAGE', 400)
  }
  if (file.size > MAX_AVATAR_SIZE) {
    throw new SupabaseError('IMAGE_TOO_LARGE', 413)
  }
  const session = await getSession()
  if (!session || session.user.id !== userId) {
    throw new SupabaseError('UNAUTHORIZED', 401)
  }

  const extension = MEDIA_EXTENSIONS[file.type]
  const path = `${userId}/${crypto.randomUUID()}.${extension}`
  const response = await fetch(
    `${SUPABASE_URL}/storage/v1/object/avatars/${encodeObjectPath(path)}`,
    {
      method: 'POST',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': file.type,
        'cache-control': '3600',
        'x-upsert': 'false',
      },
      body: file,
    },
  )
  if (!response.ok) {
    throw new SupabaseError(
      response.status === 413 ? 'IMAGE_TOO_LARGE' : 'UPLOAD_FAILED',
      response.status,
    )
  }
  return path
}

export async function uploadStatusMedia(file: File, userId: string) {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'].includes(file.type)) {
    throw new SupabaseError('INVALID_MEDIA', 400)
  }
  if (file.size > MAX_MEDIA_SIZE) throw new SupabaseError('MEDIA_TOO_LARGE', 413)
  const session = await getSession()
  if (!session || session.user.id !== userId) throw new SupabaseError('UNAUTHORIZED', 401)
  const path = `status/${userId}/${crypto.randomUUID()}.${MEDIA_EXTENSIONS[file.type]}`
  await uploadTusFile(file, path, session)
  return path
}

export async function chatRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const requestUrl = new URL(path, window.location.origin)
  const method = init?.method?.toUpperCase() ?? 'GET'
  const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {}
  let payload: Record<string, unknown>

  if (requestUrl.pathname === '/api/statuses') {
    payload = { action: 'list-statuses' }
  } else if (requestUrl.pathname === '/api/conversations') {
    payload =
      method === 'POST'
        ? { action: 'start-conversation', username: body.username }
        : { action: 'list-conversations' }
  } else if (requestUrl.pathname === '/api/users') {
    payload = {
      action: 'search-users',
      query: requestUrl.searchParams.get('q') ?? '',
    }
  } else {
    const match = requestUrl.pathname.match(
      /^\/api\/conversations\/(\d+)\/messages$/,
    )
    if (!match) throw new SupabaseError('NOT_FOUND', 404)
    payload =
      method === 'POST'
        ? {
            action: 'send-message',
            conversationId: Number(match[1]),
            body: body.body,
            replyToId: body.replyToId ?? null,
          }
        : {
            action: 'get-messages',
            conversationId: Number(match[1]),
          }
  }

  return edgeRequest<T>(payload)
}
