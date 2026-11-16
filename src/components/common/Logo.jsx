import { Link } from "react-router"

export default function Logo({ to = "/", className = "" }) {
  return (
    <Link to={to} className={`inline-flex items-center ${className}`}>
      <img
        src="/mytern-logo.png"
        alt="MyTern"
        className="h-auto w-full object-contain mix-blend-multiply"
      />
    </Link>
  )
}
