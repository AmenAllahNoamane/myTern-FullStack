import { useState } from "react"
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CalendarDays,
  Download,
  FileText,
  Mail,
  MapPin,
  Timer,
} from "lucide-react"
import { Link, useParams } from "react-router"
import {
  getApplicationCoverLetter,
  getApplicationCv,
  getStudentApplications,
} from "../../services/applicationService"
import useFetch from "../../hooks/useFetch"
import Card from "../../components/common/Card"
import Badge from "../../components/common/Badge"
import Button from "../../components/common/Button"
import Skeleton from "../../components/common/Skeleton"
import Toast from "../../components/common/Toast"
import SkillsList from "../../components/ai/SkillsList"
import StatusBadge from "../../components/applications/StatusBadge"
import { formatDate } from "../../utils/helpers"

const durationLabels = { week: "semaine(s)", month: "mois" }
const statusLabels = {
  pending: "En attente",
  preselected: "Présélectionnée",
  accepted: "Acceptée",
  rejected: "Refusée",
  cancelled: "Annulée",
}

const formatSize = (size) => `${Math.max(1, Math.round(size / 1024))} Ko`

function FileRow({ icon: Icon, title, file, note, busy, onOpen }) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--figue-soft)] text-[var(--figue)]">
          <Icon size={20} />
        </div>
        <div className="min-w-0">
          <p className="mb-0 font-bold">{title}</p>
          <p className="mb-0 truncate text-sm text-[var(--olive-muted)]">
            {file.originalName} · {formatSize(file.size)}
            {note && ` · ${note}`}
          </p>
        </div>
      </div>
      <Button variant="soft" icon={Download} loading={busy} onClick={onOpen}>
        Ouvrir le PDF
      </Button>
    </div>
  )
}

export default function ApplicationDetails() {
  const { id } = useParams()
  const { data, loading, error } = useFetch(getStudentApplications, [])
  const [busy, setBusy] = useState("")
  const [toast, setToast] = useState("")
  const application = data?.find((item) => item._id === id)

  const openFile = (kind, getter) => async () => {
    setBusy(kind)
    try {
      const response = await getter(id)
      window.open(response.url, "_blank", "noopener,noreferrer")
    } catch (err) {
      setToast(err.message)
      setTimeout(() => setToast(""), 3000)
    } finally {
      setBusy("")
    }
  }

  if (loading)
    return (
      <div className="page-shell page-content">
        <Skeleton className="h-[70vh]" />
      </div>
    )
  if (error || !application)
    return (
      <div className="page-shell page-content text-[var(--danger)]">
        {error || "Candidature introuvable."}
      </div>
    )

  const { internship = {}, cvSnapshot, coverLetterSnapshot } = application
  const companyName =
    application.company?.companyProfile?.companyName ||
    application.company?.fullName ||
    "Entreprise"
  const history = [...(application.statusHistory || [])].sort(
    (a, b) => new Date(b.changedAt) - new Date(a.changedAt),
  )

  return (
    <div className="page-shell page-content">
      <Link
        to="/etudiant/candidatures"
        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[var(--olive-muted)]"
      >
        <ArrowLeft size={17} />
        Mes candidatures
      </Link>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-6">
          <Card>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="grid h-16 w-16 shrink-0 place-items-center rounded-[var(--r-md)] bg-[var(--figue)] font-title text-lg font-extrabold text-[var(--papier)]">
                {companyName.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="mb-3 flex flex-wrap gap-2">
                  <StatusBadge status={application.status} />
                  {internship.type && (
                    <Badge variant="secondary">{internship.type}</Badge>
                  )}
                  {internship.domain && (
                    <Badge variant="neutral">{internship.domain}</Badge>
                  )}
                </div>
                <h1 className="font-title mb-2 text-3xl font-extrabold">
                  {internship.title || "Offre supprimée"}
                </h1>
                <p className="mb-0 font-bold text-[var(--olive-muted)]">
                  {companyName}
                </p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                [MapPin, "Lieu", internship.city],
                [
                  Timer,
                  "Durée",
                  internship.durationValue &&
                    `${internship.durationValue} ${durationLabels[internship.durationUnit] || internship.durationUnit}`,
                ],
                [
                  CalendarClock,
                  "Date limite",
                  internship.deadline && formatDate(internship.deadline),
                ],
                [Building2, "Entreprise", companyName],
              ]
                .filter(([, , value]) => value)
                .map(([Icon, label, value]) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--figue-soft)] text-[var(--figue)]">
                      <Icon size={18} />
                    </div>
                    <div>
                      <span className="block text-xs text-[var(--olive-muted)]">
                        {label}
                      </span>
                      <strong className="text-sm">{value}</strong>
                    </div>
                  </div>
                ))}
            </div>
            {internship.requiredSkills?.length > 0 && (
              <>
                <h3 className="font-title mt-6 text-base font-extrabold">
                  Compétences recherchées
                </h3>
                <SkillsList skills={internship.requiredSkills} />
              </>
            )}
            {internship._id && (
              <Link
                to={`/etudiant/offres/${internship._id}`}
                className="mt-5 inline-block text-sm font-bold text-[var(--figue)] underline-offset-4 hover:underline"
              >
                Revoir l'offre complète
              </Link>
            )}
          </Card>

          <Card>
            <h2 className="font-title text-xl font-extrabold">
              Documents envoyés
            </h2>
            <div className="grid gap-3">
              {cvSnapshot && (
                <FileRow
                  icon={FileText}
                  title="CV"
                  file={cvSnapshot}
                  note={
                    cvSnapshot.source === "profile"
                      ? "CV du profil"
                      : "CV joint à la candidature"
                  }
                  busy={busy === "cv"}
                  onOpen={openFile("cv", getApplicationCv)}
                />
              )}
              {coverLetterSnapshot ? (
                <FileRow
                  icon={Mail}
                  title="Lettre de motivation"
                  file={coverLetterSnapshot}
                  busy={busy === "letter"}
                  onOpen={openFile("letter", getApplicationCoverLetter)}
                />
              ) : (
                <p className="mb-0 text-sm text-[var(--olive-muted)]">
                  Aucune lettre de motivation jointe.
                </p>
              )}
            </div>
          </Card>
        </div>

        <aside className="sticky top-6">
          <Card>
            <p className="eyebrow">Suivi</p>
            <h2 className="font-title text-xl font-extrabold">
              Ma candidature
            </h2>
            <p className="flex items-center gap-2 text-sm text-[var(--olive-muted)]">
              <CalendarDays size={16} />
              Envoyée le {formatDate(application.appliedAt)}
            </p>
            <StatusBadge status={application.status} />
            {history.length > 0 && (
              <ol className="mt-6 grid gap-4 border-l-2 border-[var(--border)] pl-4">
                {history.map((step, index) => (
                  <li key={`${step.status}-${step.changedAt}`} className="relative">
                    <span
                      className={`absolute -left-[23px] top-1 h-3 w-3 rounded-full ${
                        index === 0 ? "bg-[var(--corail)]" : "bg-[var(--border)]"
                      }`}
                    />
                    <p className="mb-0 text-sm font-bold">
                      {statusLabels[step.status] || step.status}
                    </p>
                    <p className="mb-0 text-xs text-[var(--olive-muted)]">
                      {formatDate(step.changedAt)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </aside>
      </div>
      <Toast message={toast} variant="error" />
    </div>
  )
}
