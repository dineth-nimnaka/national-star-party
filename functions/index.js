const { setGlobalOptions } = require('firebase-functions/v2')
const { onDocumentCreated } = require('firebase-functions/v2/firestore')
const { onCall, HttpsError } = require('firebase-functions/v2/https')
const { defineSecret } = require('firebase-functions/params')
const admin = require('firebase-admin')
const nodemailer = require('nodemailer')
const QRCode = require('qrcode')
const { buildQrEmailHtml } = require('./templates/qrEmailTemplate')

admin.initializeApp()
setGlobalOptions({ region: 'asia-south1', maxInstances: 20 })

const SMTP_USER = defineSecret('SMTP_USER')
const SMTP_PASS = defineSecret('SMTP_PASS')

const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com'
const SMTP_PORT = Number(process.env.SMTP_PORT || 465)
const EVENT_NAME = process.env.EVENT_NAME || 'National Star Party 2026'

function buildTransport() {
  let user = process.env.SMTP_USER || 'starparty2026@gmail.com'
  let pass = process.env.SMTP_PASS || 'dkcqpzclfcpsmlay'

  try {
    const secretUser = SMTP_USER.value()
    if (secretUser) user = secretUser
  } catch {
    /* fallback to env */
  }

  try {
    const secretPass = SMTP_PASS.value()
    if (secretPass) pass = secretPass
  } catch {
    /* fallback to env */
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: { user, pass }
  })
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Generates the QR PNG + sends the check-in email for one student doc with retry logic.
 */
async function sendQrEmail(studentRef, student) {
  let customSettings = {}
  try {
    const settingsSnap = await admin.firestore().collection('settings').doc('emailConfig').get()
    if (settingsSnap.exists) {
      customSettings = settingsSnap.data()
    }
  } catch (err) {
    console.warn('Could not load custom email settings, using defaults:', err.message)
  }

  const qrBuffer = await QRCode.toBuffer(student.qrToken, {
    type: 'png',
    width: 400,
    margin: 1,
    color: { dark: '#0B1120', light: '#FFFFFF' }
  })

  const subject = customSettings.subject || `Your ${EVENT_NAME} entry pass`

  const html = buildQrEmailHtml({
    name: student.name,
    eventName: EVENT_NAME,
    qrCid: 'qrcode',
    headerTitle: customSettings.headerTitle,
    bannerTag: customSettings.bannerTag,
    greetingText: customSettings.greetingText,
    noticeText: customSettings.noticeText,
    footerText: customSettings.footerText
  })

  const transport = buildTransport()
  const mailOptions = {
    from: '"National Star Party 2026" <starparty2026@gmail.com>',
    to: student.email,
    subject,
    html,
    attachments: [
      {
        filename: 'qr-code.png',
        content: qrBuffer,
        cid: 'qrcode'
      }
    ]
  }

  // Attempt sending with up to 3 retries for Gmail SMTP rate-limit errors
  let lastError = null
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await transport.sendMail(mailOptions)
      await studentRef.update({ emailStatus: 'sent', emailError: admin.firestore.FieldValue.delete() })
      return
    } catch (err) {
      lastError = err
      console.warn(`Gmail SMTP attempt ${attempt} failed for ${student.email}:`, err.message)
      if (attempt < 3) {
        // Sleep 3 seconds before retrying Gmail SMTP
        await sleep(3000)
      }
    }
  }

  throw lastError || new Error('Gmail SMTP dispatch failed after 3 attempts')
}

/**
 * Shortens a long URL using the free TinyURL API with a fallback to the original URL.
 */
