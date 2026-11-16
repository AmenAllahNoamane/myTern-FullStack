import { motion } from "framer-motion"
import { MapPin, Sparkles } from "lucide-react"
import Badge from "../common/Badge"

const cards = [
  {
    title: "Front-end React",
    company: "Bambalouni Labs",
    city: "Tunis",
    className: "left-0 top-14 rotate-[-3deg]",
  },
  {
    title: "UI/UX Designer",
    company: "Kairouan Studio",
    city: "Sousse",
    className: "right-0 top-0 rotate-[3deg]",
  },
  {
    title: "Data Analyst",
    company: "Olive Data",
    city: "Sfax",
    className: "bottom-0 left-[16%] rotate-[1deg]",
  },
]

export default function HeroVisual() {
  return (
    <div className="relative h-[470px] w-full max-w-[560px]">
      <div className="blob left-[15%] top-[10%] h-64 w-64 bg-[var(--safran-soft)]" />
      <div className="blob bottom-6 right-5 h-72 w-72 bg-[var(--figue-soft)] [animation-delay:1s]" />
      {cards.map((card, index) => (
        <motion.div
          key={card.title}
          className={`surface absolute w-[78%] max-w-sm rounded-[var(--r-lg)] p-5 ${card.className}`}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 + index * 0.18 }}
          whileHover={{ y: -8, rotate: 0, zIndex: 10 }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <Badge variant={index === 1 ? "secondary" : "primary"}>
                {index === 2 ? "PFE" : "Stage d'été"}
              </Badge>
              <h3 className="font-title mb-1 mt-3 text-lg font-extrabold">
                {card.title}
              </h3>
              <p className="mb-2 text-sm font-semibold text-[var(--olive-muted)]">
                {card.company}
              </p>
              <span className="flex items-center gap-1 text-xs text-[var(--olive-muted)]">
                <MapPin size={13} />
                {card.city}
              </span>
            </div>
            <Badge variant="primary">Active</Badge>
          </div>
        </motion.div>
      ))}
      <motion.div
        className="absolute bottom-10 right-2 z-10 flex items-center gap-2 rounded-full bg-[var(--figue)] px-4 py-2 text-xs font-bold text-[var(--papier)] shadow-xl"
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        <Sparkles size={15} className="text-[var(--corail)]" />
        Nouvelles offres chaque semaine
      </motion.div>
    </div>
  )
}
