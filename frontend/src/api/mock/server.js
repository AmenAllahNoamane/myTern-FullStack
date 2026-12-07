import { authorize, createToken, publicUser } from "./auth"
import {
  createObjectId,
  getDb,
  isObjectId,
  resetDb,
  saveDb,
} from "./db"
import {
  getFile,
  resetFiles,
  storeFile,
  validatePdf,
} from "./files"
import {
  analysisFields,
  analysisMessage,
  analyzeProfileCv,
  computeMatch,
  notifyNewApplication,
  notifyNewOffer,
  notifyStatus,
  routeV2,
  withMatch,
} from "./v2"

const json = (status, body) => ({ status, body })
const message = (status, value) => json(status, { message: value })
const clone = (value) => JSON.parse(JSON.stringify(value))
// Minuscules sans accents, pour une recherche tolérante.
const normalize = (value) =>
  String(value)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
const nowIso = () => new Date().toISOString()
const isAvailable = (internship) =>
  internship.status === "active" &&
  new Date(internship.deadline).getTime() >= Date.now()

// Profil public de l'entreprise (mêmes champs que le backend).
const companySummary = (company) => {
  const profile = company.companyProfile || {}
  const logo = profile.logoPath && getFile(profile.logoPath)
  return {
    _id: company._id,
    fullName: company.fullName,
    logoUrl: logo ? URL.createObjectURL(logo) : "",
    companyProfile: {
      companyName: profile.companyName,
      sector: profile.sector || "",
      size: profile.size || "",
      city: profile.city || "",
      website: profile.website || "",
      description: profile.description || "",
    },
  }
}

// Rôle de l'utilisateur connecté (null si non authentifié).
function getRole(headers) {
  const auth = authorize(headers)
  return auth.error ? null : auth.user.role
}

function withAuth(headers, roles) {
  return authorize(headers, roles)
}

function queryValue(query, key) {
  if (query instanceof URLSearchParams) return query.get(key) || ""
  return query?.[key] ?? ""
}

function formValue(body, key) {
  return body instanceof FormData ? body.get(key) : body?.[key]
}

function internshipValidationError(field, text) {
  return message(400, `Internship validation failed: ${field}: ${text}`)
}

async function register(body = {}) {
  const { fullName, email, password, role, companyProfile } = body
  if (!fullName || !email || !password || !role) {
    return message(400, "Tous les champs obligatoires doivent être remplis.")
  }
  if (!["student", "company"].includes(role)) {
    return message(400, "Rôle invalide.")
  }
  if (
    role === "company" &&
    (!companyProfile?.companyName ||
      !String(companyProfile.companyName).trim())
  ) {
    return message(400, "Le nom de l'entreprise est obligatoire.")
  }

  const normalizedName = String(fullName).trim()
  if (normalizedName.length < 2 || normalizedName.length > 100) {
    return message(
      400,
      "User validation failed: fullName: Le nom complet doit contenir entre 2 et 100 caractères.",
    )
  }
  if (String(password).length < 8) {
    return message(
      400,
      "User validation failed: password: Le mot de passe doit contenir au moins 8 caractères.",
    )
  }

  const normalizedEmail = String(email).trim().toLowerCase()
  if (!normalizedEmail || normalizedEmail.length > 254) {
    return message(
      400,
      "User validation failed: email: L'adresse email ne peut pas dépasser 254 caractères.",
    )
  }
  const db = getDb()
  if (db.users.some((user) => user.email === normalizedEmail)) {
    return message(409, "Cette adresse email est déjà utilisée.")
  }

  const date = nowIso()
  const user = {
    _id: createObjectId(),
    fullName: normalizedName,
    email: normalizedEmail,
    password: String(password),
    role,
    ...(role === "student"
      ? { studentProfile: { currentCv: null, skills: [] } }
      : {
          companyProfile: {
            companyName: String(companyProfile.companyName).trim(),
            sector: "",
            size: "",
            city: "",
            website: "",
            description: "",
            logoPath: "",
          },
        }),
    isActive: true,
    createdAt: date,
    updatedAt: date,
  }
  db.users.push(user)
  saveDb()
  return json(201, {
    message: "Compte créé avec succès.",
    token: createToken(user),
    user: publicUser(user),
  })
}

function login(body = {}) {
  const { email, password } = body
  if (!email || !password) {
    return message(400, "Email et mot de passe obligatoires.")
  }
  const normalizedEmail = String(email).trim().toLowerCase()
  const user = getDb().users.find((item) => item.email === normalizedEmail)
  if (!user || user.password !== String(password)) {
    return message(401, "Email ou mot de passe incorrect.")
  }
  if (!user.isActive) {
    return message(403, "Ce compte est désactivé.")
  }
  return json(200, {
    message: "Connexion réussie.",
    token: createToken(user),
    user: publicUser(user),
  })
}

