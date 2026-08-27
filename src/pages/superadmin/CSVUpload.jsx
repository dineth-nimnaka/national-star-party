import { useState } from 'react'
import Papa from 'papaparse'
import { UploadCloud, FileSpreadsheet, CheckCircle2, AlertCircle, FileText, CheckSquare, Square, Users } from 'lucide-react'
import { guessMapping, rowsFromParsedCsv, STUDENT_FIELDS } from '../../utils/csvMapping'
import { createStudentsBatch } from '../../firebase/firestore'

const STEPS = { PICK: 'pick', MAP: 'map', REVIEW: 'review', IMPORTING: 'importing', DONE: 'done' }

export default function CSVUpload() {
  const [step, setStep] = useState(STEPS.PICK)
  const [fileName, setFileName] = useState('')
  const [headers, setHeaders] = useState([])
  const [rawRows, setRawRows] = useState([])
  const [mapping, setMapping] = useState({})
  const [parsedStudents, setParsedStudents] = useState([])
  const [selectedIndices, setSelectedIndices] = useState(new Set())
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [error, setError] = useState('')
  const [importedCount, setImportedCount] = useState(0)
  const [importCategory, setImportCategory] = useState('regular') // 'regular' | 'vip'

  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setFileName(file.name)

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const cols = results.meta.fields || []
        if (!cols.length) {
          setError('Could not find a header row in this CSV.')
          return
        }
        setHeaders(cols)
        setRawRows(results.data)
        setMapping(guessMapping(cols))
        setStep(STEPS.MAP)
      },
      error: (err) => setError(err.message)
    })
  }

  const validRows = rowsFromParsedCsv(rawRows, mapping)
  const canProceedToReview = mapping.name && mapping.email && validRows.length > 0

  function proceedToReview() {
    const rows = rowsFromParsedCsv(rawRows, mapping)
    setParsedStudents(rows)
    // Select all valid rows by default
    setSelectedIndices(new Set(rows.map((_, i) => i)))
    setStep(STEPS.REVIEW)
  }

  function toggleSelectAll() {
    if (selectedIndices.size === parsedStudents.length) {
      setSelectedIndices(new Set())
    } else {
      setSelectedIndices(new Set(parsedStudents.map((_, i) => i)))
    }
  }

  function toggleStudent(index) {
    setSelectedIndices((prev) => {
      const next = new Set(prev)
      if (next.has(index)) {
        next.delete(index)
      } else {
        next.add(index)
      }
      return next
    })
  }

  async function handleImport() {
    if (selectedIndices.size === 0) return
    setStep(STEPS.IMPORTING)
    setError('')
    const rowsToImport = parsedStudents.filter((_, i) => selectedIndices.has(i))
    try {
      const tokens = await createStudentsBatch(rowsToImport, (done, total) => setProgress({ done, total }), importCategory)
      setImportedCount(tokens.length)
      setStep(STEPS.DONE)
    } catch (err) {
      setError(err.message)
      setStep(STEPS.REVIEW)
    }
  }

  function reset() {
    setStep(STEPS.PICK)
    setFileName('')
    setHeaders([])
    setRawRows([])
    setMapping({})
    setParsedStudents([])
    setSelectedIndices(new Set())
    setImportedCount(0)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 font-space">
      <div className="border-b border-[#1A3C2B]/20 pb-4 font-mono-tech">
        <h1 className="font-space text-2xl font-bold text-[#1A3C2B] uppercase tracking-tight flex items-center gap-2">
          <UploadCloud size={24} />
          03. UPLOAD STUDENT ROSTER (CSV)
        </h1>
        <p className="text-xs text-[#1A3C2B]/70 mt-0.5">
          [ IMPORT GOOGLE FORMS CSV EXPORT. REVIEW & SELECT STUDENTS BEFORE CREATING PASSES & SMS DISPATCH ]
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-sm bg-[#FF8C69]/20 border border-[#3A3A38] p-4 text-xs text-[#1A3C2B] font-mono-tech font-bold">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: FILE PICKER */}
      {step === STEPS.PICK && (
        <label className="card flex flex-col items-center justify-center gap-3 border-dashed border-2 border-[#1A3C2B] p-12 cursor-pointer bg-[#F7F7F5] hover:bg-[#1A3C2B]/5 transition-none rounded-sm font-mono-tech">
          <FileText className="text-[#1A3C2B]" size={42} />
          <div className="text-center space-y-1">
            <p className="font-bold text-sm text-[#1A3C2B] uppercase">[ CLICK TO CHOOSE A CSV FILE ]</p>
            <p className="text-xs text-[#1A3C2B]/70 font-semibold">
              Exported from Google Forms → Responses → Download CSV
            </p>
          </div>
          <input type="file" accept=".csv" className="hidden" onChange={handleFile} />
        </label>
      )}

      {/* STEP 2: COLUMN MAPPING */}
      {step === STEPS.MAP && (
        <div className="card p-6 space-y-5 border-[#1A3C2B]/30 font-mono-tech">
          <div className="flex items-center gap-2 text-[#1A3C2B] border-b border-[#1A3C2B]/20 pb-3">
            <FileSpreadsheet size={18} />
            <span className="text-xs font-bold uppercase">{fileName}</span>
            <span className="text-xs text-[#1A3C2B]/60 font-semibold">· {rawRows.length} ROWS DETECTED</span>
          </div>

          <div className="space-y-3">
            <p className="label !mb-1 text-xs font-bold text-[#1A3C2B]">MATCH CSV COLUMNS TO ROSTER FIELDS</p>
            {STUDENT_FIELDS.map((field) => (
              <div key={field.key} className="grid grid-cols-2 gap-3 items-center">
                <span className="text-xs font-bold text-[#1A3C2B]/80 uppercase">
                  {field.label}
                  {field.required && <span className="text-[#FF8C69]"> *</span>}
                </span>
                <select
                  className="input !py-2 text-xs cursor-pointer font-mono-tech"
                  value={mapping[field.key] || ''}
                  onChange={(e) => setMapping((m) => ({ ...m, [field.key]: e.target.value }))}
                >
                  <option value="">— Not in file —</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-[#1A3C2B]/20 pt-4">
            <label className="label text-xs font-bold text-[#1A3C2B]">SELECT PARTICIPANT TIER FOR THIS BATCH</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setImportCategory('regular')}
                className={`py-2 px-3 text-xs font-bold uppercase tracking-wider border rounded-sm flex items-center justify-center gap-2 ${
                  importCategory === 'regular'
                    ? 'bg-[#1A3C2B] text-white border-[#1A3C2B]'
                    : 'bg-[#F7F7F5] text-[#1A3C2B]/70 border-[#1A3C2B]/30 hover:text-[#1A3C2B]'
                }`}
              >
                <span>🟢 REGULAR DELEGATES</span>
              </button>
              <button
                type="button"
                onClick={() => setImportCategory('vip')}
                className={`py-2 px-3 text-xs font-bold uppercase tracking-wider border rounded-sm flex items-center justify-center gap-2 ${
                  importCategory === 'vip'
                    ? 'bg-[#F4D35E] text-[#1A3C2B] border-[#1A3C2B] font-bold'
                    : 'bg-[#F7F7F5] text-[#1A3C2B]/70 border-[#1A3C2B]/30 hover:text-[#1A3C2B]'
                }`}
              >
                <span>⭐ VIP GUESTS (3 MEALS)</span>
              </button>
            </div>
          </div>

          <div className="p-3 bg-[#1A3C2B]/5 border border-[#1A3C2B]/30 rounded-sm text-xs font-bold text-[#1A3C2B] flex items-center justify-between">
            <span>VALID DETECTED STUDENTS FOR REVIEW:</span>
            <span className="bg-[#1A3C2B] text-white px-2 py-0.5 rounded-sm">{validRows.length} STUDENTS</span>
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={reset} className="btn-secondary flex-1 text-xs">
              [ START OVER ]
            </button>
            <button
              onClick={proceedToReview}
              disabled={!canProceedToReview}
              className="btn-primary flex-1 text-xs"
            >
              [ PROCEED TO REVIEW ({validRows.length} STUDENTS) → ]
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: INTERACTIVE STUDENT REVIEW & CHECKBOX SELECTION GRID */}
      {step === STEPS.REVIEW && (
        <div className="card p-6 space-y-5 border-[#1A3C2B]/30 font-mono-tech">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#1A3C2B]/20 pb-4">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-[#1A3C2B] uppercase flex items-center gap-2">
                <Users size={18} />
                REVIEW & SELECT STUDENTS FOR DISPATCH
              </h2>
              <p className="text-xs text-[#1A3C2B]/70">
                [ UNCHECK ANY STUDENT YOU WISH TO EXCLUDE FROM CREATING PASSES & SENDING SMS/EMAIL ]
              </p>
            </div>

            {/* Selection Summary Badge */}
            <div className="px-3 py-1.5 bg-[#9EFFBF]/30 border border-[#1A3C2B] rounded-sm text-xs font-bold text-[#1A3C2B] shrink-0">
              SELECTED: {selectedIndices.size} / {parsedStudents.length} STUDENTS
            </div>
          </div>

          {/* Master Select All Toggle Bar */}
          <div className="flex items-center justify-between p-3 bg-[#1A3C2B]/10 border border-[#1A3C2B]/30 rounded-sm text-xs font-bold text-[#1A3C2B]">
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-2 hover:text-[#1A3C2B]/80 transition-none cursor-pointer"
            >
              {selectedIndices.size === parsedStudents.length ? (
                <CheckSquare size={16} className="text-[#1A3C2B]" />
              ) : (
                <Square size={16} className="text-[#1A3C2B]" />
              )}
              <span>
                {selectedIndices.size === parsedStudents.length ? '[✓] UNSELECT ALL' : '[✓] SELECT ALL'} ({parsedStudents.length} TOTAL)
              </span>
            </button>

            <span className="text-[11px] text-[#1A3C2B]/70 uppercase">
              ONLY CHECKED STUDENTS WILL BE IMPORTED
            </span>
          </div>

          {/* Full Scrollable Student Review Checklist Table */}
          <div className="max-h-[380px] overflow-y-auto border border-[#1A3C2B]/30 font-mono-tech rounded-sm">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-[#F7F7F5] border-b border-[#1A3C2B]/30 text-[#1A3C2B] font-bold uppercase text-[10px] tracking-wider z-10">
                <tr>
                  <th className="py-2.5 px-3 border-r border-[#1A3C2B]/20 w-10 text-center">✓</th>
                  <th className="py-2.5 px-3 border-r border-[#1A3C2B]/20">STUDENT NAME</th>
                  <th className="py-2.5 px-3 border-r border-[#1A3C2B]/20">EMAIL ADDRESS</th>
                  <th className="py-2.5 px-3 border-r border-[#1A3C2B]/20">PHONE / MOBILE</th>
                  <th className="py-2.5 px-3">INSTITUTION / FACULTY</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A3C2B]/20 text-[11px]">
                {parsedStudents.map((s, idx) => {
                  const isChecked = selectedIndices.has(idx)
                  return (
                    <tr
                      key={idx}
                      onClick={() => toggleStudent(idx)}
                      className={`cursor-pointer transition-none ${
                        isChecked ? 'bg-[#1A3C2B]/5 font-semibold' : 'opacity-40 bg-gray-100'
                      }`}
                    >
                      <td className="py-2 px-3 border-r border-[#1A3C2B]/20 text-center">
                        {isChecked ? (
                          <CheckSquare size={15} className="text-[#1A3C2B] inline-block" />
                        ) : (
                          <Square size={15} className="text-[#1A3C2B]/40 inline-block" />
                        )}
                      </td>
                      <td className="py-2 px-3 border-r border-[#1A3C2B]/20 font-bold text-[#1A3C2B]">
                        {s.name || '—'}
                      </td>
                      <td className="py-2 px-3 border-r border-[#1A3C2B]/20 text-[#1A3C2B]/90">
                        {s.email || '—'}
                      </td>
                      <td className="py-2 px-3 border-r border-[#1A3C2B]/20 text-[#1A3C2B]/90">
                        {s.phone || '—'}
                      </td>
                      <td className="py-2 px-3 text-[#1A3C2B]/90">
                        {s.institution || '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={() => setStep(STEPS.MAP)} className="btn-secondary flex-1 text-xs">
              ← [ BACK TO MAPPING ]
            </button>
            <button
              onClick={handleImport}
              disabled={selectedIndices.size === 0}
              className="btn-primary flex-1 text-xs py-3"
            >
              [ CONFIRM & DISPATCH TO {selectedIndices.size} SELECTED STUDENTS ]
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: IMPORTING IN PROGRESS */}
      {step === STEPS.IMPORTING && (
        <div className="card p-8 flex flex-col items-center gap-3 border-[#1A3C2B] text-center font-mono-tech">
          <div className="h-7 w-7 border-2 border-[#1A3C2B] border-t-transparent animate-spin rounded-none" />
          <p className="text-xs font-bold text-[#1A3C2B] uppercase">
            [ SAVING & GENERATING PASSES: {progress.done} / {progress.total} RECORDS... ]
          </p>
          <p className="text-[10px] text-[#1A3C2B]/70">
            QR codes, passes and notifications are generated server-side for selected students.
          </p>
        </div>
      )}

      {/* STEP 5: DONE */}
      {step === STEPS.DONE && (
        <div className="card p-8 flex flex-col items-center gap-3 text-center font-mono-tech border-[#1A3C2B]">
          <CheckCircle2 className="text-[#1A3C2B]" size={36} />
          <p className="font-space text-lg font-bold text-[#1A3C2B] uppercase">
            [ {importedCount} STUDENTS IMPORTED SUCCESSFULLY ]
          </p>
          <p className="text-xs text-[#1A3C2B]/70">
            QR passes have been queued for Email and SMS dispatch for selected students. Check Overview for delivery logs.
          </p>
          <button onClick={reset} className="btn-primary mt-2 text-xs">
            [ UPLOAD ANOTHER CSV FILE ]
          </button>
        </div>
      )}
    </div>
  )
}
