import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '../firebase/config'
import { fetchAdminProfile } from '../firebase/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null) // { role, name, email }
  const [loading, setLoading] = useState(true)
  const [profileError, setProfileError] = useState(null)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true)
      setProfileError(null)
      if (!firebaseUser) {
        setUser(null)
        setProfile(null)
        setLoading(false)
        return
      }
      setUser(firebaseUser)
      try {
        const adminProfile = await fetchAdminProfile(firebaseUser.uid)
        if (!adminProfile) {
          setProfileError(
            'This account is signed in but has no admin role assigned. Ask a Super Admin to create your access.'
          )
          setProfile(null)
        } else {
          setProfile(adminProfile)
        }
      } catch (err) {
        setProfileError(err.message)
      } finally {
        setLoading(false)
      }
    })
    return unsub
  }, [])

  const value = { user, profile, role: profile?.role || null, loading, profileError }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
