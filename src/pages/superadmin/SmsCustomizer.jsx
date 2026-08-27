import { useEffect, useState } from 'react'
import { MessageSquare, Save, RotateCcw, CheckCircle2, AlertCircle, Eye, Send, ExternalLink } from 'lucide-react'
import {
  DEFAULT_SMS_SETTINGS,
  saveSmsSettings,
  subscribeSmsSettings
} from '../../firebase/firestore'
import { sendTestSms } from '../../firebase/functionsApi'

function formatSlPhoneNumber(phone) {
  if (!phone) return ''
  let cleaned = String(phone).replace(/\D/g, '')
  if (cleaned.startsWith('07') && cleaned.length === 10) return '94' + cleaned.substring(1)
  if (cleaned.startsWith('7') && cleaned.length === 9) return '94' + cleaned
  if (cleaned.startsWith('947') && cleaned.length === 11) return cleaned
  return cleaned
}

export default function SmsCustomizer() {
  const [form, setForm] = useState(DEFAULT_SMS_SETTINGS)
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const [testPhone, setTestPhone] = useState('')
  const [testStatus, setTestStatus] = useState({ sending: false, error: '', success: '' })

  useEffect(() => {
    const unsub = subscribeSmsSettings(
      (data) => setForm(data),
      (err) => setErrorMsg(err.message)
    )
    return unsub
  }, [])

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setSuccessMsg('')
    setErrorMsg('')

    try {
      const payload = {
        ...form,
        enabled: form.enabled || !!(form.userId || form.username)
      }
      await saveSmsSettings(payload)
      setSuccessMsg('Notify.lk SMS settings saved successfully!')
    } catch (err) {
      setErrorMsg(err.message || 'Could not save SMS settings.')
    } finally {
      setSaving(false)
    }
  }

  function handleReset() {
    if (window.confirm('Reset SMS settings to defaults?')) {
      setForm(DEFAULT_SMS_SETTINGS)
    }
  }

  const samplePassLink = 'https://national-star-party.web.app/pass/NSP2026_demo'
  const previewText = (form.smsTemplate || DEFAULT_SMS_SETTINGS.smsTemplate)
    .replace('{{name}}', 'Alex Student')
    .replace('{{link}}', samplePassLink)

  async function handleSendTestSms() {
    if (!testPhone.trim()) return
    setTestStatus({ sending: true, error: '', success: '' })

    const userId = form.userId || form.username
    const apiKey = form.apiKey || form.password
    const senderId = form.senderId || 'NotifyDEMO'

    if (!userId || !apiKey) {
      setTestStatus({
        sending: false,
        error: 'Please enter and save your Notify.lk User ID & API Key first!',
        success: ''
      })
      return
    }

    const formattedPhone = formatSlPhoneNumber(testPhone)
    if (!formattedPhone) {
      setTestStatus({
        sending: false,
        error: 'Please enter a valid mobile number (e.g. 0771234567).',
        success: ''
      })
      return
    }

    try {
      await sendTestSms({
        phone: formattedPhone,
        userId,
        apiKey,
        senderId,
        message: previewText
      })
      setTestStatus({
        sending: false,
        error: '',
        success: `✓ Real Test SMS dispatched to ${formattedPhone}!`
      })
    } catch (err) {
      setTestStatus({
        sending: false,
        error: err.message || 'Error sending test SMS.',
        success: ''
      })
    }
  }

  return (
    <div className="space-y-6 font-space">
      <div className="flex items-center justify-between flex-wrap gap-3 border-b border-[#1A3C2B]/20 pb-4 font-mono-tech">
        <div>
          <h1 className="font-space text-2xl font-bold text-[#1A3C2B] uppercase tracking-tight flex items-center gap-2">
            <MessageSquare size={22} />
            06. NOTIFY.LK SMS CUSTOMIZER
          </h1>
          <p className="text-xs text-[#1A3C2B]/70 mt-0.5">
            [ CONFIGURE NOTIFY.LK API KEY, SENDER ID & AUTOMATED SMS PASS TEMPLATE ]
          </p>
        </div>

        <a
          href="https://notify.lk"
          target="_blank"
          rel="noreferrer"
          className="btn-secondary !py-1.5 !px-3 text-xs flex items-center gap-1.5"
        >
          [ OPEN NOTIFY.LK PORTAL ]
          <ExternalLink size={13} />
        </a>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-sm bg-[#9EFFBF]/30 border border-[#1A3C2B] px-4 py-3 text-xs font-mono-tech text-[#1A3C2B] font-bold">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-sm bg-[#FF8C69]/20 border border-[#3A3A38] px-4 py-3 text-xs font-mono-tech text-[#1A3C2B] font-bold">
          <AlertCircle size={16} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Form Column */}
        <form onSubmit={handleSave} className="lg:col-span-6 card p-6 space-y-4 border-[#1A3C2B]/30 font-mono-tech">
          <div className="flex items-center justify-between border-b border-[#1A3C2B]/20 pb-3">
            <h2 className="text-xs font-bold text-[#1A3C2B] uppercase tracking-wider">
              [ NOTIFY.LK API CREDENTIALS ]
            </h2>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                className="w-4 h-4 rounded-sm text-[#1A3C2B] bg-[#F7F7F5] border-[#1A3C2B]"
                checked={form.enabled || false}
                onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
              />
              <span className={`text-[10px] font-bold uppercase ${form.enabled ? 'text-[#1A3C2B]' : 'text-[#1A3C2B]/60'}`}>
                {form.enabled ? 'GATEWAY ENABLED' : 'GATEWAY DISABLED'}
              </span>
            </label>
          </div>

          <div>
            <label className="label">NOTIFY.LK USER ID (USER_ID)</label>
            <input
              type="text"
              className="input"
              value={form.userId || form.username || ''}
              onChange={(e) => setForm((f) => ({ ...f, userId: e.target.value }))}
              placeholder="e.g. 32594"
            />
          </div>

          <div>
            <label className="label">NOTIFY.LK API KEY (API_KEY)</label>
            <input
              type="password"
              className="input"
              value={form.apiKey || form.password || ''}
              onChange={(e) => setForm((f) => ({ ...f, apiKey: e.target.value }))}
              placeholder="e.g. TeOMbHG3qKmfRKfBcj1G"
            />
          </div>

          <div>
            <label className="label">SENDER ID / MASK NAME (SENDER_ID)</label>
            <input
              type="text"
              className="input"
              value={form.senderId || ''}
              onChange={(e) => setForm((f) => ({ ...f, senderId: e.target.value }))}
              placeholder="e.g. NotifyDEMO or STARPARTY"
            />
          </div>

          <div>
            <label className="label">SMS MESSAGE TEMPLATE</label>
            <textarea
              rows={3}
              required
              className="input !py-2 resize-none"
              value={form.smsTemplate || ''}
              onChange={(e) => setForm((f) => ({ ...f, smsTemplate: e.target.value }))}
              placeholder="National Star Party 2026: Hi {{name}}, your entrance pass & QR code is ready! View pass: {{link}}"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary flex-1 flex items-center justify-center gap-1.5 text-xs"
            >
              <RotateCcw size={14} />
              RESET DEFAULTS
            </button>

            <button
              type="submit"
              disabled={saving}
              className="btn-primary flex-1 flex items-center justify-center gap-1.5 text-xs"
            >
              <Save size={14} />
              {saving ? 'SAVING...' : 'SAVE SETTINGS'}
            </button>
          </div>
        </form>

        {/* Live Phone SMS Preview Column */}
        <div className="lg:col-span-6 card p-6 flex flex-col justify-between space-y-4 border-[#1A3C2B]/30 font-mono-tech">
          <div>
            <h2 className="text-xs font-bold text-[#1A3C2B] uppercase tracking-wider border-b border-[#1A3C2B]/20 pb-3 mb-4">
              [ LIVE PHONE SMS PREVIEW ]
            </h2>

            <div className="bg-[#F7F7F5] p-4 border border-[#1A3C2B]/20 flex items-center justify-center">
              <div className="w-full max-w-xs bg-[#F7F7F5] border border-[#1A3C2B] rounded-sm p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#1A3C2B]/20 pb-2 text-[10px]">
                  <span className="font-bold text-[#1A3C2B] uppercase">
                    FROM: {form.senderId || 'NOTIFYDEMO'}
                  </span>
                  <span className="text-[#1A3C2B]/60">JUST NOW</span>
                </div>

                <div className="bg-[#1A3C2B]/10 p-3 border border-[#1A3C2B]/30 text-xs text-[#1A3C2B] leading-relaxed font-mono-tech">
                  {previewText}
                </div>
              </div>
            </div>
          </div>

          {/* Real Live Test SMS Sender */}
          <div className="card p-4 bg-[#F7F7F5] border border-[#1A3C2B]/30 space-y-3">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#1A3C2B] flex items-center gap-1.5">
              <Send size={13} />
              [ LIVE TEST SMS DISPATCH ]
            </h3>

            <div className="flex gap-2">
              <input
                type="text"
                className="input !py-1.5 text-xs"
                placeholder="Mobile Number (e.g. 0771234567)"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
              />
              <button
                type="button"
                disabled={!testPhone || testStatus.sending}
                onClick={handleSendTestSms}
                className="btn-primary !py-1.5 !px-3 text-xs whitespace-nowrap"
              >
                {testStatus.sending ? 'SENDING...' : 'TEST DISPATCH'}
              </button>
            </div>

            {testStatus.success && (
              <p className="text-xs text-[#1A3C2B] font-bold">{testStatus.success}</p>
            )}

            {testStatus.error && (
              <p className="text-xs text-[#FF8C69] font-bold">{testStatus.error}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
