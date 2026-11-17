import { ArrowRight, BriefcaseBusiness, FileCheck2 } from "lucide-react"
import { Link } from "react-router"
import { getCompanyOffers } from "../../services/offerService"
import { getCompanyApplications } from "../../services/applicationService"
import useFetch from "../../hooks/useFetch"
import useAuth from "../../hooks/useAuth"
import PageHeader from "../../components/common/PageHeader"
import Card from "../../components/common/Card"
import Button from "../../components/common/Button"
import Skeleton from "../../components/common/Skeleton"
import StatusBadge from "../../components/applications/StatusBadge"
import Avatar from "../../components/common/Avatar"

export default function Dashboard() {
  const { user } = useAuth()
  const { data: offers, loading } = useFetch(getCompanyOffers, [])
  const { data: applications } = useFetch(getCompanyApplications, [])
  const activeOffers = offers?.filter((offer) => offer.status === "active")
    .length
  const pendingCount =
    applications?.filter((item) => item.status === "pending").length || 0

  // Sous-titre adapté à la situation : il indique la prochaine action utile.
  const summary = !offers
    ? "Suivez vos offres et les candidatures reçues."
    : offers.length === 0
      ? "Publiez votre première offre pour commencer à recevoir des candidatures."
      : pendingCount > 0
        ? `${pendingCount} candidature${pendingCount > 1 ? "s attendent" : " attend"} votre réponse.`
        : "Toutes vos candidatures ont reçu une réponse. Beau travail !"

  return (
    <div className="page-shell page-content">
      <PageHeader
        eyebrow={`Bonjour ${user?.fullName || ""} 👋`}
        title="Vos recrutements en un coup d'œil"
        description={summary}
        action={
          <Link to="/entreprise/offres/nouvelle">
            <Button variant="secondary">
              Publier une offre <ArrowRight size={17} />
            </Button>
          </Link>
        }
      />
      {loading ? (
        <Skeleton className="h-28" />
      ) : (
        <div className="mb-10 grid gap-4 sm:grid-cols-2">
          <Card>
            <div className="flex items-center gap-4">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[var(--figue-soft)] text-[var(--figue)]">
                <BriefcaseBusiness size={20} />
              </div>
              <div>
                <strong className="font-title block text-2xl font-extrabold">
                  {activeOffers ?? 0}
                </strong>
                <span className="text-xs text-[var(--olive-muted)]">
                  Offres actives
                </span>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-4">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[var(--corail-soft)] text-[var(--corail)]">
                <FileCheck2 size={20} />
              </div>
              <div>
                <strong className="font-title block text-2xl font-extrabold">
                  {applications?.length ?? 0}
                </strong>
                <span className="text-xs text-[var(--olive-muted)]">
                  Candidatures reçues
                </span>
              </div>
            </div>
          </Card>
        </div>
      )}
      <div className="mb-5 flex items-end justify-between">
        <h2 className="font-title mb-0 text-2xl font-extrabold">
          Candidatures récentes
        </h2>
        <Link
          to="/entreprise/candidatures"
          className="text-sm font-bold text-[var(--corail)]"
        >
          Tout voir
        </Link>
      </div>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[620px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wider text-[var(--olive-muted)]">
              {["Candidat", "Offre", "Statut", ""].map((label) => (
                <th key={label} className="p-4">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {applications?.slice(0, 4).map((application) => (
              <tr
                key={application._id}
                className="border-b border-[var(--border)] last:border-0"
              >
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={application.student.fullName}
                      src={application.student.avatarUrl}
                    />
                    <strong className="text-sm">
                      {application.student.fullName}
                    </strong>
                  </div>
                </td>
                <td className="p-4 text-sm">{application.internship.title}</td>
                <td className="p-4">
                  <StatusBadge status={application.status} />
                </td>
                <td className="p-4">
                  <Link to={`/entreprise/candidatures/${application._id}`}>
                    <Button variant="ghost">Voir</Button>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
