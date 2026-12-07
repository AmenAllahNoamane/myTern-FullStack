import { useState } from "react"

import { ArrowLeft, CheckCircle2, Send } from "lucide-react"

import { Link, useParams } from "react-router"

import { getOfferById } from "../../services/offerService"

import useFetch from "../../hooks/useFetch"

import useAppliedOffers from "../../hooks/useAppliedOffers"

import Badge from "../../components/common/Badge"

import Button from "../../components/common/Button"

import Card from "../../components/common/Card"

import CompanyLogo from "../../components/company/CompanyLogo"

import CompanyAboutCard from "../../components/company/CompanyAboutCard"

import Skeleton from "../../components/common/Skeleton"

import Toast from "../../components/common/Toast"

import OfferDetailsPanel from "../../components/offers/OfferDetailsPanel"

import ApplyModal from "../../components/applications/ApplyModal"

import FavoriteButton from "../../components/favorites/FavoriteButton"

import MatchBadge from "../../components/matching/MatchBadge"

import MatchPanel from "../../components/matching/MatchPanel"

import ResourceList from "../../components/resources/ResourceList"

export default function OfferDetails() {
  const { id } = useParams()

  const { data: offer, loading, error } = useFetch(() => getOfferById(id), [id])

  const [applyOpen, setApplyOpen] = useState(false)

  const [toast, setToast] = useState("")

  const { applied, loading: appliedLoading, markApplied } = useAppliedOffers()

  const application = applied[id]

  if (loading || appliedLoading)
    return (
      <div className="page-shell page-content">
        <Skeleton className="h-[70vh]" />
      </div>
    )

  if (error)
    return (
      <div className="page-shell page-content">
        <p className="rounded-2xl bg-[var(--corail-soft)] p-4 text-[var(--danger)]">
          {error}
        </p>
      </div>
    )

  const companyName =
    offer.company?.companyProfile?.companyName ||
    offer.company?.fullName ||
    "Entreprise"

  return (
    <div className="page-shell page-content">
      <Link
        to="/etudiant/offres"
        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[var(--olive-muted)]"
      >
        <ArrowLeft size={17} />
        Toutes les offres
      </Link>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div>
          <Card className="mb-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <CompanyLogo company={offer.company} />
              <div className="flex-1">
                <div className="mb-3 flex flex-wrap gap-2">
                  <Badge variant="secondary">{offer.type}</Badge>
                  <Badge variant="neutral">{offer.domain}</Badge>
                  <MatchBadge match={offer.match} />
                  <Badge
                    variant={offer.status === "active" ? "primary" : "neutral"}
                  >
                    {offer.status === "active" ? "Active" : "Clôturée"}
                  </Badge>
                </div>
                <h1 className="font-title mb-2 text-3xl font-extrabold">
                  {offer.title}
                </h1>
                <p className="mb-0 font-bold text-[var(--olive-muted)]">
                  {companyName}
                </p>
              </div>
              <FavoriteButton offerId={offer._id} withLabel />
            </div>
          </Card>
          <OfferDetailsPanel offer={offer} />
        </div>
        <aside className="grid gap-6 lg:sticky lg:top-6">
          {application ? (
            <Card>
              <p className="eyebrow">Candidature</p>
              <div className="mb-3 flex items-center gap-2 text-[var(--success)]">
                <CheckCircle2 size={22} />
                <h2 className="font-title mb-0 text-xl font-extrabold">
                  Déjà postulé
                </h2>
              </div>
              <p className="text-sm text-[var(--olive-muted)]">
                Vous avez postulé à cette offre
                {application.appliedAt &&
                  ` le ${new Date(application.appliedAt).toLocaleDateString("fr-TN")}`}
                . Suivez son avancement et retrouvez les documents envoyés.
              </p>
              <Link
                to={
                  application._id
                    ? `/etudiant/candidatures/${application._id}`
                    : "/etudiant/candidatures"
                }
              >
                <Button variant="soft" className="w-full">
                  Voir ma candidature
                </Button>
              </Link>
            </Card>
          ) : (
            <Card>
              <p className="eyebrow">Candidature</p>
              <h2 className="font-title text-xl font-extrabold">
                Cette mission vous intéresse ?
              </h2>
              <p className="text-sm text-[var(--olive-muted)]">
                Utilisez votre CV de profil ou joignez un autre PDF.
              </p>
              <Button
                variant="secondary"
                className="w-full"
                icon={Send}
                onClick={() => setApplyOpen(true)}
              >
                Postuler maintenant
              </Button>
            </Card>
          )}
          <MatchPanel match={offer.match}>
            {offer.match?.missing?.length > 0 && (
              <div className="mt-2">
                <h3 className="mb-2 text-sm font-extrabold">
                  Pour progresser
                </h3>
                <ResourceList skills={offer.match.missing} compact />
              </div>
            )}
          </MatchPanel>
          <CompanyAboutCard company={offer.company} />
        </aside>
      </div>
      <ApplyModal
        offer={offer}
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        onSuccess={(created) => {
          markApplied(id, created)

          setToast("Candidature envoyée avec succès.")

          setTimeout(() => setToast(""), 3000)
        }}
      />
      <Toast message={toast} />
    </div>
  )
}
