import { useState } from "react"
import { CheckCircle2, Eye, EyeOff, LockKeyhole } from "lucide-react"
import { Link, useNavigate, useSearchParams } from "react-router"
import AuthShell from "./AuthShell"
import Input from "../../components/common/Input"
import Button from "../../components/common/Button"
import { resetPassword } from "../../services/authService"
import {
  PASSWORD_MIN_LENGTH,
  validateNewPassword,
} from "../../utils/validation"

const TOKEN_PATTERN = /^[a-f0-9]{64}$/

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get("token") || ""
  const tokenValid = TOKEN_PATTERN.test(token)
  const navigate = useNavigate()

  const [form, setForm] = useState({ password: "", confirmation: "" })
  const [show, setShow] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const message = validateNewPassword(form.password, form.confirmation)
    if (message) return setError(message)
    setLoading(true)
    setError("")
    try {
      await resetPassword(token, form.password)
      setDone(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const passwordOk = form.password.length >= PASSWORD_MIN_LENGTH

  return (
    <AuthShell quote="Un nouveau départ, en toute sécurité.">
      <p className="eyebrow">Nouveau mot de passe</p>
      <h1 className="font-title text-4xl font-extrabold">
        Choisissez votre nouveau mot de passe.
      </h1>

      {!tokenValid ? (
        <div className="mt-8 grid gap-5">
          <p className="mb-0 rounded-xl bg-[var(--corail-soft)] p-4 text-sm text-[var(--danger)]">
            Ce lien de réinitialisation est incomplet ou invalide. Faites une
            nouvelle demande pour recevoir un lien valide.
          </p>
          <Link to="/mot-de-passe-oublie">
            <Button className="w-full">Demander un nouveau lien</Button>
          </Link>
        </div>
      ) : done ? (
        <div className="mt-8 grid gap-5">
          <div className="flex items-start gap-3 rounded-2xl bg-[var(--success-soft)] p-4 text-sm text-[var(--success)]">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
            <span>
              Votre mot de passe a été modifié. Vos autres sessions ont été
              déconnectées par sécurité.
            </span>
          </div>
          <Button className="w-full" onClick={() => navigate("/connexion")}>
            Se connecter
          </Button>
        </div>
      ) : (
        <form className="mt-8 grid gap-5" onSubmit={submit} noValidate>
          <div>
            <div className="relative">
              <Input
                label="Nouveau mot de passe"
                type={show ? "text" : "password"}
                icon={LockKeyhole}
                autoComplete="new-password"
                valid={passwordOk}
                value={form.password}
                onChange={(event) =>
                  setForm({ ...form, password: event.target.value })
                }
              />
              <button
                type="button"
                aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                className="absolute bottom-3.5 right-11 text-[var(--olive-muted)]"
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <span className="mt-2 block text-xs font-medium text-[var(--olive-muted)]">
              Au moins {PASSWORD_MIN_LENGTH} caractères.
            </span>
          </div>
          <Input
            label="Confirmez le mot de passe"
            type={show ? "text" : "password"}
            icon={LockKeyhole}
            autoComplete="new-password"
            value={form.confirmation}
            onChange={(event) =>
              setForm({ ...form, confirmation: event.target.value })
            }
          />
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]"
            >
              {error}
              {/expiré|invalide/i.test(error) && (
                <Link
                  to="/mot-de-passe-oublie"
                  className="ml-1 font-bold underline"
                >
                  Demander un nouveau lien
                </Link>
              )}
            </div>
          )}
          <Button type="submit" className="w-full" loading={loading}>
            Enregistrer le mot de passe
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
