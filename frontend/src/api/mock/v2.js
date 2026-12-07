// Routes V2 du mode démo (analyse du CV, score, notifications, favoris,
// compétences demandées, ressources, résumé IA). Règles simplifiées mais
// mêmes formats de réponse que le backend. Sert aussi aux tests Playwright.
import { authorize } from "./auth.js"
import { createObjectId, getDb, isObjectId, saveDb } from "./db.js"

const json = (status, body) => ({ status, body })
const message = (status, value) => json(status, { message: value })
const clone = (value) => JSON.parse(JSON.stringify(value))
const nowIso = () => new Date().toISOString()
const normalize = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")

const isAvailable = (internship) =>
  internship.status === "active" &&
  new Date(internship.deadline).getTime() >= Date.now()

// Pannes simulées : localStorage « mytern_mock_flags » =
// { "cvServiceDown": true, "aiDown": true }.
export function mockFlags() {
  try {
    return JSON.parse(localStorage.getItem("mytern_mock_flags")) || {}
  } catch {
    return {}
  }
}

function tables(db = getDb()) {
  db.notifications = db.notifications || []
  db.favorites = db.favorites || []
  return db
}

// ---------------------------------------------------------------------------
// Analyse du CV (US28) : recherche de compétences connues dans le texte.
// ---------------------------------------------------------------------------

const KNOWN_SKILLS = [
  "React", "JavaScript", "TypeScript", "Node.js", "Express", "MongoDB", "SQL",
  "Python", "Java", "Git", "Docker", "Linux", "Figma", "HTML", "CSS",
  "Flutter", "Dart", "Power BI", "Machine Learning", "Selenium", "Réseaux",
  "UI Design", "Tests",
]
const DOMAINS = {
  Web: ["React", "JavaScript", "Node.js", "HTML", "CSS", "Express"],
  Data: ["Python", "SQL", "Power BI"],
  Mobile: ["Flutter", "Dart"],
  Design: ["Figma", "UI Design"],
}
const CITIES = ["Tunis", "Sfax", "Sousse", "Bizerte", "Ariana", "Nabeul", "Monastir"]

const hasWord = (text, word) =>
  new RegExp(`(^|[^a-z0-9])${normalize(word).replace(/[.+]/g, "\\$&")}([^a-z0-9]|$)`).test(text)

export function extractFromText(rawText) {
  const text = normalize(rawText)
  const skills = KNOWN_SKILLS.filter((skill) => hasWord(text, skill))
  const domain =
    Object.entries(DOMAINS)
      .map(([name, words]) => [name, words.filter((w) => skills.includes(w)).length])
      .sort((a, b) => b[1] - a[1])
      .find(([, count]) => count > 0)?.[0] || ""
  const city = CITIES.find((name) => hasWord(text, name)) || ""
  return { skills, domain, city }
}

export const analysisFields = (profile = {}) => ({
  extractedSkills: profile.extractedSkills || [],
  unknownSkills: profile.unknownSkills || [],
  cvDomain: profile.cvDomain || "",
  cvCity: profile.cvCity || "",
  cvEducation: profile.cvEducation || "",
  analysisStatus: profile.analysisStatus || "none",
  analysisSource: profile.analysisSource || "",
  analysisMessage: profile.analysisMessage || "",
  analyzedAt: profile.analyzedAt || null,
})

const FAILED_MESSAGE =
  "Le service d'analyse est indisponible. Saisissez vos compétences à la main ou réessayez plus tard."

// Analyse le texte du CV et fusionne les compétences dans le profil.
// Ne lève jamais d'erreur : en cas de panne, analysisStatus vaut « failed ».
export function analyzeProfileCv(profile) {
  if (mockFlags().cvServiceDown) {
    profile.analysisStatus = "failed"
    profile.analysisMessage = FAILED_MESSAGE
    return "failed"
  }
  const { skills, domain, city } = extractFromText(profile.cvText || "")
  const current = profile.skills || []
  const known = new Set(current.map(normalize))
  profile.extractedSkills = skills
  profile.skills = [...current, ...skills.filter((skill) => !known.has(normalize(skill)))].slice(0, 30)
  profile.cvDomain = domain
  profile.cvCity = city
  profile.analysisStatus = "done"
  profile.analysisSource = "llm"
  profile.analysisMessage = ""
  profile.analyzedAt = nowIso()
  return "done"
}

