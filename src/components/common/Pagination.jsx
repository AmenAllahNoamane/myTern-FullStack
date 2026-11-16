import Button from "./Button"

export default function Pagination({ page = 1, total = 1, onChange }) {
  return (
    <div className="mt-8 flex items-center justify-center gap-3">
      <Button
        variant="soft"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Précédent
      </Button>
      <span className="text-sm font-bold">
        {page} / {total}
      </span>
      <Button
        variant="soft"
        disabled={page >= total}
        onClick={() => onChange(page + 1)}
      >
        Suivant
      </Button>
    </div>
  )
}
