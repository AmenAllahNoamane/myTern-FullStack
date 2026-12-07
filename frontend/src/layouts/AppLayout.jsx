import { useEffect, useState } from "react"
import {
  Bell,
  BriefcaseBusiness,
  FileCheck2,
  GraduationCap,
  Heart,
  Home,
  LogOut,
  Menu,
  UserRound,
  UsersRound,
  X,
  ChartColumnBig,
} from "lucide-react"
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router"
import useAuth from "../hooks/useAuth"
import Avatar from "../components/common/Avatar"
import Button from "../components/common/Button"
import Logo from "../components/common/Logo"
import NotificationBell from "../components/notifications/NotificationBell"
import { NotificationsProvider } from "../context/NotificationsContext"

const navIcons = {
  "Tableau de bord": Home,
  Offres: BriefcaseBusiness,
  Favoris: Heart,
  Notifications: Bell,
  "Mes offres": BriefcaseBusiness,
  Candidatures: FileCheck2,
  "Mes stagiaires": GraduationCap,
  Profil: UserRound,
  "Profil et CV": UserRound,
  "Compétences demandées": ChartColumnBig,
}

export default function AppLayout({ role, nav }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => setMenuOpen(false), [location.pathname])

  const root = role === "company" ? "/entreprise" : "/etudiant"
  const exit = async () => {
    await logout()
    navigate("/connexion")
  }

  const sidebarContent = (
    <>
      <div className="border-b border-[var(--border)] px-6 py-6">
        <div className="flex items-center justify-between gap-3">
          <Logo to={root} className="w-40" />
          <div className="hidden lg:block">
            <NotificationBell root={root} align="left" />
          </div>
        </div>
        <p className="mb-0 mt-3 text-xs font-semibold text-[var(--olive-muted)]">
          {role === "company"
            ? "Espace recruteur"
            : "Votre avenir commence ici"}
        </p>
      </div>

      <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-6">
        <p className="mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[.18em] text-[var(--olive-muted)]">
          Navigation
        </p>
        {nav.map(([label, path]) => {
          const Icon = navIcons[label] || UsersRound
          return (
            <NavLink
              key={path}
              to={path}
              end={path === root}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-bold transition ${
                  isActive
                    ? "bg-[var(--figue)] text-[var(--papier)] shadow-[var(--shadow-soft)]"
                    : "text-[var(--olive-muted)] hover:bg-[var(--corail-soft)] hover:text-[var(--encre)]"
                }`
              }
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="border-t border-[var(--border)] p-4">
        <Link
          to={`${root}/profil`}
          className="mb-2 flex items-center gap-3 rounded-2xl p-3 transition hover:bg-[var(--figue-soft)]"
        >
          <Avatar name={user?.fullName} src={user?.avatarUrl} />
          <div className="min-w-0 flex-1">
            <strong className="block truncate text-sm">{user?.fullName}</strong>
            <span className="text-xs text-[var(--olive-muted)]">
              Voir mon profil
            </span>
          </div>
        </Link>
        <Button
          variant="ghost"
          className="w-full justify-start"
          icon={LogOut}
          onClick={exit}
        >
          Se déconnecter
        </Button>
      </div>
    </>
  )

  return (
    <NotificationsProvider>
      <div className="min-h-screen bg-[var(--creme)]">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-[var(--border)] bg-[var(--papier)] lg:flex">
          {sidebarContent}
        </aside>

        <header className="sticky top-0 z-30 flex h-18 items-center justify-between border-b border-[var(--border)] bg-[var(--papier)]/95 px-4 backdrop-blur-xl lg:hidden">
          <Logo to={root} className="w-32" />
          <div className="flex items-center gap-2">
            <NotificationBell root={root} />
            <Button
              variant="ghost"
              className="h-11 w-11 p-0"
              onClick={() => setMenuOpen(true)}
              aria-label="Ouvrir le menu"
            >
              <Menu />
            </Button>
          </div>
        </header>

        {menuOpen && (
          <div className="fixed inset-0 z-50 bg-[var(--encre)]/40 backdrop-blur-sm lg:hidden">
            <aside className="flex h-full w-[min(88vw,320px)] flex-col bg-[var(--papier)] shadow-[var(--shadow-lift)]">
              <Button
                variant="ghost"
                className="absolute left-[min(calc(88vw-3.25rem),268px)] top-4 h-10 w-10 p-0"
                onClick={() => setMenuOpen(false)}
                aria-label="Fermer le menu"
              >
                <X />
              </Button>
              {sidebarContent}
            </aside>
          </div>
        )}

        <main className="lg:pl-72">
          <Outlet />
        </main>
      </div>
    </NotificationsProvider>
  )
}
