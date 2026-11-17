import { useState } from "react"
import { motion } from "framer-motion"
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Building2,
  Check,
  ChevronDown,
  FileSearch,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Target,
  WandSparkles,
} from "lucide-react"
import { Link } from "react-router"
import LandingNav from "../../components/landing/LandingNav"
import HeroVisual from "../../components/landing/HeroVisual"
import Button from "../../components/common/Button"
import Card from "../../components/common/Card"
import Avatar from "../../components/common/Avatar"
import Logo from "../../components/common/Logo"

const logos = [
  "TELNET",
  "VERMEG",
  "BIAT",
  "EXPENSYA",
  "DECADE",
  "SOFRECOM",
  "ORANGE",
  "OOREDOO",
]
const stats = [
  ["2 400+", "étudiants accompagnés"],
  ["380", "entreprises engagées"],
  ["87 %", "avancent avec confiance"],
  ["4,9/5", "de satisfaction"],
]
const features = [
  {
    title: "Des offres faciles à comparer",
    text: "Retrouve les informations essentielles, les compétences et la date limite au même endroit.",
    icon: Target,
    className: "md:col-span-2 bg-[var(--figue)] text-[var(--papier)]",
    accent: "text-[var(--corail)]",
  },
  {
    title: "Ton CV toujours prêt",
    text: "Dépose ton CV une fois et utilise-le pour tes prochaines candidatures.",
    icon: BrainCircuit,
    className: "bg-[var(--safran-soft)]",
    accent: "text-[var(--corail)]",
  },
  {
    title: "Des candidatures sereines",
    text: "Suis chaque étape sans jamais perdre le fil.",
    icon: ShieldCheck,
    className: "bg-[var(--corail-soft)]",
    accent: "text-[var(--figue)]",
  },
  {
    title: "Le marché en clair",
    text: "Filtre les offres par domaine, ville, durée et compétences requises.",
    icon: BarChart3,
    className: "md:col-span-2 bg-[var(--papier)]",
    accent: "text-[var(--corail)]",
  },
]
const testimonials = [
  [
    "Inès M.",
    "Étudiante à l'ENIT",
    "J'ai arrêté d'envoyer mon CV au hasard. Les filtres m'ont aidée à viser juste, et j'ai décroché mon PFE en deux semaines.",
  ],
  [
    "Ahmed K.",
    "Étudiant à l'INSAT",
    "L'interface est vraiment agréable et les informations des offres sont faciles à comparer.",
  ],
  [
    "Sarra B.",
    "Talent Lead, Olive Data",
    "On repère les profils pertinents en un clin d'œil, sans perdre la dimension humaine de la candidature.",
  ],
]
const faqs = [
  [
    "Comment trouver une offre pertinente ?",
    "Utilise les filtres de ville, domaine, durée et compétences pour affiner la liste des offres disponibles.",
  ],
  [
    "Mon CV reste-t-il confidentiel ?",
    "Oui. Il est uniquement visible par les entreprises auxquelles tu choisis de postuler. Tu peux le remplacer ou le supprimer à tout moment.",
  ],
  [
    "MyTern est-il gratuit pour les étudiants ?",
    "Oui, la consultation des offres et le suivi des candidatures sont gratuits pour les étudiants.",
  ],
  [
    "Une entreprise peut-elle publier plusieurs offres ?",
    "Absolument. L'espace entreprise permet de créer, modifier, clôturer et suivre toutes les offres depuis un même endroit.",
  ],
]

function Reveal({ children, className = "" }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55 }}
    >
      {children}
    </motion.div>
  )
}

