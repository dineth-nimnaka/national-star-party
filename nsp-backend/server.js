const express = require('express');
const cors = require('cors');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const QRCode = require('qrcode');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
const admin = require('firebase-admin');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// ==========================================
// 1. Firebase Admin SDK Initialization
// ==========================================
// serviceAccountKey.json file එක එකම folder එකේ තිබිය යුතුය
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// ==========================================
// 2. Multer File Upload Setup
// ==========================================
const upload = multer({ dest: 'uploads/' });

// ==========================================
// 3. Nodemailer SMTP Transporter Setup (Gmail)
// ==========================================
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS // Google Account App Password
  }
});

// Delay Helper Function (Gmail Block වීම වැළැක්වීමට Emails අතර තත්පර 0.3 ක විවේකයක් ලබා දෙයි)
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ==========================================
// 4. API Route: Bulk CSV Processing & Email Dispatch
// ==========================================
app.post('/api/admin/bulk-upload-send', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No CSV file uploaded' });
  }

  const students = [];

  // Parse Uploaded CSV File
  fs.createReadStream(req.file.path)
    .pipe(csv())
    .on('data', (row) => {
      // Google Form හි Field Names අනුකූලව දත්ත ලබා ගැනීම
      students.push({
        name: row['Full Name'] || row['Name'] || row['name'] || 'Student',
        email: (row['Email Address'] || row['Email'] || row['email'] || '').trim(),
        phone: row['Phone Number'] || row['Phone'] || row['phone'] || '',
        institution: row['School/University'] || row['Institution'] || ''
      });
    })
    .on('end', async () => {
      // Temporary File Removal
      fs.unlinkSync(req.file.path);

      let successCount = 0;
      let failureCount = 0;
      const total = students.length;

      // Load custom email settings from Firestore if configured
      let emailConfig = {};
      try {
        const settingsSnap = await db.collection('settings').doc('emailConfig').get();
        if (settingsSnap.exists) {
          emailConfig = settingsSnap.data();
        }
      } catch (err) {
        console.warn('Could not load email settings from Firestore, using default template:', err.message);
      }

      const emailSubject = emailConfig.subject || 'Your Official Pass & QR Code - National Star Party 2026';
      const headerTitle = emailConfig.headerTitle || 'National Star Party 2026';
      const bannerTag = emailConfig.bannerTag || 'UNIVERMAIL OFFICIAL EVENT PASS';
      const greetingText = emailConfig.greetingText || 'Present this QR code on your mobile phone or printout at the main entrance gate.';
      const noticeText = emailConfig.noticeText || '✓ Valid for Entrance Gate Access + 3 Meals Included';
      const footerText = emailConfig.footerText || 'Organized by National Star Party Team &bull; Powered by Univermail';

      console.log(`Processing started for ${total} students...`);

      for (let i = 0; i < total; i++) {
        const student = students[i];

        if (!student.email) {
          console.log(`[Skipped] Row ${i + 1}: Missing email address`);
          failureCount++;
          continue;
        }

        try {
          // A. Unique Hash Token (QR Token)
          const token = `NSP2026_${uuidv4()}`;

          // B. Firebase Central DB Document Save
          const studentData = {
            studentId: `NSP-${1000 + i + 1}`,
            name: student.name,
            email: student.email,
            phone: student.phone,
            institution: student.institution,
            qrToken: token,
            qrHash: token,
            isCheckedIn: false,
            checkInTimestamp: null,
            checkedInTime: null,
            checkedInBy: null,
            mealsAllowed: 3,
            mealsRedeemed: 0,
            mealLogs: [],
            registeredVia: 'csv_backend',
            emailStatus: 'pending',
            emailError: null,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
          };

          // QR Token is used as Document ID in Firestore
          await db.collection('students').doc(token).set(studentData);

          // C. Generate QR Code Buffer
          const qrBuffer = await QRCode.toBuffer(token, {
            width: 300,
            margin: 2,
            color: { dark: '#0f172a', light: '#ffffff' }
          });

          // D. Dynamic Student HTML Email Template
          const mailOptions = {
            from: `"National Star Party 2026" <${process.env.EMAIL_USER}>`,
            to: student.email,
            subject: emailSubject,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; background: #ffffff; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0;">
                <div style="text-align: center; background: #0f172a; padding: 18px; border-radius: 8px; color: #ffffff;">
                  <h2 style="margin: 0; color: #ffffff; font-size: 20px;">${headerTitle}</h2>
                  <p style="margin: 4px 0 0 0; color: #818cf8; font-size: 11px; text-transform: uppercase; letter-spacing: 1px;">${bannerTag}</p>
                </div>

                <div style="padding: 24px 0; text-align: center;">
                  <h3 style="color: #0f172a; margin-bottom: 6px;">Hello, ${student.name}!</h3>
                  <p style="color: #475569; font-size: 13px; line-height: 1.5;">${greetingText}</p>
                  
                  <div style="margin: 20px 0;">
                    <img src="cid:qrcode_img" alt="Student Pass QR Code" style="width: 200px; height: 200px; border: 2px solid #0f172a; padding: 8px; border-radius: 12px;" />
                  </div>

                  <p style="font-size: 12px; color: #64748b; font-weight: bold;">Pass ID: ${studentData.studentId}</p>
                  <div style="background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; padding: 10px; border-radius: 8px; font-size: 12px; font-weight: bold; margin-top: 15px;">
                    ${noticeText}
                  </div>
                </div>

                <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px; font-size: 11px; color: #94a3b8;">
                  ${footerText}
                </div>
              </div>
            `,
            attachments: [
              {
                filename: 'qrcode.png',
                content: qrBuffer,
                cid: 'qrcode_img'
              }
            ]
          };

          // E. Send Email
          await transporter.sendMail(mailOptions);
          await db.collection('students').doc(token).update({ emailStatus: 'sent', emailError: null });
          successCount++;
          console.log(`[${i + 1}/${total}] Sent successfully to: ${student.email}`);

          // F. Rate Limit Delay (3000ms = 3 seconds between emails for Gmail SMTP safety)
          await delay(3000);

        } catch (err) {
          console.error(`[Error] Failed processing for ${student.email}:`, err.message || err);
          await db.collection('students').doc(token).update({
            emailStatus: 'failed',
            emailError: err.message || 'SMTP email delivery failed'
          }).catch(() => {});
          failureCount++;
        }
      }

      // Final Response back to Super Admin Frontend
      res.json({
        message: 'Bulk processing completed successfully!',
        totalProcessed: total,
        successCount,
        failureCount
      });
    });
});

// ==========================================
// 5. Start Server
// ==========================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 NSP Backend Server running on port ${PORT}`);
});