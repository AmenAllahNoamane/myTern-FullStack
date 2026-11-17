import { useState } from "react"
import { useNavigate } from "react-router"
import { createOffer } from "../../services/offerService"
import PageHeader from "../../components/common/PageHeader"
import Card from "../../components/common/Card"
import Input from "../../components/common/Input"
import Select from "../../components/common/Select"
import Button from "../../components/common/Button"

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

export default function OfferForm() {
  const navigate = useNavigate()
  const [form, setForm] = useState(initial)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const set = (key) => (event) =>
    setForm({ ...form, [key]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError("")
    try {
      await createOffer({
        title: form.title,
        description: form.description,
        type: form.type,
        domain: form.domain,
        city: form.city,
        durationValue: Number(form.durationValue),
        durationUnit: form.durationUnit,
        deadline: form.deadline,
        coverLetter: form.coverLetter,
        missions: form.missions
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        requirements: form.requirements
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        requiredSkills: form.requiredSkills
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      })
      navigate("/entreprise/offres", {
        state: { message: "Offre publiée avec succès." },
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-shell page-content max-w-4xl">
      <PageHeader
        eyebrow="Une nouvelle rencontre commence ici"
        title="Publier une offre"
        description="Renseignez les informations obligatoires attendues par le backend."
      />
      <form onSubmit={submit}>
        <Card className="grid gap-5">
          <Input
            label="Titre de l'offre *"
            minLength={3}
            maxLength={150}
            required
            value={form.title}
            onChange={set("title")}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Type *"
              placeholder="Ex. PFE"
              required
              value={form.type}
              onChange={set("type")}
            />
            <Input
              label="Domaine *"
              placeholder="Ex. Informatique"
              required
              value={form.domain}
              onChange={set("domain")}
            />
            <Input
              label="Ville *"
              placeholder="Ex. Tunis"
              required
              value={form.city}
              onChange={set("city")}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Durée *"
              type="number"
              min="1"
              required
              value={form.durationValue}
              onChange={set("durationValue")}
            />
            <Select
              label="Unité *"
              options={["week", "month"]}
              placeholder=""
              required
              value={form.durationUnit}
              onChange={set("durationUnit")}
            />
            <Input
              label="Date limite *"
              type="date"
              required
              min={new Date(Date.now() + 86400000).toISOString().split("T")[0]}
              value={form.deadline}
              onChange={set("deadline")}
            />
          </div>
          <label className="grid gap-2 text-sm font-semibold">
            Description *
            <textarea
              className="min-h-40 w-full rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--papier)] p-4 outline-none focus:border-[var(--figue)]"
              required
              value={form.description}
              onChange={set("description")}
            />
          </label>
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
              onClick={() => navigate("/entreprise/offres")}
            >
              Annuler
            </Button>
            <Button type="submit" loading={loading}>
              Publier l'offre
            </Button>
          </div>
        </Card>
      </form>
    </div>
  )
}
