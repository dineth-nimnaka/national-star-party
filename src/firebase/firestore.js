import { v4 as uuidv4 } from 'uuid'
import {
  collection,
  doc,
  writeBatch,
  serverTimestamp,
  updateDoc,
  setDoc,
  getDoc,
  getDocs,
  where,
  onSnapshot,
  increment,
  arrayUnion,
  query,
  orderBy,
  deleteDoc
} from 'firebase/firestore'
import { db } from './config'

export const MAX_MEALS = 3
export const STUDENTS_COLLECTION = 'students'
const CHUNK_SIZE = 450 // stay under Firestore's 500-write batch limit

export function generateToken() {
  return uuidv4()
}

/**
 * Builds a brand-new student record shape. The doc ID *is* the QR token,
 * so scanning a QR code is a direct, zero-query doc lookup (doc(db,
 * 'students', token)) — important for speed and for working offline,
 * since a direct-by-ID read can be served from the local cache instantly.
 */
function buildStudentRecord({ name, email, phone, institution, category }, { registeredVia, checkedInImmediately, adminUid, defaultCategory = 'regular' }) {
  const token = generateToken()
  const finalCategory = (category || defaultCategory || 'regular').toLowerCase() === 'vip' ? 'vip' : 'regular'
  return {
    token,
    record: {
      name: (name || '').trim(),
      email: (email || '').trim().toLowerCase(),
      phone: (phone || '').trim(),
      institution: (institution || '').trim(),
      category: finalCategory, // 'regular' | 'vip'
      qrToken: token,
      isCheckedIn: !!checkedInImmediately,
      checkInTimestamp: checkedInImmediately ? serverTimestamp() : null,
      checkedInBy: checkedInImmediately ? adminUid || null : null,
      mealsRedeemed: 0,
      mealLogs: [],
      registeredVia, // 'csv' | 'onsite'
      emailStatus: 'pending', // 'pending' | 'sent' | 'failed'
      earlyExit: false,
      earlyExitAt: null,
      certificateIssued: false,
      certificateIssuedAt: null,
      certificateAdminUid: null,
      createdAt: serverTimestamp()
    }
  }
}

/**
 * Bulk-writes CSV-imported students in batches of <=450. Each write
 * triggers the `onStudentCreated` Cloud Function (Firestore trigger),
 * which generates the QR image and emails it — so bulk dispatch is just
 * "create the docs" from the client; the fan-out send happens server-side
 * and won't block the browser tab or time out on large lists.
 */
export async function createStudentsBatch(rows, onProgress, defaultCategory = 'regular') {
  const chunks = []
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    chunks.push(rows.slice(i, i + CHUNK_SIZE))
  }

  let written = 0
  const tokens = []
  for (const chunk of chunks) {
    const batch = writeBatch(db)
    for (const row of chunk) {
      const { token, record } = buildStudentRecord(row, { registeredVia: 'csv', defaultCategory })
      batch.set(doc(db, STUDENTS_COLLECTION, token), record)
      tokens.push(token)
    }
    await batch.commit()
    written += chunk.length
    onProgress?.(written, rows.length)
  }
  return tokens
}

/** On-site walk-in registration: saved + auto checked-in in one write. */
export async function createOnsiteStudent(data, adminUid) {
  const { token, record } = buildStudentRecord(data, {
    registeredVia: 'onsite',
    checkedInImmediately: true,
    adminUid
  })
  await writeBatchSingle(token, record)
  return token
}

async function writeBatchSingle(token, record) {
  const batch = writeBatch(db)
  batch.set(doc(db, STUDENTS_COLLECTION, token), record)
  await batch.commit()
}

/** One-off lookup by token, e.g. for admin search. Falls back to cache when offline. */
export async function getStudent(token) {
  const snap = await getDoc(doc(db, STUDENTS_COLLECTION, token))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

/**
 * Live subscription to the whole roster. This both (a) powers the
 * analytics dashboard in real time and (b) *warms the offline cache* —
 * every doc that passes through this listener while online gets persisted
 * to IndexedDB, so entrance/meal scanners can keep validating scans
 * against it even with zero signal. Unsubscribe on unmount.
 */
export function subscribeStudents(onData, onError) {
  const q = query(collection(db, STUDENTS_COLLECTION), orderBy('createdAt', 'desc'))
  return onSnapshot(
    q,
    (snap) => {
      const map = new Map()
      snap.forEach((d) => map.set(d.id, { id: d.id, ...d.data() }))
      onData(map, snap.metadata.fromCache)
    },
    onError
  )
}

/** Live list of admin accounts, for the Super Admin's Manage Admins page. */
export function subscribeAdmins(onData, onError) {
  return onSnapshot(
    collection(db, 'admins'),
    (snap) => {
      const list = []
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }))
      onData(list)
    },
    onError
  )
}

