import { useState } from "react"
import { HeartOff, MapPin, Trash2 } from "lucide-react"
import { Link } from "react-router"
import { getFavorites, removeFavorite } from "../../services/favoriteService"
import useFetch from "../../hooks/useFetch"
import useFavorites from "../../hooks/useFavorites"
import useAppliedOffers from "../../hooks/useAppliedOffers"
import PageHeader from "../../components/common/PageHeader"
import Skeleton from "../../components/common/Skeleton"
import EmptyState from "../../components/common/EmptyState"
import Button from "../../components/common/Button"
import Card from "../../components/common/Card"
import Toast from "../../components/common/Toast"
import OfferCard from "../../components/offers/OfferCard"
import CompanyLogo from "../../components/company/CompanyLogo"

export default function Favorites() {
  const { data, setData, loading, error, retry } = useFetch(getFavorites, [])
  const favoritesContext = useFavorites()
  const { applied } = useAppliedOffers()
  const [removing, setRemoving] = useState("")
  const [toast, setToast] = useState(null)

  // Le cœur des cartes met à jour le contexte : on masque les offres retirées.
  const favorites = (data || []).filter(
    (offer) => !favoritesContext?.loaded || favoritesContext.isFavorite(offer._id) || !offer.available,
  )
  const available = favorites.filter((offer) => offer.available)
  const unavailable = favorites.filter((offer) => !offer.available)

  const showToast = (message, variant = "success") => {
    setToast({ message, variant })
    setTimeout(() => setToast(null), 2500)
  }

  // Offre indisponible : retrait direct (elle n'a plus de carte).
  const removeUnavailable = async (id) => {
    setRemoving(id)
    try {
      const response = await removeFavorite(id)
      setData((current) => (current || []).filter((offer) => offer._id !== id))
      favoritesContext?.forget(id)
      showToast(response.message)
    } catch (err) {
      showToast(err.message, "error")
    } finally {
      setRemoving("")
    }
  }

  return (
    <div className="page-shell page-content">
      <PageHeader
        eyebrow="Vos coups de cœur"
        title="Mes favoris"
        description="Retrouvez les offres que vous avez mises de côté et comparez-les avant de postuler."
      />

      {error && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--corail-soft)] p-4 text-[var(--danger)]">
          {error}
          <Button variant="soft" onClick={retry}>
            Réessayer
          </Button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-80" />
          ))}
        </div>
      ) : !error && favorites.length === 0 ? (
        <EmptyState
          title="Aucun favori pour le moment"
          text="Touchez le cœur d'une offre pour la retrouver ici."
          action={
            <Link to="/etudiant/offres">
              <Button variant="secondary">Explorer les offres</Button>
            </Link>
          }
        />
      ) : (
        <>
          {available.length > 0 && (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {available.map((offer) => (
                <OfferCard
                  key={offer._id}
                  offer={offer}
                  applied={Boolean(applied[offer._id])}
                />
              ))}
            </div>
          )}

          {unavailable.length > 0 && (
            <section className="mt-10">
              <h2 className="font-title mb-1 text-xl font-extrabold">
                Offres qui ne sont plus disponibles
              </h2>
              <p className="mb-5 text-sm text-[var(--olive-muted)]">
                Ces offres ont été clôturées ou leur date limite est passée.
              </p>
              <div className="grid gap-3">
                {unavailable.map((offer) => (
                  <Card
                    key={offer._id}
                    className="flex flex-col gap-4 opacity-80 sm:flex-row sm:items-center"
                  >
                    <CompanyLogo company={offer.company} size="sm" />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-title mb-1 text-base font-extrabold">
                        {offer.title}
                      </h3>
                      <p className="mb-0 flex items-center gap-1 text-sm text-[var(--olive-muted)]">
                        <HeartOff size={14} />
                        {offer.company?.companyProfile?.companyName ||
                          offer.company?.fullName}
                        {offer.city && (
                          <>
                            <MapPin size={14} className="ml-2" />
                            {offer.city}
                          </>
                        )}
                      </p>
                    </div>
                    <Button
                      variant="danger"
                      icon={Trash2}
                      loading={removing === offer._id}
                      onClick={() => removeUnavailable(offer._id)}
                    >
                      Retirer
                    </Button>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      {toast && <Toast message={toast.message} variant={toast.variant} />}
    </div>
  )
}
