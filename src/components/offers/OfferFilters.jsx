import { RotateCcw } from "lucide-react"
import Button from "../common/Button"
import Input from "../common/Input"
import Select from "../common/Select"

export default function OfferFilters({ filters, onChange, onReset }) {
  const set = (key) => (event) =>
    onChange({ ...filters, [key]: event.target.value })
  return (
    <div className="surface mb-7 rounded-[var(--r-lg)] p-4">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
        <Input
          label="Type d'offre"
          placeholder="Ex. PFE"
          value={filters.type}
          onChange={set("type")}
        />
        <Input
          label="Ville"
          placeholder="Ex. Tunis"
          value={filters.city}
          onChange={set("city")}
        />
        <Input
          label="Domaine"
          placeholder="Ex. Informatique"
          value={filters.domain}
          onChange={set("domain")}
        />
        <Select
          label="Unité"
          options={["week", "month"]}
          value={filters.durationUnit}
          onChange={set("durationUnit")}
        />
        <Input
          label="Durée min."
          type="number"
          min="1"
          value={filters.minDuration}
          onChange={set("minDuration")}
        />
        <Input
          label="Durée max."
          type="number"
          min="1"
          value={filters.maxDuration}
          onChange={set("maxDuration")}
        />
        <Input
          label="Compétences"
          placeholder="React, Node.js"
          value={filters.skills}
          onChange={set("skills")}
          className="lg:col-span-2"
        />
        <Button variant="ghost" icon={RotateCcw} onClick={onReset}>
          Réinitialiser
        </Button>
      </div>
    </div>
  )
}
