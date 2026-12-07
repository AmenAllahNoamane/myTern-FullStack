import { useEffect, useState } from "react"
import {
  Camera,
  ExternalLink,
  FileText,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  Upload,
  UserRound,
} from "lucide-react"
import { formatDate } from "../../utils/helpers"
import {
  getProfile,
  getProfileCvUrl,
  updateProfile,
  uploadAvatar,
  uploadCv,
  reanalyzeCv,
} from "../../services/studentService"
import useAuth from "../../hooks/useAuth"
import PageHeader from "../../components/common/PageHeader"
import Card from "../../components/common/Card"
import Button from "../../components/common/Button"
import Input from "../../components/common/Input"
import Avatar from "../../components/common/Avatar"
import Skeleton from "../../components/common/Skeleton"
import Toast from "../../components/common/Toast"
import SkillsEditor from "../../components/profile/SkillsEditor"
import RecommendationsSection from "../../components/recommendations/RecommendationsSection"

const studyLevels = [
  "Licence 1",
  "Licence 2",
  "Licence 3",
  "Master 1",
  "Master 2",
  "Cycle ingénieur 1",
  "Cycle ingénieur 2",
  "Cycle ingénieur 3",
  "Doctorat",
]

const emptyForm = {
  fullName: "",
  phone: "",
  address: "",
  city: "",
  birthDate: "",
  university: "",
  studyLevel: "",
  fieldOfStudy: "",
  linkedinUrl: "",
  bio: "",
}

// Profil API -> valeurs du formulaire.
const toForm = (profile) => {
  const details = profile.studentProfile || {}
  return {
    fullName: profile.fullName || "",
    phone: details.phone || "",
    address: details.address || "",
    city: details.city || "",
    birthDate: details.birthDate ? details.birthDate.slice(0, 10) : "",
    university: details.university || "",
    studyLevel: details.studyLevel || "",
    fieldOfStudy: details.fieldOfStudy || "",
    linkedinUrl: details.linkedinUrl || "",
    bio: details.bio || "",
  }
}

const textareaClass =
  "min-h-28 w-full rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--papier)] p-4 font-normal outline-none transition focus:border-[var(--figue)] focus:ring-4 focus:ring-[var(--figue-soft)]"

// Champs pris en compte pour le taux de complétion.
const completionFields = [
  "phone",
  "address",
  "city",
  "birthDate",
  "university",
  "studyLevel",
  "fieldOfStudy",
  "linkedinUrl",
  "bio",
]

function InfoItem({ label, children, wide = false }) {
  return (
    <div
      className={`rounded-2xl bg-[var(--creme)] p-4 ${
        wide ? "sm:col-span-2" : ""
      }`}
    >
      <span className="text-xs text-[var(--olive-muted)]">{label}</span>
      <div className="mt-1 break-words font-bold">
        {children || (
          <span className="font-normal italic text-[var(--olive-muted)]">
            Non renseigné
          </span>
        )}
      </div>
    </div>
  )
}

