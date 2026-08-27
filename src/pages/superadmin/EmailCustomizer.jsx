import { useEffect, useState } from 'react'
import { Mail, Save, RotateCcw, CheckCircle2, AlertCircle, Eye } from 'lucide-react'
import {
  DEFAULT_EMAIL_SETTINGS,
  saveEmailSettings,
  subscribeEmailSettings
} from '../../firebase/firestore'

export default function EmailCustomizer() {
  const [form, setForm] = useState(DEFAULT_EMAIL_SETTINGS)
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    const unsub = subscribeEmailSettings(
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
      await saveEmailSettings(form)
      setSuccessMsg('Email template settings saved successfully!')
    } catch (err) {
      setErrorMsg(err.message || 'Could not save email settings.')
    } finally {
      setSaving(false)
    }
  }

  function handleReset() {
    if (window.confirm('Reset email template to original default settings?')) {
      setForm(DEFAULT_EMAIL_SETTINGS)
    }
  }

  return (
    <div className="space-y-6 font-space">
      <div className="flex items-center justify-between flex-wrap gap-3 border-b border-[#1A3C2B]/20 pb-4 font-mono-tech">
        <div>
          <h1 className="font-space text-2xl font-bold text-[#1A3C2B] uppercase tracking-tight flex items-center gap-2">
            <Mail size={22} />
            05. EMAIL TEMPLATE CUSTOMIZER
          </h1>
          <p className="text-xs text-[#1A3C2B]/70 mt-0.5">
            [ EDIT EMAIL SUBJECT, HEADERS, BANNER TAGS & FOOTER DISCLOSURES ]
          </p>
        </div>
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
          <h2 className="text-xs font-bold text-[#1A3C2B] uppercase tracking-wider border-b border-[#1A3C2B]/20 pb-2">
            [ TEMPLATE FIELDS ]
          </h2>

          <div>
            <label className="label">EMAIL SUBJECT LINE</label>
            <input
              type="text"
              required
              className="input"
              value={form.subject || ''}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
            />
          </div>

          <div>
            <label className="label">HEADER TITLE</label>
            <input
              type="text"
              required
              className="input"
              value={form.headerTitle || ''}
              onChange={(e) => setForm((f) => ({ ...f, headerTitle: e.target.value }))}
            />
          </div>

          <div>
            <label className="label">BANNER TAG / CATEGORY</label>
            <input
              type="text"
              required
              className="input"
              value={form.bannerTag || ''}
              onChange={(e) => setForm((f) => ({ ...f, bannerTag: e.target.value }))}
            />
          </div>

          <div>
            <label className="label">GREETING & INSTRUCTIONS</label>
            <textarea
              rows={3}
              required
              className="input !py-2 resize-none"
              value={form.greetingText || ''}
              onChange={(e) => setForm((f) => ({ ...f, greetingText: e.target.value }))}
            />
          </div>

          <div>
            <label className="label">NOTICE / BADGE TEXT</label>
            <input
              type="text"
              required
              className="input"
              value={form.noticeText || ''}
              onChange={(e) => setForm((f) => ({ ...f, noticeText: e.target.value }))}
            />
          </div>

          <div>
            <label className="label">FOOTER TEXT</label>
            <input
              type="text"
              required
              className="input"
              value={form.footerText || ''}
              onChange={(e) => setForm((f) => ({ ...f, footerText: e.target.value }))}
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
              {saving ? 'SAVING...' : 'SAVE TEMPLATE'}
            </button>
          </div>
        </form>

        {/* Live Email Preview Column */}
        <div className="lg:col-span-6 card p-6 space-y-4 border-[#1A3C2B]/30 font-mono-tech">
          <h2 className="text-xs font-bold text-[#1A3C2B] uppercase tracking-wider border-b border-[#1A3C2B]/20 pb-2 flex items-center gap-2">
            <Eye size={14} />
            [ LIVE EMAIL PREVIEW ]
          </h2>

          <div className="bg-[#1A3C2B]/10 p-4 border border-[#1A3C2B]/30 text-[#1A3C2B] space-y-3 font-mono-tech text-xs">
            <div className="border-b border-[#1A3C2B]/20 pb-2">
              <span className="font-bold uppercase text-[10px] text-[#1A3C2B]/60">SUBJECT: </span>
              <span className="font-bold">{form.subject}</span>
            </div>

            <div className="bg-[#F7F7F5] border border-[#1A3C2B] p-4 text-center space-y-3">
              <p className="text-[10px] font-bold text-[#1A3C2B] uppercase tracking-widest">{form.bannerTag}</p>
              <h3 className="font-space text-lg font-bold text-[#1A3C2B]">{form.headerTitle}</h3>
              <p className="text-xs font-semibold">Hello Alex Student,</p>
              <p className="text-xs leading-relaxed text-[#1A3C2B]/80">{form.greetingText}</p>
              <div className="inline-block p-2 border border-[#1A3C2B] bg-white text-[10px] font-bold">
                [ QR CODE PLACEHOLDER ]
              </div>
              <div className="p-2 bg-[#9EFFBF]/30 border border-[#1A3C2B] text-[11px] font-bold">
                {form.noticeText}
              </div>
              <p className="text-[10px] text-[#1A3C2B]/60 pt-2 border-t border-[#1A3C2B]/20">{form.footerText}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
