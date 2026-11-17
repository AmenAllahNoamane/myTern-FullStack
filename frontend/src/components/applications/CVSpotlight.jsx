import { useCallback, useEffect, useState } from "react"
import {
  AlertCircle,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  Maximize2,
  X,
} from "lucide-react"
import { getApplicationCv } from "../../services/applicationService"

const formatSize = (size) =>
  size ? `${Math.max(1, Math.round(size / 1024))} Ko` : ""

function ActionButton({ icon: Icon, label, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--papier)] px-3 text-sm font-bold text-[var(--figue)] transition hover:border-[var(--figue)] hover:bg-[var(--figue-soft)] disabled:opacity-50 sm:px-4"
    >
      <Icon size={17} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}

/**
 * Lecteur des documents d'une candidature (CV, lettre de motivation…).
 * `documents` : [{ key, label, file, fetchUrl }]. Sans `documents`,
 * affiche uniquement le CV (`cv`), comme la première version.
 */
export default function CVSpotlight({ applicationId, cv, documents }) {
  const docs = (
    documents || [
      { key: "cv", label: "CV", file: cv, fetchUrl: getApplicationCv },
    ]
  ).filter((doc) => doc.file)

  const [activeKey, setActiveKey] = useState(docs[0]?.key)
  const [urls, setUrls] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [expanded, setExpanded] = useState(false)

  const active = docs.find((doc) => doc.key === activeKey) || docs[0]

  const load = useCallback(
    async (doc) => {
      setLoading(true)
      setError("")
      try {
        const response = await doc.fetchUrl(applicationId)
        if (!response?.url) throw new Error("Document indisponible.")
        setUrls((current) => ({ ...current, [doc.key]: response.url }))
      } catch (err) {
        setError(err.message || "Impossible de charger le document.")
      } finally {
        setLoading(false)
      }
    },
    [applicationId],
  )

  // Chargement à l'ouverture d'un onglet (une seule fois par document).
  useEffect(() => {
    if (active && !urls[active.key]) load(active)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.key, applicationId])

  // Plein écran : Échap pour fermer, page bloquée en arrière-plan.
  useEffect(() => {
    if (!expanded) return
    const onKey = (event) => event.key === "Escape" && setExpanded(false)
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener("keydown", onKey)
    }
  }, [expanded])

  // Le lien signé expire après 5 min : on en demande un neuf à chaque ouverture.
  const openInNewTab = async () => {
    const tab = window.open("", "_blank")
    try {
      const response = await active.fetchUrl(applicationId)
      if (tab) tab.location.href = response.url
    } catch (err) {
      tab?.close()
      setError(err.message || "Impossible d'ouvrir le document.")
    }
  }

  if (!active) return null

  const Icon = active.key === "cv" ? FileText : Mail

  const viewer = (
    <div className="relative min-h-0 flex-1 bg-[#F1F2F4]">
      {loading ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 text-[var(--figue)]">
          <Loader2 size={30} className="animate-spin" />
          <p className="text-sm">Chargement du document…</p>
        </div>
      ) : error ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
          <AlertCircle size={32} className="text-[var(--corail)]" />
          <p className="text-sm text-[var(--olive-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => load(active)}
            className="rounded-full bg-[var(--figue)] px-5 py-2 text-sm font-bold text-white"
          >
            Réessayer
          </button>
        </div>
      ) : urls[active.key] ? (
        <iframe
          key={urls[active.key]}
          src={urls[active.key]}
          title={active.label}
          className="h-full w-full border-0"
        />
      ) : null}
    </div>
  )

  const header = (
    <div className="border-b border-[var(--border)]">
      {docs.length > 1 && (
        <div role="tablist" className="flex gap-1 px-4 pt-3">
          {docs.map((doc) => {
            const selected = doc.key === active.key
            return (
              <button
                key={doc.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveKey(doc.key)}
                className={`-mb-px rounded-t-xl border-b-2 px-4 py-2 text-sm font-bold transition ${
                  selected
                    ? "border-[var(--corail)] text-[var(--encre)]"
                    : "border-transparent text-[var(--olive-muted)] hover:text-[var(--encre)]"
                }`}
              >
                {doc.label}
              </button>
            )
          })}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-xl bg-[var(--corail-soft)] p-3 text-[var(--corail)]">
            <Icon size={20} />
          </div>
          <div className="min-w-0">
            <p className="mb-0 truncate text-sm font-bold">
              {active.file.originalName || active.label}
            </p>
            <p className="mb-0 text-xs text-[var(--olive-muted)]">
              PDF{active.file.size ? ` · ${formatSize(active.file.size)}` : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ActionButton
            icon={ExternalLink}
            label="Ouvrir dans un onglet"
            onClick={openInNewTab}
          />
          {expanded ? (
            <ActionButton
              icon={X}
              label="Fermer"
              onClick={() => setExpanded(false)}
            />
          ) : (
            <ActionButton
              icon={Maximize2}
              label="Agrandir"
              onClick={() => setExpanded(true)}
              disabled={!urls[active.key]}
            />
          )}
        </div>
      </div>
    </div>
  )

  return (
    <>
      <section className="flex h-[560px] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--papier)] shadow-sm md:h-[680px]">
        {header}
        {expanded ? (
          <div className="grid flex-1 place-items-center bg-[#F1F2F4] text-sm text-[var(--olive-muted)]">
            Document affiché en plein écran
          </div>
        ) : (
          viewer
        )}
      </section>

      {expanded && (
        <div
          className="fixed inset-0 z-50 flex bg-[var(--encre)]/60 p-3 backdrop-blur-sm md:p-8"
          onMouseDown={() => setExpanded(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={active.label}
            className="flex w-full flex-col overflow-hidden rounded-2xl bg-[var(--papier)] shadow-2xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            {header}
            {viewer}
          </div>
        </div>
      )}
    </>
  )
}
