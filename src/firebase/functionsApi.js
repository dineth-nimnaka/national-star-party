import { httpsCallable } from 'firebase/functions'
import { functions } from './config'

/** Super Admin only — creates a Firebase Auth user + admins/{uid} doc + custom claim. */
export async function createAdminUser({ name, email, password, role }) {
  const fn = httpsCallable(functions, 'createAdminUser')
  const res = await fn({ name, email, password, role })
  return res.data
}

/** Super Admin only — re-sends a student's QR code email. */
export async function resendQrEmail(studentToken) {
  const fn = httpsCallable(functions, 'resendQrEmail')
  const res = await fn({ studentToken })
  return res.data
}

/** Super Admin only — re-sends a student's QR code SMS via Notify.lk. */
export async function resendQrSms(studentToken) {
  const fn = httpsCallable(functions, 'resendQrSms')
  const res = await fn({ studentToken })
  return res.data
}

/** Super Admin only — re-sends all failed emails with rate-limiting throttling. */
export async function resendFailedEmailsBatch() {
  const fn = httpsCallable(functions, 'resendFailedEmailsBatch')
  const res = await fn()
  return res.data
}

/** Super Admin only — sends a live test SMS via Notify.lk backend. */
export async function sendTestSms({ phone, userId, apiKey, senderId, message }) {
  const fn = httpsCallable(functions, 'sendTestSms')
  const res = await fn({ phone, userId, apiKey, senderId, message })
  return res.data
}

/** Super Admin only — deletes an admin's Auth user + admins/{uid} document. */
export async function deleteAdminUser(uid) {
  const fn = httpsCallable(functions, 'deleteAdminUser')
  const res = await fn({ uid })
  return res.data
}
