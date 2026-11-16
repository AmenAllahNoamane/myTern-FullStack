export default function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        <p className="eyebrow mb-2">{eyebrow}</p>
        <h1 className="font-title mb-2 text-3xl font-extrabold md:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mb-0 max-w-2xl text-[var(--olive-muted)]">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  )
}
