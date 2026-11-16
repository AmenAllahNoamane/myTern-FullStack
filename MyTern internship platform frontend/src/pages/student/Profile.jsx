import { useState } from "react"
import { FileText, Upload, UserRound } from "lucide-react"
import { uploadCv } from "../../services/studentService"
import useAuth from "../../hooks/useAuth"
import PageHeader from "../../components/common/PageHeader"
import Card from "../../components/common/Card"
import Button from "../../components/common/Button"
import Toast from "../../components/common/Toast"

export default function Profile() {
  const { user } = useAuth()
  const [cv, setCv] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const [toast, setToast] = useState("")

  const handleCv = async (event) => {
    const file = event.target.files[0]
    if (!file) return
    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return setError("Veuillez sélectionner un fichier PDF.")
    }
    setUploading(true)
    setError("")
    try {
      const response = await uploadCv(file)
      setCv(response.cv)
      setToast(response.message)
      setTimeout(() => setToast(""), 3000)
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
      event.target.value = ""
    }
  }

  return (
    <div className="page-shell page-content">
      <PageHeader
        eyebrow="Votre compte"
        title="Profil et CV"
        description="Les informations du compte proviennent de votre session. Le backend ne permet pas leur modification."
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <div className="mb-6 flex items-center gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--figue-soft)] text-[var(--figue)]">
              <UserRound />
            </div>
            <div>
              <h2 className="font-title mb-1 text-xl font-extrabold">
                {user?.fullName}
              </h2>
              <p className="mb-0 text-sm text-[var(--olive-muted)]">
                Compte étudiant
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-[var(--creme)] p-4">
              <span className="text-xs text-[var(--olive-muted)]">
                Nom complet
              </span>
              <strong className="mt-1 block">{user?.fullName}</strong>
            </div>
            <div className="rounded-2xl bg-[var(--creme)] p-4">
              <span className="text-xs text-[var(--olive-muted)]">
                Adresse e-mail
              </span>
              <strong className="mt-1 block">{user?.email}</strong>
            </div>
          </div>
        </Card>
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-title mb-0 text-xl font-extrabold">Votre CV</h2>
            <FileText className="text-[var(--corail)]" />
          </div>
          {cv ? (
            <div className="rounded-2xl bg-[var(--creme)] p-4">
              <strong className="block truncate text-sm">
                {cv.originalName}
              </strong>
              <span className="text-xs text-[var(--olive-muted)]">
                {(cv.size / 1024).toFixed(0)} Ko · enregistré
              </span>
            </div>
          ) : (
            <p className="text-sm text-[var(--olive-muted)]">
              Déposez un PDF de 5 Mo maximum. Le backend ne fournit pas de lien
              de consultation du CV de profil.
            </p>
          )}
          {error && (
            <p className="rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]">
              {error}
            </p>
          )}
          <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--figue)] px-4 py-3 text-sm font-bold text-[var(--papier)]">
            <Upload size={17} />
            {uploading ? "Envoi en cours…" : "Déposer ou remplacer le CV"}
            <input
              type="file"
              name="cv"
              accept="application/pdf,.pdf"
              className="hidden"
              disabled={uploading}
              onChange={handleCv}
            />
          </label>
        </Card>
      </div>
      <Toast message={toast} />
    </div>
  )
}
