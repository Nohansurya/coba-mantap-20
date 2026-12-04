import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import api from '../services/api'
import { AuthContext } from './AuthContext'

export default function AuthProvider({ children }) {
  // Ambil sesi user yang tersimpan di localStorage agar render instan (0ms) tanpa flicker
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })

  // Loading hanya bernilai true jika ada token tapi data user belum ada sama sekali
  const [loading, setLoading] = useState(() => {
    const hasToken = Boolean(localStorage.getItem('token'))
    const hasUser = Boolean(localStorage.getItem('user'))
    return hasToken && !hasUser
  })

  const fetchedRef = useRef(false)

  // Saat aplikasi dimuat: verifikasi dan sinkronisasi sesi ke backend secara senyap (SWR)
  useEffect(() => {
    if (!localStorage.getItem('token') || fetchedRef.current) return
    fetchedRef.current = true

    api
      .get('/me')
      .then((res) => {
        setUser(res.data)
        try {
          localStorage.setItem('user', JSON.stringify(res.data))
        } catch {}
      })
      .catch(() => {
        // Token sudah kedaluwarsa atau tidak valid di backend
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const saveSession = useCallback((data) => {
    localStorage.setItem('token', data.token)
    try {
      localStorage.setItem('user', JSON.stringify(data.user))
    } catch {}
    setUser(data.user)
    return data.user
  }, [])

  const login = useCallback(
    async (email, password) => {
      const res = await api.post('/login', { email, password })
      return saveSession(res.data)
    },
    [saveSession],
  )

  const register = useCallback(
    async (form) => {
      const res = await api.post('/register', form)
      return saveSession(res.data)
    },
    [saveSession],
  )

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser)
    try {
      if (nextUser) {
        localStorage.setItem('user', JSON.stringify(nextUser))
      } else {
        localStorage.removeItem('user')
      }
    } catch {}
  }, [])

  const clearSession = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/logout')
    } catch {
      // Token mungkin sudah tidak valid; tetap bersihkan sesi lokal
    }
    clearSession()
  }, [clearSession])

  const value = useMemo(
    () => ({ user, loading, login, register, logout, updateUser, clearSession }),
    [user, loading, login, register, logout, updateUser, clearSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
