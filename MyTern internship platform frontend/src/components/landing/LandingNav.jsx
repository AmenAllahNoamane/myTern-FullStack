import { useState } from "react"
import { Building2, CircleHelp, LayoutGrid, Menu, Route, X } from "lucide-react"
import { Link } from "react-router"
import Button from "../common/Button"
import Logo from "../common/Logo"

const links = [
  ["Comment ça marche", "#comment", Route],
  ["Fonctionnalités", "#fonctionnalites", LayoutGrid],
  ["Entreprises", "#entreprises", Building2],
  ["FAQ", "#faq", CircleHelp],
]

export default function LandingNav() {
  const [open, setOpen] = useState(false)

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-[var(--border)] bg-[var(--papier)]/95 backdrop-blur-xl">
      <div className="page-shell flex h-18 items-center justify-between gap-6">
        <div className="flex shrink-0 items-center gap-4">
          <Logo className="w-32 lg:w-40" />
          <p className="mb-0 hidden text-xs font-semibold leading-relaxed text-[var(--olive-muted)] xl:block">
            Le bon stage, au bon moment.
          </p>
        </div>

        <nav className="hidden items-center gap-1 lg:flex">
          <p className="mb-0 mr-2 hidden text-[10px] font-extrabold uppercase tracking-[.18em] text-[var(--olive-muted)] 2xl:block">
            Découvrir MyTern
          </p>
          {links.map(([label, href, Icon]) => (
            <a
              key={href}
              className="flex items-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-bold text-[var(--olive-muted)] transition hover:bg-[var(--corail-soft)] hover:text-[var(--encre)] xl:px-4"
              href={href}
            >
              <Icon size={18} className="text-[var(--corail)]" />
              {label}
            </a>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <Link to="/connexion">
            <Button variant="ghost">Se connecter</Button>
          </Link>
          <Link to="/inscription">
            <Button variant="secondary">Créer mon compte</Button>
          </Link>
        </div>

        <Button
          variant="ghost"
          className="h-11 w-11 shrink-0 p-0 lg:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Menu"
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>
      {open && (
        <div className="page-shell grid gap-2 border-t border-[var(--border)] py-4 lg:hidden">
          {links.map(([label, href, Icon]) => (
            <a
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl p-3 font-bold"
            >
              <Icon size={18} className="text-[var(--corail)]" />
              {label}
            </a>
          ))}
          <Link to="/connexion">
            <Button variant="soft" className="w-full">
              Se connecter
            </Button>
          </Link>
          <Link to="/inscription">
            <Button variant="secondary" className="w-full">
              S'inscrire
            </Button>
          </Link>
        </div>
      )}
    </header>
  )
}
