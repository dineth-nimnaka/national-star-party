/**
 * One-time bootstrap for the very first Super Admin account.
 *
 * The `createAdminUser` Cloud Function requires an existing Super Admin to
 * call it — so the first one has to be created directly with the Admin
 * SDK, from your own machine, using a service account key.
 *
 * SETUP:
 *   1. Firebase Console > Project Settings > Service Accounts >
 *      "Generate new private key". Save the file as
 *      functions/scripts/serviceAccountKey.json (already gitignored).
 *   2. From the functions/ folder run:
 *        node scripts/createFirstSuperAdmin.js "Jane Doe" jane@univermail.com "aStrongPassword123"
 */
const admin = require('firebase-admin')
const path = require('path')

const [, , name, email, password] = process.argv

if (!name || !email || !password) {
  console.error('Usage: node scripts/createFirstSuperAdmin.js "Full Name" email@example.com password')
  process.exit(1)
}

const serviceAccount = require(path.join(__dirname, 'serviceAccountKey.json'))

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://national-star-party-default-rtdb.asia-southeast1.firebasedatabase.app"
})

async function main() {
  const user = await admin.auth().createUser({ email, password, displayName: name })
  await admin.auth().setCustomUserClaims(user.uid, { role: 'super_admin' })
  await admin.firestore().collection('admins').doc(user.uid).set({
    name,
    email,
    role: 'super_admin',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    createdBy: 'bootstrap-script'
  })
  console.log(`✅ Super Admin created: ${email} (uid: ${user.uid})`)
  process.exit(0)
}

main().catch((err) => {
  console.error('❌ Failed to create Super Admin:', err.message)
  process.exit(1)
})
