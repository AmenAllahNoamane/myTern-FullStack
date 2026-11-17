import { useCallback, useEffect, useState } from "react"
import { getStudentApplications } from "../services/applicationService"

// Candidatures de l'étudiant indexées par id d'offre.
export default function useAppliedOffers() {
  const [applied, setApplied] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getStudentApplications()
      .then((applications = []) => {
        if (!active) return
        const byOffer = {}
        applications.forEach((application) => {
          const offerId = application.internship?._id || application.internship
          if (offerId) byOffer[offerId] = application
        })
        setApplied(byOffer)
      })
      .catch(() => {})
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  // Après une candidature réussie, sans recharger la liste.
  // `application` : la candidature renvoyée par l'API (avec son _id).
  const markApplied = useCallback((offerId, application) => {
    setApplied((current) => ({
      ...current,
      [offerId]: application ||
        current[offerId] || { appliedAt: new Date().toISOString() },
    }))
  }, [])

  return { applied, loading, markApplied }
}