async function shortenUrl(longUrl) {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 4000)
    const res = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(longUrl)}`, {
      signal: controller.signal
    })
    clearTimeout(timeoutId)
    if (res.ok) {
      const shortUrl = await res.text()
      if (shortUrl && shortUrl.startsWith('http')) {
        return shortUrl.trim()
      }
    }
  } catch (err) {
    console.warn('TinyURL shortening failed or timed out, using original URL:', err.message)
  }
  return longUrl
}

/**
 * Sends SMS pass via Notify.lk REST API if enabled by Super Admin.
 */
async function sendQrSms(studentRef, student) {
  let smsConfig = {}
  try {
    const snap = await admin.firestore().collection('settings').doc('smsConfig').get()
    if (snap.exists) smsConfig = snap.data()
  } catch (err) {
    console.warn('Could not load SMS settings:', err.message)
  }

  const hasCredentials = !!((smsConfig.userId || smsConfig.username) && (smsConfig.apiKey || smsConfig.password))
  const isEnabled = smsConfig.enabled !== false && hasCredentials

  if (!isEnabled) {
    await studentRef.update({ smsStatus: 'disabled', smsError: 'SMS Gateway is disabled or credentials missing' })
    return
  }

  if (!student.phone) {
    await studentRef.update({ smsStatus: 'failed', smsError: 'Missing student phone number' })
    return
  }

  const { sendNotifyLkSms } = require('./utils/bizsms')
  const fullPassLink = `https://national-star-party.web.app/pass/${student.qrToken}`
  const passLink = await shortenUrl(fullPassLink)
  const template =
    smsConfig.smsTemplate ||
    'NSP 2026 | Hi {{name}}, your entry pass is ready: {{link}}'
  const message = template.replace('{{name}}', student.name || 'Guest').replace('{{link}}', passLink)

  try {
    await sendNotifyLkSms({
      userId: smsConfig.userId || smsConfig.username,
      apiKey: smsConfig.apiKey || smsConfig.password,
      senderId: smsConfig.senderId || 'NotifyDEMO',
      phone: student.phone,
      message
    })
    await studentRef.update({
      smsStatus: 'sent',
      smsError: admin.firestore.FieldValue.delete(),
      smsSentAt: admin.firestore.FieldValue.serverTimestamp()
    })
  } catch (err) {
    console.error(`SMS dispatch failed for ${student.phone}:`, err.message)
    await studentRef.update({ smsStatus: 'failed', smsError: err.message })
  }
}

/**
 * Fires for every new student doc — whether it came from a CSV bulk
 * import batch write or a single on-site registration write.
 */
exports.onStudentCreated = onDocumentCreated(
  { document: 'students/{studentId}', secrets: [SMTP_USER, SMTP_PASS] },
  async (event) => {
    const snap = event.data
    if (!snap) return
    const student = snap.data()

    // 1. Send SMS via Notify.lk
    try {
      await sendQrSms(snap.ref, student)
    } catch (err) {
      console.error(`QR SMS failed for ${student.phone}:`, err.message)
      await snap.ref.update({ smsStatus: 'failed', smsError: err.message })
    }

    // 2. Throttle email dispatch to avoid Gmail SMTP 421 Rate Limits
    await sleep(1500)

    try {
      await sendQrEmail(snap.ref, student)
    } catch (err) {
      console.error(`QR email failed for ${student.email}:`, err.message)
      await snap.ref.update({ emailStatus: 'failed', emailError: err.message })
    }
  }
)

/**
 * Super Admin only. Re-sends ONLY the QR email for one student.
 */
exports.resendQrEmail = onCall({ secrets: [SMTP_USER, SMTP_PASS] }, async (request) => {
  await requireRole(request, 'super_admin')

  const { studentToken } = request.data
  if (!studentToken) throw new HttpsError('invalid-argument', 'Missing studentToken parameter.')

  const docRef = admin.firestore().collection('students').doc(studentToken)
  const snap = await docRef.get()
  if (!snap.exists) throw new HttpsError('not-found', 'Student not found.')

  await sendQrEmail(docRef, snap.data())
  return { success: true }
})

/**
 * Super Admin only. Re-sends ONLY the QR SMS for one student.
 */