export default function Landing() {
  const [openFaq, setOpenFaq] = useState(0)
  return (
    <div className="overflow-hidden">
      <LandingNav />
      <section className="grid-dots relative isolate min-h-screen pt-24">
        {/* Décor en arrière-plan : derrière le texte du hero. */}
        <div className="blob -left-20 top-32 -z-10 h-72 w-72 bg-[var(--corail-soft)]" />
        <div className="page-shell grid min-h-[calc(100vh-7rem)] items-center gap-8 py-12 lg:grid-cols-[1.05fr_.95fr]">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65 }}
          >
            <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-[var(--safran-soft)] px-4 py-2 text-xs font-extrabold text-[var(--figue)]">
              <Sparkles size={15} />
              Le bon stage n'est plus une question de chance
            </span>
            <h1 className="font-title max-w-3xl text-5xl font-extrabold leading-[1.03] tracking-[-.045em] md:text-7xl">
              Ton potentiel mérite la{" "}
              <span className="gradient-text">bonne opportunité.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--olive-muted)]">
              MyTern fait se rencontrer les ambitions étudiantes et les
              entreprises tunisiennes grâce à un parcours clair et profondément
              humain.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/inscription?role=student">
                <Button variant="secondary" className="w-full px-7 sm:w-auto">
                  Je suis étudiant(e) <ArrowRight size={17} />
                </Button>
              </Link>
              <Link to="/inscription?role=company">
                <Button variant="soft" className="w-full px-7 sm:w-auto">
                  Je suis une entreprise <Building2 size={17} />
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-5 text-xs font-bold text-[var(--olive-muted)]">
              <span className="flex gap-2">
                <Check size={16} className="text-[var(--success)]" />
                Gratuit pour les étudiants
              </span>
              <span className="flex gap-2">
                <Check size={16} className="text-[var(--success)]" />
                Données protégées
              </span>
            </div>
          </motion.div>
          <HeroVisual />
        </div>
      </section>

      <section className="border-y border-[var(--border)] bg-[var(--papier)] py-6">
        <p className="mb-5 text-center text-xs font-bold uppercase tracking-[.16em] text-[var(--olive-muted)]">
          Ils font grandir les talents avec nous
        </p>
        <div className="overflow-hidden">
          <div className="marquee gap-14 pr-14">
            {[...logos, ...logos].map((logo, index) => (
              <span
                key={`${logo}-${index}`}
                className="font-title text-xl font-extrabold tracking-tight text-[var(--figue)]/55"
              >
                {logo}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="page-shell py-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map(([value, label]) => (
            <Reveal key={label}>
              <div className="text-center">
                <strong className="font-title block text-4xl font-extrabold text-[var(--figue)]">
                  {value}
                </strong>
                <span className="text-sm text-[var(--olive-muted)]">
                  {label}
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section
        id="comment"
        className="bg-[var(--figue)] py-24 text-[var(--papier)]"
      >
        <div className="page-shell">
          <Reveal>
            <p className="eyebrow text-[var(--corail)]">Simple comme bonjour</p>
            <h2 className="font-title max-w-xl text-4xl font-extrabold md:text-5xl">
              Trois étapes. Une opportunité qui te ressemble.
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              [
                FileSearch,
                "01",
                "Dépose ton CV",
                "Ton PDF est enregistré de manière sécurisée pour tes candidatures.",
              ],
              [
                WandSparkles,
                "02",
                "Découvre les offres",
                "Filtre les opportunités par ville, domaine, durée et compétences.",
              ],
              [
                HeartHandshake,
                "03",
                "Postule, simplement",
                "Choisis ton CV et suis ta candidature à chaque étape.",
              ],
            ].map(([Icon, number, title, text]) => (
              <Reveal key={number}>
                <div className="relative rounded-[var(--r-lg)] border border-[var(--papier)]/15 bg-[var(--papier)]/5 p-7">
                  <span className="absolute right-5 top-4 font-title text-5xl font-extrabold text-[var(--papier)]/10">
                    {number}
                  </span>
                  <div className="mb-6 grid h-13 w-13 place-items-center rounded-2xl bg-[var(--corail)] text-[var(--papier)]">
                    <Icon />
                  </div>
                  <h3 className="font-title text-xl font-extrabold">{title}</h3>
                  <p className="mb-0 leading-relaxed text-[var(--papier)]/65">
                    {text}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="fonctionnalites" className="page-shell py-24">
        <Reveal>
          <p className="eyebrow">Pensé pour avancer</p>
          <h2 className="font-title max-w-2xl text-4xl font-extrabold md:text-5xl">
            Moins de bruit. Plus de bonnes rencontres.
          </h2>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {features.map(({ title, text, icon: Icon, className, accent }) => (
            <Reveal key={title} className={className}>
              <div
                className={`h-full rounded-[var(--r-xl)] p-7 shadow-[var(--shadow-soft)] ${className}`}
              >
                <Icon size={30} className={`mb-12 ${accent}`} />
                <h3 className="font-title text-xl font-extrabold">{title}</h3>
                <p className="mb-0 max-w-md leading-relaxed opacity-70">
                  {text}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="entreprises" className="py-20">
        <div className="page-shell overflow-hidden rounded-[var(--r-xl)] bg-[var(--corail)] p-8 text-white md:p-14">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <Reveal>
              <p className="text-xs font-extrabold uppercase tracking-[.15em] text-white/70">
                Côté entreprises
              </p>
              <h2 className="font-title text-4xl font-extrabold md:text-5xl">
                Trouvez le potentiel, pas seulement les mots-clés.
              </h2>
              <p className="max-w-lg text-lg leading-relaxed text-white/80">
                Publiez vos offres, consultez les candidatures et gérez vos
                candidatures dans un espace aussi simple que chaleureux.
              </p>
              <Link to="/inscription?role=company">
                <Button className="bg-[var(--papier)] text-[var(--figue)] hover:bg-[var(--safran-soft)]">
                  Publier une offre <ArrowRight size={17} />
                </Button>
              </Link>
            </Reveal>
            <Reveal>
              <div className="rounded-[var(--r-lg)] bg-[var(--papier)] p-5 text-[var(--encre)] shadow-2xl">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <strong className="font-title text-lg">
                      Candidatures récentes
                    </strong>
                    <p className="mb-0 text-xs text-[var(--olive-muted)]">
                      Front-end React · 18 profils
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--figue-soft)] px-3 py-1 text-xs font-bold text-[var(--figue)]">
                    Active
                  </span>
                </div>
                {[
                  ["Yasmine B.", "En attente"],
                  ["Aziz G.", "Présélectionné"],
                  ["Meriem K.", "En attente"],
                ].map(([name, status]) => (
                  <div
                    key={name}
                    className="flex items-center gap-3 border-t border-[var(--border)] py-3"
                  >
                    <Avatar name={name} />
                    <span className="flex-1 font-bold">{name}</span>
                    <span className="rounded-full bg-[var(--figue-soft)] px-3 py-1 text-xs font-bold text-[var(--figue)]">
                      {status}
                    </span>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="page-shell py-24">
        <Reveal>
          <p className="eyebrow">Ils en parlent mieux que nous</p>
          <h2 className="font-title text-4xl font-extrabold md:text-5xl">
            Des parcours qui prennent leur élan.
          </h2>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {testimonials.map(([name, role, quote]) => (
            <Reveal key={name}>
              <Card hover className="h-full">
                <div className="mb-5 text-4xl leading-none text-[var(--corail)]">
                  “
                </div>
                <p className="leading-relaxed">{quote}</p>
                <div className="mt-6 flex items-center gap-3">
                  <Avatar name={name} />
                  <div>
                    <strong className="block">{name}</strong>
                    <span className="text-xs text-[var(--olive-muted)]">
                      {role}
                    </span>
                  </div>
                </div>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="faq" className="bg-[var(--papier)] py-24">
        <div className="page-shell grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
          <Reveal>
            <p className="eyebrow">On vous répond</p>
            <h2 className="font-title text-4xl font-extrabold md:text-5xl">
              Les questions que vous vous posez.
            </h2>
            <p className="text-[var(--olive-muted)]">
              Encore un doute ? Écrivez-nous, on répond avec plaisir et sans
              jargon.
            </p>
          </Reveal>
          <div className="grid gap-3">
            {faqs.map(([question, answer], index) => (
              <div
                key={question}
                className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--creme)]"
              >
                <button
                  className="flex w-full items-center justify-between gap-4 p-5 text-left font-bold"
                  onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                >
                  {question}
                  <ChevronDown
                    className={`shrink-0 transition ${
                      openFaq === index ? "rotate-180" : ""
                    }`}
                    size={19}
                  />
                </button>
                {openFaq === index && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="px-5 pb-5 text-sm leading-relaxed text-[var(--olive-muted)]"
                  >
                    {answer}
                  </motion.p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-shell py-20">
        <div className="grid-dots relative overflow-hidden rounded-[var(--r-xl)] bg-[var(--corail-soft)] p-9 text-center md:p-16">
          <div className="blob -left-10 -top-20 h-52 w-52 bg-[var(--corail-soft)]/60" />
          <Reveal>
            <h2 className="font-title mx-auto max-w-3xl text-4xl font-extrabold text-[var(--figue)] md:text-6xl">
              La bonne opportunité pourrait être à un clic.
            </h2>
            <p className="mx-auto max-w-xl text-[var(--figue)]/75">
              Crée ton profil en quelques minutes et laisse ton potentiel
              rencontrer les bonnes personnes.
            </p>
            <Link to="/inscription">
              <Button variant="primary" className="mt-4 px-8">
                Créer mon compte gratuitement <ArrowRight size={17} />
              </Button>
            </Link>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-[var(--border)] py-10">
        <div className="page-shell flex flex-col items-center justify-between gap-5 md:flex-row">
          <Logo className="w-32" />
          <p className="mb-0 text-sm text-[var(--olive-muted)]">
            Conçu avec soin en Tunisie · © 2026 MyTern
          </p>
          <div className="flex gap-5 text-sm font-bold">
            <a href="#faq">Aide</a>
            <a href="#">Confidentialité</a>
            <a href="#">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
