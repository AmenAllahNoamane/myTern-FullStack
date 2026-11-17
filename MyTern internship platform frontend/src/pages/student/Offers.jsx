import { useState } from "react"
import { getOffers } from "../../services/offerService"
import useFetch from "../../hooks/useFetch"
import useDebouncedValue from "../../hooks/useDebouncedValue"
import useAppliedOffers from "../../hooks/useAppliedOffers"
import PageHeader from "../../components/common/PageHeader"
import OfferFilters from "../../components/offers/OfferFilters"
import OfferCard from "../../components/offers/OfferCard"
import Skeleton from "../../components/common/Skeleton"
import EmptyState from "../../components/common/EmptyState"
import Pagination from "../../components/common/Pagination"

const initialFilters = {
  type: "",
  city: "",
  domain: "",
  durationUnit: "",
  minDuration: "",
  maxDuration: "",
  skills: "",
  page: 1,
  limit: 9,
}

export default function Offers() {
  const [filters, setFilters] = useState(initialFilters)
  // Attendre la fin de la saisie avant d'interroger l'API.
  const query = useDebouncedValue(filters)
  const { data, loading, error } = useFetch(
    () => getOffers(query),
    [
      query.type,
      query.city,
      query.domain,
      query.durationUnit,
      query.minDuration,
      query.maxDuration,
      query.skills,
      query.page,
    ],
  )
  const { applied } = useAppliedOffers()
  const offers = data?.internships || []
  const pagination = data?.pagination
  const updateFilters = (next) => setFilters({ ...next, page: 1 })

  return (
    <div className="page-shell page-content">
      <PageHeader
        eyebrow="Le terrain des possibles"
        title="Trouvez votre prochain défi"
        description="Filtrez les offres actives par type, ville, domaine, durée et compétences."
      />
      <OfferFilters
        filters={filters}
        onChange={updateFilters}
        onReset={() => setFilters(initialFilters)}
      />
      {error && (
        <p className="rounded-2xl bg-[var(--corail-soft)] p-4 text-[var(--danger)]">
          {error}
        </p>
      )}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <Skeleton key={item} className="h-80" />
          ))}
        </div>
      ) : offers.length ? (
        <>
          <p className="mb-5 text-sm font-bold text-[var(--olive-muted)]">
            {pagination?.totalItems} opportunité
            {pagination?.totalItems > 1 ? "s" : ""} à découvrir
          </p>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => (
              <OfferCard
                key={offer._id}
                offer={offer}
                applied={Boolean(applied[offer._id])}
              />
            ))}
          </div>
          <Pagination
            page={pagination?.currentPage || 1}
            total={pagination?.totalPages || 1}
            onChange={(page) => setFilters({ ...filters, page })}
          />
        </>
      ) : (
        <EmptyState
          title="Aucune offre ne coche tous ces critères"
          text="Essayez de retirer un filtre pour élargir les résultats."
        />
      )}
    </div>
  )
}
