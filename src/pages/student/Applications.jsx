import { useState } from "react"
import { getStudentApplications } from "../../services/applicationService"
import useFetch from "../../hooks/useFetch"
import PageHeader from "../../components/common/PageHeader"
import Button from "../../components/common/Button"
import Skeleton from "../../components/common/Skeleton"
import EmptyState from "../../components/common/EmptyState"
import ApplicationCard from "../../components/applications/ApplicationCard"

const statuses = [
  ["all", "Toutes"],
  ["pending", "En attente"],
  ["preselected", "Présélectionnées"],
  ["accepted", "Acceptées"],
  ["rejected", "Refusées"],
  ["cancelled", "Annulées"],
]

export default function Applications() {
  const [status, setStatus] = useState("all")
  const { data, loading, error } = useFetch(getStudentApplications, [])
  const applications =
    status === "all"
      ? data || []
      : (data || []).filter((item) => item.status === status)

  return (
    <div className="page-shell page-content">
      <PageHeader
        eyebrow="Votre chemin, en un coup d'œil"
        title="Mes candidatures"
        description="Consultez les statuts transmis par les entreprises."
      />
      <div className="no-scrollbar mb-7 flex gap-2 overflow-x-auto pb-2">
        {statuses.map(([value, label]) => (
          <Button
            key={value}
            variant={status === value ? "primary" : "soft"}
            onClick={() => setStatus(value)}
          >
            {label}
          </Button>
        ))}
      </div>
      {error && (
        <p className="rounded-2xl bg-[var(--corail-soft)] p-4 text-[var(--danger)]">
          {error}
        </p>
      )}
      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-32" />
          ))}
        </div>
      ) : applications.length ? (
        <div className="grid gap-4">
          {applications.map((application) => (
            <ApplicationCard key={application._id} application={application} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Aucune candidature dans cette catégorie"
          text="Vos candidatures apparaîtront ici dès leur envoi."
        />
      )}
    </div>
  )
}
