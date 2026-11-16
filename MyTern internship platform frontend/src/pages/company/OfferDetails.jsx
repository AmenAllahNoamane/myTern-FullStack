import { ArrowLeft } from "lucide-react"
import { Link, useParams } from "react-router"
import { getOfferById } from "../../services/offerService"
import useFetch from "../../hooks/useFetch"
import Badge from "../../components/common/Badge"
import Card from "../../components/common/Card"
import Skeleton from "../../components/common/Skeleton"
import OfferDetailsPanel from "../../components/offers/OfferDetailsPanel"

export default function OfferDetails() {
  const { id } = useParams()
  const { data: offer, loading, error } = useFetch(() => getOfferById(id), [id])
  if (loading)
    return (
      <div className="page-shell page-content">
        <Skeleton className="h-[70vh]" />
      </div>
    )
  if (error)
    return (
      <div className="page-shell page-content text-[var(--danger)]">
        {error}
      </div>
    )
  return (
    <div className="page-shell page-content max-w-4xl">
      <Link
        to="/entreprise/offres"
        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[var(--olive-muted)]"
      >
        <ArrowLeft size={17} />
        Mes offres
      </Link>
      <Card className="mb-6">
        <div className="mb-3 flex gap-2">
          <Badge variant="secondary">{offer.type}</Badge>
          <Badge variant={offer.status === "active" ? "primary" : "neutral"}>
            {offer.status === "active" ? "Active" : "Clôturée"}
          </Badge>
        </div>
        <h1 className="font-title mb-2 text-3xl font-extrabold">
          {offer.title}
        </h1>
        <p className="mb-0 text-[var(--olive-muted)]">{offer.city}</p>
      </Card>
      <OfferDetailsPanel offer={offer} />
    </div>
  )
}
