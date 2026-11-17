
import { useEffect, useState } from "react"
import {
  FileText,
  Maximize2,
  Minimize2,
  ExternalLink,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react"
import { getApplicationCv } from "../../services/applicationService"

// Réutilisable pour tout PDF de candidature (CV, lettre de motivation).
export default function CVSpotlight({
  applicationId,
  cv,
  fetchUrl = getApplicationCv,
  title = "CV du candidat",
}) {
  const [cvUrl, setCvUrl] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [expanded, setExpanded] = useState(false)

  // Le backend fournit une URL temporaire valable 300 secondes.
  const loadCv = async () => {
    setLoading(true)
    setError("")

    try {
      const response = await fetchUrl(applicationId)
      if (!response?.url) {
        throw new Error("URL du document indisponible.")
      }
      setCvUrl(response.url)
    } catch (err) {
      setCvUrl(null)
      setError(err.message || "Impossible de charger le document.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setCvUrl(null)
    setExpanded(false)
    loadCv()
  }, [applicationId])

  useEffect(() => {
    if (!expanded) return

    const handleEscape = (event) => {
      if (event.key === "Escape") setExpanded(false)
    }

    window.addEventListener("keydown", handleEscape)
    return () => window.removeEventListener("keydown", handleEscape)
  }, [expanded])

  return (
    <section
      className={
        expanded
          ? "fixed inset-3 z-50 flex flex-col overflow-hidden rounded-2xl bg-[var(--background,#FFFDF9)] shadow-2xl md:inset-8"
          : "overflow-hidden rounded-2xl border border-[var(--border,#E5E7EB)] bg-white shadow-sm"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] p-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-xl bg-[#E65826]/10 p-3 text-[#E65826]">
            <FileText size={22} />
          </div>
          <div className="min-w-0">
            <h2 className="font-title text-lg font-extrabold">
              {title}
            </h2>
            <p className="truncate text-xs text-[var(--olive-muted)]">
              {cv?.originalName || "Document PDF"}
              {cv?.size ? ` · ${(cv.size / 1024).toFixed(0)} Ko` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadCv}
            disabled={loading}
            title="Actualiser"
            aria-label="Actualiser"
            className="rounded-xl p-2 text-[#173B57] transition hover:bg-gray-100 disabled:opacity-50"
          >
            <RefreshCw size={18} />
          </button>

          {cvUrl && (
            <a
              href={cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Ouvrir dans un nouvel onglet"
              aria-label="Ouvrir dans un nouvel onglet"
              className="rounded-xl p-2 text-[#173B57] transition hover:bg-gray-100"
            >
              <ExternalLink size={18} />
            </a>
          )}

          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            title={expanded ? "Réduire" : "Agrandir"}
            aria-label={expanded ? "Réduire le lecteur" : "Agrandir le lecteur"}
            className="rounded-xl p-2 text-[#173B57] transition hover:bg-gray-100"
          >
            {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
        </div>
      </div>

      <div
        className={
          expanded
            ? "min-h-0 flex-1 bg-[#F1F2F4]"
            : "relative h-[500px] bg-[#F1F2F4] md:h-[650px]"
        }
      >
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-[#173B57]">
            <Loader2 size={30} className="animate-spin" />
            <p className="text-sm">Chargement du document...</p>
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
            <AlertCircle size={32} className="text-[#E65826]" />
            <p className="text-sm text-[var(--olive-muted)]">
              {error}
            </p>
            <button
              type="button"
              onClick={loadCv}
              className="rounded-xl bg-[#173B57] px-5 py-2 text-sm font-bold text-white"
            >
              Réessayer
            </button>
          </div>
        ) : cvUrl ? (
          <iframe
            key={cvUrl}
            src={cvUrl}
            title={title}
            className="h-full w-full border-0"
          />
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-[#E5E7EB] px-4 py-3">
        <span className="text-xs text-[var(--olive-muted)]">
          Aperçu sécurisé du document
        </span>
        <span className="rounded-full bg-[#173B57]/10 px-3 py-1 text-xs font-semibold text-[#173B57]">
          PDF
        </span>
      </div>

      {expanded && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="absolute right-4 bottom-4 rounded-xl bg-[#173B57] px-4 py-2 text-sm font-bold text-white shadow-lg"
        >
          Fermer l'aperçu
        </button>
      )}
    </section>
  )
}