// --- Scan validation results -------------------------------------------
// Every scanner action returns one of these statuses so the UI/sound/
// banner layer stays a simple switch statement.
export const SCAN_STATUS = {
  SUCCESS: 'success',
  DUPLICATE: 'duplicate',
  INVALID: 'invalid',
  NOT_CHECKED_IN: 'not_checked_in',
  LIMIT_REACHED: 'limit_reached',
  NOT_VIP: 'not_vip',
  ALREADY_ISSUED: 'already_issued'
}

/**
 * Entrance check-in. `student` is looked up by the caller from the live
 * local roster map (see subscribeStudents) rather than a fresh getDoc, so
 * this resolves instantly even offline. The actual write is a plain
 * updateDoc, which Firestore queues locally and syncs once back online —
 * exactly the offline-tolerant behaviour the entrance gate needs.
 */
export async function performCheckIn(student, adminUid) {
  if (!student) return { status: SCAN_STATUS.INVALID }
  if (student.isCheckedIn) return { status: SCAN_STATUS.DUPLICATE, student }

  await updateDoc(doc(db, STUDENTS_COLLECTION, student.id), {
    isCheckedIn: true,
    checkInTimestamp: serverTimestamp(),
    checkedInBy: adminUid
  })

  return { status: SCAN_STATUS.SUCCESS, student: { ...student, isCheckedIn: true } }
}

/**
 * Meal redemption. STRICT RULE: Meals are ONLY provided to VIP attendees.
 */
export async function performMealRedeem(student, adminUid) {
  if (!student) return { status: SCAN_STATUS.INVALID }
  if (!student.isCheckedIn) return { status: SCAN_STATUS.NOT_CHECKED_IN, student }
  if ((student.category || 'regular').toLowerCase() !== 'vip') {
    return { status: SCAN_STATUS.NOT_VIP, student }
  }

  const current = student.mealsRedeemed || 0
  if (current >= MAX_MEALS) return { status: SCAN_STATUS.LIMIT_REACHED, student }

  const mealNumber = current + 1
  await updateDoc(doc(db, STUDENTS_COLLECTION, student.id), {
    mealsRedeemed: increment(1),
    mealLogs: arrayUnion({ mealNumber, timestamp: Date.now(), scannedBy: adminUid })
  })

  return {
    status: SCAN_STATUS.SUCCESS,
    student: { ...student, mealsRedeemed: mealNumber },
    mealNumber
  }
}

/** Updates a student's tier between 'regular' and 'vip'. */
export async function updateStudentCategory(studentId, category) {
  await updateDoc(doc(db, STUDENTS_COLLECTION, studentId), {
    category: category.toLowerCase() === 'vip' ? 'vip' : 'regular'
  })
}

/** Permanently deletes a student record from the database. */
export async function deleteStudent(studentId) {
  await deleteDoc(doc(db, STUDENTS_COLLECTION, studentId))
}

/**
 * Marks a student as entered into the event ground.
 */
export async function performGroundEntry(student, adminUid) {
  if (!student) return { status: SCAN_STATUS.INVALID }
  if (!student.isCheckedIn) return { status: SCAN_STATUS.NOT_CHECKED_IN, student }

  await updateDoc(doc(db, STUDENTS_COLLECTION, student.id), {
    groundStatus: 'inside',
    lastGroundEntryAt: serverTimestamp(),
    lastGateAdminUid: adminUid
  })

  return {
    status: SCAN_STATUS.SUCCESS,
    student: { ...student, groundStatus: 'inside' }
  }
}

/**
 * Marks a student as exited from the event ground.
 */
