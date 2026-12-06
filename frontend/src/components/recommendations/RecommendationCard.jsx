import { Quote } from "lucide-react"
import { Link } from "react-router"
import Card from "../common/Card"
import Badge from "../common/Badge"
import CompanyLogo from "../company/CompanyLogo"
import { formatDate } from "../../utils/helpers"

// Recommandation : texte, entreprise auteure, offre concernée et date.
export default function RecommendationCard({ recommendation, actions, highlight = false }) {
  const company = recommendation.company
  const companyName =
    company?.companyProfile?.companyName || company?.fullName || "Entreprise"

  return (
    <Card className={highlight ? "border-[var(--corail)]" : ""}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <CompanyLogo company={company} size="sm" />
        <div className="min-w-0 flex-1">
          {company?._id ? (
            <Link
              to={`/entreprises/${company._id}`}
              className="font-bold hover:underline"
            >
              {companyName}
            </Link>
          ) : (
            <strong>{companyName}</strong>
          )}
          <p className="mb-0 text-xs text-[var(--olive-muted)]">
            {recommendation.internship?.title &&
              `${recommendation.internship.title} · `}
            {formatDate(recommendation.createdAt)}
          </p>
        </div>
        {highlight && <Badge variant="secondary">Votre recommandation</Badge>}
      </div>
      <div className="flex gap-3">
        <Quote size={20} className="shrink-0 text-[var(--corail)]" />
        <p className="mb-0 whitespace-pre-line text-sm leading-relaxed">
          {recommendation.content}
        </p>
      </div>
      {actions && <div className="mt-4 flex flex-wrap justify-end gap-2">{actions}</div>}
    </Card>
  )
}
