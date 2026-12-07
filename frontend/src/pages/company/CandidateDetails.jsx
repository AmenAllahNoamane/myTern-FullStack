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
  Star,
  XCircle,
  RotateCcw,
  Award,
} from "lucide-react"

import { Link, useParams } from "react-router"

import {
  getApplicationCoverLetter,
  getApplicationCv,
  getCompanyApplications,
  updateApplicationStatus,
} from "../../services/applicationService"

import useFetch from "../../hooks/useFetch"

import Card from "../../components/common/Card"

import Button from "../../components/common/Button"

import Badge from "../../components/common/Badge"

import Avatar from "../../components/common/Avatar"

import Skeleton from "../../components/common/Skeleton"

import Toast from "../../components/common/Toast"

import Modal from "../../components/common/Modal"

import SkillsList from "../../components/ai/SkillsList"

import StatusBadge from "../../components/applications/StatusBadge"

import MatchBadge from "../../components/matching/MatchBadge"

import CandidateSummaryCard from "../../components/ai/CandidateSummaryCard"

import CVSpotlight from "../../components/applications/CVSpotlight"

import CandidateRecommendations from "../../components/recommendations/CandidateRecommendations"

import { formatDate } from "../../utils/helpers"

// Actions proposées selon le statut (mêmes règles que le backend).

const STATUS_ACTIONS = {
  pending: [
    {
      status: "preselected",
      label: "Présélectionner",
      variant: "primary",
      icon: Star,
      // US26 : confirmation demandée avant la présélection.
      confirm: {
        title: "Présélectionner ce candidat ?",
        text: "Le candidat verra le statut « Présélectionnée » dans son espace et sera notifié.",
        button: "Présélectionner",
      },
    },

    {
      status: "rejected",

      label: "Refuser",

      variant: "danger",

      icon: XCircle,

      confirm: {
        title: "Refuser cette candidature ?",

        text: "Le candidat verra le statut « Refusée » dans son espace. Vous pourrez revenir sur cette décision.",

        button: "Refuser",
      },
    },
  ],

  preselected: [
    {
      status: "accepted",

      label: "Accepter la candidature",

      variant: "primary",

      icon: CheckCircle2,

      confirm: {
        title: "Accepter cette candidature ?",

        text: "Le candidat verra le statut « Acceptée » dans son espace. Pensez à le contacter pour la suite.",

        button: "Accepter",
      },
    },

    {
      status: "rejected",

      label: "Refuser",

      variant: "danger",

      icon: XCircle,

      confirm: {
        title: "Refuser cette candidature ?",

        text: "Le candidat verra le statut « Refusée » dans son espace. Vous pourrez revenir sur cette décision.",

        button: "Refuser",
      },
    },

    {
      status: "pending",
      label: "Remettre en attente",
      variant: "ghost",
      icon: RotateCcw,
    },
  ],

  accepted: [
    {
      status: "preselected",

      label: "Annuler l'acceptation",

      variant: "ghost",

      icon: RotateCcw,

      confirm: {
        title: "Annuler l'acceptation ?",

        text: "La candidature repassera au statut « Présélectionnée ».",

        button: "Confirmer",
      },
    },
  ],

  rejected: [
    {
      status: "preselected",
      label: "Présélectionner",
      variant: "primary",
      icon: Star,
      // US26 : confirmation demandée avant la présélection.
      confirm: {
        title: "Présélectionner ce candidat ?",
        text: "Le candidat verra le statut « Présélectionnée » dans son espace et sera notifié.",
        button: "Présélectionner",
      },
    },

    {
      status: "pending",
      label: "Reconsidérer (remettre en attente)",
      variant: "ghost",
      icon: RotateCcw,
    },
  ],

  cancelled: [],
}

