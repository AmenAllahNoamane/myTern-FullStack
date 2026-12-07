import { useState } from "react"
import { Link, useSearchParams } from "react-router"
import {
  getCompanyApplications,
  preselectApplication,
} from "../../services/applicationService"
import { getCompanyOffers } from "../../services/offerService"
import useFetch from "../../hooks/useFetch"
import PageHeader from "../../components/common/PageHeader"
import Card from "../../components/common/Card"
import Avatar from "../../components/common/Avatar"
import Button from "../../components/common/Button"
import Skeleton from "../../components/common/Skeleton"
import EmptyState from "../../components/common/EmptyState"
import StatusBadge from "../../components/applications/StatusBadge"
import Toast from "../../components/common/Toast"
import Modal from "../../components/common/Modal"
import MatchBadge from "../../components/matching/MatchBadge"
import { formatDate } from "../../utils/helpers"
import { compareApplications } from "../../utils/matching"

const selectClass =
  "h-12 rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--papier)] px-4"

export default function Applications() {
  const [searchParams] = useSearchParams()
  // ?offre=<id> : liste filtrée depuis la page d'une offre.
  const [internshipId, setInternshipId] = useState(
    searchParams.get("offre") || "",
  )
  // US30 : tri par score de compatibilité par défaut.
  const [sortMode, setSortMode] = useState("score")
  // US26 : candidature en attente de confirmation de présélection.
  const [pendingShortlist, setPendingShortlist] = useState(null)
  const [shortlisting, setShortlisting] = useState(false)
  const [toast, setToast] = useState("")
  const [toastVariant, setToastVariant] = useState("success")
  const { data, loading, error, retry } = useFetch(
    () => getCompanyApplications(internshipId),
    [internshipId],
  )
  const { data: offers } = useFetch(getCompanyOffers, [])
  const applications = data ? [...data].sort(compareApplications(sortMode)) : []

  const shortlist = async (id) => {
    setShortlisting(true)
    try {
      const response = await preselectApplication(id)
      setToastVariant("success")
      setToast(response.message)
      setTimeout(() => setToast(""), 3000)
      retry()
    } catch (err) {
      setToastVariant("error")
      setToast(err.message)
      setTimeout(() => setToast(""), 3000)
    } finally {
      setShortlisting(false)
      setPendingShortlist(null)
    }
  }

  return (
    <div className="page-shell page-content">
      <PageHeader
        eyebrow="Les personnes derrière les CV"
        title="Candidatures"
        description="Filtrez par offre, consultez le CV et présélectionnez les candidatures en attente."
        action={
          <div className="flex flex-wrap gap-3">
          <label className="grid gap-2 text-sm font-semibold">
            Trier par
            <select
              className={selectClass}
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value)}
            >
              <option value="score">Compatibilité</option>
              <option value="date">Date (plus récentes)</option>
            </select>
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Offre
            <select
              className={`${selectClass} min-w-56`}
              value={internshipId}
              onChange={(event) => setInternshipId(event.target.value)}
            >
              <option value="">Toutes les offres</option>
              {offers?.map((offer) => (
                <option key={offer._id} value={offer._id}>
                  {offer.title}
                </option>
              ))}
            </select>
          </label>
          </div>
        }
      />
      {error && (
        <p className="rounded-2xl bg-[var(--corail-soft)] p-4 text-[var(--danger)]">
          {error}
        </p>
      )}
      {loading ? (
        <Skeleton className="h-96" />
      ) : applications.length ? (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wider text-[var(--olive-muted)]">
                {["Candidat", "Offre", "Compatibilité", "Date", "Statut", "Action"].map(
                  (label) => (
                    <th key={label} className="p-4">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr
                  key={application._id}
                  className="border-b border-[var(--border)] transition hover:bg-[var(--creme)] last:border-0"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={application.student.fullName}
                        src={application.student.avatarUrl}
                      />
                      <div>
                        <strong className="block text-sm">
                          {application.student.fullName}
                        </strong>
                        <span className="text-xs text-[var(--olive-muted)]">
                          {application.student.email}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-sm">
                    {application.internship.title}
                  </td>
                  <td className="p-4">
                    {application.match ? (
                      <MatchBadge match={application.match} />
                    ) : (
                      <span className="text-xs text-[var(--olive-muted)]">—</span>
                    )}
                  </td>
                  <td className="p-4 text-sm text-[var(--olive-muted)]">
                    {formatDate(application.appliedAt)}
                  </td>
                  <td className="p-4">
                    <StatusBadge status={application.status} />
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                      <Link to={`/entreprise/candidatures/${application._id}`}>
                        <Button variant="soft">Consulter</Button>
                      </Link>
                      {application.status === "pending" && (
                        <Button
                          variant="ghost"
                          onClick={() => setPendingShortlist(application)}
                        >
                          Présélectionner
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <EmptyState
          title="Aucune candidature reçue"
          text="Les candidatures apparaîtront ici dès qu'un étudiant postulera."
        />
      )}
      <Modal
        open={Boolean(pendingShortlist)}
        onClose={() => setPendingShortlist(null)}
        title="Présélectionner ce candidat ?"
      >
        <p className="text-sm text-[var(--olive-muted)]">
          {pendingShortlist?.student?.fullName} verra le statut « Présélectionnée »
          dans son espace et sera notifié.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setPendingShortlist(null)}>
            Annuler
          </Button>
          <Button
            loading={shortlisting}
            onClick={() => shortlist(pendingShortlist._id)}
          >
            Présélectionner
          </Button>
        </div>
      </Modal>
      <Toast message={toast} variant={toastVariant} />
    </div>
  )
}
