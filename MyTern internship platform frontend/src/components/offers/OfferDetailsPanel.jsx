import { Building2, CalendarClock, Mail, MapPin, Monitor } from "lucide-react"
import Card from "../common/Card"
import SkillsList from "../ai/SkillsList"

const durationLabels = { week: "semaine(s)", month: "mois" }
const coverLetterLabels = {
  none: "Non demandée",
  optional: "Facultative",
  required: "Obligatoire",
}

export default function OfferDetailsPanel({ offer }) {
  return (
    <div className="grid gap-6">
      <Card>
        <h2 className="font-title text-xl font-extrabold">
          À propos de la mission
        </h2>
        <p className="leading-relaxed text-[var(--olive-muted)]">
          {offer.description}
        </p>
        <h3 className="font-title mt-7 text-lg font-extrabold">Missions</h3>
        {offer.missions?.length ? (
          <ul className="grid gap-3 pl-5 text-sm">
            {offer.missions.map((mission) => (
              <li key={mission}>{mission}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--olive-muted)]">
            Aucune mission détaillée.
          </p>
        )}
        <h3 className="font-title mt-7 text-lg font-extrabold">Prérequis</h3>
        {offer.requirements?.length ? (
          <ul className="grid gap-3 pl-5 text-sm">
            {offer.requirements.map((requirement) => (
              <li key={requirement}>{requirement}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--olive-muted)]">
            Aucun prérequis supplémentaire.
          </p>
        )}
      </Card>
      <Card>
        <h2 className="font-title text-xl font-extrabold">Les essentiels</h2>
        <div className="my-5 grid gap-4 sm:grid-cols-2">
          {[
            [MapPin, "Lieu", offer.city],
            [
              CalendarClock,
              "Durée",
              `${offer.durationValue} ${durationLabels[offer.durationUnit] || offer.durationUnit}`,
            ],
            [
              Monitor,
              "Date limite",
              new Date(offer.deadline).toLocaleDateString("fr-TN"),
            ],
            [Building2, "Domaine", offer.domain],
            [
              Mail,
              "Lettre de motivation",
              coverLetterLabels[offer.coverLetter || "optional"],
            ],
          ].map(([Icon, label, value]) => (
            <div key={label} className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--figue-soft)] text-[var(--figue)]">
                <Icon size={18} />
              </div>
              <div>
                <span className="block text-xs text-[var(--olive-muted)]">
                  {label}
                </span>
                <strong className="text-sm">{value}</strong>
              </div>
            </div>
          ))}
        </div>
        <h3 className="font-title text-base font-extrabold">
          Compétences recherchées
        </h3>
        {offer.requiredSkills?.length ? (
          <SkillsList skills={offer.requiredSkills} />
        ) : (
          <p className="text-sm text-[var(--olive-muted)]">
            Aucune compétence précisée.
          </p>
        )}
      </Card>
    </div>
  )
}
