import { useState } from "react"
import {
  AlertTriangle,
  ArrowLeft,
  Lock,
  LockOpen,
  Pencil,
  Trash2,
  Users,
} from "lucide-react"
import { Link, useLocation, useNavigate, useParams } from "react-router"
import {
  deleteOffer,
  getCompanyOffers,
  getOfferById,
  updateOffer,
} from "../../services/offerService"
import useFetch from "../../hooks/useFetch"
import Badge from "../../components/common/Badge"
import Button from "../../components/common/Button"
import Card from "../../components/common/Card"
import Modal from "../../components/common/Modal"
import Skeleton from "../../components/common/Skeleton"
import Toast from "../../components/common/Toast"
import OfferDetailsPanel from "../../components/offers/OfferDetailsPanel"
import { formatDate } from "../../utils/helpers"

export default function OfferDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const {
    data: offer,
    setData: setOffer,
    loading,
    error,
  } = useFetch(() => getOfferById(id), [id])
  // Nombre de candidatures : fourni par la liste des offres de l'entreprise.
  const { data: myOffers } = useFetch(getCompanyOffers, [])
  const applicationCount =
    myOffers?.find((item) => item._id === id)?.applicationCount ?? 0

  const [busy, setBusy] = useState("")
  const [confirm, setConfirm] = useState(null)
  const [toast, setToast] = useState({
    message: location.state?.message || "",
    variant: "success",
  })

  const notify = (message, variant = "success") => {
    setToast({ message, variant })
    setTimeout(() => setToast({ message: "", variant }), 3500)
  }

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

  const isActive = offer.status === "active"
  const expired = new Date(offer.deadline) < new Date()

  const toggleStatus = async () => {
    setBusy("status")
    try {
      const response = await updateOffer(id, {
        status: isActive ? "closed" : "active",
      })
      setOffer({ ...offer, status: response.internship.status })
      setConfirm(null)
      notify(response.message)
    } catch (err) {
      setConfirm(null)
      notify(err.message, "error")
    } finally {
      setBusy("")
    }
  }

  const remove = async () => {
    setBusy("delete")
    try {
      const response = await deleteOffer(id)
      navigate("/entreprise/offres", { state: { message: response.message } })
    } catch (err) {
      setConfirm(null)
      notify(err.message, "error")
      setBusy("")
    }
  }

  return (
    <div className="page-shell page-content">
      <Link
        to="/entreprise/offres"
        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[var(--olive-muted)]"
      >
        <ArrowLeft size={17} />
        Mes offres
      </Link>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <Card className="mb-6">
            <div className="mb-3 flex flex-wrap gap-2">
              <Badge variant="secondary">{offer.type}</Badge>
              <Badge variant="neutral">{offer.domain}</Badge>
              <Badge variant={isActive ? "primary" : "neutral"}>
                {isActive ? "Active" : "Clôturée"}
              </Badge>
              {isActive && expired && (
                <Badge variant="secondary">Date limite dépassée</Badge>
              )}
            </div>
            <h1 className="font-title mb-2 text-3xl font-extrabold">
              {offer.title}
            </h1>
            <p className="mb-0 text-[var(--olive-muted)]">
              {offer.city} · publiée le{" "}
              {formatDate(offer.publishedAt || offer.createdAt)}
            </p>
          </Card>
          <OfferDetailsPanel offer={offer} />
        </div>

        <aside className="grid gap-6 lg:sticky lg:top-6">
          <Card>
            <p className="eyebrow">Gestion de l'offre</p>
            <Link
              to={`/entreprise/candidatures?offre=${id}`}
              className="mb-5 flex items-center gap-3 rounded-2xl bg-[var(--creme)] p-4 transition hover:bg-[var(--figue-soft)]"
            >
              <Users className="text-[var(--corail)]" />
              <span>
                <strong className="block text-2xl font-extrabold">
                  {applicationCount}
                </strong>
                <span className="text-xs text-[var(--olive-muted)]">
                  candidature{applicationCount > 1 ? "s" : ""} reçue
                  {applicationCount > 1 ? "s" : ""}
                </span>
              </span>
            </Link>

            <div className="grid gap-3">
              <Link to={`/entreprise/offres/${id}/modifier`}>
                <Button className="w-full" icon={Pencil}>
                  Modifier l'offre
                </Button>
              </Link>
              <Button
                variant="soft"
                className="w-full"
                icon={isActive ? Lock : LockOpen}
                loading={busy === "status"}
                onClick={() =>
                  isActive ? setConfirm("close") : toggleStatus()
                }
              >
                {isActive ? "Clôturer l'offre" : "Réouvrir l'offre"}
              </Button>
              <Button
                variant="danger"
                className="w-full"
                icon={Trash2}
                onClick={() => setConfirm("delete")}
              >
                Supprimer
              </Button>
            </div>
            <p className="mb-0 mt-4 text-xs leading-relaxed text-[var(--olive-muted)]">
              {isActive
                ? "Une offre clôturée n'est plus visible par les étudiants, mais les candidatures reçues restent consultables."
                : "Cette offre n'est plus visible par les étudiants."}
            </p>
          </Card>
        </aside>
      </div>

      <Modal
        open={confirm === "close"}
        onClose={() => setConfirm(null)}
        title="Clôturer cette offre ?"
      >
        <p className="text-sm text-[var(--olive-muted)]">
          Elle disparaîtra de la liste des offres et n'acceptera plus de
          candidatures. Vous pourrez la réouvrir à tout moment.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirm(null)}>
            Annuler
          </Button>
          <Button
            icon={Lock}
            loading={busy === "status"}
            onClick={toggleStatus}
          >
            Clôturer
          </Button>
        </div>
      </Modal>

      <Modal
        open={confirm === "delete"}
        onClose={() => setConfirm(null)}
        title="Supprimer cette offre ?"
      >
        {applicationCount > 0 ? (
          <>
            <div className="flex gap-3 rounded-2xl bg-[var(--corail-soft)] p-4 text-sm">
              <AlertTriangle
                className="shrink-0 text-[var(--danger)]"
                size={20}
              />
              <p className="mb-0">
                Cette offre a reçu{" "}
                <strong>
                  {applicationCount} candidature
                  {applicationCount > 1 ? "s" : ""}
                </strong>
                . Pour que les étudiants puissent continuer à suivre leur
                candidature, elle ne peut pas être supprimée : clôturez-la
                plutôt.
              </p>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Annuler
              </Button>
              {isActive && (
                <Button icon={Lock} onClick={() => setConfirm("close")}>
                  Clôturer à la place
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-[var(--olive-muted)]">
              L'offre « {offer.title} » sera définitivement supprimée. Cette
              action est irréversible.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Annuler
              </Button>
              <Button
                variant="secondary"
                icon={Trash2}
                loading={busy === "delete"}
                onClick={remove}
              >
                Supprimer définitivement
              </Button>
            </div>
          </>
        )}
      </Modal>

      <Toast message={toast.message} variant={toast.variant} />
    </div>
  )
}
