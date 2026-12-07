import { useEffect, useState } from "react"

import { useNavigate, useParams } from "react-router"

import { AlertCircle, Sparkles } from "lucide-react"

import {
  createOffer,
  generateOfferDescription,
  getOfferById,
  updateOffer,
} from "../../services/offerService"

import PageHeader from "../../components/common/PageHeader"

import Card from "../../components/common/Card"

import Input from "../../components/common/Input"

import Button from "../../components/common/Button"

import Skeleton from "../../components/common/Skeleton"

import RichTextEditor from "../../components/common/RichTextEditor"

import Modal from "../../components/common/Modal"

// Offre de l'API -> valeurs du formulaire.

const toForm = (offer) => ({
  title: offer.title || "",

  type: offer.type || "",

  domain: offer.domain || "",

  city: offer.city || "",

  durationValue: offer.durationValue || 1,

  durationUnit: offer.durationUnit || "month",

  deadline: offer.deadline ? offer.deadline.slice(0, 10) : "",

  description: offer.description || "",

  requiredSkills: (offer.requiredSkills || []).join(", "),

  requirements: (offer.requirements || []).join("\n"),

  missions: (offer.missions || []).join("\n"),

  coverLetter: offer.coverLetter || "optional",
})

const splitLines = (value) =>
  value

    .split("\n")

    .map((item) => item.trim())

    .filter(Boolean)

const initial = {
  title: "",

  type: "",

  domain: "",

  city: "",

  durationValue: 1,

  durationUnit: "month",

  deadline: "",

  description: "",

  requiredSkills: "",

  requirements: "",

  missions: "",

  coverLetter: "optional",
}

const coverLetterOptions = [
  { value: "none", label: "Non demandée" },

  { value: "optional", label: "Facultative" },

  { value: "required", label: "Obligatoire" },
]

const FIELD_ORDER = [
  "title",

  "type",

  "domain",

  "city",

  "durationValue",

  "deadline",

  "description",
]

// Règles identiques à celles du backend, avec un message par champ.

function validate(form, { isEdit, initialDeadline }) {
  const errors = {}

  const title = form.title.trim()

  if (!title) errors.title = "Donnez un titre à votre offre."
  else if (title.length < 3)
    errors.title = "Votre titre semble un peu court : 3 caractères minimum."

  if (!form.type.trim())
    errors.type = "Précisez le type d'offre, par exemple PFE ou stage d'été."

  if (!form.domain.trim())
    errors.domain = "Indiquez le domaine, par exemple Web ou Data."

  if (!form.city.trim())
    errors.city = "Indiquez la ville où se déroule le stage."

  const duration = Number(form.durationValue)

  if (!form.durationValue || !Number.isFinite(duration) || duration < 1)
    errors.durationValue = "Indiquez une durée d'au moins 1 semaine ou 1 mois."

  if (!form.deadline)
    errors.deadline = "Choisissez une date limite de candidature."
  else if (
    !(isEdit && form.deadline === initialDeadline) &&
    new Date(form.deadline) <= new Date()
  )
    errors.deadline = "La date limite doit être postérieure à aujourd'hui."

  if (!form.description)
    errors.description =
      "Décrivez la mission en quelques lignes : c'est ce que les étudiants lisent en premier."

  return errors
}

// Associe un message d'erreur du serveur au champ concerné.

function fieldFromServerMessage(text = "") {
  const lower = text.toLowerCase()

  if (lower.includes("titre")) return "title"

  if (lower.includes("description")) return "description"

  if (lower.includes("date")) return "deadline"

  if (lower.includes("durée")) return "durationValue"

  return null
}

