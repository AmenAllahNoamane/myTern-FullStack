import { Ban, Check, Clock3, PartyPopper, Send, X } from "lucide-react"

import { Link } from "react-router"

import { formatDate } from "../../utils/helpers"

// Couleurs fonctionnelles de la charte graphique.

const STATE_STYLES = {
  done: { circle: "bg-[var(--success)] text-white", Icon: Check },

  current: {
    circle: "bg-[#ffe7b3] text-[#855400] ring-4 ring-[#ffe7b3]/50",

    Icon: Clock3,
  },

  failed: { circle: "bg-[#a32121] text-white", Icon: X },

  cancelled: { circle: "bg-[#465467] text-white", Icon: Ban },

  upcoming: {
    circle:
      "border-2 border-[var(--border)] bg-[var(--papier)] text-[var(--olive-muted)]",

    Icon: null,
  },

  skipped: {
    circle:
      "border-2 border-dashed border-[var(--border)] bg-[var(--papier)] text-[var(--olive-muted)]",

    Icon: null,
  },
}

const lastDate = (history, status) =>
  [...history].reverse().find((step) => step.status === status)?.changedAt

// Construit les 3 étapes à partir du statut actuel et de l'historique.

function buildSteps(application) {
  const { status, appliedAt } = application

  const history = [...(application.statusHistory || [])].sort(
    (a, b) => new Date(a.changedAt) - new Date(b.changedAt),
  )

  const preselectedAt = lastDate(history, "preselected")

  const decidedAt = lastDate(history, status)

  // Présélection franchie avant la décision finale ?

  const reachedPreselection =
    ["preselected", "accepted"].includes(status) ||
    (preselectedAt && new Date(preselectedAt) <= new Date(decidedAt || 0))

  const steps = [
    {
      title: "Candidature envoyée",

      state: "done",

      detail: formatDate(appliedAt),
    },
  ]

  if (status === "pending") {
    steps.push({
      title: "Présélection",

      state: "current",

      detail: "En cours d'examen par l'entreprise",
    })
  } else if (reachedPreselection) {
    steps.push({
      title: "Présélection",

      state: "done",

      detail: preselectedAt && formatDate(preselectedAt),
    })
  } else {
    steps.push({
      title: "Présélection",

      state: "skipped",

      detail: "Étape non atteinte",
    })
  }

  const finalStep = {
    accepted: { state: "done", title: "Candidature acceptée" },

    rejected: { state: "failed", title: "Candidature refusée" },

    cancelled: { state: "cancelled", title: "Candidature annulée" },

    preselected: {
      state: "current",

      title: "Décision finale",

      detail: "L'entreprise prépare sa décision",
    },

    pending: { state: "upcoming", title: "Décision finale", detail: "À venir" },
  }[status] || { state: "upcoming", title: "Décision finale" }

  steps.push({
    ...finalStep,

    detail: finalStep.detail || (decidedAt && formatDate(decidedAt)),
  })

  return { steps }
}

const BANNERS = {
  accepted: {
    className: "bg-[var(--success-soft)] text-[var(--success)]",

    Icon: PartyPopper,

    title: "Félicitations !",

    text: "Votre candidature a été acceptée. L'entreprise va vous contacter pour la suite.",
  },

  rejected: {
    className: "bg-[#f8dcdc] text-[#a32121]",

    Icon: X,

    title: "Candidature non retenue",

    text: "Ne vous découragez pas : d'autres offres correspondent peut-être à votre profil.",

    link: { to: "/etudiant/offres", label: "Voir les offres" },
  },

  cancelled: {
    className: "bg-[#e3e6ea] text-[#465467]",

    Icon: Ban,

    title: "Candidature annulée",

    text: "Cette candidature n'est plus active.",
  },
}

export default function ApplicationTracker({ application }) {
  const { steps } = buildSteps(application)

  const banner = BANNERS[application.status]

  return (
    <div>
      {banner && (
        <div className={`mb-5 flex gap-3 rounded-2xl p-4 ${banner.className}`}>
          <banner.Icon size={20} className="mt-0.5 shrink-0" />
          <div className="text-sm">
            <strong className="block">{banner.title}</strong>
            <span className="text-[var(--encre)]/80">{banner.text}</span>
            {banner.link && (
              <Link
                to={banner.link.to}
                className="mt-2 block font-bold underline-offset-4 hover:underline"
              >
                {banner.link.label} →
              </Link>
            )}
          </div>
        </div>
      )}

      <ol className="grid">
        {steps.map((step, index) => {
          const style = STATE_STYLES[step.state]

          const isLast = index === steps.length - 1

          const nextReached =
            !isLast &&
            ["done", "failed", "current", "cancelled"].includes(
              steps[index + 1].state,
            )

          const StepIcon = index === 0 ? Send : style.Icon

          return (
            <li key={step.title} className="relative flex gap-3 pb-6 last:pb-0">
              {!isLast && (
                <span
                  className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${
                    step.state === "done" && nextReached
                      ? "bg-[var(--success)]"
                      : "bg-[var(--border)]"
                  }`}
                />
              )}
              <span
                className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full ${style.circle}`}
              >
                {StepIcon && <StepIcon size={15} strokeWidth={2.5} />}
              </span>
              <div className="min-w-0 pt-1">
                <p
                  className={`mb-0 text-sm font-bold ${
                    ["upcoming", "skipped"].includes(step.state)
                      ? "text-[var(--olive-muted)]"
                      : step.state === "failed"
                        ? "text-[#a32121]"
                        : ""
                  }`}
                >
                  {step.title}
                </p>
                {step.detail && (
                  <p className="mb-0 text-xs text-[var(--olive-muted)]">
                    {step.detail}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
