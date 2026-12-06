import { ArrowLeft, BriefcaseBusiness } from "lucide-react"
import { Link, useParams } from "react-router"
import { getPublicCompany } from "../../services/companyService"
import useFetch from "../../hooks/useFetch"
import useAuth from "../../hooks/useAuth"
import Logo from "../../components/common/Logo"
import Button from "../../components/common/Button"
import Card from "../../components/common/Card"
import Skeleton from "../../components/common/Skeleton"
import EmptyState from "../../components/common/EmptyState"
import OfferCard from "../../components/offers/OfferCard"
import CompanyLogo from "../../components/company/CompanyLogo"
import CompanyAboutCard from "../../components/company/CompanyAboutCard"
import { FavoritesProvider } from "../../context/FavoritesContext"

function PublicHeader() {
  const { user } = useAuth()
  const home = user?.role === "company" ? "/entreprise" : "/etudiant"

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--papier)]/95 backdrop-blur-xl">
      <div className="page-shell flex h-18 items-center justify-between gap-4">
        <Logo className="w-32 lg:w-36" />
        {user ? (
          <Link to={home}>
            <Button variant="soft">Mon espace</Button>
          </Link>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/connexion" className="hidden sm:block">
              <Button variant="ghost">Se connecter</Button>
            </Link>
            <Link to="/inscription">
              <Button variant="secondary">Créer mon compte</Button>
            </Link>
          </div>
        )}
      </div>
    </header>
  )
}

// Page publique d'une entreprise, consultable sans connexion.
// Un étudiant connecté y retrouve l'état de ses favoris.
export default function CompanyPage() {
  const { user } = useAuth()
  if (user?.role !== "student") return <CompanyPageContent />
  return (
    <FavoritesProvider>
      <CompanyPageContent />
    </FavoritesProvider>
  )
}

function CompanyPageContent() {
  const { id } = useParams()
  const { user } = useAuth()
  const { data, loading, error, retry } = useFetch(
    () => getPublicCompany(id),
    [id],
  )

  const company = data?.company
  const internships = data?.internships || []
  const name =
    company?.companyProfile?.companyName || company?.fullName || "Entreprise"
  const isOwner = user?.role === "company" && user?.id === id

  return (
    <div className="min-h-screen bg-[var(--creme)]">
      <PublicHeader />
      <main className="page-shell page-content">
        {isOwner && (
          <Link
            to="/entreprise/profil"
            className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[var(--olive-muted)]"
          >
            <ArrowLeft size={17} />
            Retour à mon profil
          </Link>
        )}

        {loading ? (
          <div className="grid gap-6">
            <Skeleton className="h-40" />
            <Skeleton className="h-80" />
          </div>
        ) : error ? (
          <Card className="py-12 text-center">
            <h1 className="font-title text-2xl font-extrabold">
              Entreprise indisponible
            </h1>
            <p className="text-sm text-[var(--danger)]">{error}</p>
            <div className="mt-5 flex justify-center gap-3">
              <Button variant="soft" onClick={retry}>
                Réessayer
              </Button>
              <Link to="/">
                <Button variant="ghost">Accueil</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <>
            <Card className="mb-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <CompanyLogo company={company} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="eyebrow mb-1">Page entreprise</p>
                  <h1 className="font-title mb-1 text-3xl font-extrabold md:text-4xl">
                    {name}
                  </h1>
                  <p className="mb-0 flex items-center gap-2 text-sm font-bold text-[var(--olive-muted)]">
                    <BriefcaseBusiness size={16} />
                    {internships.length} offre
                    {internships.length > 1 ? "s" : ""} ouverte
                    {internships.length > 1 ? "s" : ""}
                  </p>
                </div>
              </div>
            </Card>

            <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
              <aside className="lg:sticky lg:top-24">
                <CompanyAboutCard company={company} />
              </aside>

              <section>
                <h2 className="font-title mb-4 text-2xl font-extrabold">
                  Offres en cours
                </h2>
                {!user && internships.length > 0 && (
                  <p className="mb-5 text-sm text-[var(--olive-muted)]">
                    Connectez-vous avec un compte étudiant pour consulter le
                    détail des offres et postuler.
                  </p>
                )}
                {internships.length ? (
                  <div className="grid gap-5 md:grid-cols-2">
                    {internships.map((offer) => (
                      <OfferCard
                        key={offer._id}
                        offer={{ ...offer, company }}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="Aucune offre ouverte"
                    text={`${name} n'a pas d'offre de stage en cours. Revenez bientôt.`}
                  />
                )}
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
