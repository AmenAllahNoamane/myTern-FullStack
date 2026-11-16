import { CalendarDays } from "lucide-react"
import Card from "../common/Card"
import StatusBadge from "./StatusBadge"
import { formatDate } from "../../utils/helpers"

export default function ApplicationCard({ application }) {
  const companyName =
    application.company?.companyProfile?.companyName ||
    application.company?.fullName
  return (
    <Card className="flex flex-col gap-5 md:flex-row md:items-center">
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <StatusBadge status={application.status} />
          <span className="flex items-center gap-1 text-xs text-[var(--olive-muted)]">
            <CalendarDays size={13} />
            {formatDate(application.appliedAt)}
          </span>
        </div>
        <h3 className="font-title mb-1 text-lg font-extrabold">
          {application.internship?.title}
        </h3>
        <p className="mb-0 text-sm text-[var(--olive-muted)]">
          {companyName} · {application.internship?.city}
        </p>
        <p className="mb-0 mt-2 text-xs text-[var(--olive-muted)]">
          CV : {application.cvSnapshot?.originalName}
        </p>
      </div>
    </Card>
  )
}
