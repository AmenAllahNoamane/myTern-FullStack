import { useState } from "react"
import { ArrowLeft, Mail, MailCheck } from "lucide-react"
import { Link } from "react-router"
import AuthShell from "./AuthShell"
import Input from "../../components/common/Input"
import Button from "../../components/common/Button"
import { forgotPassword } from "../../services/authService"
import { isValidEmail } from "../../utils/validation"

export default function ForgotPassword() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [sentMessage, setSentMessage] = useState("")

  const submit = async (event) => {
    event.preventDefault()
    if (!isValidEmail(email))
      return setError("Saisissez l'adresse email de votre compte.")
    setLoading(true)
    setError("")
    try {
      const response = await forgotPassword(email.trim())
      setSentMessage(response.message)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell quote="Un oubli arrive à tout le monde. Reprenons là où vous en étiez.">
      <p className="eyebrow">Mot de passe oublié</p>
      <h1 className="font-title text-4xl font-extrabold">
        Retrouvez l'accès à votre espace.
      </h1>

      {sentMessage ? (
        <div className="mt-8 grid gap-5">
          <div className="flex items-start gap-3 rounded-2xl bg-[var(--success-soft)] p-4 text-sm text-[var(--success)]">
            <MailCheck size={20} className="mt-0.5 shrink-0" />
            <div>
              <strong className="block">Vérifiez votre boîte de réception</strong>
              {sentMessage} Le lien est valable 30 minutes. Pensez à regarder
              dans vos courriers indésirables.
            </div>
          </div>
          <Button
            variant="soft"
            className="w-full"
            onClick={() => setSentMessage("")}
          >
            Renvoyer un email
          </Button>
        </div>
      ) : (
        <>
          <p className="mb-8 text-[var(--olive-muted)]">
            Indiquez l'adresse email de votre compte : nous vous enverrons un
            lien pour choisir un nouveau mot de passe.
          </p>
          <form className="grid gap-5" onSubmit={submit} noValidate>
            <Input
              label="Adresse email"
              type="email"
              icon={Mail}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            {error && (
              <p
                role="alert"
                className="mb-0 rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]"
              >
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" loading={loading}>
              Envoyer le lien
            </Button>
          </form>
        </>
      )}

      <Link
        to="/connexion"
        className="mt-7 flex items-center justify-center gap-2 text-sm font-bold text-[var(--figue)]"
      >
        <ArrowLeft size={16} />
        Retour à la connexion
      </Link>
    </AuthShell>
  )
}
