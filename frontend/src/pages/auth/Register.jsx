import { useState } from "react"

import {
  Building2,
  CheckCircle2,
  Circle,
  GraduationCap,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react"

import { Link, useNavigate, useSearchParams } from "react-router"

import AuthShell from "./AuthShell"

import Input from "../../components/common/Input"

import Button from "../../components/common/Button"

import useAuth from "../../hooks/useAuth"

const FIELD_ORDER = ["fullName", "companyName", "email", "password"]

// Consignes claires et bienveillantes : on dit quoi faire, pas ce qui manque.

function validate(form, role) {
  const errors = {}

  const fullName = form.fullName.trim()

  if (!fullName) errors.fullName = "Indiquez votre prénom et votre nom."
  else if (fullName.length < 2)
    errors.fullName = "Votre nom semble un peu court : 2 caractères minimum."

  if (role === "company" && !form.companyName.trim())
    errors.companyName = "Indiquez le nom de votre entreprise."

  const email = form.email.trim()

  if (!email) errors.email = "Indiquez votre adresse e-mail."
  else if (!/^\S+@\S+\.\S+$/.test(email))
    errors.email = "Vérifiez votre adresse e-mail, par exemple nom@exemple.com."

  if (!form.password) errors.password = "Choisissez un mot de passe."
  else if (form.password.length < 8)
    errors.password = "Votre mot de passe doit contenir au moins 8 caractères."

  return errors
}

// Associe une erreur renvoyée par le serveur au champ concerné.

function fieldFromServerMessage(text = "") {
  const lower = text.toLowerCase()

  if (lower.includes("email") || lower.includes("e-mail")) return "email"

  if (lower.includes("mot de passe")) return "password"

  if (lower.includes("entreprise")) return "companyName"

  if (lower.includes("nom")) return "fullName"

  return null
}

export default function Register() {
  const [params] = useSearchParams()

  const [role, setRole] = useState(params.get("role") || "student")

  const [form, setForm] = useState({
    fullName: "",

    companyName: "",

    email: "",

    password: "",
  })

  const [errors, setErrors] = useState({})

  // Un champ n'est vérifié qu'une fois quitté (ou à l'envoi).

  const [touched, setTouched] = useState({})

  const [serverError, setServerError] = useState("")

  const [loading, setLoading] = useState(false)

  const { register } = useAuth()

  const navigate = useNavigate()

  const update = (key) => (event) => {
    const next = { ...form, [key]: event.target.value }

    setForm(next)

    // Correction en direct : le message disparaît dès que c'est bon.

    if (touched[key]) setErrors(validate(next, role))
  }

  const blur = (key) => () => {
    setTouched((current) => ({ ...current, [key]: true }))

    setErrors(validate(form, role))
  }

  const changeRole = (value) => {
    setRole(value)

    setErrors(validate(form, value))
  }

  // Erreur visible seulement pour un champ déjà quitté.

  const fieldError = (key) => (touched[key] ? errors[key] : undefined)

  const isValid = (key) => touched[key] && !errors[key] && Boolean(form[key])

  const submit = async (event) => {
    event.preventDefault()

    if (loading) return

    setServerError("")

    const found = validate(form, role)

    setErrors(found)

    setTouched({
      fullName: true,
      companyName: true,
      email: true,
      password: true,
    })

    if (Object.keys(found).length) {
      const first = FIELD_ORDER.find((field) => found[field])

      document.querySelector(`[data-field="${first}"]`)?.focus()

      return
    }

    setLoading(true)

    try {
      const response = await register({
        fullName: form.fullName.trim(),

        email: form.email.trim().toLowerCase(),

        password: form.password,

        role,

        ...(role === "company" && { companyName: form.companyName.trim() }),
      })

      navigate(response.user.role === "company" ? "/entreprise" : "/etudiant", {
        replace: true,
      })
    } catch (err) {
      const message = err.message || "Impossible de créer le compte."

      const field = fieldFromServerMessage(message)

      if (field) {
        setErrors({ [field]: message })

        setTouched((current) => ({ ...current, [field]: true }))

        document.querySelector(`[data-field="${field}"]`)?.focus()
      } else {
        setServerError(message)
      }
    } finally {
      setLoading(false)
    }
  }

  const passwordOk = form.password.length >= 8

  return (
    <AuthShell quote="Chaque grande carrière commence par une première rencontre.">
      <p className="eyebrow">Bienvenue dans l'aventure</p>
      <h1 className="font-title text-4xl font-extrabold">
        Commençons par faire connaissance.
      </h1>
      <p className="mb-7 text-[var(--olive-muted)]">
        Quel espace souhaitez-vous créer ?
      </p>
      <div className="mb-7 grid grid-cols-2 gap-3">
        {[
          [
            "student",

            GraduationCap,

            "Étudiant(e)",

            "Je cherche mon prochain stage",
          ],

          ["company", Building2, "Entreprise", "Je cherche de beaux profils"],
        ].map(([value, Icon, title, text]) => (
          <button
            key={value}
            type="button"
            aria-pressed={role === value}
            onClick={() => changeRole(value)}
            className={`rounded-[var(--r-md)] border p-4 text-left transition ${
              role === value
                ? "border-[var(--figue)] bg-[var(--figue-soft)] shadow-[var(--shadow-soft)]"
                : "border-[var(--border)] hover:border-[var(--figue)]"
            }`}
          >
            <Icon className="mb-5 text-[var(--corail)]" />
            <strong className="block">{title}</strong>
            <span className="text-xs text-[var(--olive-muted)]">{text}</span>
          </button>
        ))}
      </div>
      <form className="grid gap-4" onSubmit={submit} noValidate>
        <Input
          label="Nom complet *"
          icon={UserRound}
          data-field="fullName"
          autoComplete="name"
          maxLength={100}
          value={form.fullName}
          error={fieldError("fullName")}
          valid={isValid("fullName")}
          onBlur={blur("fullName")}
          onChange={update("fullName")}
        />
        {role === "company" && (
          <Input
            label="Nom de l'entreprise *"
            icon={Building2}
            data-field="companyName"
            autoComplete="organization"
            maxLength={120}
            value={form.companyName}
            error={fieldError("companyName")}
            valid={isValid("companyName")}
            onBlur={blur("companyName")}
            onChange={update("companyName")}
          />
        )}
        <Input
          label="Adresse e-mail *"
          icon={Mail}
          type="email"
          data-field="email"
          autoComplete="email"
          maxLength={254}
          placeholder="nom@exemple.com"
          inputMode="email"
          value={form.email}
          error={fieldError("email")}
          valid={isValid("email")}
          onBlur={blur("email")}
          onChange={update("email")}
        />
        <div className="grid gap-2">
          <Input
            label="Mot de passe *"
            icon={LockKeyhole}
            type="password"
            data-field="password"
            autoComplete="new-password"
            value={form.password}
            error={fieldError("password")}
            valid={passwordOk}
            onBlur={blur("password")}
            onChange={update("password")}
          />
          {!fieldError("password") && (
            <span
              className={`flex items-center gap-1.5 text-xs font-medium transition ${
                passwordOk
                  ? "text-[var(--success)]"
                  : "text-[var(--olive-muted)]"
              }`}
            >
              {passwordOk ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              Au moins 8 caractères
              {!passwordOk && form.password && ` (${form.password.length}/8)`}
            </span>
          )}
        </div>
        {serverError && (
          <p
            role="alert"
            className="mb-0 rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]"
          >
            {serverError}
          </p>
        )}
        <Button type="submit" loading={loading} className="w-full">
          Créer mon espace
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-[var(--olive-muted)]">
        Déjà inscrit(e) ?{" "}
        <Link to="/connexion" className="font-bold text-[var(--figue)]">
          Se connecter
        </Link>
      </p>
    </AuthShell>
  )
}
