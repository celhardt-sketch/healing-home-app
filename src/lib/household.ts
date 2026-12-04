import { getAuthToken } from './authToken'

const API_URL = import.meta.env.VITE_API_URL || ''

export interface HouseholdPerson {
  name: string
  email: string
  role: 'owner' | 'co_caregiver'
}

export interface HouseholdSummary {
  role: 'owner' | 'co_caregiver'
  people: HouseholdPerson[]
  pending_invite: { email: string; expires_at: string } | null
  can_invite: boolean
  max_co_caregivers: number
}

export interface InviteCreated {
  token: string
  invite_path: string
  email_sent: boolean
  expires_at: string
  invite_email: string
}

export interface InvitePreview {
  state: string
  inviter_name?: string
  invite_email?: string
  expires_at?: string
}

function token(): string {
  return getAuthToken() || ''
}

async function readError(res: Response, fallback: string): Promise<string> {
  const body = await res.json().catch(() => ({}))
  const detail = body?.detail
  return typeof detail === 'string' && detail ? detail : fallback
}

export async function fetchHousehold(): Promise<HouseholdSummary> {
  const res = await fetch(`${API_URL}/api/household`, {
    headers: { Authorization: `Bearer ${token()}` },
  })
  if (!res.ok) throw new Error(await readError(res, 'Could not load caregivers.'))
  return res.json()
}

export async function createInvite(email: string): Promise<InviteCreated> {
  const res = await fetch(`${API_URL}/api/household/invite`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token()}`,
    },
    body: JSON.stringify({ email }),
  })
  if (!res.ok) throw new Error(await readError(res, 'Could not create the invite.'))
  return res.json()
}

export async function revokeInvite(): Promise<void> {
  const res = await fetch(`${API_URL}/api/household/invite`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token()}` },
  })
  if (!res.ok) throw new Error(await readError(res, 'Could not revoke the invite.'))
}

export async function removeCoCaregiver(): Promise<void> {
  const res = await fetch(`${API_URL}/api/household/member`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token()}` },
  })
  if (!res.ok) throw new Error(await readError(res, 'Could not remove the co-caregiver.'))
}

export async function leaveHousehold(): Promise<void> {
  const res = await fetch(`${API_URL}/api/household/leave`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}` },
  })
  if (!res.ok) throw new Error(await readError(res, 'Could not leave the household.'))
}

export async function previewInvite(inviteToken: string): Promise<InvitePreview> {
  const res = await fetch(`${API_URL}/api/household/invite/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: inviteToken }),
  })
  if (!res.ok) throw new Error(await readError(res, 'Could not open this invite.'))
  return res.json()
}

export async function acceptInvite(inviteToken: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/household/accept`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token()}`,
    },
    body: JSON.stringify({ token: inviteToken }),
  })
  if (!res.ok) throw new Error(await readError(res, 'Could not accept this invite.'))
}

/** Build the link on this site, so a preview tester is not sent to the live app. */
export function inviteLink(invitePath: string): string {
  if (!invitePath.startsWith('/invite/')) return ''
  return `${window.location.origin}${invitePath}`
}
