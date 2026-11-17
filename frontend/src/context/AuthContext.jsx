import { createContext, useEffect, useMemo, useRef, useState } from "react"
import * as authService from "../services/authService"

export const AuthContext = createContext(null)

// Vérifier si le JWT est encore valide temporellement
function isTokenExpired(token) {
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    )

    return !payload.exp || payload.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

function getStoredUser() {
  try {
    const session = JSON.parse(localStorage.getItem("mytern_session"))

    if (!session?.token || !session?.user || isTokenExpired(session.token)) {
      localStorage.removeItem("mytern_session")
      return null
    }

    return session.user
  } catch {
    localStorage.removeItem("mytern_session")
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser)
  // Valeur courante lisible depuis les écouteurs d'événements.
  const userRef = useRef(user)
  userRef.current = user

  const clearSession = () => {
    localStorage.removeItem("mytern_session")
    setUser(null)
  }

  const saveSession = (response) => {
    localStorage.setItem(
      "mytern_session",
      JSON.stringify({
        token: response.token,
        user: response.user,
      }),
    )

    setUser(response.user)
  }

  // Met à jour l'utilisateur en session (nom, photo…) sans reconnexion.
  const updateUser = (changes) => {
    setUser((current) => {
      if (!current) return current
      const next = { ...current, ...changes }
      try {
        const session = JSON.parse(localStorage.getItem("mytern_session"))
        localStorage.setItem(
          "mytern_session",
          JSON.stringify({ ...session, user: next }),
        )
      } catch {
        // Session illisible : l'état React reste à jour.
      }
      return next
    })
  }

  const login = async (credentials) => {
    const response = await authService.login(credentials)
    saveSession(response)
    return response
  }

  const register = async (payload) => {
    const response = await authService.register(payload)
    saveSession(response)
    return response
  }

  const logout = async () => {
    try {
      await authService.logout()
    } finally {
      clearSession()
    }
  }

  useEffect(() => {
    window.addEventListener("mytern:unauthorized", clearSession)

    return () => {
      window.removeEventListener("mytern:unauthorized", clearSession)
    }
  }, [])

  // Synchronisation entre onglets : une seule session par navigateur.
  // L'événement "storage" est émis dans les AUTRES onglets quand la
  // session change (connexion à un autre compte, déconnexion…).
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== "mytern_session" && event.key !== null) return

      const nextUser = getStoredUser()
      const current = userRef.current

      // Même compte : simple mise à jour (nom, photo…).
      if (current && nextUser && current.id === nextUser.id) {
        setUser(nextUser)
        return
      }

      // Autre compte ou déconnexion : on repart d'une page propre pour
      // ne garder aucune donnée de l'ancien compte à l'écran.
      const target = !nextUser
        ? "/connexion"
        : nextUser.role === "company"
          ? "/entreprise"
          : "/etudiant"
      window.location.replace(target)
    }

    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const value = useMemo(
    () => ({
      user,
      login,
      register,
      logout,
      updateUser,
      isAuthenticated: Boolean(user),
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
