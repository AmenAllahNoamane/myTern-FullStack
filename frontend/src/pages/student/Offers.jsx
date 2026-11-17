import { useState } from "react"

import { Search, X } from "lucide-react"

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
  q: "",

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
      query.q,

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
        description="Recherchez par mot-clé, puis affinez avec les filtres."
      />
      <form
        role="search"
        className="relative mb-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <Search
          size={20}
          className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[var(--olive-muted)]"
        />
        <input
          type="search"
          aria-label="Rechercher une offre"
          placeholder="Rechercher un poste, une compétence, une entreprise…"
          value={filters.q}
          onChange={(event) =>
            updateFilters({ ...filters, q: event.target.value })
          }
          className="h-14 w-full rounded-full border border-[var(--border)] bg-[var(--papier)] pl-14 pr-14 text-base shadow-[var(--shadow-soft)] outline-none transition placeholder:text-[var(--olive-muted)]/70 focus:border-[var(--figue)] focus:ring-4 focus:ring-[var(--figue-soft)] [&::-webkit-search-cancel-button]:hidden"
        />
        {filters.q && (
          <button
            type="button"
            aria-label="Effacer la recherche"
            onClick={() => updateFilters({ ...filters, q: "" })}
            className="absolute right-4 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-[var(--olive-muted)] transition hover:bg-[var(--figue-soft)] hover:text-[var(--figue)]"
          >
            <X size={18} />
          </button>
        )}
      </form>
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
            {pagination?.totalItems > 1 ? "s" : ""}{" "}
            {query.q ? `pour « ${query.q} »` : "à découvrir"}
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
          title={
            query.q
              ? `Aucune offre pour « ${query.q} »`
              : "Aucune offre ne coche tous ces critères"
          }
          text={
            query.q
              ? "Vérifiez l'orthographe, essayez un mot plus général ou retirez un filtre."
              : "Essayez de retirer un filtre pour élargir les résultats."
          }
        />
      )}
    </div>
  )
}
