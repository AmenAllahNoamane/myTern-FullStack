import { useState } from "react"
import { FileText, Mail, Upload, X } from "lucide-react"
import { applyToOffer } from "../../services/applicationService"
import Modal from "../common/Modal"
import Button from "../common/Button"

export default function ApplyModal({ offer, open, onClose, onSuccess }) {
  const [choice, setChoice] = useState("profile")
  const [file, setFile] = useState(null)
  const [letter, setLetter] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  // Anciennes offres sans réglage : lettre facultative.
  const letterRule = offer?.coverLetter || "optional"
  const letterRequired = letterRule === "required"
  const missingLetter = letterRequired && !letter

  const submit = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await applyToOffer(
        offer._id,
        choice === "other" ? file : null,
        letterRule !== "none" ? letter : null,
      )
      onSuccess?.(response.application)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Postuler en confiance">
      <p className="text-sm text-[var(--olive-muted)]">
        Choisissez le CV à transmettre avec cette candidature.
      </p>
      <div className="my-5 grid gap-3">
        <button
          className={`flex items-center gap-3 rounded-2xl border p-4 text-left ${
            choice === "profile"
              ? "border-[var(--figue)] bg-[var(--figue-soft)]"
              : "border-[var(--border)]"
          }`}
          onClick={() => setChoice("profile")}
        >
          <FileText className="text-[var(--figue)]" />
          <span>
            <strong>CV de mon profil</strong>
            <small className="block text-[var(--olive-muted)]">
              Le CV actuellement enregistré sur votre profil
            </small>
          </span>
        </button>
        <label
          className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 ${
            choice === "other"
              ? "border-[var(--figue)] bg-[var(--figue-soft)]"
              : "border-[var(--border)]"
          }`}
        >
          <Upload className="text-[var(--corail)]" />
          <span>
            <strong>Utiliser un autre CV</strong>
            <small className="block text-[var(--olive-muted)]">
              {file?.name || "PDF, 5 Mo maximum"}
            </small>
          </span>
          <input
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(event) => {
              setFile(event.target.files[0])
              setChoice("other")
            }}
          />
        </label>
      </div>

      {letterRule !== "none" && (
        <div className="mb-5">
          <p className="mb-2 text-sm font-semibold">
            Lettre de motivation{" "}
            {letterRequired ? (
              <span className="text-[var(--danger)]">* obligatoire</span>
            ) : (
              <span className="font-normal text-[var(--olive-muted)]">
                (facultative)
              </span>
            )}
          </p>
          <div
            className={`flex items-center gap-3 rounded-2xl border p-4 ${
              letter
                ? "border-[var(--figue)] bg-[var(--figue-soft)]"
                : missingLetter
                  ? "border-dashed border-[var(--corail)]"
                  : "border-dashed border-[var(--border)]"
            }`}
          >
            <Mail className="shrink-0 text-[var(--corail)]" />
            <label className="flex-1 cursor-pointer">
              <strong className="block">
                {letter ? letter.name : "Joindre ma lettre de motivation"}
              </strong>
              <small className="block text-[var(--olive-muted)]">
                {letter ? "Cliquez pour remplacer" : "PDF, 5 Mo maximum"}
              </small>
              <input
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(event) => {
                  if (event.target.files[0]) setLetter(event.target.files[0])
                  event.target.value = ""
                }}
              />
            </label>
            {letter && (
              <button
                type="button"
                aria-label="Retirer la lettre"
                className="rounded-full p-1 text-[var(--olive-muted)] hover:bg-[var(--border)]"
                onClick={() => setLetter(null)}
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]">
          {error}
        </p>
      )}
      <Button
        className="w-full"
        loading={loading}
        disabled={(choice === "other" && !file) || missingLetter}
        onClick={submit}
      >
        Envoyer ma candidature
      </Button>
    </Modal>
  )
}