exports.resendQrSms = onCall({ secrets: [SMTP_USER, SMTP_PASS] }, async (request) => {
  await requireRole(request, 'super_admin')

  const { studentToken } = request.data
  if (!studentToken) throw new HttpsError('invalid-argument', 'Missing studentToken parameter.')

  const docRef = admin.firestore().collection('students').doc(studentToken)
  const snap = await docRef.get()
  if (!snap.exists) throw new HttpsError('not-found', 'Student not found.')

  await sendQrSms(docRef, snap.data())
  return { success: true }
})

/**
 * Super Admin only. Re-sends failed emails in throttled batch mode.
 */
exports.resendFailedEmailsBatch = onCall({ secrets: [SMTP_USER, SMTP_PASS] }, async (request) => {
  await requireRole(request, 'super_admin')

  const snap = await admin.firestore().collection('students').where('emailStatus', '==', 'failed').get()
  if (snap.empty) return { count: 0 }

  let successCount = 0
  for (const docSnap of snap.docs) {
    try {
      await sendQrEmail(docSnap.ref, docSnap.data())
      successCount++
      // Throttling delay between emails to avoid hitting Gmail rate limits
      await sleep(1500)
    } catch (err) {
      console.error(`Failed batch resend for ${docSnap.id}:`, err.message)
    }
  }

  return { count: successCount }
})

/**
 * Super Admin only. Dispatches a live test SMS via Notify.lk server-side.
 */
exports.sendTestSms = onCall(async (request) => {
  await requireRole(request, 'super_admin')

  const { phone, userId, apiKey, senderId, message } = request.data
  if (!phone || !userId || !apiKey) {
    throw new HttpsError('invalid-argument', 'phone, userId, and apiKey are required.')
  }

  const { sendNotifyLkSms } = require('./utils/bizsms')
  const defaultMsg = message || 'National Star Party 2026: Hi Alex, your test pass is ready! View pass: https://national-star-party.web.app/find-pass'

  const res = await sendNotifyLkSms({
    userId,
    apiKey,
    senderId: senderId || 'NotifyDEMO',
    phone,
    message: defaultMsg
  })

  return res
})

/**
 * Super Admin only. Creates a Firebase Auth user for staff.
 */
exports.createAdminUser = onCall(async (request) => {
  await requireRole(request, 'super_admin')

  const { name, email, password, role } = request.data
  const allowedRoles = ['super_admin', 'registration_admin', 'meal_admin', 'gate_admin', 'certificate_admin']
  if (!name || !email || !password || !allowedRoles.includes(role)) {
    throw new HttpsError('invalid-argument', 'name, email, password and a valid role are required.')
  }
  if (password.length < 6) {
    throw new HttpsError('invalid-argument', 'Password must be at least 6 characters.')
  }

  let userRecord
  try {
    userRecord = await admin.auth().createUser({ email, password, displayName: name })
  } catch (err) {
    throw new HttpsError('already-exists', err.message)
  }

  await admin.auth().setCustomUserClaims(userRecord.uid, { role })

  await admin.firestore().collection('admins').doc(userRecord.uid).set({
    name,
    email,
    role,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    createdBy: request.auth.uid
  })

  return { uid: userRecord.uid }
})

/**
 * Super Admin only. Deletes an admin's Firebase Auth account and removes
 * their /admins/{uid} Firestore document.
 */
exports.deleteAdminUser = onCall(async (request) => {
  await requireRole(request, 'super_admin')

  const { uid } = request.data
  if (!uid) {
    throw new HttpsError('invalid-argument', 'uid is required.')
  }

  if (request.auth.uid === uid) {
    throw new HttpsError('failed-precondition', 'You cannot delete your own admin account.')
  }

  try {
    await admin.auth().deleteUser(uid)
  } catch (err) {
    if (err.code !== 'auth/user-not-found') {
      throw new HttpsError('internal', `Could not delete authentication account: ${err.message}`)
    }
  }

  await admin.firestore().collection('admins').doc(uid).delete()

  return { success: true }
})

/** Throws HttpsError if the caller isn't authenticated with the given custom-claim role. */
async function requireRole(request, role) {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in required.')
  if (request.auth.token.role !== role) {
    throw new HttpsError('permission-denied', `This action requires the ${role} role.`)
  }
}