function SectionTitle({ icon: Icon, children }) {
  return (
    <h3 className="font-title mb-4 mt-2 flex items-center gap-2 text-base font-extrabold">
      <Icon size={18} className="text-[var(--corail)]" />
      {children}
    </h3>
  )
}

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [cvBusy, setCvBusy] = useState(false)
  const [cvError, setCvError] = useState("")
  const [reanalyzing, setReanalyzing] = useState(false)
  const [toast, setToast] = useState({ message: "", variant: "success" })

  const notify = (message, variant = "success") => {
    setToast({ message, variant })
    setTimeout(() => setToast({ message: "", variant }), 3000)
  }

  useEffect(() => {
    let active = true
    getProfile()
      .then((data) => {
        if (!active) return
        setProfile(data)
        setForm(toForm(data))
        // Rafraîchit le lien de la photo dans la navigation.
        if (data.avatarUrl !== user?.avatarUrl) {
          updateUser({ avatarUrl: data.avatarUrl })
        }
      })
      .catch((err) => active && setLoadError(err.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = (key) => (event) =>
    setForm({ ...form, [key]: event.target.value })
  const dirty =
    profile && JSON.stringify(form) !== JSON.stringify(toForm(profile))

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setFormError("")
    try {
      const response = await updateProfile(form)
      setProfile(response.profile)
      setForm(toForm(response.profile))
      updateUser({ fullName: response.profile.fullName })
      setEditing(false)
      notify(response.message)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleAvatar = async (event) => {
    const file = event.target.files[0]
    event.target.value = ""
    if (!file) return
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return notify("Choisissez une image JPEG, PNG ou WebP.", "error")
    }
    if (file.size > 2 * 1024 * 1024) {
      return notify("L'image ne doit pas dépasser 2 Mo.", "error")
    }
    setAvatarBusy(true)
    try {
      const response = await uploadAvatar(file)
      setProfile((current) => ({ ...current, avatarUrl: response.avatarUrl }))
      updateUser({ avatarUrl: response.avatarUrl })
      notify(response.message)
    } catch (err) {
      notify(err.message, "error")
    } finally {
      setAvatarBusy(false)
    }
  }

  const handleCv = async (event) => {
    const file = event.target.files[0]
    event.target.value = ""
    if (!file) return
    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return setCvError("Veuillez sélectionner un fichier PDF.")
    }
    setCvBusy(true)
    setCvError("")
    try {
      const response = await uploadCv(file)
      setProfile((current) => ({
        ...current,
        studentProfile: {
          ...current.studentProfile,
          ...(response.analysis || {}),
          currentCv: response.cv,
        },
      }))
      notify(
        response.message,
        response.analysis?.analysisStatus === "failed" ? "error" : "success",
      )
    } catch (err) {
      setCvError(err.message)
    } finally {
      setCvBusy(false)
    }
  }

  // US06 : la liste des compétences est enregistrée à chaque modification.
  const saveSkills = async (skills) => {
    try {
      const response = await updateProfile({ skills })
      setProfile((current) => ({
        ...current,
        studentProfile: response.profile.studentProfile,
      }))
    } catch (err) {
      notify(err.message, "error")
    }
  }

  const handleReanalyze = async () => {
    setReanalyzing(true)
    try {
      const response = await reanalyzeCv()
      setProfile((current) => ({
        ...current,
        studentProfile: { ...current.studentProfile, ...response.analysis },
      }))
      notify(
        response.message,
        response.analysis?.analysisStatus === "done" ? "success" : "error",
      )
    } catch (err) {
      notify(err.message, "error")
    } finally {
      setReanalyzing(false)
    }
  }

  const openCv = async () => {
    try {
      const response = await getProfileCvUrl()
      window.open(response.url, "_blank", "noopener,noreferrer")
    } catch (err) {
      notify(err.message, "error")
    }
  }

  if (loading)
    return (
      <div className="page-shell page-content">
        <Skeleton className="h-[70vh]" />
      </div>
    )
  if (loadError)
    return (
      <div className="page-shell page-content">
        <p className="rounded-2xl bg-[var(--corail-soft)] p-4 text-[var(--danger)]">
          {loadError}
        </p>
      </div>
    )

  const cv = profile.studentProfile?.currentCv
  const saved = toForm(profile)
  const skills = profile.studentProfile?.skills || []
  const filled =
    completionFields.filter((field) => saved[field]).length +
    (skills.length > 0 ? 1 : 0)
  const completion = Math.round((filled / (completionFields.length + 1)) * 100)

  const cancelEdit = () => {
    setForm(saved)
    setFormError("")
    setEditing(false)
  }

  return (
    <div className="page-shell page-content">
      <PageHeader
        eyebrow="Votre compte"
        title="Profil et CV"
        description="Tenez vos informations à jour : les entreprises les consultent avec vos candidatures."
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-6">
        <form onSubmit={save}>
          <Card>
            <div className="mb-8 flex flex-col items-center gap-5 sm:flex-row">
              <label
                className="group relative cursor-pointer"
                title="Changer la photo"
              >
                <Avatar
                  name={form.fullName}
                  src={profile.avatarUrl}
                  size="xl"
                />
                <span className="absolute inset-0 grid place-items-center rounded-full bg-black/45 text-white opacity-0 transition group-hover:opacity-100">
                  <Camera size={26} />
                </span>
                <span className="absolute bottom-1 right-1 grid h-9 w-9 place-items-center rounded-full border-2 border-[var(--papier)] bg-[var(--corail)] text-white">
                  <Camera size={16} />
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={avatarBusy}
                  onChange={handleAvatar}
                />
              </label>
              <div className="flex-1 text-center sm:text-left">
                <h2 className="font-title mb-1 text-2xl font-extrabold">
                  {profile.fullName}
                </h2>
                <p className="mb-2 flex items-center justify-center gap-2 text-sm text-[var(--olive-muted)] sm:justify-start">
                  <Mail size={15} />
                  {profile.email}
                </p>
                <p className="mb-0 text-xs text-[var(--olive-muted)]">
                  {avatarBusy
                    ? "Envoi de la photo…"
                    : "Cliquez sur la photo pour la changer · JPEG, PNG ou WebP, 2 Mo max."}
                </p>
              </div>
              {!editing && (
                <Button
                  type="button"
                  variant="soft"
                  icon={Pencil}
                  onClick={() => setEditing(true)}
                >
                  Modifier mon profil
                </Button>
              )}
            </div>

            {!editing && completion < 100 && (
              <div className="mb-8 rounded-2xl border border-[var(--border)] p-4">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <strong>Profil complété à {completion} %</strong>
                  <button
                    type="button"
                    className="font-bold text-[var(--corail-hover)] hover:underline"
                    onClick={() => setEditing(true)}
                  >
                    Compléter
                  </button>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--border)]">
                  <div
                    className="h-full rounded-full bg-[var(--corail)] transition-all"
                    style={{ width: `${completion}%` }}
                  />
                </div>
                <p className="mb-0 mt-2 text-xs text-[var(--olive-muted)]">
                  Un profil complet donne plus de contexte aux entreprises qui
                  étudient votre candidature.
                </p>
              </div>
            )}

            {!editing ? (
              <>
                <SectionTitle icon={UserRound}>
                  Informations personnelles
                </SectionTitle>
                <div className="mb-6 grid gap-3 sm:grid-cols-2">
                  <InfoItem label="Téléphone">{saved.phone}</InfoItem>
                  <InfoItem label="Date de naissance">
                    {saved.birthDate && formatDate(saved.birthDate)}
                  </InfoItem>
                  <InfoItem label="Adresse">{saved.address}</InfoItem>
                  <InfoItem label="Ville">{saved.city}</InfoItem>
                </div>
                <SectionTitle icon={GraduationCap}>Parcours</SectionTitle>
                <div className="grid gap-3 sm:grid-cols-2">
                  <InfoItem label="Établissement">{saved.university}</InfoItem>
                  <InfoItem label="Niveau d'études">
                    {saved.studyLevel}
                  </InfoItem>
                  <InfoItem label="Filière / spécialité">
                    {saved.fieldOfStudy}
                  </InfoItem>
                  <InfoItem label="Profil LinkedIn">
                    {saved.linkedinUrl && (
                      <a
                        href={saved.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--figue)] hover:underline"
                      >
                        Voir le profil
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </InfoItem>
                  <InfoItem label="À propos de moi" wide>
                    {saved.bio && (
                      <p className="mb-0 whitespace-pre-line font-normal leading-relaxed">
                        {saved.bio}
                      </p>
                    )}
                  </InfoItem>
                </div>
              </>
            ) : (
              <>
                <SectionTitle icon={UserRound}>
                  Informations personnelles
                </SectionTitle>
                <div className="mb-6 grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Nom complet *"
                    required
                    minLength={2}
                    maxLength={100}
                    value={form.fullName}
                    onChange={set("fullName")}
                  />
                  <Input
                    label="Adresse e-mail"
                    value={profile.email}
                    disabled
                    title="L'adresse e-mail sert d'identifiant et ne peut pas être modifiée."
                  />
                  <Input
                    label="Téléphone"
                    type="tel"
                    icon={Phone}
                    placeholder="+216 20 123 456"
                    pattern="\+?[0-9 ]{8,20}"
                    title="8 à 20 chiffres, + autorisé au début"
                    value={form.phone}
                    onChange={set("phone")}
                  />
                  <Input
                    label="Date de naissance"
                    type="date"
                    max={new Date().toISOString().split("T")[0]}
                    value={form.birthDate}
                    onChange={set("birthDate")}
                  />
                  <Input
                    label="Adresse"
                    icon={MapPin}
                    placeholder="Rue, numéro, code postal"
                    maxLength={200}
                    value={form.address}
                    onChange={set("address")}
                  />
                  <Input
                    label="Ville"
                    placeholder="Ex. Tunis"
                    maxLength={80}
                    value={form.city}
                    onChange={set("city")}
                  />
                </div>

                <SectionTitle icon={GraduationCap}>Parcours</SectionTitle>
                <div className="mb-6 grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Établissement"
                    placeholder="Ex. ESPRIT, INSAT…"
                    maxLength={150}
                    value={form.university}
                    onChange={set("university")}
                  />
                  <label className="grid gap-2 text-sm font-semibold">
                    Niveau d'études
                    <select
                      className="h-12 rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--papier)] px-4 font-normal outline-none focus:border-[var(--figue)] focus:ring-4 focus:ring-[var(--figue-soft)]"
                      value={form.studyLevel}
                      onChange={set("studyLevel")}
                    >
                      <option value="">Non renseigné</option>
                      {studyLevels.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                      {form.studyLevel &&
                        !studyLevels.includes(form.studyLevel) && (
                          <option value={form.studyLevel}>
                            {form.studyLevel}
                          </option>
                        )}
                    </select>
                  </label>
                  <Input
                    label="Filière / spécialité"
                    placeholder="Ex. Génie logiciel"
                    maxLength={120}
                    value={form.fieldOfStudy}
                    onChange={set("fieldOfStudy")}
                  />
                  <Input
                    label="Profil LinkedIn"
                    type="url"
                    placeholder="https://www.linkedin.com/in/…"
                    maxLength={200}
                    value={form.linkedinUrl}
                    onChange={set("linkedinUrl")}
                  />
                  <label className="grid gap-2 text-sm font-semibold sm:col-span-2">
                    À propos de moi
                    <textarea
                      className={textareaClass}
                      maxLength={600}
                      placeholder="Quelques lignes sur vous, vos projets, ce que vous recherchez…"
                      value={form.bio}
                      onChange={set("bio")}
                    />
                    <span className="text-right text-xs font-normal text-[var(--olive-muted)]">
                      {form.bio.length} / 600
                    </span>
                  </label>
                </div>

                {formError && (
                  <p className="rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]">
                    {formError}
                  </p>
                )}
                <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={saving}
                    onClick={cancelEdit}
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    icon={Save}
                    loading={saving}
                    disabled={!dirty}
                  >
                    Enregistrer
                  </Button>
                </div>
              </>
            )}
          </Card>
        </form>
        <SkillsEditor
          details={profile.studentProfile}
          hasCv={Boolean(cv)}
          onSave={saveSkills}
          onReanalyze={handleReanalyze}
          reanalyzing={reanalyzing}
        />
        </div>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-title mb-0 text-xl font-extrabold">Votre CV</h2>
            <FileText className="text-[var(--corail)]" />
          </div>
          {cv ? (
            <div className="rounded-2xl bg-[var(--creme)] p-4">
              <strong className="block truncate text-sm">
                {cv.originalName}
              </strong>
              <span className="text-xs text-[var(--olive-muted)]">
                {Math.max(1, Math.round(cv.size / 1024))} Ko · enregistré
              </span>
              <Button
                type="button"
                variant="soft"
                icon={ExternalLink}
                className="mt-3 w-full"
                onClick={openCv}
              >
                Voir mon CV
              </Button>
            </div>
          ) : (
            <p className="text-sm text-[var(--olive-muted)]">
              Aucun CV enregistré. Déposez un PDF de 5 Mo maximum : il sera
              proposé par défaut lors de vos candidatures.
            </p>
          )}
          {cvError && (
            <p className="mt-3 rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]">
              {cvError}
            </p>
          )}
          <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--figue)] px-4 py-3 text-sm font-bold text-[var(--papier)]">
            <Upload size={17} />
            {cvBusy
              ? "Envoi et analyse en cours…"
              : cv
                ? "Remplacer le CV"
                : "Déposer mon CV"}
            <input
              type="file"
              name="cv"
              accept="application/pdf,.pdf"
              className="hidden"
              disabled={cvBusy}
              onChange={handleCv}
            />
          </label>
        </Card>
      </div>
      <RecommendationsSection />
      <Toast message={toast.message} variant={toast.variant} />
    </div>
  )
}
