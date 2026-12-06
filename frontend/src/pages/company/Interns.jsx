import { useState } from "react"
import {
  Award,
  CalendarDays,
  ExternalLink,
  PencilLine,
  Trash2,
} from "lucide-react"
import { Link } from "react-router"
import {
  createRecommendation,
  deleteRecommendation,
  getMyInterns,
  updateRecommendation,
} from "../../services/recommendationService"
import useFetch from "../../hooks/useFetch"
import PageHeader from "../../components/common/PageHeader"
import Card from "../../components/common/Card"
import Button from "../../components/common/Button"
import Avatar from "../../components/common/Avatar"
import Badge from "../../components/common/Badge"
import Modal from "../../components/common/Modal"
import Skeleton from "../../components/common/Skeleton"
import EmptyState from "../../components/common/EmptyState"
import Toast from "../../components/common/Toast"
import RecommendationForm from "../../components/recommendations/RecommendationForm"
import { formatDate } from "../../utils/helpers"

// Stagiaires de l'entreprise (candidatures acceptées) : c'est ici que
// l'entreprise rédige, modifie ou supprime ses recommandations.
export default function Interns() {
  const { data, setData, loading, error, retry } = useFetch(getMyInterns, [])
  const [editing, setEditing] = useState("")
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [toast, setToast] = useState(null)

  const interns = data || []

  const showToast = (message, variant = "success") => {
    setToast({ message, variant })
    setTimeout(() => setToast(null), 3000)
  }

  const setRecommendation = (applicationId, recommendation) =>
    setData((current) =>
      (current || []).map((intern) =>
        intern.applicationId === applicationId
          ? { ...intern, recommendation }
          : intern,
      ),
    )

  const save = (intern) => async (content) => {
    const response = intern.recommendation
      ? await updateRecommendation(intern.recommendation._id, content)
      : await createRecommendation(intern.applicationId, content)
    setRecommendation(intern.applicationId, response.recommendation)
    setEditing("")
    showToast(response.message)
  }

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      const response = await deleteRecommendation(toDelete.recommendation._id)
      setRecommendation(toDelete.applicationId, null)
      setToDelete(null)
      showToast(response.message)
    } catch (err) {
      showToast(err.message, "error")
    } finally {
      setDeleting(false)
    }
  }

  const written = interns.filter((intern) => intern.recommendation).length

  return (
    <div className="page-shell page-content max-w-5xl">
      <PageHeader
        eyebrow="Espace recrutement"
        title="Mes stagiaires"
        description="Les étudiants dont vous avez accepté la candidature. Valorisez leur travail en rédigeant une recommandation, publiée sur leur profil."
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
        <div className="grid gap-4">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-40" />
          ))}
        </div>
      ) : !error && interns.length === 0 ? (
        <EmptyState
          title="Aucun stagiaire pour le moment"
          text="Les candidats dont vous acceptez la candidature apparaîtront ici. Vous pourrez alors leur rédiger une recommandation."
          action={
            <Link to="/entreprise/candidatures">
              <Button variant="secondary">Voir les candidatures</Button>
            </Link>
          }
        />
      ) : (
        <>
          {interns.length > 0 && (
            <p className="mb-5 text-sm font-bold text-[var(--olive-muted)]">
              {interns.length} stagiaire{interns.length > 1 ? "s" : ""} ·{" "}
              {written} recommandation{written > 1 ? "s" : ""} rédigée
              {written > 1 ? "s" : ""}
            </p>
          )}
          <div className="grid gap-4">
            {interns.map((intern) => {
              const { student, internship, recommendation } = intern
              const isEditing = editing === intern.applicationId
              const studies = [
                student.studentProfile?.fieldOfStudy,
                student.studentProfile?.university,
              ]
                .filter(Boolean)
                .join(" · ")

              return (
                <Card key={intern.applicationId}>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <Avatar
                      name={student.fullName}
                      src={student.avatarUrl}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-title mb-1 text-xl font-extrabold">
                        {student.fullName}
                      </h2>
                      {studies && (
                        <p className="mb-1 text-sm font-semibold">{studies}</p>
                      )}
                      <p className="mb-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--olive-muted)]">
                        <span>{internship?.title || "Offre supprimée"}</span>
                        {intern.acceptedAt && (
                          <span className="flex items-center gap-1">
                            <CalendarDays size={13} />
                            Acceptée le {formatDate(intern.acceptedAt)}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recommendation ? (
                        <Badge variant="success" className="gap-1">
                          <Award size={14} />
                          Recommandé
                        </Badge>
                      ) : null}
                      <Link to={`/entreprise/candidatures/${intern.applicationId}`}>
                        <Button variant="ghost" icon={ExternalLink}>
                          Candidature
                        </Button>
                      </Link>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-[var(--border)] pt-5">
                    {isEditing ? (
                      <RecommendationForm
                        initial={recommendation?.content || ""}
                        submitLabel={
                          recommendation ? "Enregistrer" : "Publier la recommandation"
                        }
                        onSubmit={save(intern)}
                        onCancel={() => setEditing("")}
                      />
                    ) : recommendation ? (
                      <>
                        <p className="mb-1 text-xs font-bold text-[var(--olive-muted)]">
                          Votre recommandation · {formatDate(recommendation.updatedAt || recommendation.createdAt)}
                        </p>
                        <p className="mb-4 whitespace-pre-line text-sm leading-relaxed">
                          {recommendation.content}
                        </p>
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            variant="ghost"
                            icon={PencilLine}
                            onClick={() => setEditing(intern.applicationId)}
                          >
                            Modifier
                          </Button>
                          <Button
                            variant="danger"
                            icon={Trash2}
                            onClick={() => setToDelete(intern)}
                          >
                            Supprimer
                          </Button>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="mb-0 text-sm text-[var(--olive-muted)]">
                          Aucune recommandation rédigée pour ce stagiaire.
                        </p>
                        <Button
                          icon={Award}
                          onClick={() => setEditing(intern.applicationId)}
                        >
                          Rédiger une recommandation
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}

      <Modal
        open={Boolean(toDelete)}
        onClose={() => !deleting && setToDelete(null)}
        title="Supprimer votre recommandation ?"
      >
        <p className="text-sm text-[var(--olive-muted)]">
          Elle sera retirée du profil de {toDelete?.student?.fullName || "l'étudiant"}.
          Vous pourrez en rédiger une nouvelle plus tard.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="ghost"
            disabled={deleting}
            onClick={() => setToDelete(null)}
          >
            Annuler
          </Button>
          <Button
            variant="secondary"
            icon={Trash2}
            loading={deleting}
            onClick={confirmDelete}
          >
            Supprimer
          </Button>
        </div>
      </Modal>
      {toast && <Toast message={toast.message} variant={toast.variant} />}
    </div>
  )
}
