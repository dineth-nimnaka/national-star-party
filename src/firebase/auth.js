import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from './config'

/**
 * Signs an admin in with email/password.
 */
export async function signIn(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
  return cred.user
}

export function signOut() {
  return firebaseSignOut(auth)
}

export async function fetchAdminProfile(uid) {
  const snap = await getDoc(doc(db, 'admins', uid))
  if (!snap.exists()) return null
  return { uid, ...snap.data() }
}

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  REGISTRATION_ADMIN: 'registration_admin',
  MEAL_ADMIN: 'meal_admin',
  GATE_ADMIN: 'gate_admin',
  CERTIFICATE_ADMIN: 'certificate_admin'
}

export const ROLE_LABELS = {
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.REGISTRATION_ADMIN]: 'Registration Admin',
  [ROLES.MEAL_ADMIN]: 'Meal Admin',
  [ROLES.GATE_ADMIN]: 'Gate Control Admin',
  [ROLES.CERTIFICATE_ADMIN]: 'Certificate Admin'
}

/** Where each role lands after login. */
export const ROLE_HOME = {
  [ROLES.SUPER_ADMIN]: '/admin',
  [ROLES.REGISTRATION_ADMIN]: '/registration/scanner',
  [ROLES.MEAL_ADMIN]: '/meals/scanner',
  [ROLES.GATE_ADMIN]: '/gate/scanner',
  [ROLES.CERTIFICATE_ADMIN]: '/certificate/scanner'
}
