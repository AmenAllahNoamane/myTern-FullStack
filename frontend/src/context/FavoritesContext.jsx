import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import {
  addFavorite,
  getFavoriteIds,
  removeFavorite,
} from "../services/favoriteService"

export const FavoritesContext = createContext(null)

// Favoris de l'étudiant connecté, partagés entre toutes les pages.
export function FavoritesProvider({ children }) {
  const [ids, setIds] = useState(() => new Set())
  const [pending, setPending] = useState(() => new Set())
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    getFavoriteIds()
      .then((list = []) => active && setIds(new Set(list)))
      .catch(() => {})
      .finally(() => active && setLoaded(true))
    return () => {
      active = false
    }
  }, [])

  const update = (setter, id, present) =>
    setter((current) => {
      const next = new Set(current)
      if (present) next.add(id)
      else next.delete(id)
      return next
    })

  // Mise à jour optimiste, annulée si l'API refuse.
  const toggleFavorite = useCallback(
    async (id) => {
      if (pending.has(id)) return null
      const wasFavorite = ids.has(id)
      update(setIds, id, !wasFavorite)
      update(setPending, id, true)
      try {
        const response = wasFavorite
          ? await removeFavorite(id)
          : await addFavorite(id)
        return response.message
      } catch (error) {
        update(setIds, id, wasFavorite)
        throw error
      } finally {
        update(setPending, id, false)
      }
    },
    [ids, pending],
  )

  const value = useMemo(
    () => ({
      loaded,
      isFavorite: (id) => ids.has(id),
      isPending: (id) => pending.has(id),
      toggleFavorite,
      forget: (id) => update(setIds, id, false),
    }),
    [ids, pending, loaded, toggleFavorite],
  )

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  )
}