export const analysisMessage = (status) =>
  status === "done"
    ? "CV enregistré et analysé."
    : "CV enregistré. L'analyse automatique est indisponible pour le moment : vous pouvez saisir vos compétences à la main ou réessayer plus tard."

// ---------------------------------------------------------------------------
// Score de compatibilité (US29) : 65 compétences, 20 domaine, 15 ville.
// ---------------------------------------------------------------------------

export function computeMatch(profile = {}, internship = {}) {
  const owned = new Set((profile.skills || []).map(normalize))
  const acquired = []
  const missing = []
  for (const skill of internship.requiredSkills || []) {
    ;(owned.has(normalize(skill)) ? acquired : missing).push(skill)
  }
  const required = acquired.length + missing.length
  const ratio = required === 0 ? 0.5 : acquired.length / required
  const domain = Boolean(
    internship.domain && normalize(profile.cvDomain) === normalize(internship.domain),
  )
  const cities = [profile.city, profile.cvCity].map(normalize).filter(Boolean)
  const city = Boolean(internship.city && cities.includes(normalize(internship.city)))
  const score = Math.round(65 * ratio + (domain ? 20 : 0) + (city ? 15 : 0))
  return {
    score,
    acquired,
    missing,
    details: {
      skills: Math.round(65 * ratio),
      domain: domain ? 20 : 0,
      city: city ? 15 : 0,
      requiredCount: required,
    },
    level: score >= 70 ? "high" : score >= 40 ? "medium" : "low",
  }
}

const studentOf = (id) => getDb().users.find((user) => user._id === id)

export const withMatch = (internship, profile) =>
  profile ? { ...internship, match: computeMatch(profile, internship) } : internship

// Tri US30 : score décroissant, puis premier arrivé.
export const byScore = (a, b) =>
  (b.match?.score ?? -1) - (a.match?.score ?? -1) ||
  new Date(a.appliedAt) - new Date(b.appliedAt)

// ---------------------------------------------------------------------------
// Notifications (US16, US17, US18)
// ---------------------------------------------------------------------------

export function notify(recipient, { type, title, message: text, link, application, internship }) {
  const date = nowIso()
  tables().notifications.push({
    _id: createObjectId(),
    recipient,
    type,
    title,
    message: text,
    link,
    application,
    internship,
    readAt: null,
    createdAt: date,
    updatedAt: date,
  })
  saveDb()
}

const STATUS_LABELS = {
  pending: "remise en attente",
  preselected: "présélectionnée",
  accepted: "acceptée",
  rejected: "refusée",
}

export function notifyStatus(application) {
  const internship = getDb().internships.find((item) => item._id === application.internship)
  notify(application.student, {
    type: "application_status",
    title: "Candidature mise à jour",
    message: `Votre candidature « ${internship?.title || "stage"} » a été ${STATUS_LABELS[application.status] || application.status}.`,
    link: `/etudiant/candidatures/${application._id}`,
    application: application._id,
    internship: application.internship,
  })
}

export function notifyNewApplication(application) {
  const db = getDb()
  const internship = db.internships.find((item) => item._id === application.internship)
  const student = studentOf(application.student)
  notify(application.company, {
    type: "new_application",
    title: "Nouvelle candidature",
    message: `${student?.fullName || "Un étudiant"} a postulé à « ${internship?.title || "votre offre"} ».`,
    link: `/entreprise/candidatures/${application._id}`,
    application: application._id,
    internship: application.internship,
  })
}

// US17 : seulement les étudiants dont une compétence, le domaine ou la ville correspond.
export function notifyNewOffer(internship) {
  for (const user of getDb().users) {
    if (user.role !== "student" || !user.isActive) continue
    const match = computeMatch(user.studentProfile || {}, internship)
    if (!match.acquired.length && !match.details.domain && !match.details.city) continue
    notify(user._id, {
      type: "new_offer",
      title: "Nouvelle offre pour vous",
      message: `« ${internship.title} » correspond à votre profil. Compatibilité : ${match.score} %.`,
      link: `/etudiant/offres/${internship._id}`,
      internship: internship._id,
    })
  }
}

