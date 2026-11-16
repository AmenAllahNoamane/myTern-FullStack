import { useState } from "react"
import { ArrowLeft, Download, Mail } from "lucide-react"
import { Link, useParams } from "react-router"
import {
  getApplicationCv,
  getCompanyApplications,
  preselectApplication,
} from "../../services/applicationService"
import useFetch from "../../hooks/useFetch"
import Card from "../../components/common/Card"
import Button from "../../components/common/Button"
import Badge from "../../components/common/Badge"
import Avatar from "../../components/common/Avatar"
import Skeleton from "../../components/common/Skeleton"
import Toast from "../../components/common/Toast"
import SkillsList from "../../components/ai/SkillsList"
import StatusBadge from "../../components/applications/StatusBadge"
import { formatDate } from "../../utils/helpers"

export default function CandidateDetails() {
  const { id } = useParams()
  const { data, loading, error, retry } = useFetch(getCompanyApplications, [])
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState("")
  const application = data?.find((item) => item._id === id)

  const showMessage = (message) => {
    setToast(message)
    setTimeout(() => setToast(""), 3000)
  }

  const openCv = async () => {
    setBusy(true)
    try {
      const response = await getApplicationCv(id)
      window.open(response.url, "_blank", "noopener,noreferrer")
    } catch (err) {
      showMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  const preselect = async () => {
    setBusy(true)
    try {
      const response = await preselectApplication(id)
      showMessage(response.message)
      retry()
    } catch (err) {
      showMessage(err.message)
    } finally {
      setBusy(false)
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

  const { student, internship } = application
  return (
    <div className="page-shell page-content">
      <Link
        to="/entreprise/candidatures"
        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[var(--olive-muted)]"
      >
        <ArrowLeft size={17} />
        Retour aux candidatures
      </Link>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-6">
          <Card>
            <div className="flex flex-col gap-5 md:flex-row md:items-center">
              <Avatar name={student.fullName} size="lg" />
              <div className="flex-1">
                <div className="mb-2 flex gap-2">
                  <StatusBadge status={application.status} />
                  <Badge variant="secondary">{internship.type}</Badge>
                </div>
                <h1 className="font-title mb-1 text-3xl font-extrabold">
                  {student.fullName}
                </h1>
                <p className="mb-0 flex items-center gap-2 text-sm text-[var(--olive-muted)]">
                  <Mail size={17} />
                  {student.email}
                </p>
              </div>
            </div>
          </Card>
          <Card>
            <h2 className="font-title text-xl font-extrabold">Compétences</h2>
            {student.studentProfile?.skills?.length ? (
              <SkillsList skills={student.studentProfile.skills} />
            ) : (
              <p className="text-sm text-[var(--olive-muted)]">
                Aucune compétence renseignée.
              </p>
            )}
          </Card>
          <Card>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-title mb-1 text-xl font-extrabold">
                  CV de la candidature
                </h2>
                <p className="mb-0 text-sm text-[var(--olive-muted)]">
                  {application.cvSnapshot.originalName} ·{" "}
                  {(application.cvSnapshot.size / 1024).toFixed(0)} Ko
                </p>
              </div>
              <Button
                variant="soft"
                icon={Download}
                loading={busy}
                onClick={openCv}
              >
                Ouvrir le PDF
              </Button>
            </div>
          </Card>
        </div>
        <aside className="sticky top-6">
          <Card>
            <p className="eyebrow">Candidature</p>
            <h2 className="font-title text-xl font-extrabold">
              {internship.title}
            </h2>
            <p className="text-sm text-[var(--olive-muted)]">
              Envoyée le {formatDate(application.appliedAt)}
            </p>
            <StatusBadge status={application.status} />
            {application.status === "pending" && (
              <Button
                className="mt-5 w-full"
                loading={busy}
                onClick={preselect}
              >
                Présélectionner
              </Button>
            )}
          </Card>
        </aside>
      </div>
      <Toast message={toast} />
    </div>
  )
}
