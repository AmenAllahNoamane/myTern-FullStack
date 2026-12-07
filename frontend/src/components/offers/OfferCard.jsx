import { CalendarClock, CheckCircle2, MapPin, Timer } from "lucide-react"

import { Link } from "react-router"

import Card from "../common/Card"

import CompanyLogo from "../company/CompanyLogo"

import Badge from "../common/Badge"

import Button from "../common/Button"

import FavoriteButton from "../favorites/FavoriteButton"

import MatchBadge from "../matching/MatchBadge"

const durationLabels = { week: "semaine", month: "mois" }

export default function OfferCard({
  offer,

  basePath = "/etudiant/offres",

  applied = false,
}) {
  const companyName =
    offer.company?.companyProfile?.companyName ||
    offer.company?.fullName ||
    "Entreprise"

  return (
    <Card hover className="flex h-full flex-col">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <CompanyLogo company={offer.company} size="sm" />
          <div>
            <p className="mb-0 text-sm font-bold">{companyName}</p>
            <p className="mb-0 text-xs text-[var(--olive-muted)]">
              {offer.domain}
            </p>
          </div>
        </div>
        {applied ? (
          <Badge variant="success" className="gap-1">
            <CheckCircle2 size={14} />
            Déjà postulé
          </Badge>
        ) : (
          offer.status && (
            <Badge variant={offer.status === "active" ? "primary" : "neutral"}>
              {offer.status === "active" ? "Active" : "Clôturée"}
            </Badge>
          )
        )}
      </div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <Badge variant={offer.type === "PFE" ? "secondary" : "primary"}>
            {offer.type}
          </Badge>
          <h3 className="font-title mt-3 text-lg font-extrabold leading-tight">
            {offer.title}
          </h3>
        </div>
        <FavoriteButton offerId={offer._id} />
      </div>
      <div className="my-4 flex flex-wrap gap-3 text-xs font-semibold text-[var(--olive-muted)]">
        <span className="flex items-center gap-1">
          <MapPin size={14} />
          {offer.city}
        </span>
        <span className="flex items-center gap-1">
          <Timer size={14} />
          {offer.durationValue}{" "}
          {durationLabels[offer.durationUnit] || offer.durationUnit}
        </span>
        <span className="flex items-center gap-1">
          <CalendarClock size={14} />
          Jusqu'au {new Date(offer.deadline).toLocaleDateString("fr-TN")}
        </span>
      </div>
      {offer.match && (
        <div className="mb-4">
          <MatchBadge match={offer.match} showLabel />
        </div>
      )}
      <div className="mb-5 flex flex-wrap gap-2">
        {offer.requiredSkills?.slice(0, 3).map((skill) => (
          <Badge key={skill} variant="neutral">
            {skill}
          </Badge>
        ))}
      </div>
      <Link to={`${basePath}/${offer._id}`} className="mt-auto">
        <Button variant="soft" className="w-full">
          Voir l'offre
        </Button>
      </Link>
    </Card>
  )
}
