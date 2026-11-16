import { Navigate, Outlet, useLocation } from "react-router"
import useAuth from "../hooks/useAuth"

export default function ProtectedRoute({ role }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user)
    return (
      <Navigate to="/connexion" replace state={{ from: location.pathname }} />
    )
  if (user.role !== role)
    return (
      <Navigate
        to={user.role === "company" ? "/entreprise" : "/etudiant"}
        replace
      />
    )
  return <Outlet />
}
