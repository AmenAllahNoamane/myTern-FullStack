import { CalendarDays, ChevronRight, FileText, Mail } from "lucide-react"

import { Link } from "react-router"

import Card from "../common/Card"

import CompanyLogo from "../company/CompanyLogo"

import Button from "../common/Button"

import StatusBadge from "./StatusBadge"

import { formatDate } from "../../utils/helpers"

export default function ApplicationCard({ application }) {
  const companyName =
    application.company?.companyProfile?.companyName ||
    application.company?.fullName

  return (
    <Card className="flex flex-col gap-5 md:flex-row md:items-center">
      <CompanyLogo company={application.company} size="sm" />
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
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--olive-muted)]">
          <span className="flex items-center gap-1">
            <FileText size={13} />
            CV : {application.cvSnapshot?.originalName}
          </span>
          {application.coverLetterSnapshot && (
            <span className="flex items-center gap-1">
              <Mail size={13} />
              Lettre de motivation jointe
            </span>
          )}
        </div>
      </div>
      <Link to={`/etudiant/candidatures/${application._id}`}>
        <Button variant="soft" className="w-full md:w-auto">
          Voir le détail
          <ChevronRight size={16} />
        </Button>
      </Link>
    </Card>
  )
}
