import { useState } from "react"
import {
  Building2,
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

export default function Register() {
  const [params] = useSearchParams()
  const [role, setRole] = useState(params.get("role") || "student")
  const [form, setForm] = useState({
    fullName: "",
    companyName: "",
    email: "",
    password: "",
  })
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()
  
 const submit = async (event) => {
  event.preventDefault()

  if (loading) return

  const fullName = form.fullName.trim()
  const email = form.email.trim().toLowerCase()
  const companyName = form.companyName.trim()

  if (
    fullName.length < 2 ||
    !/\S+@\S+\.\S+/.test(email) ||
    form.password.length < 8 ||
    (role === "company" && !companyName)
  ) {
    setError(
      "Complétez les champs obligatoires (mot de passe : 8 caractères minimum)."
    )
    return
  }

  setLoading(true)
  setError("")

  try {
    const response = await register({
      fullName,
      email,
      password: form.password,
      role,
      ...(role === "company" && { companyName }),
    })

    navigate(
      response.user.role === "company"
        ? "/entreprise"
        : "/etudiant",
      { replace: true }
    )
  } catch (err) {
    setError(err.message || "Impossible de créer le compte.")
  } finally {
    setLoading(false)
  }
}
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
            onClick={() => setRole(value)}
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
      <form className="grid gap-4" onSubmit={submit}>
        <Input
          label="Nom complet"
          icon={UserRound}
          value={form.fullName}
          minLength={2}
          maxLength={100}
          required
          onChange={(event) =>
            setForm({ ...form, fullName: event.target.value })
          }
        />
        {role === "company" && (
          <Input
            label="Nom de l'entreprise"
            icon={Building2}
            value={form.companyName}
            required
            onChange={(event) =>
              setForm({ ...form, companyName: event.target.value })
            }
          />
        )}
        <Input
          label="Adresse email"
          icon={Mail}
          type="email"
          maxLength={254}
          required
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
        />
        <Input
          label="Mot de passe"
          icon={LockKeyhole}
          type="password"
          minLength={8}
          required
          value={form.password}
          onChange={(event) =>
            setForm({ ...form, password: event.target.value })
          }
        />
        {error && (
          <p className="mb-0 rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]">
            {error}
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
