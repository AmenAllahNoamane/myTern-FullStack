import Badge from "../common/Badge"

export default function SkillsList({
  skills = [],
  editable = false,
  onRemove,
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {skills.map((skill) => (
        <Badge key={skill}>
          {skill}
          {editable && (
            <button
              className="ml-2 opacity-60 hover:opacity-100"
              onClick={() => onRemove(skill)}
              aria-label={`Retirer ${skill}`}
            >
              ×
            </button>
          )}
        </Badge>
      ))}
    </div>
  )
}
