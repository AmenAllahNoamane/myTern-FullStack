import { useState } from "react"
import { Send } from "lucide-react"
import Button from "../common/Button"
import {
  RECOMMENDATION_MAX_LENGTH,
  RECOMMENDATION_MIN_LENGTH,
  validateRecommendation,
} from "../../utils/validation"

// Formulaire de rédaction ou de modification d'une recommandation.
export default function RecommendationForm({ initial = "", submitLabel, onSubmit, onCancel }) {
  const [content, setContent] = useState(initial)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const length = content.trim().length

  const submit = async (event) => {
    event.preventDefault()
    const message = validateRecommendation(content)
    if (message) return setError(message)
    setSaving(true)
    setError("")
    try {
      await onSubmit(content.trim())
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3" noValidate>
      <label className="grid gap-2 text-sm font-semibold">
        Votre recommandation
        <textarea
          value={content}
          maxLength={RECOMMENDATION_MAX_LENGTH}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Décrivez les qualités, les réalisations et le savoir-être du candidat…"
          className="min-h-36 rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--papier)] p-4 font-normal outline-none focus:border-[var(--figue)] focus:ring-4 focus:ring-[var(--figue-soft)]"
        />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--olive-muted)]">
        <span>
          Minimum {RECOMMENDATION_MIN_LENGTH} caractères · publiée sur le profil
          de l'étudiant
        </span>
        <span>
          {length}/{RECOMMENDATION_MAX_LENGTH}
        </span>
      </div>
      {error && (
        <p
          role="alert"
          className="mb-0 rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]"
        >
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Annuler
          </Button>
        )}
        <Button type="submit" icon={Send} loading={saving}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