export async function performGroundExit(student, adminUid) {
  if (!student) return { status: SCAN_STATUS.INVALID }
  if (!student.isCheckedIn) return { status: SCAN_STATUS.NOT_CHECKED_IN, student }

  await updateDoc(doc(db, STUDENTS_COLLECTION, student.id), {
    groundStatus: 'outside',
    lastGroundExitAt: serverTimestamp(),
    lastGateAdminUid: adminUid
  })

  return {
    status: SCAN_STATUS.SUCCESS,
    student: { ...student, groundStatus: 'outside' }
  }
}

/**
 * Marks a student as permanently left the event (Early Exit).
 */
export async function performEarlyExit(student, adminUid) {
  if (!student) return { status: SCAN_STATUS.INVALID }
  if (!student.isCheckedIn) return { status: SCAN_STATUS.NOT_CHECKED_IN, student }

  await updateDoc(doc(db, STUDENTS_COLLECTION, student.id), {
    groundStatus: 'left_event',
    earlyExit: true,
    earlyExitAt: serverTimestamp(),
    lastGateAdminUid: adminUid
  })

  return {
    status: SCAN_STATUS.SUCCESS,
    student: { ...student, groundStatus: 'left_event', earlyExit: true }
  }
}

/**
 * Super Admin override to re-admit an early-exited student back to event.
 */
export async function performReadmitEvent(student, adminUid) {
  if (!student) return { status: SCAN_STATUS.INVALID }

  await updateDoc(doc(db, STUDENTS_COLLECTION, student.id), {
    groundStatus: 'inside',
    earlyExit: false,
    lastGroundEntryAt: serverTimestamp(),
    lastGateAdminUid: adminUid
  })

  return {
    status: SCAN_STATUS.SUCCESS,
    student: { ...student, groundStatus: 'inside', earlyExit: false }
  }
}

/**
 * Certificate issuance: ONLY allowed for checked-in attendees (`isCheckedIn === true`).
 */
export async function performCertificateIssue(student, adminUid) {
  if (!student) return { status: SCAN_STATUS.INVALID }
  if (!student.isCheckedIn) return { status: SCAN_STATUS.NOT_CHECKED_IN, student }
  if (student.certificateIssued) return { status: SCAN_STATUS.ALREADY_ISSUED, student }

  await updateDoc(doc(db, STUDENTS_COLLECTION, student.id), {
    certificateIssued: true,
    certificateIssuedAt: serverTimestamp(),
    certificateAdminUid: adminUid
  })

  return {
    status: SCAN_STATUS.SUCCESS,
    student: { ...student, certificateIssued: true }
  }
}

/** Super Admin override to revoke/reset certificate status. */
export async function performCertificateRevoke(student, adminUid) {
  if (!student) return { status: SCAN_STATUS.INVALID }

  await updateDoc(doc(db, STUDENTS_COLLECTION, student.id), {
    certificateIssued: false,
    certificateIssuedAt: null,
    certificateAdminUid: adminUid
  })

  return {
    status: SCAN_STATUS.SUCCESS,
    student: { ...student, certificateIssued: false }
  }
}

/** Aggregate counters for the Super Admin analytics dashboard & Gate Control command center. */
export function computeAnalytics(studentsById) {
  const students = Array.from(studentsById.values())
  const total = students.length
  const checkedIn = students.filter((s) => s.isCheckedIn).length
  const vipCount = students.filter((s) => (s.category || 'regular').toLowerCase() === 'vip').length
  const regularCount = total - vipCount
  const mealsServed = students.reduce((sum, s) => sum + (s.mealsRedeemed || 0), 0)
  const fullyFed = students.filter((s) => (s.mealsRedeemed || 0) >= MAX_MEALS).length
  const emailFailed = students.filter((s) => s.emailStatus === 'failed').length
  const earlyExitCount = students.filter((s) => s.earlyExit || s.groundStatus === 'left_event').length
  const groundOutside = students.filter((s) => s.isCheckedIn && s.groundStatus === 'outside').length
  const groundInside = Math.max(0, checkedIn - groundOutside - earlyExitCount)

  const certEligible = checkedIn
  const certIssued = students.filter((s) => s.isCheckedIn && s.certificateIssued).length
  const certPending = certEligible - certIssued
  const certIneligible = total - checkedIn

  const bySource = students.reduce(
    (acc, s) => {
      acc[s.registeredVia] = (acc[s.registeredVia] || 0) + 1
      return acc
    },
    { csv: 0, onsite: 0 }
  )

  const mealBreakdown = [0, 1, 2, 3].map((n) => ({
    meals: n === 3 ? '3 (max)' : String(n),
    students: students.filter((s) => (s.mealsRedeemed || 0) === n).length
  }))

  return {
    total,
    checkedIn,
    notCheckedIn: total - checkedIn,
    vipCount,
    regularCount,
    mealsServed,
    fullyFed,
    emailFailed,
    groundInside,
    groundOutside,
    earlyExitCount,
    certEligible,
    certIssued,
    certPending,
    certIneligible,
    bySource,
    mealBreakdown
  }
}

