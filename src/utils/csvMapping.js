/**
 * Google Form CSV exports never have predictable header names ("Full
 * Name" vs "Name" vs "Student Name"...). Rather than force a fixed
 * template, we guess the best-matching column per field by keyword, and
 * let the Super Admin confirm/correct the mapping before import.
 */
const FIELD_KEYWORDS = {
  name: ['name', 'full name', 'student name'],
  email: ['email'],
  phone: ['phone', 'mobile', 'contact'],
  institution: ['institution', 'faculty', 'school', 'college', 'university', 'department', 'organization']
}

export const STUDENT_FIELDS = [
  { key: 'name', label: 'Full name', required: true },
  { key: 'email', label: 'Email address', required: true },
  { key: 'phone', label: 'Phone number', required: false },
  { key: 'institution', label: 'Institution / Faculty', required: false }
]

export function guessMapping(headers) {
  const mapping = {}
  for (const field of STUDENT_FIELDS) {
    const keywords = FIELD_KEYWORDS[field.key]
    const match = headers.find((h) => keywords.some((k) => h.toLowerCase().trim().includes(k)))
    mapping[field.key] = match || ''
  }
  return mapping
}

function normalizeDisplayPhone(phoneStr) {
  if (!phoneStr) return ''
  const cleaned = String(phoneStr).replace(/\D/g, '')
  // If Excel stripped leading zero (e.g. 714805825 -> 9 digits starting with 7)
  if (cleaned.length === 9 && cleaned.startsWith('7')) {
    return '0' + cleaned
  }
  return cleaned || String(phoneStr).trim()
}

export function rowsFromParsedCsv(data, mapping) {
  return data
    .map((row) => {
      const rawPhone = mapping.phone ? row[mapping.phone] : ''
      return {
        name: mapping.name ? String(row[mapping.name]).trim() : '',
        email: mapping.email ? String(row[mapping.email]).trim() : '',
        phone: normalizeDisplayPhone(rawPhone),
        institution: mapping.institution ? String(row[mapping.institution]).trim() : ''
      }
    })
    .filter((r) => r.email && r.email.includes('@'))
}
