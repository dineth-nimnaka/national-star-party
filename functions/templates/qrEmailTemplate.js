/**
 * Builds the HTML body for the QR check-in email with full customizer support.
 * The QR image itself is sent as a cid-embedded attachment.
 */
function buildQrEmailHtml({
  name,
  eventName,
  qrCid,
  headerTitle,
  bannerTag,
  greetingText,
  noticeText,
  footerText
}) {
  const safeName = escapeHtml(name || 'Star Party Guest')
  const title = escapeHtml(headerTitle || eventName || 'National Star Party 2026')
  const tag = escapeHtml(bannerTag || 'NATIONAL STAR PARTY 2026 OFFICIAL PASS')
  const greeting = escapeHtml(
    greetingText || 'Present this QR code on your mobile phone or printout at the main entrance gate.'
  )
  const notice = escapeHtml(noticeText || '✓ Valid for Entrance Gate Access + 3 Meals Included')
  const footer = escapeHtml(
    footerText || `Organized by Sabaragamuwa University of Sri Lanka • ${eventName || 'National Star Party 2026'}`
  )

  return `
  <div style="background:#0B1120;padding:32px 16px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#131C31;border-radius:20px;overflow:hidden;border:1px solid #1C2740;">
      <div style="padding:28px 28px 0;text-align:center;">
        <p style="margin:0;letter-spacing:0.08em;text-transform:uppercase;font-size:11px;color:#F5B740;font-weight:700;">
          ${tag}
        </p>
        <h1 style="margin:8px 0 4px;color:#E9EEF9;font-size:22px;">${title}</h1>
        <p style="margin:0;color:#A3B2D1;font-size:13px;">Your entry pass is ready</p>
      </div>

      <div style="padding:24px 28px;text-align:center;">
        <p style="color:#E9EEF9;font-size:15px;margin:0 0 12px;font-weight:600;">Hello ${safeName},</p>
        <p style="color:#A3B2D1;font-size:14px;line-height:1.6;margin:0 0 20px;">
          ${greeting}
        </p>
        <div style="background:#ffffff;display:inline-block;padding:16px;border-radius:16px;border:2px solid #0F172A;">
          <img src="cid:${qrCid}" width="220" height="220" alt="Your QR code" style="display:block;" />
        </div>
        <div style="margin-top:20px;padding:12px;background:#0D2818;border:1px solid #166534;border-radius:12px;color:#4ADE80;font-size:12px;font-weight:600;">
          ${notice}
        </div>
      </div>

      <div style="padding:18px 28px;border-top:1px solid #1C2740;text-align:center;">
        <p style="color:#6C81AB;font-size:11px;margin:0;">${footer}</p>
      </div>
    </div>
  </div>`
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

module.exports = { buildQrEmailHtml }
