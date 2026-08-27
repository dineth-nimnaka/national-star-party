import { useEffect, useState } from 'react'
import { subscribeStudents } from '../firebase/firestore'

/**
 * Subscribes to the full roster for the lifetime of the component. This is
 * what "warms" the offline cache (see firestore.js) and gives scanners an
 * in-memory Map (studentsById) they can validate scans against with zero
 * read latency, online or offline.
 */
export function useStudentsRoster() {
  const [studentsById, setStudentsById] = useState(new Map())
  const [loading, setLoading] = useState(true)
  const [isFromCache, setIsFromCache] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const unsub = subscribeStudents(
      (map, fromCache) => {
        setStudentsById(map)
        setIsFromCache(fromCache)
        setLoading(false)
      },
      (err) => {
        setError(err.message)
        setLoading(false)
      }
    )
    return unsub
  }, [])

  return { studentsById, loading, isFromCache, error }
}
