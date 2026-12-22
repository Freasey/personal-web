import 'server-only'

import { getSql } from '@/lib/db'

// A TOTP code is only 6 digits, so guesses must be capped. The per-IP limit
// stops a single client; the global one stops guessing spread over many IPs.
const MAX_PER_IP = 5 // per 15 minutes
const MAX_GLOBAL = 30 // per 24 hours

/** Records an attempt and returns whether it may proceed. */
export const registerLoginAttempt = async (ip: string): Promise<boolean> => {
  const sql = getSql()

  // Separate statements on purpose: the insert must be committed before the
  // count so that concurrent attempts see each other.
  await sql`insert into login_attempts (ip_address) values (${ip})`
  const rows = (await sql`
    select
      count(*) filter (where ip_address = ${ip} and created_at > now() - interval '15 minutes') as by_ip,
      count(*) as total
    from login_attempts
    where created_at > now() - interval '24 hours'
  `) as Array<{ by_ip: string; total: string }>

  const allowed = Number(rows[0].by_ip) <= MAX_PER_IP && Number(rows[0].total) <= MAX_GLOBAL
  if (!allowed) {
    // Blocked requests test no code. Dropping them keeps a flood from growing
    // the table or extending the lockout.
    await sql`
      delete from login_attempts
      where id = (select max(id) from login_attempts where ip_address = ${ip})`
  }
  return allowed
}

/** Forgets this IP's attempts after a successful login, and prunes old rows. */
export const clearLoginAttempts = async (ip: string): Promise<void> => {
  const sql = getSql()
  await sql`
    delete from login_attempts
    where ip_address = ${ip} or created_at < now() - interval '24 hours'`
}
