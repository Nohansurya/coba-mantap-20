import { useCallback, useEffect, useMemo, useState } from 'react'
import { CartContext } from './CartContext'

const STORAGE_KEY = 'cart'

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []
  } catch {
    return []
  }
}

/**
 * Bentuk item: { key, vehicle: { id, name, daily_rate }, start_date, end_date, addons: ['driver'] }
 * Disimpan di localStorage supaya keranjang bertahan saat halaman dimuat ulang.
 */
export default function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const addItem = useCallback((item) => {
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    setItems((prev) => [...prev, { ...item, key }])
  }, [])

  const removeItem = useCallback((keyOrIndex) => {
    setItems((prev) =>
      prev.filter((item, idx) => item.key !== keyOrIndex && idx !== keyOrIndex)
    )
  }, [])

  const updateItemAddons = useCallback((keyOrIndex, nextAddons) => {
    setItems((prev) =>
      prev.map((item, idx) =>
        item.key === keyOrIndex || idx === keyOrIndex
          ? { ...item, addons: Array.isArray(nextAddons) ? nextAddons : [] }
          : item
      )
    )
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo(
    () => ({ items, addItem, removeItem, updateItemAddons, clear }),
    [items, addItem, removeItem, updateItemAddons, clear]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