// --- Email Customizer Settings ----------------------------------------
export const DEFAULT_EMAIL_SETTINGS = {
  subject: 'Your National Star Party 2026 entry pass',
  headerTitle: 'National Star Party 2026',
  bannerTag: 'NATIONAL STAR PARTY 2026 OFFICIAL PASS',
  greetingText: 'Present this QR code on your mobile phone or printout at the main entrance gate.',
  noticeText: '✓ Valid for Entrance Gate Access + 3 Meals Included',
  footerText: 'Organized by Sabaragamuwa University of Sri Lanka • National Star Party 2026'
}

export async function getEmailSettings() {
  const snap = await getDoc(doc(db, 'settings', 'emailConfig'))
  if (!snap.exists()) return DEFAULT_EMAIL_SETTINGS
  return { ...DEFAULT_EMAIL_SETTINGS, ...snap.data() }
}

export async function saveEmailSettings(settings) {
  await setDoc(doc(db, 'settings', 'emailConfig'), {
    ...settings,
    updatedAt: serverTimestamp()
  })
}

export function subscribeEmailSettings(onData, onError) {
  return onSnapshot(
    doc(db, 'settings', 'emailConfig'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_EMAIL_SETTINGS)
      } else {
        onData({ ...DEFAULT_EMAIL_SETTINGS, ...snap.data() })
      }
    },
    onError
  )
}

// --- SMS Customizer Settings (Notify.lk Gateway) ----------------------
export const DEFAULT_SMS_SETTINGS = {
  enabled: false,
  userId: '',
  apiKey: '',
  senderId: 'NotifyDEMO',
  smsTemplate: 'NSP 2026 | Hi {{name}}, your entry pass is ready: {{link}}'
}

export async function getSmsSettings() {
  const snap = await getDoc(doc(db, 'settings', 'smsConfig'))
  if (!snap.exists()) return DEFAULT_SMS_SETTINGS
  return { ...DEFAULT_SMS_SETTINGS, ...snap.data() }
}

export async function saveSmsSettings(settings) {
  await setDoc(doc(db, 'settings', 'smsConfig'), {
    ...settings,
    updatedAt: serverTimestamp()
  })
}

export function subscribeSmsSettings(onData, onError) {
  return onSnapshot(
    doc(db, 'settings', 'smsConfig'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_SMS_SETTINGS)
      } else {
        onData({ ...DEFAULT_SMS_SETTINGS, ...snap.data() })
      }
    },
    onError
  )
}

// --- Public Student Pass Lookup Helpers ------------------------------
export async function getStudentByToken(qrToken) {
  if (!qrToken) return null
  const snap = await getDoc(doc(db, STUDENTS_COLLECTION, qrToken))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

export async function findStudentByEmailOrPhone(queryText) {
  if (!queryText) return []
  const clean = queryText.trim().toLowerCase()
  const colRef = collection(db, STUDENTS_COLLECTION)

  // Try exact email match
  const qEmail = query(colRef, where('email', '==', clean))
  const snapEmail = await getDocs(qEmail)
  if (!snapEmail.empty) {
    return snapEmail.docs.map((d) => ({ id: d.id, ...d.data() }))
  }

  // Try phone match
  const qPhone = query(colRef, where('phone', '==', queryText.trim()))
  const snapPhone = await getDocs(qPhone)
  if (!snapPhone.empty) {
    return snapPhone.docs.map((d) => ({ id: d.id, ...d.data() }))
  }

  return []
}