const STATUS_HELP = {
  pending:
    "Consultez le profil et les documents, puis présélectionnez ou refusez ce candidat.",

  preselected:
    "Après votre échange avec le candidat, acceptez ou refusez sa candidature.",

  accepted:
    "Cette candidature est acceptée. Vous pouvez encore revenir sur cette décision.",

  rejected:
    "Cette candidature est refusée. Vous pouvez la reconsidérer à tout moment.",

  cancelled:
    "Le candidat a annulé sa candidature : aucune action n'est possible.",
}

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

  const [busy, setBusy] = useState("")

  const [pendingAction, setPendingAction] = useState(null)

  const [toast, setToast] = useState("")

  const [toastVariant, setToastVariant] = useState("success")

  const [tab, setTab] = useState("profile")

  const [recommendationCount, setRecommendationCount] = useState(null)

  const application = data?.find((item) => item._id === id)

  const showMessage = (message, variant = "success") => {
    setToastVariant(variant)

    setToast(message)

    setTimeout(() => {
      setToast("")
    }, 3000)
  }

  const changeStatus = async (status) => {
    if (busy) return

    setBusy(status)

    try {
      const response = await updateApplicationStatus(id, status)

      showMessage(response.message)

      setPendingAction(null)

      retry()
    } catch (err) {
      showMessage(err.message || "Impossible de modifier le statut.", "error")
    } finally {
      setBusy("")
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
              <Button className="mt-5" onClick={retry}>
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

  const actions = STATUS_ACTIONS[application.status] || []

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
          <p className="eyebrow mb-2">Espace recrutement</p>

          <h1 className="font-title text-3xl font-extrabold md:text-4xl">
            Détails de candidature
          </h1>

          <p className="mt-2 text-sm text-[var(--olive-muted)]">
            Consultez le profil et le CV du candidat depuis votre espace de
            recrutement.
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
              <Badge variant="secondary">{internship?.type || "Stage"}</Badge>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#173B57]/10 px-3 py-1 text-xs font-semibold text-[#173B57]">
                <BriefcaseBusiness size={13} />
                Candidature
              </span>
            </div>

            <h2 className="font-title mb-1 text-2xl font-extrabold md:text-3xl">
              {student?.fullName || "Candidat"}
            </h2>

            {studies && <p className="mb-2 text-sm font-semibold">{studies}</p>}

            <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--olive-muted)]">
              <span className="inline-flex items-center gap-2">
                <Mail size={16} />
                {student?.email ? (
                  <a
                    href={`mailto:${student.email}`}
                    className="hover:underline"
                  >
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
          {/* Onglets */}

          <div
            role="tablist"
            aria-label="Informations du candidat"
            className="no-scrollbar flex gap-2 overflow-x-auto"
          >
            {[
              ["profile", "Profil et documents", UserRound],

              [
                "recommendations",

                `Recommandations${
                  recommendationCount !== null ? ` (${recommendationCount})` : ""
                }`,

                Award,
              ],
            ].map(([value, label, Icon]) => (
              <Button
                key={value}
                role="tab"
                id={`tab-${value}`}
                aria-selected={tab === value}
                aria-controls={`panel-${value}`}
                variant={tab === value ? "primary" : "soft"}
                icon={Icon}
                onClick={() => setTab(value)}
              >
                {label}
              </Button>
            ))}
          </div>

          {tab === "recommendations" ? (
            <div
              role="tabpanel"
              id="panel-recommendations"
              aria-labelledby="tab-recommendations"
            >
              {student?._id ? (
                <CandidateRecommendations
                  studentId={student._id}
                  applicationId={application._id}
                  applicationStatus={application.status}
                  onCountChange={setRecommendationCount}
                />
              ) : (
                <Card className="text-sm text-[var(--olive-muted)]">
                  Le compte de ce candidat n'est plus disponible.
                </Card>
              )}
            </div>
          ) : (
            <div
              role="tabpanel"
              id="panel-profile"
              aria-labelledby="tab-profile"
              className="grid min-w-0 gap-6"
            >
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

              {/* US32 : résumé IA du candidat pour cette offre */}

              <CandidateSummaryCard applicationId={id} />

              {/* Documents de candidature : CV et lettre en onglets */}

              <div>
                <div className="mb-4">
                  <p className="eyebrow mb-1">Documents de candidature</p>
                  <h2 className="font-title text-2xl font-extrabold">
                    {application.coverLetterSnapshot
                      ? "CV et lettre de motivation"
                      : "CV du candidat"}
                  </h2>
                </div>

                <CVSpotlight
                  applicationId={id}
                  documents={[
                    {
                      key: "cv",

                      label: "CV",

                      file: application.cvSnapshot,

                      fetchUrl: getApplicationCv,
                    },

                    {
                      key: "letter",

                      label: "Lettre de motivation",

                      file: application.coverLetterSnapshot,

                      fetchUrl: getApplicationCoverLetter,
                    },
                  ]}
                />
              </div>
            </div>
          )}
        </div>

        {/* Colonne latérale */}

        <aside className="grid gap-6 xl:sticky xl:top-6">
          {/* Offre concernée */}

          <Card>
            <p className="eyebrow mb-3">Offre concernée</p>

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

            {application.match && (
              <div className="mt-5 border-t border-[#E5E7EB] pt-5">
                <p className="mb-2 text-xs font-bold text-[var(--olive-muted)]">
                  Compatibilité avec l'offre
                </p>
                <MatchBadge match={application.match} showLabel />
                {application.match.missing?.length > 0 && (
                  <p className="mb-0 mt-3 text-xs text-[var(--olive-muted)]">
                    Manque : {application.match.missing.join(", ")}
                  </p>
                )}
              </div>
            )}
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

            <div className="mb-4 flex items-center justify-between gap-2 rounded-xl bg-[var(--creme)] p-3">
              <span className="text-xs font-bold text-[var(--olive-muted)]">
                Statut actuel
              </span>
              <StatusBadge status={application.status} />
            </div>

            <p className="mb-5 text-sm leading-relaxed text-[var(--olive-muted)]">
              {STATUS_HELP[application.status]}
            </p>

            {actions.length > 0 && (
              <div className="grid gap-3">
                {actions.map((action) => (
                  <Button
                    key={action.status}
                    variant={action.variant}
                    icon={action.icon}
                    className="w-full"
                    loading={busy === action.status}
                    disabled={Boolean(busy)}
                    onClick={() =>
                      action.confirm
                        ? setPendingAction(action)
                        : changeStatus(action.status)
                    }
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
            )}
          </Card>

          <Modal
            open={Boolean(pendingAction)}
            onClose={() => setPendingAction(null)}
            title={pendingAction?.confirm?.title || ""}
          >
            <p className="text-sm text-[var(--olive-muted)]">
              {pendingAction?.confirm?.text}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setPendingAction(null)}>
                Annuler
              </Button>
              <Button
                variant={
                  pendingAction?.variant === "danger" ? "secondary" : "primary"
                }
                icon={pendingAction?.icon}
                loading={busy === pendingAction?.status}
                onClick={() => changeStatus(pendingAction.status)}
              >
                {pendingAction?.confirm?.button}
              </Button>
            </div>
          </Modal>
        </aside>
      </div>

      <Toast message={toast} variant={toastVariant} />
    </div>
  )
}
