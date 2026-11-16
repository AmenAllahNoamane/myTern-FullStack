import { Eye, Plus } from "lucide-react"
import { Link, useLocation } from "react-router"
import { getCompanyOffers } from "../../services/offerService"
import useFetch from "../../hooks/useFetch"
import PageHeader from "../../components/common/PageHeader"
import Card from "../../components/common/Card"
import Button from "../../components/common/Button"
import Badge from "../../components/common/Badge"
import Skeleton from "../../components/common/Skeleton"
import EmptyState from "../../components/common/EmptyState"
import Toast from "../../components/common/Toast"
import { formatDate } from "../../utils/helpers"

export default function MyOffers() {
  const location = useLocation()
  const { data, loading, error } = useFetch(getCompanyOffers, [])
 
return (
  <div className="page-shell page-content">
    <PageHeader
      eyebrow="Votre catalogue d'opportunités"
      title="Mes offres"
      description="Consultez vos offres publiées et leur nombre de candidatures."
      action={
        <Link to="/entreprise/offres/nouvelle">
          <Button variant="secondary" icon={Plus}>
            Nouvelle offre
          </Button>
        </Link>
      }
    />

    {loading ? (
      <Skeleton className="h-80" />
    ) : error ? (
      <p className="rounded-2xl bg-[var(--corail-soft)] p-4 text-[var(--danger)]">
        {error}
      </p>
    ) : data?.length ? (
      <div className="grid gap-4">
        {data.map((offer) => (
          <Card
            key={offer._id}
            className="flex flex-col gap-5 md:flex-row md:items-center"
          >
            <div className="flex-1">
              <div className="mb-3 flex flex-wrap gap-2">
                <Badge
                  variant={
                    offer.status === "active"
                      ? "primary"
                      : "neutral"
                  }
                >
                  {offer.status === "active"
                    ? "Active"
                    : "Clôturée"}
                </Badge>

                <Badge variant="secondary">
                  {offer.type}
                </Badge>
              </div>

              <h2 className="font-title mb-2 text-xl font-extrabold">
                {offer.title}
              </h2>

              <p className="mb-0 text-sm text-[var(--olive-muted)]">
                {offer.city} · {offer.durationValue}{" "}
                {offer.durationUnit === "month"
                  ? "mois"
                  : "semaine(s)"}{" "}
                · publiée le {formatDate(offer.createdAt)}
              </p>
            </div>

            <div className="text-center md:px-8">
              <strong className="font-title block text-3xl font-extrabold text-[var(--corail)]">
                {offer.applicationCount ?? 0}
              </strong>

              <span className="text-xs text-[var(--olive-muted)]">
                candidatures
              </span>
            </div>

            <Link to={`/entreprise/offres/${offer._id}`}>
              <Button variant="soft" icon={Eye}>
                Consulter
              </Button>
            </Link>
          </Card>
        ))}
      </div>
    ) : (
      <EmptyState
        title="Votre première offre n'attend que vous"
        action={
          <Link to="/entreprise/offres/nouvelle">
            <Button>Publier une offre</Button>
          </Link>
        }
      />
    )}

    <Toast message={location.state?.message || ""} />
  </div>
)

}
