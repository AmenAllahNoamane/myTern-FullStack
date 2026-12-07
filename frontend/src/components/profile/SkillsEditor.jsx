import { useState } from "react"
import { Check, Pencil, Plus, RefreshCw, Sparkles, X } from "lucide-react"
import Card from "../common/Card"
import Badge from "../common/Badge"
import Button from "../common/Button"
import { formatDate } from "../../utils/helpers"
import {
  addSkill,
  pendingSuggestions,
  removeSkill,
  renameSkill,
  MAX_SKILLS,
} from "../../utils/skills"

const STATUS = {
  done: { label: "CV analysé", variant: "success" },
  failed: { label: "Analyse indisponible", variant: "secondary" },
  pending: { label: "Analyse en cours", variant: "ai" },
}

/**
 * US06 : compétences du profil.
 * - liste modifiable (ajout, renommage, suppression), enregistrée aussitôt ;
 * - suggestions issues de l'analyse du CV, ajoutables en un clic ;
 * - bouton « Réanalyser mon CV ».
 */
export default function SkillsEditor({
  details,
  hasCv,
  onSave,
  onReanalyze,
  reanalyzing = false,
}) {
  const skills = details?.skills || []
  const suggestions = pendingSuggestions(details?.unknownSkills, skills)
  const status = STATUS[details?.analysisStatus]
  const [draft, setDraft] = useState("")
  const [editing, setEditing] = useState(null)
  const [editValue, setEditValue] = useState("")
  const [busy, setBusy] = useState(false)

  const commit = async (next) => {
    if (JSON.stringify(next) === JSON.stringify(skills)) return
    setBusy(true)
    try {
      await onSave(next)
    } finally {
      setBusy(false)
    }
  }

  const add = async (event) => {
    event.preventDefault()
    const value = draft
    setDraft("")
    await commit(addSkill(skills, value))
  }

  const startEdit = (skill) => {
    setEditing(skill)
    setEditValue(skill)
  }

  const saveEdit = async (event) => {
    event?.preventDefault()
    const previous = editing
    setEditing(null)
    await commit(renameSkill(skills, previous, editValue))
  }

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-title mb-1 text-xl font-extrabold">Compétences</h2>
          <p className="mb-0 text-xs text-[var(--olive-muted)]">
            {skills.length} / {MAX_SKILLS} · utilisées pour calculer votre
            compatibilité avec les offres.
          </p>
        </div>
        {hasCv && (
          <Button
            type="button"
            variant="soft"
            icon={RefreshCw}
            loading={reanalyzing}
            onClick={onReanalyze}
          >
            Réanalyser mon CV
          </Button>
        )}
      </div>

      {status && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-[var(--olive-muted)]">
          <Badge variant={status.variant}>{status.label}</Badge>
          {details.analyzedAt && <span>le {formatDate(details.analyzedAt)}</span>}
          {details.analysisStatus === "done" && details.analysisSource === "dictionary" && (
            <span>· analyse simplifiée (IA indisponible)</span>
          )}
          {details.analysisStatus === "failed" && (
            <span>
              · vos compétences restent modifiables à la main ; réessayez plus tard.
            </span>
          )}
        </div>
      )}

      {skills.length === 0 ? (
        <p className="text-sm italic text-[var(--olive-muted)]">
          Aucune compétence pour l'instant.{" "}
          {hasCv
            ? "Réanalysez votre CV ou ajoutez-les ci-dessous."
            : "Déposez votre CV pour les détecter automatiquement, ou ajoutez-les ci-dessous."}
        </p>
      ) : (
        <ul className="mb-4 flex flex-wrap gap-2">
          {skills.map((skill) =>
            editing === skill ? (
              <li key={skill}>
                <form onSubmit={saveEdit} className="flex items-center gap-1">
                  <input
                    autoFocus
                    aria-label={`Modifier ${skill}`}
                    className="h-8 w-36 rounded-full border border-[var(--figue)] bg-[var(--papier)] px-3 text-xs outline-none"
                    maxLength={60}
                    value={editValue}
                    onChange={(event) => setEditValue(event.target.value)}
                    onKeyDown={(event) => event.key === "Escape" && setEditing(null)}
                  />
                  <button
                    type="submit"
                    className="grid h-7 w-7 place-items-center rounded-full text-[var(--success)] hover:bg-[var(--success-soft)]"
                    aria-label="Valider"
                  >
                    <Check size={15} />
                  </button>
                  <button
                    type="button"
                    className="grid h-7 w-7 place-items-center rounded-full text-[var(--olive-muted)] hover:bg-[var(--creme)]"
                    onClick={() => setEditing(null)}
                    aria-label="Annuler"
                  >
                    <X size={15} />
                  </button>
                </form>
              </li>
            ) : (
              <li key={skill}>
                <Badge variant="primary" className="gap-1 py-1.5 pr-1.5">
                  {skill}
                  <button
                    type="button"
                    disabled={busy}
                    className="ml-1 grid h-5 w-5 place-items-center rounded-full opacity-60 hover:bg-[var(--papier)] hover:opacity-100"
                    onClick={() => startEdit(skill)}
                    aria-label={`Modifier ${skill}`}
                    title="Modifier"
                  >
                    <Pencil size={11} />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="grid h-5 w-5 place-items-center rounded-full opacity-60 hover:bg-[var(--papier)] hover:opacity-100"
                    onClick={() => commit(removeSkill(skills, skill))}
                    aria-label={`Retirer ${skill}`}
                    title="Retirer"
                  >
                    <X size={12} />
                  </button>
                </Badge>
              </li>
            ),
          )}
        </ul>
      )}

      <form onSubmit={add} className="flex gap-2">
        <input
          aria-label="Nouvelle compétence"
          placeholder="Ajouter une compétence (ex. React)"
          maxLength={60}
          className="h-11 min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--papier)] px-4 text-sm outline-none focus:border-[var(--figue)] focus:ring-4 focus:ring-[var(--figue-soft)]"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button
          type="submit"
          icon={Plus}
          loading={busy}
          disabled={!draft.trim() || skills.length >= MAX_SKILLS}
        >
          Ajouter
        </Button>
      </form>

      {suggestions.length > 0 && (
        <div className="mt-5 rounded-2xl bg-[var(--creme)] p-4">
          <p className="mb-3 flex items-center gap-2 text-sm font-bold">
            <Sparkles size={16} className="text-[var(--corail)]" />
            Aussi repérées dans votre CV
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((skill) => (
              <button
                key={skill}
                type="button"
                disabled={busy || skills.length >= MAX_SKILLS}
                onClick={() => commit(addSkill(skills, skill))}
                className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--figue)] px-3 py-1 text-xs font-bold text-[var(--figue)] transition hover:bg-[var(--figue-soft)] disabled:opacity-50"
                title="Ajouter à mes compétences"
              >
                <Plus size={12} />
                {skill}
              </button>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}
