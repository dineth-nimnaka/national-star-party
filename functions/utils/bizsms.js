const fetch = require('node-fetch')

/**
 * Formats Sri Lankan mobile numbers into standard 947XXXXXXXX format.
 */
function formatSlPhoneNumber(phone) {
  if (!phone) return ''
  let cleaned = String(phone).replace(/\D/g, '')

  // 07XXXXXXXX -> 947XXXXXXXX
  if (cleaned.startsWith('07') && cleaned.length === 10) {
    return '94' + cleaned.substring(1)
  }
  // 7XXXXXXXX -> 947XXXXXXXX
  if (cleaned.startsWith('7') && cleaned.length === 9) {
    return '94' + cleaned
  }
  // 947XXXXXXXX
  if (cleaned.startsWith('947') && cleaned.length === 11) {
    return cleaned
  }

  return cleaned
}

/**
 * Sends SMS via Notify.lk REST API (Sri Lanka's #1 Instant SMS Gateway).
 * API Docs: https://app.notify.lk/api/v1/send
 */
async function sendNotifyLkSms({ userId, apiKey, senderId, phone, message }) {
  const formattedPhone = formatSlPhoneNumber(phone)
  if (!formattedPhone) {
    throw new Error('Invalid mobile phone number for SMS.')
  }

  if (!userId || !apiKey) {
    throw new Error('Notify.lk User ID and API Key are required.')
  }

  const endpoint = `https://app.notify.lk/api/v1/send?user_id=${encodeURIComponent(
    userId
  )}&api_key=${encodeURIComponent(apiKey)}&sender_id=${encodeURIComponent(
    senderId || 'NotifyDEMO'
  )}&to=${encodeURIComponent(formattedPhone)}&message=${encodeURIComponent(message)}`

  const response = await fetch(endpoint, { method: 'POST' })
  const text = await response.text()

  let data = {}
  try {
    data = JSON.parse(text)
  } catch {
    /* raw text response */
  }

  if (data.status === 'success' || text.includes('success')) {
    return { success: true, formattedPhone, response: data }
  }

  if (data.status === 'error' || data.code) {
    throw new Error(`Notify.lk returned error: ${data.message || data.code || text}`)
  }

  return { success: true, formattedPhone, response: text }
}

module.exports = { formatSlPhoneNumber, sendNotifyLkSms }
