import { useEffect, useState } from "react"
import { CheckCircle2, CircleDashed } from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from "recharts"
import { getSkillInsights } from "../../services/offerService"
import useFetch from "../../hooks/useFetch"
import PageHeader from "../../components/common/PageHeader"
import Card from "../../components/common/Card"
import Select from "../../components/common/Select"
import Skeleton from "../../components/common/Skeleton"
import EmptyState from "../../components/common/EmptyState"
import ResourceList from "../../components/resources/ResourceList"
import { CHART_SERIES, formatMonth } from "../../utils/insights"

// US34 : compétences les plus demandées dans les offres actives.
// Palette validée (scripts/validate_palette.js du skill dataviz) :
// séparation daltonisme OK, contraste ≥ 3:1 sur fond blanc.
const BAR_COLOR = CHART_SERIES[0]
const OWNED_COLOR = CHART_SERIES[2]

function ChartTooltip({ active, payload, label, format }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--papier)] p-3 text-xs shadow-lg">
      <strong className="mb-1 block">{format ? format(label) : label}</strong>
      {payload.map((item) => (
        <div key={item.dataKey} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
          <span>{item.name}</span>
          <strong className="ml-auto pl-3">{item.value}</strong>
        </div>
      ))}
    </div>
  )
}

function TopTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const skill = payload[0].payload
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--papier)] p-3 text-xs shadow-lg">
      <strong className="block">{skill.skill}</strong>
      <span>
        {skill.count} offre{skill.count > 1 ? "s" : ""} · {skill.share} % des offres
      </span>
      <span className="block text-[var(--olive-muted)]">
        {skill.owned ? "✓ Dans votre profil" : "Pas encore dans votre profil"}
      </span>
    </div>
  )
}

// Case de la carte des compétences : nom lisible si la case est assez grande.
function MapCell({ x, y, width, height, depth, name = "", owned }) {
  if (depth !== 2) return null
  const color = owned ? OWNED_COLOR : BAR_COLOR
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={4}
        fill={color}
        stroke="var(--papier)"
        strokeWidth={2}
      />
      {width > 56 && height > 24 && (
        <text x={x + 8} y={y + 18} fill="#fff" fontSize={12} fontWeight={700}>
          {owned ? "✓ " : ""}
          {name.length > width / 8 ? `${name.slice(0, Math.floor(width / 8) - 1)}…` : name}
        </text>
      )}
    </g>
  )
}

