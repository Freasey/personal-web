import { NextResponse } from 'next/server'
import { clearLoginAttempts, registerLoginAttempt } from '@/lib/auth/login-guard'
import { verifyTotp } from '@/lib/auth/totp'
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  createSessionCookie,
} from '@/lib/auth/session'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const secret = process.env.TOTP_SECRET
  if (!secret) {
    return NextResponse.json(
      { error: 'Server is missing TOTP_SECRET configuration.' },
      { status: 500 },
    )
  }

  let body: { code?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const code = typeof body.code === 'string' ? body.code : ''
  if (!code) {
    return NextResponse.json({ error: 'Code is required.' }, { status: 400 })
  }

  // Counted before the code is checked, so parallel guesses cannot slip through.
  // Fails closed: without the counter there is no brute-force protection.
  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown'
  let allowed: boolean
  try {
    allowed = await registerLoginAttempt(ip)
  } catch (error) {
    console.error('Login guard failed:', error)
    return NextResponse.json({ error: 'Login is temporarily unavailable.' }, { status: 503 })
  }
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Try again later.' },
      { status: 429, headers: { 'Retry-After': '900' } },
    )
  }

  const isValid = verifyTotp({ secret, token: code })
  if (!isValid) {
    return NextResponse.json({ error: 'Invalid code.' }, { status: 401 })
  }

  await clearLoginAttempts(ip).catch((error) => console.error('Clear attempts failed:', error))

  const sessionValue = await createSessionCookie()
  const response = NextResponse.json({ ok: true })
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: sessionValue,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
  return response
}
