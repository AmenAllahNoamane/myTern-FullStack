import { useState } from "react"
import {
  ArrowLeft,
  Download,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  UserRound,
} from "lucide-react"
import { Link, useParams } from "react-router"
import {
  getApplicationCoverLetter,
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

function InfoItem({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--figue-soft)] text-[var(--figue)]">
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <span className="block text-xs text-[var(--olive-muted)]">{label}</span>
        <div className="break-words text-sm font-bold">
          {children || (
            <span className="font-normal italic text-[var(--olive-muted)]">
              Non renseigné
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default function CandidateDetails() {
  const { id } = useParams()
  const { data, loading, error, retry } = useFetch(getCompanyApplications, [])
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState("")
  const [toastVariant, setToastVariant] = useState("success")
  const application = data?.find((item) => item._id === id)

  const showMessage = (message, variant = "success") => {
    setToastVariant(variant)
    setToast(message)
    setTimeout(() => setToast(""), 3000)
  }

  const openFile = (getter) => async () => {
    setBusy(true)
    try {
      const response = await getter(id)
      window.open(response.url, "_blank", "noopener,noreferrer")
    } catch (err) {
      showMessage(err.message, "error")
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
      showMessage(err.message, "error")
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
  const profile = student.studentProfile || {}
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
              <Avatar
                name={student.fullName}
                src={student.avatarUrl}
                size="xl"
              />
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
                  <a
                    href={`mailto:${student.email}`}
                    className="hover:underline"
                  >
                    {student.email}
                  </a>
                </p>
                {(profile.fieldOfStudy || profile.university) && (
                  <p className="mb-0 mt-1 text-sm font-semibold">
                    {[
                      profile.studyLevel,
                      profile.fieldOfStudy,
                      profile.university,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </div>
            </div>
          </Card>
          <Card>
            <h2 className="font-title flex items-center gap-2 text-xl font-extrabold">
              <UserRound size={20} className="text-[var(--corail)]" />
              Profil du candidat
            </h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <InfoItem icon={Phone} label="Téléphone">
                {profile.phone && (
                  <a
                    href={`tel:${profile.phone.replace(/\s/g, "")}`}
                    className="hover:underline"
                  >
                    {profile.phone}
                  </a>
                )}
              </InfoItem>
              <InfoItem icon={MapPin} label="Adresse">
                {[profile.address, profile.city].filter(Boolean).join(", ")}
              </InfoItem>
              <InfoItem icon={GraduationCap} label="Établissement">
                {profile.university}
              </InfoItem>
              <InfoItem icon={GraduationCap} label="Niveau · Filière">
                {[profile.studyLevel, profile.fieldOfStudy]
                  .filter(Boolean)
                  .join(" · ")}
              </InfoItem>
              <InfoItem icon={ExternalLink} label="LinkedIn">
                {profile.linkedinUrl && (
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--figue)] hover:underline"
                  >
                    Voir le profil LinkedIn
                  </a>
                )}
              </InfoItem>
            </div>
            {profile.bio && (
              <>
                <h3 className="font-title mt-6 text-base font-extrabold">
                  À propos
                </h3>
                <p className="mb-0 whitespace-pre-line text-sm leading-relaxed text-[var(--olive-muted)]">
                  {profile.bio}
                </p>
              </>
            )}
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
                onClick={openFile(getApplicationCv)}
              >
                Ouvrir le PDF
              </Button>
            </div>
          </Card>
          {application.coverLetterSnapshot && (
            <Card>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-title mb-1 text-xl font-extrabold">
                    Lettre de motivation
                  </h2>
                  <p className="mb-0 text-sm text-[var(--olive-muted)]">
                    {application.coverLetterSnapshot.originalName} ·{" "}
                    {(application.coverLetterSnapshot.size / 1024).toFixed(0)}{" "}
                    Ko
                  </p>
                </div>
                <Button
                  variant="soft"
                  icon={Download}
                  loading={busy}
                  onClick={openFile(getApplicationCoverLetter)}
                >
                  Ouvrir le PDF
                </Button>
              </div>
            </Card>
          )}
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
      <Toast message={toast} variant={toastVariant} />
    </div>
  )
}
