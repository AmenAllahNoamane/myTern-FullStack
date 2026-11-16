import { ArrowLeft, Compass } from "lucide-react"
import { Link } from "react-router"
import Button from "../../components/common/Button"

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <div className="mx-auto mb-6 grid h-24 w-24 place-items-center rounded-full bg-[var(--safran-soft)] text-[var(--figue)]">
          <Compass size={44} />
        </div>
        <p className="eyebrow">Erreur 404</p>
        <h1 className="font-title text-5xl font-extrabold">
          Cette piste ne mène nulle part.
        </h1>
        <p className="mx-auto mb-7 max-w-md text-[var(--olive-muted)]">
          Pas d'inquiétude, les meilleures opportunités sont toujours bien au
          chaud sur MyTern.
        </p>
        <Link to="/">
          <Button icon={ArrowLeft}>Retour à l'accueil</Button>
        </Link>
      </div>
    </main>
  )
}
