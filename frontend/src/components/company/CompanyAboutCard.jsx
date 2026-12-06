import {
  ArrowRight,
  Building2,
  ExternalLink,
  Globe,
  MapPin,
  Users,
} from "lucide-react"
import { Link, useLocation } from "react-router"
import Card from "../common/Card"
import CompanyLogo from "./CompanyLogo"

// Présentation publique de l'entreprise, affichée aux étudiants.
export default function CompanyAboutCard({ company }) {
  const location = useLocation()
  if (!company) return null
  const publicPath = company._id ? `/entreprises/${company._id}` : ""
  const profile = company.companyProfile || {}
  const name = profile.companyName || company.fullName || "Entreprise"
  const facts = [
    [Building2, profile.sector],
    [Users, profile.size],
    [MapPin, profile.city],
  ].filter(([, value]) => value)

  return (
    <Card>
      <p className="eyebrow">L'entreprise</p>
      <div className="mb-4 flex items-center gap-3">
        <CompanyLogo company={company} size="sm" />
        <h2 className="font-title mb-0 text-lg font-extrabold">{name}</h2>
      </div>

      {facts.length > 0 && (
        <ul className="mb-4 grid gap-2 text-sm">
          {facts.map(([Icon, value]) => (
            <li key={value} className="flex items-center gap-2">
              <Icon size={16} className="shrink-0 text-[var(--corail)]" />
              {value}
            </li>
          ))}
        </ul>
      )}

      {profile.description ? (
        <p className="mb-0 whitespace-pre-line text-sm leading-relaxed text-[var(--olive-muted)]">
          {profile.description}
        </p>
      ) : (
        <p className="mb-0 text-sm italic text-[var(--olive-muted)]">
          Cette entreprise n'a pas encore rédigé de présentation.
        </p>
      )}

      {profile.website && (
        <a
          href={profile.website}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[var(--figue)] hover:underline"
        >
          <Globe size={16} />
          {profile.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
          <ExternalLink size={14} />
        </a>
      )}

      {publicPath && location.pathname !== publicPath && (
        <Link
          to={publicPath}
          className="mt-4 flex items-center gap-2 text-sm font-bold text-[var(--corail)] hover:underline"
        >
          Voir la page de l'entreprise
          <ArrowRight size={16} />
        </Link>
      )}
    </Card>
  )
}