function notificationRoutes(method, path, query, user) {
  const db = tables()
  const mine = db.notifications.filter((item) => item.recipient === user._id)
  const unreadCount = () =>
    db.notifications.filter((item) => item.recipient === user._id && !item.readAt).length

  if (method === "GET" && path === "/api/notifications") {
    const unreadOnly = String(query?.get?.("unread") ?? query?.unread ?? "") === "true"
    const page = Math.max(1, Number(query?.get?.("page") ?? query?.page) || 1)
    const limit = Math.min(50, Math.max(1, Number(query?.get?.("limit") ?? query?.limit) || 20))
    const list = mine
      .filter((item) => !unreadOnly || !item.readAt)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    return json(200, {
      notifications: clone(list.slice((page - 1) * limit, page * limit)),
      unreadCount: unreadCount(),
      pagination: {
        currentPage: page,
        pageSize: limit,
        totalItems: list.length,
        totalPages: Math.ceil(list.length / limit),
      },
    })
  }
  if (method === "GET" && path === "/api/notifications/unread-count") {
    return json(200, { unreadCount: unreadCount() })
  }
  if (method === "PATCH" && path === "/api/notifications/read-all") {
    mine.forEach((item) => {
      item.readAt = item.readAt || nowIso()
    })
    saveDb()
    return json(200, {
      message: "Toutes les notifications sont marquées comme lues.",
      unreadCount: 0,
    })
  }
  const read = path.match(/^\/api\/notifications\/([^/]+)\/read$/)
  if (method === "PATCH" && read) {
    const item = mine.find((entry) => entry._id === read[1])
    if (!item) return message(404, "Notification introuvable.")
    item.readAt = item.readAt || nowIso()
    saveDb()
    return json(200, { notification: clone(item), unreadCount: unreadCount() })
  }
  return null
}

// ---------------------------------------------------------------------------
// Favoris (US10, US11)
// ---------------------------------------------------------------------------

function favoriteRoutes(method, path, user, companySummary) {
  const db = tables()
  const mine = () => db.favorites.filter((item) => item.student === user._id)
  if (method === "GET" && path === "/api/favorites/ids") {
    return json(200, { ids: mine().map((item) => item.internship) })
  }
  if (method === "GET" && path === "/api/favorites") {
    const favorites = mine()
      .map((favorite) => db.internships.find((item) => item._id === favorite.internship))
      .filter(Boolean)
      .map((internship) => {
        const company = db.users.find((u) => u._id === internship.company)
        return {
          ...clone(internship),
          company: companySummary(company),
          available: isAvailable(internship),
        }
      })
    return json(200, { favorites })
  }
  const one = path.match(/^\/api\/favorites\/([^/]+)$/)
  if (!one) return null
  const internship = db.internships.find((item) => item._id === one[1])
  if (!internship) return message(404, "Offre introuvable.")
  if (method === "PUT") {
    if (!isAvailable(internship)) return message(404, "Cette offre n'est plus disponible.")
    if (!mine().some((item) => item.internship === internship._id)) {
      db.favorites.push({ student: user._id, internship: internship._id, createdAt: nowIso() })
      saveDb()
    }
    return json(200, { message: "Offre ajoutée à vos favoris." })
  }
  if (method === "DELETE") {
    db.favorites = db.favorites.filter(
      (item) => !(item.student === user._id && item.internship === internship._id),
    )
    saveDb()
    return json(200, { message: "Offre retirée de vos favoris." })
  }
  return null
}

// ---------------------------------------------------------------------------
// Compétences demandées (US34) et ressources (US35)
// ---------------------------------------------------------------------------

