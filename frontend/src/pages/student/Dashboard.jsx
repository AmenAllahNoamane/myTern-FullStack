import { ArrowRight, BriefcaseBusiness, FileCheck2 } from "lucide-react"
import { Link } from "react-router"
import { getOffers } from "../../services/offerService"
import { getStudentApplications } from "../../services/applicationService"
import useFetch from "../../hooks/useFetch"
import useAuth from "../../hooks/useAuth"
import PageHeader from "../../components/common/PageHeader"
import Card from "../../components/common/Card"
import Button from "../../components/common/Button"
import Skeleton from "../../components/common/Skeleton"
import OfferCard from "../../components/offers/OfferCard"

export default function Dashboard() {
  const { user } = useAuth()
  const { data: offersResponse, loading } = useFetch(
    () => getOffers({ page: 1, limit: 3 }),
    [],
  )
  const { data: applications } = useFetch(getStudentApplications, [])
  const offers = offersResponse?.internships || []

  return (
    <div className="page-shell page-content">
      <PageHeader
        eyebrow={`Bonjour ${user?.fullName || ""}`}
        title="Prêt(e) pour la suite ?"
        description="Retrouvez les dernières offres disponibles et suivez vos candidatures."
        action={
          <Link to="/etudiant/offres">
            <Button variant="secondary">
              Explorer les offres <ArrowRight size={17} />
            </Button>
          </Link>
        }
      />
      <div className="mb-10 grid gap-4 sm:grid-cols-2">
        <Card>
          <div className="flex items-center gap-4">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[var(--figue-soft)] text-[var(--figue)]">
              <BriefcaseBusiness size={20} />
            </div>
            <div>
              <strong className="font-title block text-2xl font-extrabold">
                {offersResponse?.pagination?.totalItems ?? "—"}
              </strong>
              <span className="text-xs text-[var(--olive-muted)]">
                Offres disponibles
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
                {applications?.length ?? "—"}
              </strong>
              <span className="text-xs text-[var(--olive-muted)]">
                Candidatures envoyées
              </span>
            </div>
          </div>
        </Card>
      </div>
      <div className="mb-5 flex items-end justify-between">
        <div>
          <p className="eyebrow">À découvrir</p>
          <h2 className="font-title mb-0 text-2xl font-extrabold">
            Dernières offres
          </h2>
        </div>
        <Link
          to="/etudiant/offres"
          className="text-sm font-bold text-[var(--corail)]"
        >
          Tout voir
        </Link>
      </div>
      {loading ? (
        <div className="grid gap-5 md:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-80" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <OfferCard key={offer._id} offer={offer} />
          ))}
        </div>
      )}
    </div>
  )
}
