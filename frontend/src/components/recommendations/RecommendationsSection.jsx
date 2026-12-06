import { Award } from "lucide-react"
import { getMyRecommendations } from "../../services/recommendationService"
import useFetch from "../../hooks/useFetch"
import Card from "../common/Card"
import Button from "../common/Button"
import Skeleton from "../common/Skeleton"
import RecommendationCard from "./RecommendationCard"

// Section du profil étudiant : recommandations reçues des entreprises.
export default function RecommendationsSection() {
  const { data, loading, error, retry } = useFetch(getMyRecommendations, [])
  const recommendations = data || []

  return (
    <section className="mt-6">
      <Card>
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-[var(--corail-soft)] p-3 text-[var(--corail)]">
            <Award size={20} />
          </div>
          <div>
            <h2 className="font-title mb-0 text-xl font-extrabold">
              Recommandations
            </h2>
            <p className="mb-0 text-xs text-[var(--olive-muted)]">
              Rédigées par les entreprises où vous avez effectué un stage, et
              visibles par les recruteurs.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-3">
            <Skeleton className="h-28" />
          </div>
        ) : error ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--corail-soft)] p-4 text-sm text-[var(--danger)]">
            {error}
            <Button variant="soft" onClick={retry}>
              Réessayer
            </Button>
          </div>
        ) : recommendations.length ? (
          <div className="grid gap-4">
            {recommendations.map((recommendation) => (
              <RecommendationCard
                key={recommendation._id}
                recommendation={recommendation}
              />
            ))}
          </div>
        ) : (
          <p className="mb-0 rounded-xl bg-[var(--creme)] p-4 text-sm text-[var(--olive-muted)]">
            Vous n'avez pas encore reçu de recommandation. Après un stage, une
            entreprise pourra en rédiger une qui apparaîtra ici.
          </p>
        )}
      </Card>
    </section>
  )
}