function skillInsights(query, user) {
  const db = getDb()
  const domain = String(query?.get?.("domain") ?? query?.domain ?? "")
  const city = String(query?.get?.("city") ?? query?.city ?? "")
  const active = db.internships.filter(isAvailable)
  const offers = active.filter(
    (item) =>
      (!domain || item.domain === domain) && (!city || item.city === city),
  )
  const owned = new Set((user.studentProfile?.skills || []).map(normalize))
  const counts = new Map()
  for (const offer of offers) {
    for (const skill of offer.requiredSkills || []) {
      const entry = counts.get(normalize(skill)) || { skill, count: 0 }
      entry.count += 1
      counts.set(normalize(skill), entry)
    }
  }
  const ranked = [...counts.values()].sort(
    (a, b) => b.count - a.count || a.skill.localeCompare(b.skill, "fr"),
  )
  const topSkills = ranked.slice(0, 10).map((entry, index) => ({
    rank: index + 1,
    key: normalize(entry.skill),
    skill: entry.skill,
    category: "Autres",
    count: entry.count,
    share: offers.length ? Math.round((entry.count / offers.length) * 100) : 0,
    owned: owned.has(normalize(entry.skill)),
  }))
  const months = []
  const now = new Date()
  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
    months.push(date.toISOString().slice(0, 7))
  }
  const series = topSkills.slice(0, 5).map((skill, index) => ({ key: `s${index}`, skill: skill.skill }))
  const data = months.map((month) => {
    const published = db.internships.filter((item) => (item.publishedAt || "").startsWith(month))
    const row = { month, offers: published.length }
    series.forEach((entry) => {
      row[entry.key] = published.filter((item) =>
        (item.requiredSkills || []).some((skill) => normalize(skill) === normalize(entry.skill)),
      ).length
    })
    return row
  })
  const distinct = (field) => [...new Set(active.map((item) => item[field]).filter(Boolean))].sort()
  return json(200, {
    filters: { domain, city, domains: distinct("domain"), cities: distinct("city") },
    totalOffers: offers.length,
    topSkills,
    map: [
      {
        name: "Autres",
        count: ranked.reduce((sum, entry) => sum + entry.count, 0),
        children: ranked.slice(0, 12).map((entry) => ({
          name: entry.skill,
          size: entry.count,
          owned: owned.has(normalize(entry.skill)),
        })),
      },
    ].filter((category) => category.children.length),
    trends: { months, series, data },
    missingTop: topSkills.filter((skill) => !skill.owned).map((skill) => skill.skill),
  })
}

function resources(query) {
  const skills = String(query?.get?.("skills") ?? query?.skills ?? "")
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean)
    .slice(0, 10)
  return json(200, {
    items: skills.map((skill) => ({
      key: normalize(skill),
      skill,
      resources: [
        {
          title: `Découvrir ${skill}`,
          url: `https://developer.mozilla.org/fr/search?q=${encodeURIComponent(skill)}`,
          source: "MDN",
          level: "débutant",
          language: "fr",
          free: true,
        },
      ],
    })),
  })
}

// ---------------------------------------------------------------------------
// Résumé IA d'un candidat (US32) et description d'offre (US33)
// ---------------------------------------------------------------------------

function summaryRoutes(method, applicationId, user) {
  const db = getDb()
  const application = db.applications.find((item) => item._id === applicationId)
  if (!application || application.company !== user._id) {
    return message(404, "Candidature introuvable.")
  }
  if (method === "GET") return json(200, { summary: application.aiSummary || null })
  if (mockFlags().aiDown) {
    return message(503, "Le résumé IA est indisponible pour le moment. Réessayez plus tard.")
  }
  const internship = db.internships.find((item) => item._id === application.internship)
  const student = studentOf(application.student)
  const match = computeMatch(student?.studentProfile || {}, internship || {})
  // Reformulation seule : aucune action ni expérience absente du CV.
  application.aiSummary = {
    pointsForts: match.acquired.map((skill) => `Le CV mentionne ${skill}, demandé par l'offre.`),
    manques: match.missing.map((skill) => `${skill} n'apparaît pas dans le CV.`),
    acquises: match.acquired,
    manquantes: match.missing,
    resume: `Le profil couvre ${match.acquired.length} compétence(s) sur ${match.acquired.length + match.missing.length} demandées par l'offre « ${internship?.title || ""} ».`,
    model: "mock",
    generatedAt: nowIso(),
  }
  saveDb()
  return json(200, { summary: clone(application.aiSummary) })
}

function generateDescription(body = {}) {
  const title = String(body.title || "").trim()
  if (title.length < 3) {
    return message(
      400,
      "Saisissez au moins le titre de l'offre (3 caractères minimum) avant de lancer la génération.",
    )
  }
  if (mockFlags().aiDown) {
    return message(503, "La génération par IA n'est pas disponible pour le moment.")
  }
  const keywords = (Array.isArray(body.keywords) ? body.keywords : String(body.keywords || "").split(","))
    .map((word) => String(word).trim())
    .filter(Boolean)
  return json(200, {
    description: `<p>Rejoignez-nous pour le stage <strong>${title.replace(/[<>&]/g, "")}</strong>.</p>${
      keywords.length ? `<p>Mots-clés : ${keywords.join(", ").replace(/[<>&]/g, "")}.</p>` : ""
    }`,
  })
}

