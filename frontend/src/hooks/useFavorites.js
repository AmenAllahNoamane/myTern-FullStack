import { useContext } from "react"
import { FavoritesContext } from "../context/FavoritesContext"

// Renvoie null hors de l'espace étudiant (pas de favoris).
export default function useFavorites() {
  return useContext(FavoritesContext)
}
