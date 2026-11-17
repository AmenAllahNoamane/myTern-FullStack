import { ArrowLeft, Sparkles } from "lucide-react"
import { Link } from "react-router"
import Logo from "../../components/common/Logo"

export default function AuthShell({
  children,
  quote = "Le talent est partout. L'opportunité devrait l'être aussi.",
}) {
  return (
    <main className="min-h-screen bg-[var(--papier)] lg:grid lg:grid-cols-[1.05fr_.95fr]">
      <section className="flex min-h-screen flex-col p-6 md:p-10">
        <div className="flex items-center justify-between">
          <Logo className="w-36" />
          <Link
            to="/"
            className="flex items-center gap-2 text-sm font-bold text-[var(--olive-muted)]"
          >
            <ArrowLeft size={16} />
            Accueil
          </Link>
        </div>
        <div className="mx-auto my-auto w-full max-w-lg py-12">{children}</div>
      </section>
      <aside className="grid-dots relative hidden overflow-hidden bg-[var(--figue)] p-12 text-[var(--papier)] lg:flex lg:flex-col lg:justify-end">
        <div className="blob -right-16 top-20 h-80 w-80 bg-[var(--corail)]/45" />
        <div className="blob left-10 top-[38%] h-56 w-56 bg-[var(--safran)]/35 [animation-delay:1s]" />
        <div className="relative z-10">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-[var(--papier)]/10 px-4 py-2 text-xs font-bold">
            <Sparkles size={15} className="text-[var(--corail)]" />
            Des rencontres qui comptent
          </span>
          <blockquote className="font-title max-w-xl text-4xl font-extrabold leading-tight">
            “{quote}”
          </blockquote>
          <div className="mt-8 flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-[var(--corail)]" />
            <div>
              <strong className="block">L'équipe MyTern</strong>
              <span className="text-sm text-[var(--papier)]/60">
                À vos côtés, du CV au premier jour
              </span>
            </div>
          </div>
        </div>
      </aside>
    </main>
  )
}