// ---------------------------------------------------------------------------
// Aiguillage
// ---------------------------------------------------------------------------

export function routeV2({ method, path, body, query, headers }, { companySummary }) {
  // Profil public d'une entreprise : accessible sans connexion.
  const company = path.match(/^\/api\/companies\/([^/]+)$/)
  if (method === "GET" && company) {
    const db = getDb()
    const user = isObjectId(company[1]) && db.users.find((item) => item._id === company[1])
    if (!user || user.role !== "company") return message(404, "Entreprise introuvable.")
    return json(200, {
      company: companySummary(user),
      internships: db.internships
        .filter((item) => item.company === user._id && isAvailable(item))
        .map(clone),
    })
  }

  if (!path.startsWith("/api/")) return null
  const auth = authorize(headers)
  if (auth.error) {
    const known = /^\/api\/(notifications|favorites|insights|resources|cv\/reanalyze|recommendations|applications\/[^/]+\/(summary|cancel)|internships\/generate-description)/
    return known.test(path) ? message(auth.error.status, auth.error.message) : null
  }
  const user = auth.user
  const forbidden = () => message(403, "Accès refusé pour ce rôle.")

  if (path.startsWith("/api/notifications")) {
    return notificationRoutes(method, path, query, user)
  }
  if (path.startsWith("/api/favorites")) {
    if (user.role !== "student") return forbidden()
    return favoriteRoutes(method, path, user, companySummary)
  }
  if (method === "GET" && path === "/api/insights/skills") {
    if (user.role !== "student") return forbidden()
    return skillInsights(query, user)
  }
  if (method === "GET" && path === "/api/resources") {
    if (user.role !== "student") return forbidden()
    return resources(query)
  }
  if (method === "POST" && path === "/api/cv/reanalyze") {
    if (user.role !== "student") return forbidden()
    const profile = user.studentProfile || {}
    if (!profile.currentCv) {
      return message(404, "Aucun CV à analyser. Déposez d'abord votre CV.")
    }
    const status = analyzeProfileCv(profile)
    saveDb()
    return json(200, {
      message:
        status === "done"
          ? "CV analysé à nouveau."
          : "L'analyse automatique est indisponible pour le moment. Réessayez plus tard.",
      analysis: { ...analysisFields(profile), skills: profile.skills || [] },
    })
  }
  if (method === "POST" && path === "/api/internships/generate-description") {
    if (user.role !== "company") return forbidden()
    return generateDescription(body)
  }
  const summary = path.match(/^\/api\/applications\/([^/]+)\/summary$/)
  if (summary && (method === "GET" || method === "POST")) {
    if (user.role !== "company") return forbidden()
    return summaryRoutes(method, summary[1], user)
  }
  const cancel = path.match(/^\/api\/applications\/([^/]+)\/cancel$/)
  if (method === "PATCH" && cancel) {
    if (user.role !== "student") return forbidden()
    const application = getDb().applications.find((item) => item._id === cancel[1])
    if (!application || application.student !== user._id) {
      return message(404, "Candidature introuvable.")
    }
    if (application.status !== "pending") {
      return message(
        400,
        application.status === "cancelled"
          ? "Cette candidature est déjà annulée."
          : "Seule une candidature en attente peut être annulée.",
      )
    }
    const date = nowIso()
    application.status = "cancelled"
    application.statusUpdatedAt = date
    application.statusHistory.push({ status: "cancelled", changedAt: date, changedBy: user._id })
    saveDb()
    return json(200, { message: "Candidature annulée.", application: clone(application) })
  }
  // Recommandations (US36 à US38) : aucune en mode démo.
  if (method === "GET" && path === "/api/recommendations/mine") {
    return json(200, { recommendations: [] })
  }
  if (method === "GET" && path === "/api/recommendations/interns") {
    return json(200, { interns: [] })
  }
  if (method === "GET" && /^\/api\/recommendations\/student\/[^/]+$/.test(path)) {
    return json(200, { recommendations: [] })
  }
  return null
}
