import { useState } from "react"

import {
  ArrowLeft,
  Building2,
  CalendarClock,
  MapPin,
  Timer,
  XCircle,
} from "lucide-react"

import { Link, useParams } from "react-router"

import {
  cancelApplication,
  getApplicationCoverLetter,
  getApplicationCv,
  getStudentApplications,
} from "../../services/applicationService"

import useFetch from "../../hooks/useFetch"

import Card from "../../components/common/Card"

import CompanyLogo from "../../components/company/CompanyLogo"

import CompanyAboutCard from "../../components/company/CompanyAboutCard"

import Badge from "../../components/common/Badge"

import Skeleton from "../../components/common/Skeleton"

import SkillsList from "../../components/ai/SkillsList"

import StatusBadge from "../../components/applications/StatusBadge"

import CVSpotlight from "../../components/applications/CVSpotlight"

import ApplicationTracker from "../../components/applications/ApplicationTracker"

import Button from "../../components/common/Button"

import Modal from "../../components/common/Modal"

import Toast from "../../components/common/Toast"

import { formatDate } from "../../utils/helpers"

const durationLabels = { week: "semaine(s)", month: "mois" }

export default function ApplicationDetails() {
  const { id } = useParams()

  const { data, setData, loading, error } = useFetch(getStudentApplications, [])

  const [confirmOpen, setConfirmOpen] = useState(false)

  const [cancelling, setCancelling] = useState(false)

  const [cancelError, setCancelError] = useState("")

  const [toast, setToast] = useState("")

  const application = data?.find((item) => item._id === id)

  const confirmCancel = async () => {
    setCancelling(true)

    setCancelError("")

    try {
      const response = await cancelApplication(id)

      // On garde l'offre et l'entreprise déjà chargées (non peuplées en retour).
      setData((current) =>
        (current || []).map((item) =>
          item._id === id
            ? {
                ...item,
                status: response.application.status,
                statusUpdatedAt: response.application.statusUpdatedAt,
                statusHistory: response.application.statusHistory,
              }
            : item,
        ),
      )

      setConfirmOpen(false)

      setToast(response.message)

      setTimeout(() => setToast(""), 3000)
    } catch (err) {
      setCancelError(err.message)
    } finally {
      setCancelling(false)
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
              <CompanyLogo company={application.company} />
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

          <div>
            <div className="mb-4">
              <p className="eyebrow mb-1">Ma candidature</p>
              <h2 className="font-title text-2xl font-extrabold">
                Documents envoyés
              </h2>
              <p className="mb-0 text-sm text-[var(--olive-muted)]">
                {cvSnapshot?.source === "profile"
                  ? "CV de votre profil au moment de la candidature"
                  : "CV joint à cette candidature"}
                {coverLetterSnapshot
                  ? " · lettre de motivation jointe"
                  : " · aucune lettre de motivation jointe"}
              </p>
            </div>
            <CVSpotlight
              applicationId={id}
              documents={[
                {
                  key: "cv",

                  label: "CV",

                  file: cvSnapshot,

                  fetchUrl: getApplicationCv,
                },

                {
                  key: "letter",

                  label: "Lettre de motivation",

                  file: coverLetterSnapshot,

                  fetchUrl: getApplicationCoverLetter,
                },
              ]}
            />
          </div>
        </div>

        <aside className="grid gap-6 lg:sticky lg:top-6">
          <Card>
            <p className="eyebrow">Suivi</p>
            <div className="mb-5 flex items-center justify-between gap-2">
              <h2 className="font-title mb-0 text-xl font-extrabold">
                Où en est ma candidature ?
              </h2>
            </div>
            <ApplicationTracker application={application} />
            {application.status === "pending" && (
              <div className="mt-5 border-t border-[var(--border)] pt-5">
                <p className="mb-3 text-sm text-[var(--olive-muted)]">
                  Cette offre ne vous intéresse plus ? Vous pouvez retirer votre
                  candidature tant qu'elle est en attente.
                </p>
                <Button
                  variant="danger"
                  icon={XCircle}
                  className="w-full"
                  onClick={() => {
                    setCancelError("")
                    setConfirmOpen(true)
                  }}
                >
                  Annuler ma candidature
                </Button>
              </div>
            )}
          </Card>
          <CompanyAboutCard company={application.company} />
        </aside>
      </div>
      <Modal
        open={confirmOpen}
        onClose={() => !cancelling && setConfirmOpen(false)}
        title="Annuler cette candidature ?"
      >
        <p className="text-sm text-[var(--olive-muted)]">
          L'entreprise verra votre candidature comme « Annulée ». Cette action
          est définitive : vous ne pourrez plus postuler à cette offre.
        </p>
        {cancelError && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]"
          >
            {cancelError}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="ghost"
            disabled={cancelling}
            onClick={() => setConfirmOpen(false)}
          >
            Garder ma candidature
          </Button>
          <Button
            variant="secondary"
            icon={XCircle}
            loading={cancelling}
            onClick={confirmCancel}
          >
            Confirmer l'annulation
          </Button>
        </div>
      </Modal>
      <Toast message={toast} />
    </div>
  )
}
