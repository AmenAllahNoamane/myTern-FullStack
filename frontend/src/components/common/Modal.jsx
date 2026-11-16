import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"
import Button from "./Button"

export default function Modal({ open, onClose, title, children }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-[var(--encre)]/45 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={onClose}
        >
          <motion.div
            className="surface max-h-[90vh] w-full max-w-lg overflow-auto rounded-[var(--r-xl)] p-6"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14 }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-title text-xl font-extrabold">{title}</h2>
              <Button
                variant="ghost"
                className="h-10 min-h-10 w-10 p-0"
                onClick={onClose}
                aria-label="Fermer"
              >
                <X size={20} />
              </Button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