function listInternships(query, headers) {
  const auth = withAuth(headers, ["student"])
  if (auth.error) return message(auth.error.status, auth.error.message)

  const durationUnit = String(queryValue(query, "durationUnit")).trim()
  if (durationUnit && !["week", "month"].includes(durationUnit)) {
    return message(400, "Unité de durée invalide.")
  }

  const parseDuration = (key, errorMessage) => {
    const raw = queryValue(query, key)
    if (raw === "") return { value: null }
    const value = Number(raw)
    if (!Number.isFinite(value) || value < 1) {
      return { error: message(400, errorMessage) }
    }
    return { value }
  }
  const minimum = parseDuration(
    "minDuration",
    "Durée minimale invalide.",
  )
  if (minimum.error) return minimum.error
  const maximum = parseDuration(
    "maxDuration",
    "Durée maximale invalide.",
  )
  if (maximum.error) return maximum.error

  const search = normalize(queryValue(query, "q"))
  const type = String(queryValue(query, "type")).trim().toLowerCase()
  const city = String(queryValue(query, "city")).trim().toLowerCase()
  const domain = normalize(queryValue(query, "domain"))
  const skills = String(queryValue(query, "skills"))
    .split(",")
    .map(normalize)
    .filter(Boolean)

  const db = getDb()
  const filtered = db.internships
    .filter(isAvailable)
    // Recherche libre : titre, description, domaine, ville, type,
    // compétences et nom de l'entreprise.
    .filter((item) => {
      if (!search) return true
      const company = db.users.find((user) => user._id === item.company)
      return [
        item.title,
        item.description,
        item.domain,
        item.city,
        item.type,
        ...(item.requiredSkills || []),
        company?.companyProfile?.companyName,
      ].some((value) => value && normalize(value).includes(search))
    })
    .filter(
      (item) =>
        (!type || item.type.toLowerCase() === type) &&
        (!city || item.city.toLowerCase().includes(city)) &&
        (!domain || normalize(item.domain).includes(domain)) &&
        (!durationUnit || item.durationUnit === durationUnit) &&
        (minimum.value === null || item.durationValue >= minimum.value) &&
        (maximum.value === null || item.durationValue <= maximum.value) &&
        (!skills.length ||
          skills.every((skill) =>
            item.requiredSkills.some((required) =>
              normalize(required).includes(skill),
            ),
          )),
    )
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))

  const parsedPage = Number.parseInt(queryValue(query, "page"), 10)
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1
  const parsedLimit = Number.parseInt(queryValue(query, "limit"), 10)
  const pageSize = Math.min(
    50,
    Math.max(1, Number.isFinite(parsedLimit) ? parsedLimit : 9),
  )
  const totalItems = filtered.length
  const totalPages = Math.ceil(totalItems / pageSize)
  const start = (currentPage - 1) * pageSize
  const internships = filtered.slice(start, start + pageSize).map((item) => {
    const company = db.users.find((user) => user._id === item.company)
    return withMatch(
      { ...clone(item), company: companySummary(company) },
      auth.user.studentProfile || {},
    )
  })

  return json(200, {
    internships,
    pagination: { currentPage, pageSize, totalItems, totalPages },
  })
}

