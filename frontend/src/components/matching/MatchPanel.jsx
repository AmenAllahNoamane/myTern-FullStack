import { CheckCircle2, CircleDashed } from "lucide-react"
import { Link } from "react-router"
import Card from "../common/Card"
import { matchStyle } from "../../utils/matching"

function ScoreRing({ score, color }) {
  const radius = 34
  const circumference = 2 * Math.PI * radius
  return (
    <svg viewBox="0 0 80 80" className="h-24 w-24 shrink-0" role="img" aria-label={`${score} %`}>
      <circle cx="40" cy="40" r={radius} fill="none" stroke="var(--border)" strokeWidth="8" />
      <circle
        cx="40"
        cy="40"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - score / 100)}
        transform="rotate(-90 40 40)"
      />
      <text x="40" y="46" textAnchor="middle" className="font-title" fontSize="18" fontWeight="800" fill="currentColor">
        {score}%
      </text>
    </svg>
  )
}

/**
 * US29 / US31 : score de compatibilité et compétences acquises / manquantes
 * sur le détail d'une offre. `children` reçoit les ressources (US35).
 */
export default function MatchPanel({ match, children }) {
  if (!match) return null
  const style = matchStyle(match.score)
  const { details = {} } = match

  return (
    <Card>
      <p className="eyebrow">Votre compatibilité</p>
      <div className="mb-4 flex items-center gap-4">
        <ScoreRing score={match.score} color={style.color} />
        <div className="text-sm">
          <strong className="mb-1 block" style={{ color: style.color }}>
            {style.label}
          </strong>
          <ul className="grid gap-0.5 text-xs text-[var(--olive-muted)]">
            <li>Compétences : {details.skills ?? 0} / 65</li>
            <li>Domaine : {details.domain ?? 0} / 20</li>
            <li>Ville : {details.city ?? 0} / 15</li>
          </ul>
        </div>
      </div>

      {match.acquired?.length > 0 && (
        <>
          <h3 className="mb-2 text-sm font-extrabold">Compétences acquises</h3>
          <ul className="mb-4 flex flex-wrap gap-2">
            {match.acquired.map((skill) => (
              <li
                key={skill}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--success-soft)] px-3 py-1 text-xs font-bold text-[var(--success)]"
              >
                <CheckCircle2 size={13} />
                {skill}
              </li>
            ))}
          </ul>
        </>
      )}

      {match.missing?.length > 0 ? (
        <>
          <h3 className="mb-2 text-sm font-extrabold">Compétences manquantes</h3>
          <ul className="mb-3 flex flex-wrap gap-2">
            {match.missing.map((skill) => (
              <li
                key={skill}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--corail-soft)] px-3 py-1 text-xs font-bold text-[var(--corail-hover)]"
              >
                <CircleDashed size={13} />
                {skill}
              </li>
            ))}
          </ul>
        </>
      ) : (
        details.requiredCount > 0 && (
          <p className="text-sm text-[var(--success)]">
            Vous avez toutes les compétences demandées.
          </p>
        )
      )}

      {details.requiredCount === 0 && (
        <p className="text-xs text-[var(--olive-muted)]">
          L'offre ne précise pas de compétences : la part compétences est fixée à
          50 %.
        </p>
      )}

      {children}

      <p className="mb-0 mt-3 text-xs text-[var(--olive-muted)]">
        Score calculé avec vos compétences, votre domaine et votre ville.{" "}
        <Link to="/etudiant/profil" className="font-bold text-[var(--figue)] hover:underline">
          Mettre à jour mon profil
        </Link>
      </p>
    </Card>
  )
}