export default function OfferForm() {
  const navigate = useNavigate()

  const { id } = useParams()

  const isEdit = Boolean(id)

  const [form, setForm] = useState(initial)

  const [initialDeadline, setInitialDeadline] = useState("")

  const [loadingOffer, setLoadingOffer] = useState(isEdit)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState("")

  const [errors, setErrors] = useState({})

  const [submitted, setSubmitted] = useState(false)

  const [generating, setGenerating] = useState(false)

  const [aiError, setAiError] = useState("")

  const [aiNotice, setAiNotice] = useState("")

  // US33 : mots-clés libres pour guider la génération (non enregistrés avec l'offre).
  const [keywords, setKeywords] = useState("")

  const [confirmReplace, setConfirmReplace] = useState(false)

  const updateField = (key, value) => {
    const next = { ...form, [key]: value }

    setForm(next)

    // Après une première tentative, les erreurs se mettent à jour en direct.

    if (submitted) setErrors(validate(next, { isEdit, initialDeadline }))
  }

  const set = (key) => (event) => updateField(key, event.target.value)

  // Mode modification : pré-remplissage avec l'offre existante.

  useEffect(() => {
    if (!isEdit) return

    let active = true

    getOfferById(id)

      .then((offer) => {
        if (!active) return

        const values = toForm(offer)

        setForm(values)

        setInitialDeadline(values.deadline)
      })

      .catch((err) => active && setError(err.message))

      .finally(() => active && setLoadingOffer(false))

    return () => {
      active = false
    }
  }, [id, isEdit])

  const hasDescription = () =>
    Boolean(form.description.replace(/<[^>]*>/g, "").trim())

  // Génère une proposition modifiable à partir des champs déjà saisis.

  const generateDescription = async () => {
    setConfirmReplace(false)

    setGenerating(true)

    setAiError("")

    setAiNotice("")

    try {
      const description = await generateOfferDescription({
        title: form.title,

        type: form.type,

        domain: form.domain,

        city: form.city,

        durationValue: Number(form.durationValue) || undefined,

        durationUnit: form.durationUnit,

        requiredSkills: form.requiredSkills

          .split(",")

          .map((item) => item.trim())

          .filter(Boolean),

        missions: splitLines(form.missions),

        requirements: splitLines(form.requirements),

        keywords: keywords
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      })

      // Mise à jour fonctionnelle : la saisie faite pendant la génération est conservée.

      setForm((current) => ({ ...current, description }))

      if (submitted)
        setErrors((current) => {
          const next = { ...current }

          delete next.description

          return next
        })

      setAiNotice(
        "Proposition générée par l'IA : relisez-la et adaptez-la avant d'enregistrer.",
      )
    } catch (err) {
      setAiError(err.message || "La génération a échoué. Réessayez.")
    } finally {
      setGenerating(false)
    }
  }

  const requestGeneration = () => {
    if (form.title.trim().length < 3) {
      setAiNotice("")

      setAiError(
        "Saisissez d'abord le titre de l'offre : l'IA s'en sert pour rédiger la description.",
      )

      return
    }

    if (hasDescription()) setConfirmReplace(true)
    else generateDescription()
  }

  const submit = async (event) => {
    event.preventDefault()

    setSubmitted(true)

    const found = validate(form, { isEdit, initialDeadline })

    setErrors(found)

    if (Object.keys(found).length) {
      setError("")

      const first = FIELD_ORDER.find((field) => found[field])

      const target = document.querySelector(`[data-field="${first}"]`)

      target?.scrollIntoView({ behavior: "smooth", block: "center" })

      // Champ simple, ou zone d'édition à l'intérieur de l'éditeur riche.

      const focusable = target?.matches("input, select, textarea")
        ? target
        : target?.querySelector("[contenteditable]")

      focusable?.focus({ preventScroll: true })

      return
    }

    setLoading(true)

    setError("")

    const payload = {
      title: form.title,

      description: form.description,

      type: form.type,

      domain: form.domain,

      city: form.city,

      durationValue: Number(form.durationValue),

      durationUnit: form.durationUnit,

      deadline: form.deadline,

      coverLetter: form.coverLetter,

      missions: splitLines(form.missions),

      requirements: splitLines(form.requirements),

      requiredSkills: form.requiredSkills

        .split(",")

        .map((item) => item.trim())

        .filter(Boolean),
    }

    try {
      if (isEdit) {
        // Date inchangée : on ne la renvoie pas (elle peut être passée).

        if (form.deadline === initialDeadline) delete payload.deadline

        const response = await updateOffer(id, payload)

        navigate(`/entreprise/offres/${id}`, {
          state: { message: response.message },
        })
      } else {
        await createOffer(payload)

        navigate("/entreprise/offres", {
          state: { message: "Offre publiée avec succès." },
        })
      }
    } catch (err) {
      const field = fieldFromServerMessage(err.message)

      if (field) setErrors({ [field]: err.message })

      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const errorCount = Object.keys(errors).length

  const cancelTarget = isEdit
    ? `/entreprise/offres/${id}`
    : "/entreprise/offres"

  const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0]

  if (loadingOffer)
    return (
      <div className="page-shell page-content max-w-4xl">
        <Skeleton className="h-[70vh]" />
      </div>
    )

  return (
    <div className="page-shell page-content max-w-4xl">
      <PageHeader
        eyebrow={
          isEdit ? "Gestion de l'offre" : "Une nouvelle rencontre commence ici"
        }
        title={isEdit ? "Modifier l'offre" : "Publier une offre"}
        description={
          isEdit
            ? "Les modifications sont visibles immédiatement par les étudiants."
            : "Les champs marqués d'un * sont obligatoires."
        }
      />
      <form onSubmit={submit} noValidate>
        <Card className="grid gap-5">
          {errorCount > 0 && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#a32121]/30 bg-[#fdf3f3] p-4 text-sm text-[#a32121]"
            >
              <AlertCircle size={18} className="mt-px shrink-0" />
              <span>
                <strong>
                  {errorCount === 1
                    ? "1 champ est à corriger"
                    : `${errorCount} champs sont à corriger`}
                </strong>{" "}
                avant de {isEdit ? "enregistrer" : "publier"} l'offre.
              </span>
            </div>
          )}
          <Input
            error={errors.title}
            className="scroll-mt-24"
            data-field="title"
            label="Titre de l'offre *"
            minLength={3}
            maxLength={150}
            required
            value={form.title}
            onChange={set("title")}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              error={errors.type}
              className="scroll-mt-24"
              data-field="type"
              label="Type *"
              placeholder="Ex. PFE"
              required
              value={form.type}
              onChange={set("type")}
            />
            <Input
              error={errors.domain}
              className="scroll-mt-24"
              data-field="domain"
              label="Domaine *"
              placeholder="Ex. Informatique"
              required
              value={form.domain}
              onChange={set("domain")}
            />
            <Input
              error={errors.city}
              className="scroll-mt-24"
              data-field="city"
              label="Ville *"
              placeholder="Ex. Tunis"
              required
              value={form.city}
              onChange={set("city")}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              error={errors.durationValue}
              className="scroll-mt-24"
              data-field="durationValue"
              label="Durée *"
              type="number"
              min="1"
              required
              value={form.durationValue}
              onChange={set("durationValue")}
            />
            <label className="grid gap-2 text-sm font-semibold">
              Unité *
              <select
                className="h-12 rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--papier)] px-4 font-normal outline-none focus:border-[var(--figue)] focus:ring-4 focus:ring-[var(--figue-soft)]"
                required
                value={form.durationUnit}
                onChange={set("durationUnit")}
              >
                <option value="week">Semaine(s)</option>
                <option value="month">Mois</option>
              </select>
            </label>
            <Input
              error={errors.deadline}
              className="scroll-mt-24"
              data-field="deadline"
              label="Date limite *"
              type="date"
              required
              // Une date existante déjà passée reste acceptée tant qu'on n'y touche pas.

              min={
                isEdit && form.deadline === initialDeadline
                  ? undefined
                  : tomorrow
              }
              value={form.deadline}
              onChange={set("deadline")}
            />
          </div>
          <div
            className="grid scroll-mt-24 gap-2 text-sm font-semibold"
            data-field="description"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span id="description-label">Description *</span>
              <Button
                type="button"
                variant="soft"
                icon={Sparkles}
                loading={generating}
                onClick={requestGeneration}
                className="min-h-9 py-1.5"
              >
                {generating ? "Rédaction en cours…" : "Générer avec l'IA"}
              </Button>
            </div>
            <Input
              label="Mots-clés pour l'IA (facultatif, séparés par des virgules)"
              placeholder="ex. agile, télétravail partiel, application mobile, équipe de 5"
              maxLength={300}
              value={keywords}
              onChange={(event) => setKeywords(event.target.value)}
            />
            {aiError && (
              <span
                role="alert"
                className="flex items-start gap-1.5 rounded-xl bg-[var(--corail-soft)] p-3 text-xs font-medium text-[var(--danger)]"
              >
                <AlertCircle size={14} className="mt-px shrink-0" />
                {aiError}
              </span>
            )}
            {aiNotice && (
              <span className="flex items-start gap-1.5 rounded-xl bg-[var(--figue-soft)] p-3 text-xs font-medium text-[var(--figue)]">
                <Sparkles size={14} className="mt-px shrink-0" />
                {aiNotice}
              </span>
            )}
            <RichTextEditor
              value={form.description}
              invalid={Boolean(errors.description)}
              placeholder="Présentez la mission, l'équipe, l'environnement de travail…"
              onChange={(html) => updateField("description", html)}
            />
            {errors.description && (
              <span
                role="alert"
                className="flex items-start gap-1.5 text-xs font-medium text-[#a32121]"
              >
                <AlertCircle size={14} className="mt-px shrink-0" />
                {errors.description}
              </span>
            )}
          </div>
          <Input
            label="Compétences requises (séparées par des virgules)"
            value={form.requiredSkills}
            onChange={set("requiredSkills")}
            placeholder="React, Node.js"
          />
          <label className="grid gap-2 text-sm font-semibold">
            Missions (une par ligne)
            <textarea
              className="min-h-28 rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--papier)] p-4 outline-none focus:border-[var(--figue)]"
              value={form.missions}
              onChange={set("missions")}
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Prérequis (un par ligne)
            <textarea
              className="min-h-28 rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--papier)] p-4 outline-none focus:border-[var(--figue)]"
              value={form.requirements}
              onChange={set("requirements")}
            />
          </label>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-semibold">
              Lettre de motivation
            </legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {coverLetterOptions.map((option) => (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center gap-2 rounded-[var(--r-sm)] border p-3 text-sm font-semibold ${
                    form.coverLetter === option.value
                      ? "border-[var(--figue)] bg-[var(--figue-soft)]"
                      : "border-[var(--border)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="coverLetter"
                    value={option.value}
                    checked={form.coverLetter === option.value}
                    onChange={set("coverLetter")}
                    className="accent-[var(--figue)]"
                  />
                  {option.label}
                </label>
              ))}
            </div>
            <small className="text-[var(--olive-muted)]">
              Si elle est obligatoire, l'étudiant ne pourra pas postuler sans
              joindre sa lettre (PDF).
            </small>
          </fieldset>
          {error && (
            <p className="mb-0 rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate(cancelTarget)}
            >
              Annuler
            </Button>
            <Button type="submit" loading={loading}>
              {isEdit ? "Enregistrer les modifications" : "Publier l'offre"}
            </Button>
          </div>
        </Card>
      </form>
      <Modal
        open={confirmReplace}
        onClose={() => setConfirmReplace(false)}
        title="Remplacer la description ?"
      >
        <p className="text-sm text-[var(--olive-muted)]">
          La description actuelle sera remplacée par une nouvelle proposition
          rédigée par l'IA. Vous pourrez la modifier avant d'enregistrer.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmReplace(false)}>
            Annuler
          </Button>
          <Button icon={Sparkles} onClick={generateDescription}>
            Remplacer
          </Button>
        </div>
      </Modal>
    </div>
  )
}