function listCompanyInternships(headers) {
  const auth = withAuth(headers, ["company"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  const db = getDb()
  const internships = db.internships
    .filter((item) => item.company === auth.user._id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((item) => ({
      ...clone(item),
      applicationCount: db.applications.filter(
        (application) => application.internship === item._id,
      ).length,
    }))
  return json(200, { internships })
}

function createInternship(body = {}, headers) {
  const auth = withAuth(headers, ["company"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  const required = [
    "title",
    "description",
    "type",
    "domain",
    "city",
    "durationValue",
    "durationUnit",
    "deadline",
  ]
  if (required.some((field) => !body[field])) {
    return message(400, "Veuillez remplir tous les champs obligatoires.")
  }

  const deadline = new Date(body.deadline)
  if (!Number.isFinite(deadline.getTime()) || deadline.getTime() <= Date.now()) {
    return message(400, "La date limite doit être une date future valide.")
  }
  const title = String(body.title).trim()
  if (title.length < 3 || title.length > 150) {
    return internshipValidationError(
      "title",
      "Le titre doit contenir entre 3 et 150 caractères.",
    )
  }
  const durationValue = Number(body.durationValue)
  if (!Number.isFinite(durationValue) || durationValue < 1) {
    return internshipValidationError(
      "durationValue",
      "La durée doit être supérieure ou égale à 1.",
    )
  }
  if (!["week", "month"].includes(body.durationUnit)) {
    return internshipValidationError(
      "durationUnit",
      "Unité de durée invalide.",
    )
  }
  const description = String(body.description).trim()
  const type = String(body.type).trim()
  const domain = String(body.domain).trim()
  const city = String(body.city).trim()
  if (!description) {
    return internshipValidationError(
      "description",
      "La description est obligatoire.",
    )
  }
  if (!type) {
    return internshipValidationError("type", "Le type est obligatoire.")
  }
  if (!domain) {
    return internshipValidationError("domain", "Le domaine est obligatoire.")
  }
  if (!city) {
    return internshipValidationError("city", "La ville est obligatoire.")
  }

  const coverLetter = body.coverLetter || "optional"
  if (!["none", "optional", "required"].includes(coverLetter)) {
    return message(400, "Option de lettre de motivation invalide.")
  }

  const date = nowIso()
  const internship = {
    _id: createObjectId(),
    company: auth.user._id,
    title,
    description,
    missions: Array.isArray(body.missions) ? body.missions.map(String) : [],
    requirements: Array.isArray(body.requirements)
      ? body.requirements.map(String)
      : [],
    requiredSkills: Array.isArray(body.requiredSkills)
      ? body.requiredSkills.map(String)
      : [],
    type,
    domain,
    city,
    durationValue,
    durationUnit: body.durationUnit,
    deadline: deadline.toISOString(),
    coverLetter,
    status: "active",
    publishedAt: date,
    createdAt: date,
    updatedAt: date,
  }
  getDb().internships.push(internship)
  saveDb()
  notifyNewOffer(internship)
  return json(201, {
    message: "Offre publiée avec succès.",
    internship: clone(internship),
  })
}

function ownInternship(id, headers) {
  const auth = withAuth(headers, ["company"])
  if (auth.error) return { error: message(auth.error.status, auth.error.message) }
  if (!isObjectId(id)) return { error: message(400, "Identifiant invalide.") }
  const internship = getDb().internships.find((item) => item._id === id)
  if (!internship) return { error: message(404, "Offre introuvable.") }
  if (internship.company !== auth.user._id) {
    return { error: message(403, "Vous ne pouvez pas modifier cette offre.") }
  }
  return { internship }
}

function updateInternship(id, body = {}, headers) {
  const { internship, error } = ownInternship(id, headers)
  if (error) return error
  const textFields = ["title", "description", "type", "domain", "city"]
  for (const field of textFields) {
    if (body[field] !== undefined && !String(body[field]).trim()) {
      return message(400, "Veuillez remplir tous les champs obligatoires.")
    }
  }
  if (body.deadline !== undefined) {
    const deadline = new Date(body.deadline)
    if (!Number.isFinite(deadline.getTime()) || deadline.getTime() <= Date.now()) {
      return message(400, "La date limite doit être une date future valide.")
    }
    internship.deadline = deadline.toISOString()
  }
  if (body.durationUnit !== undefined && !["week", "month"].includes(body.durationUnit)) {
    return message(400, "Unité de durée invalide.")
  }
  if (body.status !== undefined && !["active", "closed"].includes(body.status)) {
    return message(400, "Statut d'offre invalide.")
  }
  if (body.status === "active" && new Date(internship.deadline) <= new Date()) {
    return message(
      400,
      "La date limite est dépassée : modifiez-la avant de réouvrir l'offre.",
    )
  }
  const editable = [
    ...textFields,
    "durationValue",
    "durationUnit",
    "coverLetter",
    "missions",
    "requirements",
    "requiredSkills",
    "status",
  ]
  editable.forEach((field) => {
    if (body[field] !== undefined) internship[field] = clone(body[field])
  })
  internship.updatedAt = nowIso()
  saveDb()
  const onlyStatus = Object.keys(body).length === 1 && body.status
  return json(200, {
    message: onlyStatus
      ? body.status === "closed"
        ? "Offre clôturée : elle n'accepte plus de candidatures."
        : "Offre réouverte aux candidatures."
      : "Offre mise à jour avec succès.",
    internship: clone(internship),
  })
}

function deleteInternship(id, headers) {
  const { internship, error } = ownInternship(id, headers)
  if (error) return error
  const db = getDb()
  const count = db.applications.filter(
    (item) => item.internship === internship._id,
  ).length
  if (count > 0) {
    return message(
      409,
      `Cette offre a reçu ${count} candidature${count > 1 ? "s" : ""} : clôturez-la plutôt que de la supprimer.`,
    )
  }
  db.internships = db.internships.filter((item) => item._id !== internship._id)
  saveDb()
  return message(200, "Offre supprimée.")
}

function getInternship(id, headers) {
  const auth = withAuth(headers, ["student", "company"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  if (!isObjectId(id)) return message(400, "Identifiant invalide.")
  const db = getDb()
  const internship = db.internships.find((item) => item._id === id)
  if (!internship) return message(404, "Offre introuvable.")
  if (
    auth.user.role === "company" &&
    internship.company !== auth.user._id
  ) {
    return message(403, "Vous ne pouvez pas consulter cette offre.")
  }
  if (auth.user.role === "student" && !isAvailable(internship)) {
    return message(404, "Cette offre n'est plus disponible.")
  }
  const company = db.users.find((user) => user._id === internship.company)
  const detail = { ...clone(internship), company: companySummary(company) }
  return json(200, {
    internship:
      auth.user.role === "student"
        ? withMatch(detail, auth.user.studentProfile || {})
        : detail,
  })
}

async function uploadProfileCv(body, headers) {
  const auth = withAuth(headers, ["student"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  const file = formValue(body, "cv")
  const error = await validatePdf(file, {
    requiredMessage: "Veuillez sélectionner un fichier PDF.",
  })
  if (error) return message(error.status, error.message)

  const uploadedAt = nowIso()
  const storagePath = `profile-cvs/${auth.user._id}/${createObjectId()}.pdf`
  const metadata = {
    storagePath,
    originalName: file.name,
    mimeType: "application/pdf",
    size: file.size,
    uploadedAt,
  }
  const profile = auth.user.studentProfile
  profile.currentCv = metadata
  auth.user.updatedAt = uploadedAt
  storeFile(storagePath, file)
  // US28 : analyse du texte du CV (mode démo : compétences connues).
  profile.cvText = (await file.text()).slice(0, 20000)
  const status = analyzeProfileCv(profile)
  saveDb()
  return json(200, {
    message: analysisMessage(status),
    cv: {
      originalName: metadata.originalName,
      size: metadata.size,
      uploadedAt,
    },
    analysis: { ...analysisFields(profile), skills: profile.skills || [] },
  })
}

const PROFILE_FIELDS = [
  "phone",
  "address",
  "city",
  "university",
  "studyLevel",
  "fieldOfStudy",
  "linkedinUrl",
  "bio",
]

function mockAvatarUrl(profile) {
  if (!profile?.avatarPath) return ""
  const file = getFile(profile.avatarPath)
  return file ? URL.createObjectURL(file) : ""
}

function serializeProfile(user) {
  const profile = user.studentProfile || {}
  const cv = profile.currentCv
  const fields = Object.fromEntries(
    PROFILE_FIELDS.map((field) => [field, profile[field] || ""]),
  )
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    avatarUrl: mockAvatarUrl(profile),
    studentProfile: {
      ...fields,
      birthDate: profile.birthDate || null,
      skills: clone(profile.skills || []),
      ...analysisFields(profile),
      currentCv: cv
        ? {
            originalName: cv.originalName,
            size: cv.size,
            uploadedAt: cv.uploadedAt,
          }
        : null,
    },
  }
}

function getProfile(headers) {
  const auth = withAuth(headers, ["student"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  return json(200, { profile: serializeProfile(auth.user) })
}

function updateProfile(body = {}, headers) {
  const auth = withAuth(headers, ["student"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  const user = auth.user
  user.studentProfile = user.studentProfile || {}
  const profile = user.studentProfile

  if (body.fullName !== undefined) {
    const fullName = String(body.fullName).trim()
    if (fullName.length < 2 || fullName.length > 100) {
      return message(
        400,
        "Le nom complet doit contenir entre 2 et 100 caractères.",
      )
    }
    user.fullName = fullName
  }
  PROFILE_FIELDS.forEach((field) => {
    if (body[field] !== undefined) profile[field] = String(body[field]).trim()
  })
  if (profile.phone && !/^\+?[0-9 ]{8,20}$/.test(profile.phone)) {
    return message(
      400,
      "Numéro de téléphone invalide (8 à 20 chiffres, + autorisé).",
    )
  }
  if (profile.linkedinUrl && !/^https?:\/\/\S+$/i.test(profile.linkedinUrl)) {
    return message(
      400,
      "Le lien LinkedIn doit commencer par http:// ou https://.",
    )
  }
  if (body.birthDate !== undefined) {
    const date = body.birthDate ? new Date(body.birthDate) : null
    if (date && (!Number.isFinite(date.getTime()) || date >= new Date())) {
      return message(400, "Date de naissance invalide.")
    }
    profile.birthDate = date ? date.toISOString() : null
  }
  if (body.skills !== undefined) {
    const list = Array.isArray(body.skills)
      ? body.skills
      : String(body.skills).split(",")
    profile.skills = [
      ...new Set(list.map((skill) => String(skill).trim()).filter(Boolean)),
    ].slice(0, 30)
  }
  user.updatedAt = nowIso()
  saveDb()
  return json(200, {
    message: "Profil mis à jour avec succès.",
    profile: serializeProfile(user),
  })
}

function uploadAvatar(body, headers) {
  const auth = withAuth(headers, ["student"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  const file = formValue(body, "avatar")
  if (!(file instanceof Blob) || !file.size) {
    return message(400, "Veuillez sélectionner une image.")
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return message(
      400,
      "Format d'image non pris en charge (JPEG, PNG ou WebP).",
    )
  }
  if (file.size > 2 * 1024 * 1024) {
    return message(400, "L'image dépasse la taille maximale autorisée de 2 Mo.")
  }
  const storagePath = `avatars/${auth.user._id}/${createObjectId()}`
  storeFile(storagePath, file)
  auth.user.studentProfile = auth.user.studentProfile || {}
  auth.user.studentProfile.avatarPath = storagePath
  saveDb()
  return json(200, {
    message: "Photo de profil mise à jour.",
    avatarUrl: mockAvatarUrl(auth.user.studentProfile),
  })
}

function profileCv(headers) {
  const auth = withAuth(headers, ["student"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  const cv = auth.user.studentProfile?.currentCv
  if (!cv) return message(404, "Aucun CV enregistré sur votre profil.")
  const url = URL.createObjectURL(getFile(cv.storagePath))
  setTimeout(() => URL.revokeObjectURL(url), 300_000)
  return json(200, { url, expiresIn: 300 })
}

async function createApplication(body, headers) {
  const auth = withAuth(headers, ["student"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  const internshipId = formValue(body, "internshipId")
  if (!internshipId) {
    return message(400, "Identifiant de l'offre obligatoire.")
  }
  if (!isObjectId(internshipId)) return message(400, "Identifiant invalide.")

  const db = getDb()
  const internship = db.internships.find((item) => item._id === internshipId)
  if (!internship) return message(404, "Offre introuvable.")
  if (!isAvailable(internship)) {
    return message(400, "Cette offre n'accepte plus de candidatures.")
  }
  if (
    db.applications.some(
      (item) =>
        item.student === auth.user._id && item.internship === internshipId,
    )
  ) {
    return message(409, "Vous avez déjà postulé à cette offre.")
  }

  const letterRule = internship.coverLetter || "optional"
  const letterFile = formValue(body, "coverLetter")
  const hasLetter = letterFile instanceof Blob && letterFile.size > 0
  if (letterRule === "required" && !hasLetter) {
    return message(400, "Cette offre exige une lettre de motivation (PDF).")
  }
  let coverLetterSnapshot
  if (hasLetter && letterRule !== "none") {
    const error = await validatePdf(letterFile, {
      requiredMessage: "Cette offre exige une lettre de motivation (PDF).",
    })
    if (error) return message(error.status, error.message)
    const storagePath = `application-letters/${auth.user._id}/${createObjectId()}.pdf`
    storeFile(storagePath, letterFile)
    coverLetterSnapshot = {
      storagePath,
      originalName: letterFile.name,
      mimeType: "application/pdf",
      size: letterFile.size,
    }
  }

  const file = formValue(body, "cv")
  let cvSnapshot
  if (file instanceof Blob && file.size > 0) {
    const error = await validatePdf(file, {
      requiredMessage: "Veuillez d'abord déposer un CV ou joindre un autre CV.",
    })
    if (error) return message(error.status, error.message)
    const storagePath = `application-cvs/${auth.user._id}/${createObjectId()}.pdf`
    storeFile(storagePath, file)
    cvSnapshot = {
      storagePath,
      originalName: file.name,
      mimeType: "application/pdf",
      size: file.size,
      source: "other",
    }
  } else {
    const currentCv = auth.user.studentProfile?.currentCv
    if (!currentCv) {
      return message(
        400,
        "Veuillez d'abord déposer un CV ou joindre un autre CV.",
      )
    }
    cvSnapshot = {
      storagePath: currentCv.storagePath,
      originalName: currentCv.originalName,
      mimeType: currentCv.mimeType,
      size: currentCv.size,
      source: "profile",
    }
  }

  const date = nowIso()
  const application = {
    _id: createObjectId(),
    student: auth.user._id,
    internship: internship._id,
    company: internship.company,
    cvSnapshot,
    ...(coverLetterSnapshot && { coverLetterSnapshot }),
    status: "pending",
    statusHistory: [
      {
        status: "pending",
        changedAt: date,
        changedBy: auth.user._id,
      },
    ],
    appliedAt: date,
    statusUpdatedAt: date,
    createdAt: date,
    updatedAt: date,
  }
  db.applications.push(application)
  saveDb()
  notifyNewApplication(application)
  return json(201, {
    message: "Candidature envoyée avec succès.",
    application: clone(application),
  })
}

function listStudentApplications(headers) {
  const auth = withAuth(headers, ["student"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  const db = getDb()
  const applications = db.applications
    .filter((item) => item.student === auth.user._id)
    .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))
    .map((item) => {
      const internship = db.internships.find(
        (offer) => offer._id === item.internship,
      )
      const company = db.users.find((user) => user._id === item.company)
      return {
        ...clone(item),
        internship: {
          _id: internship._id,
          title: internship.title,
          city: internship.city,
          type: internship.type,
          domain: internship.domain,
          durationValue: internship.durationValue,
          durationUnit: internship.durationUnit,
          status: internship.status,
          deadline: internship.deadline,
          requiredSkills: clone(internship.requiredSkills || []),
          coverLetter: internship.coverLetter || "optional",
        },
        company: companySummary(company),
      }
    })
  return json(200, { applications })
}

function listCompanyApplications(query, headers) {
  const auth = withAuth(headers, ["company"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  const internshipId = String(queryValue(query, "internshipId"))
  if (internshipId && !isObjectId(internshipId)) {
    return message(400, "Identifiant invalide.")
  }
  const db = getDb()
  const applications = db.applications
    .filter(
      (item) =>
        item.company === auth.user._id &&
        (!internshipId || item.internship === internshipId),
    )
    .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))
    .map((item) => {
      const student = db.users.find((user) => user._id === item.student)
      const internship = db.internships.find(
        (offer) => offer._id === item.internship,
      )
      return {
        ...clone(item),
        match: computeMatch(student.studentProfile || {}, internship),
        student: {
          _id: student._id,
          fullName: student.fullName,
          email: student.email,
          avatarUrl: mockAvatarUrl(student.studentProfile),
          studentProfile: {
            skills: clone(student.studentProfile?.skills || []),
            ...Object.fromEntries(
              PROFILE_FIELDS.map((field) => [
                field,
                student.studentProfile?.[field] || "",
              ]),
            ),
          },
        },
        internship: {
          _id: internship._id,
          title: internship.title,
          city: internship.city,
          type: internship.type,
          durationValue: internship.durationValue,
          durationUnit: internship.durationUnit,
        },
      }
    })
  return json(200, { applications })
}

// L'entreprise destinataire ou l'étudiant auteur de la candidature.
const canAccessFiles = (application, user) =>
  (user.role === "student" ? application.student : application.company) ===
  user._id

function applicationCv(id, headers) {
  const auth = withAuth(headers, ["company", "student"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  if (!isObjectId(id)) return message(400, "Identifiant invalide.")
  const application = getDb().applications.find((item) => item._id === id)
  if (!application) return message(404, "Candidature introuvable.")
  if (!canAccessFiles(application, auth.user)) {
    return message(403, "Vous n'avez pas accès à ce CV.")
  }
  const url = URL.createObjectURL(getFile(application.cvSnapshot.storagePath))
  setTimeout(() => URL.revokeObjectURL(url), 300_000)
  return json(200, { url, expiresIn: 300 })
}

function applicationCoverLetter(id, headers) {
  const auth = withAuth(headers, ["company", "student"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  if (!isObjectId(id)) return message(400, "Identifiant invalide.")
  const application = getDb().applications.find((item) => item._id === id)
  if (!application) return message(404, "Candidature introuvable.")
  if (!canAccessFiles(application, auth.user)) {
    return message(403, "Vous n'avez pas accès à cette lettre.")
  }
  if (!application.coverLetterSnapshot) {
    return message(404, "Aucune lettre de motivation pour cette candidature.")
  }
  const url = URL.createObjectURL(
    getFile(application.coverLetterSnapshot.storagePath),
  )
  setTimeout(() => URL.revokeObjectURL(url), 300_000)
  return json(200, { url, expiresIn: 300 })
}

function preselectApplication(id, headers) {
  const auth = withAuth(headers, ["company"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  if (!isObjectId(id)) return message(400, "Identifiant invalide.")
  const application = getDb().applications.find((item) => item._id === id)
  if (!application) return message(404, "Candidature introuvable.")
  if (application.company !== auth.user._id) {
    return message(403, "Vous ne pouvez pas modifier cette candidature.")
  }
  if (application.status !== "pending") {
    return message(
      400,
      "Seules les candidatures en attente peuvent être présélectionnées.",
    )
  }
  const date = nowIso()
  application.status = "preselected"
  application.statusUpdatedAt = date
  application.updatedAt = date
  application.statusHistory.push({
    status: "preselected",
    changedAt: date,
    changedBy: auth.user._id,
  })
  saveDb()
  notifyStatus(application)
  return json(200, {
    message: "Candidat présélectionné avec succès.",
    application: clone(application),
  })
}

async function route({ method, path, body, query, headers }) {
  if (method === "GET" && path === "/") {
    return json(200, {
      message: "Bienvenue sur l'API myTern !",
      status: "running",
    })
  }
  if (method === "POST" && path === "/api/auth/register") {
    return register(body)
  }
  if (method === "POST" && path === "/api/auth/login") {
    return login(body)
  }
  if (method === "POST" && path === "/api/auth/logout") {
    const auth = withAuth(headers)
    if (auth.error) return message(auth.error.status, auth.error.message)
    return message(
      200,
      "Déconnexion effectuée. Supprimez le token côté client.",
    )
  }
  if (method === "GET" && path === "/api/internships") {
    return listInternships(query, headers)
  }
  if (method === "GET" && path === "/api/internships/mine") {
    return listCompanyInternships(headers)
  }
  if (method === "POST" && path === "/api/internships") {
    return createInternship(body, headers)
  }
  const internshipMatch = path.match(/^\/api\/internships\/([^/]+)$/)
  if (method === "GET" && internshipMatch) {
    return getInternship(internshipMatch[1], headers)
  }
  if (method === "PATCH" && internshipMatch) {
    return updateInternship(internshipMatch[1], body, headers)
  }
  if (method === "DELETE" && internshipMatch) {
    return deleteInternship(internshipMatch[1], headers)
  }
  if (method === "POST" && path === "/api/cv") {
    return uploadProfileCv(body, headers)
  }
  // Profil entreprise : même URL que le profil étudiant.
  if (
    (path === "/api/profile" || path === "/api/profile/avatar") &&
    getRole(headers) === "company"
  ) {
    return companyProfileMock(method, body, headers)
  }
  const statusMatch = path.match(/^\/api\/applications\/([^/]+)\/status$/)
  if (method === "PATCH" && statusMatch) {
    return updateApplicationStatusMock(statusMatch[1], body, headers)
  }
  if (method === "GET" && path === "/api/profile") {
    return getProfile(headers)
  }
  if (method === "PATCH" && path === "/api/profile") {
    return updateProfile(body, headers)
  }
  if (method === "POST" && path === "/api/profile/avatar") {
    return uploadAvatar(body, headers)
  }
  if (method === "GET" && path === "/api/profile/cv") {
    return profileCv(headers)
  }
  if (method === "POST" && path === "/api/applications") {
    return createApplication(body, headers)
  }
  if (method === "GET" && path === "/api/applications/student") {
    return listStudentApplications(headers)
  }
  if (method === "GET" && path === "/api/applications/company") {
    return listCompanyApplications(query, headers)
  }
  const cvMatch = path.match(/^\/api\/applications\/([^/]+)\/cv$/)
  if (method === "GET" && cvMatch) {
    return applicationCv(cvMatch[1], headers)
  }
  const letterMatch = path.match(/^\/api\/applications\/([^/]+)\/cover-letter$/)
  if (method === "GET" && letterMatch) {
    return applicationCoverLetter(letterMatch[1], headers)
  }
  const preselectMatch = path.match(
    /^\/api\/applications\/([^/]+)\/preselect$/,
  )
  if (method === "PATCH" && preselectMatch) {
    return preselectApplication(preselectMatch[1], headers)
  }
  const v2 = routeV2({ method, path, body, query, headers }, { companySummary })
  if (v2) return v2
  return message(404, "Route introuvable.")
}

const wait = () =>
  new Promise((resolve) =>
    setTimeout(resolve, 300 + Math.floor(Math.random() * 301)),
  )

export async function handleMockRequest(request) {
  await wait()
  return route(request)
}

export function resetMockDb() {
  resetFiles()
  return resetDb()
}

// ---------------------------------------------------------------------------
// Statuts de candidature et profil entreprise (mêmes règles que le backend)
// ---------------------------------------------------------------------------

const STATUS_TRANSITIONS = {
  pending: ["preselected", "rejected"],
  preselected: ["accepted", "rejected", "pending"],
  accepted: ["preselected"],
  rejected: ["pending", "preselected"],
  cancelled: [],
}

const STATUS_MESSAGES = {
  pending: "Candidature remise en attente.",
  preselected: "Candidat présélectionné avec succès.",
  accepted: "Candidature acceptée.",
  rejected: "Candidature refusée.",
}

export function updateApplicationStatusMock(id, body = {}, headers) {
  const auth = withAuth(headers, ["company"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  if (!isObjectId(id)) return message(400, "Identifiant invalide.")
  const application = getDb().applications.find((item) => item._id === id)
  if (!application) return message(404, "Candidature introuvable.")
  if (application.company !== auth.user._id) {
    return message(403, "Vous ne pouvez pas modifier cette candidature.")
  }
  const next = body.status
  if (!STATUS_MESSAGES[next]) return message(400, "Statut invalide.")
  if (!(STATUS_TRANSITIONS[application.status] || []).includes(next)) {
    return message(400, "Ce changement de statut n'est pas autorisé.")
  }
  const date = nowIso()
  application.status = next
  application.statusUpdatedAt = date
  application.updatedAt = date
  application.statusHistory.push({
    status: next,
    changedAt: date,
    changedBy: auth.user._id,
  })
  saveDb()
  notifyStatus(application)
  return json(200, {
    message: STATUS_MESSAGES[next],
    application: clone(application),
  })
}

const COMPANY_FIELDS = [
  "sector",
  "size",
  "city",
  "website",
  "description",
  "phone",
  "address",
]

function serializeCompany(user) {
  const profile = user.companyProfile || {}
  const logo = profile.logoPath && getFile(profile.logoPath)
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    avatarUrl: logo ? URL.createObjectURL(logo) : "",
    companyProfile: {
      companyName: profile.companyName || "",
      ...Object.fromEntries(
        COMPANY_FIELDS.map((field) => [field, profile[field] || ""]),
      ),
    },
  }
}

export function companyProfileMock(method, body = {}, headers) {
  const auth = withAuth(headers, ["company"])
  if (auth.error) return message(auth.error.status, auth.error.message)
  const user = auth.user
  user.companyProfile = user.companyProfile || {}
  if (method === "GET") return json(200, { profile: serializeCompany(user) })

  if (method === "POST") {
    const file = formValue(body, "avatar")
    if (!(file instanceof Blob) || !file.size) {
      return message(400, "Veuillez sélectionner une image.")
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return message(400, "Format d'image non pris en charge (JPEG, PNG ou WebP).")
    }
    const storagePath = `logos/${user._id}/${createObjectId()}`
    storeFile(storagePath, file)
    user.companyProfile.logoPath = storagePath
    saveDb()
    return json(200, {
      message: "Logo mis à jour.",
      avatarUrl: serializeCompany(user).avatarUrl,
    })
  }

  if (body.companyName !== undefined) {
    const name = String(body.companyName).trim()
    if (name.length < 2) {
      return message(400, "Le nom de l'entreprise doit contenir entre 2 et 120 caractères.")
    }
    user.companyProfile.companyName = name
  }
  if (body.fullName !== undefined) {
    const fullName = String(body.fullName).trim()
    if (fullName.length < 2) {
      return message(400, "Le nom du responsable doit contenir entre 2 et 100 caractères.")
    }
    user.fullName = fullName
  }
  COMPANY_FIELDS.forEach((field) => {
    if (body[field] !== undefined) {
      user.companyProfile[field] = String(body[field]).trim()
    }
  })
  const { phone, website } = user.companyProfile
  if (phone && !/^\+?[0-9 ]{8,20}$/.test(phone)) {
    return message(400, "Numéro de téléphone invalide (8 à 20 chiffres, + autorisé).")
  }
  if (website && !/^https?:\/\/\S+$/i.test(website)) {
    return message(400, "Le site web doit commencer par http:// ou https://.")
  }
  saveDb()
  return json(200, {
    message: "Profil de l'entreprise mis à jour.",
    profile: serializeCompany(user),
  })
}
