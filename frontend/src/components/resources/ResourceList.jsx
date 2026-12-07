import { BookOpen, ExternalLink } from "lucide-react"
import useFetch from "../../hooks/useFetch"
import { getResources } from "../../services/offerService"
import Skeleton from "../common/Skeleton"

const LEVEL_STYLES = {
  débutant: "bg-[var(--success-soft)] text-[var(--success)]",
  intermédiaire: "bg-[var(--figue-soft)] text-[var(--figue)]",
  avancé: "bg-[var(--corail-soft)] text-[var(--corail-hover)]",
}

/**
 * US35 : ressources gratuites pour des compétences à acquérir.
 * `compact` : une ressource par compétence (colonne latérale d'une offre).
 */
export default function ResourceList({ skills = [], compact = false }) {
  const key = skills.join("|")
  const { data, loading, error } = useFetch(() => getResources(skills), [key])

  if (!skills.length) return null
  if (loading) return <Skeleton className="h-24" />
  if (error || !data?.length) {
    return (
      <p className="text-xs text-[var(--olive-muted)]">
        Ressources de formation indisponibles pour le moment.
      </p>
    )
  }

  return (
    <ul className={compact ? "grid gap-3" : "grid gap-4 md:grid-cols-2 xl:grid-cols-3"}>
      {data.map((item) => (
        <li
          key={item.key}
          className="rounded-2xl border border-[var(--border)] bg-[var(--papier)] p-4"
        >
          <p className="mb-2 flex items-center gap-2 text-sm font-extrabold">
            <BookOpen size={15} className="text-[var(--corail)]" />
            {item.skill}
          </p>
          <ul className="grid gap-2">
            {(compact ? item.resources.slice(0, 1) : item.resources).map((resource) => (
              <li key={resource.url}>
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block rounded-xl bg-[var(--creme)] p-3 transition hover:bg-[var(--figue-soft)]"
                >
                  <span className="flex items-start justify-between gap-2 text-sm font-bold text-[var(--figue)] group-hover:underline">
                    {resource.title}
                    <ExternalLink size={13} className="mt-1 shrink-0" />
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--olive-muted)]">
                    {resource.source}
                    <span
                      className={`rounded-full px-2 py-0.5 font-bold ${LEVEL_STYLES[resource.level] || LEVEL_STYLES.débutant}`}
                    >
                      {resource.level}
                    </span>
                    <span className="uppercase">{resource.language}</span>
                    {resource.free && <span>· gratuit</span>}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}
