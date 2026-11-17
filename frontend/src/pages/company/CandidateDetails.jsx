
import { useState } from "react"
import {
  ArrowLeft,
  Mail,
  CalendarDays,
  BriefcaseBusiness,
  FileText,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  GraduationCap,
  MapPin,
  Phone,
  UserRound,
} from "lucide-react"
import { Link, useParams } from "react-router"

import {
  getApplicationCoverLetter,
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
import CVSpotlight from "../../components/applications/CVSpotlight"

import { formatDate } from "../../utils/helpers"

function InfoItem({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--figue-soft)] text-[var(--figue)]">
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <span className="block text-xs text-[var(--olive-muted)]">
          {label}
        </span>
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

  const {
    data,
    loading,
    error,
    retry,
  } = useFetch(getCompanyApplications, [])

  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState("")
  const [toastVariant, setToastVariant] = useState("success")

  const application = data?.find(
    (item) => item._id === id
  )

  const showMessage = (message, variant = "success") => {
    setToastVariant(variant)
    setToast(message)

    setTimeout(() => {
      setToast("")
    }, 3000)
  }

  const preselect = async () => {
    if (busy) return

    setBusy(true)

    try {
      const response = await preselectApplication(id)

      showMessage(
        response.message || "Candidat présélectionné."
      )

      retry()
    } catch (err) {
      showMessage(
        err.message || "Impossible de présélectionner.",
        "error"
      )
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="page-shell page-content">
        <Skeleton className="h-[70vh]" />
      </div>
    )
  }

  if (error || !application) {
    return (
      <div className="page-shell page-content">
        <Link
          to="/entreprise/candidatures"
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[var(--olive-muted)]"
        >
          <ArrowLeft size={17} />
          Retour aux candidatures
        </Link>

        <Card>
          <div className="py-10 text-center">
            <FileText
              size={36}
              className="mx-auto mb-4 text-[var(--olive-muted)]"
            />

            <h2 className="font-title text-xl font-extrabold">
              Candidature indisponible
            </h2>

            <p className="mt-2 text-sm text-[var(--danger)]">
              {error || "Candidature introuvable."}
            </p>

            {error && (
              <Button
                className="mt-5"
                onClick={retry}
              >
                Réessayer
              </Button>
            )}
          </div>
        </Card>
      </div>
    )
  }

  const { student, internship } = application

  const profile = student?.studentProfile || {}
  const skills = profile.skills || []
  const studies = [profile.studyLevel, profile.fieldOfStudy, profile.university]
    .filter(Boolean)
    .join(" · ")

  const isPending = application.status === "pending"
  const isPreselected =
    application.status === "preselected"

  return (
    <div className="page-shell page-content">

      {/* Navigation */}

      <Link
        to="/entreprise/candidatures"
        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[var(--olive-muted)] transition hover:text-[#E65826]"
      >
        <ArrowLeft size={17} />
        Retour aux candidatures
      </Link>

      {/* En-tête */}

      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">
            Espace recrutement
          </p>

          <h1 className="font-title text-3xl font-extrabold md:text-4xl">
            Détails de candidature
          </h1>

          <p className="mt-2 text-sm text-[var(--olive-muted)]">
            Consultez le profil et le CV du candidat
            depuis votre espace de recrutement.
          </p>
        </div>

        <StatusBadge status={application.status} />
      </div>

      {/* Profil du candidat */}

      <Card>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

          <Avatar
            name={student?.fullName || "Candidat"}
            src={student?.avatarUrl}
            size="xl"
          />

          <div className="min-w-0 flex-1">

            <div className="mb-3 flex flex-wrap gap-2">
              <Badge variant="secondary">
                {internship?.type || "Stage"}
              </Badge>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#173B57]/10 px-3 py-1 text-xs font-semibold text-[#173B57]">
                <BriefcaseBusiness size={13} />
                Candidature
              </span>
            </div>

            <h2 className="font-title mb-1 text-2xl font-extrabold md:text-3xl">
              {student?.fullName || "Candidat"}
            </h2>

            {studies && (
              <p className="mb-2 text-sm font-semibold">{studies}</p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--olive-muted)]">

              <span className="inline-flex items-center gap-2">
                <Mail size={16} />
                {student?.email ? (
                  <a href={`mailto:${student.email}`} className="hover:underline">
                    {student.email}
                  </a>
                ) : (
                  "Email indisponible"
                )}
              </span>

              <span className="inline-flex items-center gap-2">
                <CalendarDays size={16} />
                {formatDate(application.appliedAt)}
              </span>

            </div>
          </div>

          <div className="hidden rounded-2xl bg-[#E65826]/10 p-4 text-[#E65826] md:block">
            <FileText size={30} />
          </div>
        </div>
      </Card>

      {/* Contenu principal */}

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">

        {/* Colonne principale */}

        <div className="grid min-w-0 gap-6">

          {/* Profil renseigné par l'étudiant */}

          <Card>
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-[#E65826]/10 p-3 text-[#E65826]">
                <UserRound size={20} />
              </div>
              <div>
                <h2 className="font-title text-xl font-extrabold">
                  Profil du candidat
                </h2>
                <p className="text-xs text-[var(--olive-muted)]">
                  Informations renseignées par le candidat
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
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

          {/* Compétences */}

          <Card>
            <div className="mb-5 flex items-center gap-3">

              <div className="rounded-xl bg-[#E65826]/10 p-3 text-[#E65826]">
                <Sparkles size={20} />
              </div>

              <div>
                <h2 className="font-title text-xl font-extrabold">
                  Compétences
                </h2>

                <p className="text-xs text-[var(--olive-muted)]">
                  Compétences renseignées par le candidat
                </p>
              </div>
            </div>

            {skills.length > 0 ? (
              <SkillsList skills={skills} />
            ) : (
              <p className="text-sm text-[var(--olive-muted)]">
                Aucune compétence renseignée.
              </p>
            )}
          </Card>

          {/* CV Spotlight */}

          <div>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow mb-1">
                  Document de candidature
                </p>

                <h2 className="font-title text-2xl font-extrabold">
                  Aperçu du CV
                </h2>
              </div>

              <span className="rounded-full bg-[#E65826]/10 px-3 py-1 text-xs font-bold text-[#E65826]">
                PDF
              </span>
            </div>

            <CVSpotlight
              applicationId={id}
              cv={application.cvSnapshot}
            />
          </div>

          {/* Lettre de motivation (si jointe) */}

          {application.coverLetterSnapshot && (
            <div>
              <div className="mb-4">
                <p className="eyebrow mb-1">
                  Document de candidature
                </p>
                <h2 className="font-title text-2xl font-extrabold">
                  Lettre de motivation
                </h2>
              </div>

              <CVSpotlight
                applicationId={id}
                cv={application.coverLetterSnapshot}
                fetchUrl={getApplicationCoverLetter}
                title="Lettre de motivation"
              />
            </div>
          )}
        </div>

        {/* Colonne latérale */}

        <aside className="grid gap-6 xl:sticky xl:top-6">

          {/* Offre concernée */}

          <Card>
            <p className="eyebrow mb-3">
              Offre concernée
            </p>

            <h2 className="font-title mb-4 text-xl font-extrabold">
              {internship?.title || "Offre indisponible"}
            </h2>

            <div className="flex items-center gap-2 text-sm text-[var(--olive-muted)]">
              <CalendarDays size={16} />
              Envoyée le {formatDate(application.appliedAt)}
            </div>

            <div className="mt-5 border-t border-[#E5E7EB] pt-5">
              <p className="mb-2 text-xs font-bold text-[var(--olive-muted)]">
                Statut actuel
              </p>

              <StatusBadge status={application.status} />
            </div>
          </Card>

          {/* Décision de recrutement */}

          <Card>
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-xl bg-[#173B57]/10 p-3 text-[#173B57]">
                <CheckCircle2 size={20} />
              </div>

              <h2 className="font-title text-lg font-extrabold">
                Décision de recrutement
              </h2>
            </div>

            {isPending ? (
              <>
                <p className="mb-5 text-sm leading-relaxed text-[var(--olive-muted)]">
                  Consultez les informations et le CV
                  avant de présélectionner ce candidat.
                </p>

                <Button
                  className="w-full"
                  loading={busy}
                  onClick={preselect}
                >
                  <CheckCircle2 size={17} />
                  Présélectionner
                </Button>
              </>
            ) : isPreselected ? (
              <div className="rounded-xl bg-[#173B57]/10 p-4">
                <div className="flex items-center gap-2 font-bold text-[#173B57]">
                  <CheckCircle2 size={18} />
                  Candidat présélectionné
                </div>

                <p className="mt-2 text-sm text-[var(--olive-muted)]">
                  Cette candidature a été présélectionnée.
                </p>
              </div>
            ) : (
              <div className="rounded-xl bg-[#F1F2F4] p-4">
                <p className="text-sm text-[var(--olive-muted)]">
                  Aucune action supplémentaire disponible
                  pour ce statut.
                </p>
              </div>
            )}
          </Card>

        </aside>
      </div>

      <Toast message={toast} variant={toastVariant} />
    </div>
  )
}
