import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import api from '../services/api'
import { AuthContext } from './AuthContext'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // Selama token ada tapi /me belum selesai, anggap masih memuat.
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')))
  const fetchedRef = useRef(false)

  // Saat aplikasi dimuat: kalau ada token, tanya server siapa pemiliknya.
  useEffect(() => {
    if (!localStorage.getItem('token') || fetchedRef.current) return
    fetchedRef.current = true

    api
      .get('/me')
      .then((res) => setUser(res.data))
      .catch(() => localStorage.removeItem('token')) // token kedaluwarsa / tidak valid
      .finally(() => setLoading(false))
  }, [])

  const saveSession = useCallback((data) => {
    localStorage.setItem('token', data.token)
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

  const logout = useCallback(async () => {
    try {
      await api.post('/logout')
    } catch {
      // token mungkin sudah tidak valid; tetap bersihkan sesi lokal
    }
    localStorage.removeItem('token')
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