export default function SkillTrends() {
  const [domain, setDomain] = useState("")
  const [city, setCity] = useState("")
  const { data, loading, error } = useFetch(
    () => getSkillInsights({ domain, city }),
    [domain, city],
  )
  // Les listes de filtres restent affichées pendant le rechargement.
  const [options, setOptions] = useState({ domains: [], cities: [] })
  useEffect(() => {
    if (data?.filters) {
      setOptions({ domains: data.filters.domains, cities: data.filters.cities })
    }
  }, [data])

  const top = data?.topSkills || []
  const series = data?.trends?.series || []
  const owned = top.filter((skill) => skill.owned).length

  return (
    <div className="page-shell page-content">
      <PageHeader
        eyebrow="Orienter votre apprentissage"
        title="Compétences demandées"
        description="Le classement est calculé sur les offres de stage actuellement ouvertes. Filtrez par domaine ou par ville."
        action={
          <div className="flex flex-wrap gap-3">
            <Select
              label="Domaine"
              placeholder="Tous les domaines"
              options={options.domains}
              value={domain}
              onChange={(event) => setDomain(event.target.value)}
            />
            <Select
              label="Ville"
              placeholder="Toutes les villes"
              options={options.cities}
              value={city}
              onChange={(event) => setCity(event.target.value)}
            />
          </div>
        }
      />

      {error && (
        <p className="rounded-2xl bg-[var(--corail-soft)] p-4 text-[var(--danger)]">{error}</p>
      )}

      {loading ? (
        <Skeleton className="h-[60vh]" />
      ) : !data || data.totalOffers === 0 ? (
        <EmptyState
          title="Aucune offre active pour ces filtres"
          text="Élargissez la recherche (autre domaine ou autre ville) pour voir les compétences demandées."
        />
      ) : (
        <div className="grid gap-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              [data.totalOffers, "offres actives analysées"],
              [top[0]?.skill || "—", `compétence n° 1 (${top[0]?.share ?? 0} % des offres)`],
              [`${owned} / ${top.length}`, "compétences du top déjà dans votre profil"],
            ].map(([value, label]) => (
              <Card key={label}>
                <strong className="font-title block text-3xl font-extrabold text-[var(--figue)]">
                  {value}
                </strong>
                <span className="text-sm text-[var(--olive-muted)]">{label}</span>
              </Card>
            ))}
          </div>

          <div className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
            <Card>
              <h2 className="font-title text-xl font-extrabold">Top {top.length} des compétences</h2>
              <p className="text-xs text-[var(--olive-muted)]">
                Nombre d'offres actives qui demandent chaque compétence. En vert : déjà dans votre profil.
              </p>
              <div style={{ height: Math.max(260, top.length * 34) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={top} layout="vertical" margin={{ left: 8, right: 24 }} barCategoryGap={6}>
                    <CartesianGrid horizontal={false} stroke="var(--border)" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} stroke="var(--olive-muted)" />
                    <YAxis
                      type="category"
                      dataKey="skill"
                      width={130}
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value) => {
                        const skill = top.find((item) => item.skill === value)
                        return skill?.owned ? `✓ ${value}` : value
                      }}
                      stroke="var(--olive-muted)"
                    />
                    <Tooltip content={<TopTooltip />} cursor={{ fill: "var(--figue-soft)" }} />
                    <Bar
                      dataKey="count"
                      name="Offres"
                      radius={[0, 4, 4, 0]}
                      shape={(props) => (
                        <rect
                          x={props.x}
                          y={props.y}
                          width={props.width}
                          height={props.height}
                          rx={4}
                          fill={props.payload.owned ? OWNED_COLOR : BAR_COLOR}
                        />
                      )}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Vue tableau : lecture sans couleur et accessible. */}
            <Card>
              <h2 className="font-title text-lg font-extrabold">Classement</h2>
              <ol className="grid gap-2">
                {top.map((skill) => (
                  <li key={skill.key} className="flex items-center gap-2 text-sm">
                    <span className="w-6 text-right font-bold text-[var(--olive-muted)]">{skill.rank}.</span>
                    {skill.owned ? (
                      <CheckCircle2 size={15} className="text-[var(--success)]" aria-label="acquise" />
                    ) : (
                      <CircleDashed size={15} className="text-[var(--corail)]" aria-label="à acquérir" />
                    )}
                    <span className="flex-1 font-semibold">{skill.skill}</span>
                    <span className="text-xs text-[var(--olive-muted)]">{skill.share} %</span>
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <h2 className="font-title text-xl font-extrabold">Carte des compétences</h2>
              <p className="text-xs text-[var(--olive-muted)]">
                Chaque case est une compétence, regroupée par famille ; sa taille suit le nombre
                d'offres. ✓ : déjà dans votre profil.
              </p>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <Treemap
                    data={data.map}
                    dataKey="size"
                    nameKey="name"
                    isAnimationActive={false}
                    content={<MapCell />}
                  >
                    <Tooltip
                      content={({ active, payload }) =>
                        active && payload?.length ? (
                          <div className="rounded-xl border border-[var(--border)] bg-[var(--papier)] p-3 text-xs shadow-lg">
                            <strong>{payload[0].payload.name}</strong> · {payload[0].value} offre(s)
                          </div>
                        ) : null
                      }
                    />
                  </Treemap>
                </ResponsiveContainer>
              </div>
              <ul className="mt-3 flex flex-wrap gap-2 text-xs text-[var(--olive-muted)]">
                {data.map.map((category) => (
                  <li key={category.name} className="rounded-full bg-[var(--creme)] px-3 py-1">
                    {category.name} · {category.count}
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <h2 className="font-title text-xl font-extrabold">Tendances</h2>
              <p className="text-xs text-[var(--olive-muted)]">
                Offres publiées par mois (6 derniers mois, offres ouvertes ou clôturées) qui
                demandent les 5 premières compétences.
              </p>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.trends.data} margin={{ top: 8, right: 16, left: -16 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="month"
                      tickFormatter={formatMonth}
                      tick={{ fontSize: 12 }}
                      stroke="var(--olive-muted)"
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="var(--olive-muted)" />
                    <Tooltip content={<ChartTooltip format={formatMonth} />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {series.map((item, index) => (
                      <Line
                        key={item.key}
                        type="monotone"
                        dataKey={item.key}
                        name={item.skill}
                        stroke={CHART_SERIES[index]}
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* US35 : ressources pour les compétences du top absentes du profil */}
          <Card>
            <h2 className="font-title text-xl font-extrabold">
              Se former aux compétences qui vous manquent
            </h2>
            <p className="text-sm text-[var(--olive-muted)]">
              Ressources gratuites pour les compétences du top qui ne sont pas encore dans
              votre profil.
            </p>
            {data.missingTop?.length ? (
              <ResourceList skills={data.missingTop} />
            ) : (
              <p className="mb-0 text-sm text-[var(--success)]">
                Bravo : toutes les compétences du top sont déjà dans votre profil.
              </p>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
