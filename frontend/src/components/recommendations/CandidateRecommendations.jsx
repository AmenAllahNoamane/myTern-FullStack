import { Award, GraduationCap } from "lucide-react"
import { Link } from "react-router"
import { getStudentRecommendations } from "../../services/recommendationService"
import useFetch from "../../hooks/useFetch"
import Card from "../common/Card"
import Button from "../common/Button"
import Skeleton from "../common/Skeleton"
import RecommendationCard from "./RecommendationCard"

// Onglet « Recommandations » du détail d'un candidat (lecture seule).
// La rédaction se fait depuis la page « Mes stagiaires ».
export default function CandidateRecommendations({
  studentId,
  applicationId,
  applicationStatus,
  onCountChange,
}) {
  const { data, loading, error, retry } = useFetch(async () => {
    const list = await getStudentRecommendations(studentId)
    onCountChange?.(list.length)
    return list
  }, [studentId])

  const recommendations = data || []
  const hasMine = recommendations.some(
    (item) => item.isMine && String(item.application) === applicationId,
  )

  if (loading) return <Skeleton className="h-64" />

  if (error)
    return (
      <Card className="flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--danger)]">
        {error}
        <Button variant="soft" onClick={retry}>
          Réessayer
        </Button>
      </Card>
    )

  return (
    <div className="grid gap-5">
      <p className="mb-0 text-sm text-[var(--olive-muted)]">
        Recommandations rédigées par les entreprises où ce candidat a effectué
        un stage.
      </p>

      {applicationStatus === "accepted" && !hasMine && (
        <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="rounded-xl bg-[var(--figue-soft)] p-3 text-[var(--figue)]">
            <GraduationCap size={20} />
          </div>
          <p className="mb-0 flex-1 text-sm">
            Vous avez accepté ce candidat. À la fin de son stage, vous pourrez
            lui rédiger une recommandation depuis la page « Mes stagiaires ».
          </p>
          <Link to="/entreprise/stagiaires">
            <Button variant="soft">Mes stagiaires</Button>
          </Link>
        </Card>
      )}

      {recommendations.length ? (
        recommendations.map((recommendation) => (
          <RecommendationCard
            key={recommendation._id}
            recommendation={recommendation}
            highlight={recommendation.isMine}
          />
        ))
      ) : (
        <Card className="py-10 text-center">
          <Award size={32} className="mx-auto mb-3 text-[var(--olive-muted)]" />
          <h3 className="font-title text-lg font-extrabold">
            Aucune recommandation
          </h3>
          <p className="mb-0 text-sm text-[var(--olive-muted)]">
            Ce candidat n'a pas encore reçu de recommandation d'une entreprise.
          </p>
        </Card>
      )}
    </div>
  )
}
