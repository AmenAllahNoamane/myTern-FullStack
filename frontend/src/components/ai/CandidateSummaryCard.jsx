import { useState } from "react"
import { AlertTriangle, CheckCircle2, CircleDashed, RefreshCw, Sparkles } from "lucide-react"
import Card from "../common/Card"
import Button from "../common/Button"
import Badge from "../common/Badge"
import useFetch from "../../hooks/useFetch"
import { formatDate } from "../../utils/helpers"
import {
  generateCandidateSummary,
  getCandidateSummary,
} from "../../services/applicationService"

function SummaryList({ title, items, icon: Icon, tone }) {
  if (!items?.length) return null
  return (
    <div>
      <h3 className="mb-2 text-sm font-extrabold">{title}</h3>
      <ul className="grid gap-2">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2 text-sm leading-relaxed">
            <Icon size={16} className={`mt-0.5 shrink-0 ${tone}`} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * US32 : résumé IA des points forts et des manques d'un candidat pour l'offre.
 * L'IA est facultative : si elle est indisponible, un message s'affiche et la
 * fiche candidat reste utilisable.
 */
export default function CandidateSummaryCard({ applicationId }) {
  const { data: summary, setData, loading } = useFetch(
    () => getCandidateSummary(applicationId).catch(() => null),
    [applicationId],
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const generate = async () => {
    setBusy(true)
    setError("")
    try {
      setData(await generateCandidateSummary(applicationId))
    } catch (err) {
      setError(err.message || "Le résumé IA est indisponible pour le moment.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[var(--corail-soft)] p-3 text-[var(--corail)]">
            <Sparkles size={20} />
          </div>
          <div>
            <h2 className="font-title mb-0 text-xl font-extrabold">Résumé IA</h2>
            <p className="mb-0 text-xs text-[var(--olive-muted)]">
              Points forts et manques du candidat pour cette offre
            </p>
          </div>
        </div>
        <Button
          variant={summary ? "soft" : "secondary"}
          icon={summary ? RefreshCw : Sparkles}
          loading={busy}
          disabled={loading}
          onClick={generate}
        >
          {summary ? "Régénérer" : "Résumé IA"}
        </Button>
      </div>

      {error && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]">
          <AlertTriangle size={17} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}

      {busy && !summary && (
        <p className="text-sm text-[var(--olive-muted)]">
          Lecture du CV et de l'offre… cela peut prendre quelques secondes.
        </p>
      )}

      {!summary && !busy && !error && !loading && (
        <p className="mb-0 text-sm text-[var(--olive-muted)]">
          Générez une synthèse du CV au regard de l'offre pour gagner du temps.
          Elle complète votre lecture du CV, sans la remplacer.
        </p>
      )}

      {summary && (
        <div className="grid gap-5">
          {summary.resume && (
            <p className="mb-0 rounded-2xl bg-[var(--creme)] p-4 text-sm leading-relaxed">
              {summary.resume}
            </p>
          )}
          <div className="grid gap-5 md:grid-cols-2">
            <SummaryList
              title="Points forts"
              items={summary.pointsForts}
              icon={CheckCircle2}
              tone="text-[var(--success)]"
            />
            <SummaryList
              title="Manques"
              items={summary.manques}
              icon={CircleDashed}
              tone="text-[var(--corail)]"
            />
          </div>
          {summary.manques?.length === 0 && summary.acquises?.length > 0 && (
            <p className="mb-0 text-sm text-[var(--success)]">
              Toutes les compétences demandées apparaissent dans le CV.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--olive-muted)]">
            <Badge variant="ai">Généré par IA</Badge>
            {summary.generatedAt && <span>le {formatDate(summary.generatedAt)}</span>}
            <span>· à vérifier avec le CV.</span>
          </div>
        </div>
      )}
    </Card>
  )
}
