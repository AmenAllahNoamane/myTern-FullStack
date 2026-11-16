export default function Select({
  label,
  options,
  placeholder = "Tous",
  ...props
}) {
  return (
    <label className="grid gap-2 text-sm font-semibold">
      {label}
      <select
        className="h-12 rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--papier)] px-4 outline-none focus:border-[var(--figue)] focus:ring-4 focus:ring-[var(--figue-soft)]"
        {...props}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}
