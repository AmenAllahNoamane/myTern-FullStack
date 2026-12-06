import { useState } from "react"
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react"
import { Link, useLocation, useNavigate } from "react-router"
import AuthShell from "./AuthShell"
import Input from "../../components/common/Input"
import Button from "../../components/common/Button"
import useAuth from "../../hooks/useAuth"

export default function Login() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  })
  const [show, setShow] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const submit = async (event) => {
    event.preventDefault()
    if (!form.email || !form.password)
      return setError("Email et mot de passe obligatoires.")
    setLoading(true)
    setError("")
    try {
      const response = await login(form)
      navigate(
        location.state?.from ||
          (response.user.role === "company" ? "/entreprise" : "/etudiant"),
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }
  return (
    <AuthShell>
      <p className="eyebrow">Heureux de vous revoir</p>
      <h1 className="font-title text-4xl font-extrabold">
        Connectez-vous à votre espace.
      </h1>
      <p className="mb-8 text-[var(--olive-muted)]">
        Des opportunités fraîches vous attendent.
      </p>
      <form className="grid gap-5" onSubmit={submit}>
        <Input
          label="Adresse email"
          type="email"
          icon={Mail}
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
        />
        <div className="relative">
          <Input
            label="Mot de passe"
            type={show ? "text" : "password"}
            icon={LockKeyhole}
            value={form.password}
            onChange={(event) =>
              setForm({ ...form, password: event.target.value })
            }
          />
          <button
            type="button"
            className="absolute bottom-3 right-4 text-[var(--olive-muted)]"
            onClick={() => setShow(!show)}
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <Link
          to="/mot-de-passe-oublie"
          className="-mt-2 justify-self-end text-sm font-bold text-[var(--figue)] hover:underline"
        >
          Mot de passe oublié ?
        </Link>
        {error && (
          <p className="mb-0 rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" loading={loading}>
          Se connecter
        </Button>
      </form>
      <p className="mt-7 text-center text-sm text-[var(--olive-muted)]">
        Nouveau sur MyTern ?{" "}
        <Link to="/inscription" className="font-bold text-[var(--figue)]">
          Créer un compte
        </Link>
      </p>
    </AuthShell>
  )
}
