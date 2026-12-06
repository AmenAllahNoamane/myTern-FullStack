import { useEffect, useState } from "react"
import {
  Building2,
  Camera,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  UserRound,
  Users,
} from "lucide-react"
import {
  getProfile,
  updateProfile,
  uploadAvatar,
} from "../../services/studentService"
import { Link } from "react-router"
import useAuth from "../../hooks/useAuth"
import PageHeader from "../../components/common/PageHeader"
import Card from "../../components/common/Card"
import Button from "../../components/common/Button"
import Input from "../../components/common/Input"
import Avatar from "../../components/common/Avatar"
import Skeleton from "../../components/common/Skeleton"
import Toast from "../../components/common/Toast"

const sizes = [
  "1 à 10 employés",
  "11 à 50 employés",
  "51 à 200 employés",
  "201 à 500 employés",
  "Plus de 500 employés",
]

const toForm = (profile) => {
  const company = profile.companyProfile || {}
  return {
    fullName: profile.fullName || "",
    companyName: company.companyName || "",
    sector: company.sector || "",
    size: company.size || "",
    city: company.city || "",
    address: company.address || "",
    phone: company.phone || "",
    website: company.website || "",
    description: company.description || "",
  }
}

// Champs pris en compte pour le taux de complétion.
const completionFields = [
  "sector",
  "size",
  "city",
  "address",
  "phone",
  "website",
  "description",
]

const fieldClass =
  "h-12 rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--papier)] px-4 font-normal outline-none focus:border-[var(--figue)] focus:ring-4 focus:ring-[var(--figue-soft)]"

function InfoItem({ icon: Icon, label, children, wide = false }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl bg-[var(--creme)] p-4 ${
        wide ? "sm:col-span-2" : ""
      }`}
    >
      <Icon size={18} className="mt-0.5 shrink-0 text-[var(--corail)]" />
      <div className="min-w-0">
        <span className="text-xs text-[var(--olive-muted)]">{label}</span>
        <div className="mt-1 break-words font-bold">
          {children || (
            <span className="font-normal italic text-[var(--olive-muted)]">
              Non renseigné
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default function CompanyProfile() {
  const { user, updateUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")
  const [logoBusy, setLogoBusy] = useState(false)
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

  const handleLogo = async (event) => {
    const file = event.target.files[0]
    event.target.value = ""
    if (!file) return
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return notify("Choisissez une image JPEG, PNG ou WebP.", "error")
    }
    if (file.size > 2 * 1024 * 1024) {
      return notify("L'image ne doit pas dépasser 2 Mo.", "error")
    }
    setLogoBusy(true)
    try {
      const response = await uploadAvatar(file)
      setProfile((current) => ({ ...current, avatarUrl: response.avatarUrl }))
      updateUser({ avatarUrl: response.avatarUrl })
      notify(response.message)
    } catch (err) {
      notify(err.message, "error")
    } finally {
      setLogoBusy(false)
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

  const saved = toForm(profile)
  const dirty = JSON.stringify(form) !== JSON.stringify(saved)
  const completion = Math.round(
    (completionFields.filter((field) => saved[field]).length /
      completionFields.length) *
      100,
  )

  return (
    <div className="page-shell page-content max-w-5xl">
      <PageHeader
        eyebrow="Votre compte"
        title="Profil de l'entreprise"
        description="Présentez votre entreprise : ces informations rassurent les candidats."
        action={
          user?.id && (
            <Link to={`/entreprises/${user.id}`}>
              <Button variant="soft" icon={ExternalLink}>
                Voir ma page publique
              </Button>
            </Link>
          )
        }
      />
      <form onSubmit={save}>
        <Card>
          <div className="mb-8 flex flex-col items-center gap-5 sm:flex-row">
            <label
              className="group relative cursor-pointer"
              title="Changer le logo"
            >
              <Avatar
                name={saved.companyName}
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
                disabled={logoBusy}
                onChange={handleLogo}
              />
            </label>
            <div className="flex-1 text-center sm:text-left">
              <h2 className="font-title mb-1 text-2xl font-extrabold">
                {saved.companyName}
              </h2>
              <p className="mb-2 flex items-center justify-center gap-2 text-sm text-[var(--olive-muted)] sm:justify-start">
                <Mail size={15} />
                {profile.email}
              </p>
              <p className="mb-0 text-xs text-[var(--olive-muted)]">
                {logoBusy
                  ? "Envoi du logo…"
                  : "Cliquez sur le logo pour le changer · JPEG, PNG ou WebP, 2 Mo max."}
              </p>
            </div>
            {!editing && (
              <Button
                type="button"
                variant="soft"
                icon={Pencil}
                onClick={() => setEditing(true)}
              >
                Modifier le profil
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
            </div>
          )}

          {!editing ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoItem icon={Building2} label="Secteur d'activité">
                {saved.sector}
              </InfoItem>
              <InfoItem icon={Users} label="Taille">
                {saved.size}
              </InfoItem>
              <InfoItem icon={MapPin} label="Adresse">
                {[saved.address, saved.city].filter(Boolean).join(", ")}
              </InfoItem>
              <InfoItem icon={Phone} label="Téléphone">
                {saved.phone}
              </InfoItem>
              <InfoItem icon={Globe} label="Site web">
                {saved.website && (
                  <a
                    href={saved.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--figue)] hover:underline"
                  >
                    {saved.website.replace(/^https?:\/\//, "")}
                    <ExternalLink size={14} />
                  </a>
                )}
              </InfoItem>
              <InfoItem icon={UserRound} label="Responsable du compte">
                {saved.fullName}
              </InfoItem>
              <InfoItem icon={Building2} label="Présentation" wide>
                {saved.description && (
                  <p className="mb-0 whitespace-pre-line font-normal leading-relaxed">
                    {saved.description}
                  </p>
                )}
              </InfoItem>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Nom de l'entreprise *"
                  required
                  minLength={2}
                  maxLength={120}
                  value={form.companyName}
                  onChange={set("companyName")}
                />
                <Input
                  label="Responsable du compte *"
                  required
                  minLength={2}
                  maxLength={100}
                  value={form.fullName}
                  onChange={set("fullName")}
                />
                <Input
                  label="Secteur d'activité"
                  placeholder="Ex. Services numériques"
                  maxLength={100}
                  value={form.sector}
                  onChange={set("sector")}
                />
                <label className="grid gap-2 text-sm font-semibold">
                  Taille
                  <select
                    className={fieldClass}
                    value={form.size}
                    onChange={set("size")}
                  >
                    <option value="">Non renseignée</option>
                    {sizes.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                    {form.size && !sizes.includes(form.size) && (
                      <option value={form.size}>{form.size}</option>
                    )}
                  </select>
                </label>
                <Input
                  label="Adresse"
                  icon={MapPin}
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
                <Input
                  label="Téléphone"
                  type="tel"
                  icon={Phone}
                  placeholder="+216 71 123 456"
                  pattern="\+?[0-9 ]{8,20}"
                  title="8 à 20 chiffres, + autorisé au début"
                  value={form.phone}
                  onChange={set("phone")}
                />
                <Input
                  label="Site web"
                  type="url"
                  icon={Globe}
                  placeholder="https://www.exemple.tn"
                  maxLength={200}
                  value={form.website}
                  onChange={set("website")}
                />
                <label className="grid gap-2 text-sm font-semibold sm:col-span-2">
                  Présentation de l'entreprise
                  <textarea
                    className="min-h-32 w-full rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--papier)] p-4 font-normal outline-none focus:border-[var(--figue)] focus:ring-4 focus:ring-[var(--figue-soft)]"
                    maxLength={1500}
                    placeholder="Activité, valeurs, ce que vous offrez aux stagiaires…"
                    value={form.description}
                    onChange={set("description")}
                  />
                  <span className="text-right text-xs font-normal text-[var(--olive-muted)]">
                    {form.description.length} / 1500
                  </span>
                </label>
              </div>

              {formError && (
                <p className="mt-4 rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]">
                  {formError}
                </p>
              )}
              <div className="mt-6 flex flex-col-reverse justify-end gap-3 sm:flex-row">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={saving}
                  onClick={() => {
                    setForm(saved)
                    setFormError("")
                    setEditing(false)
                  }}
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
      <Toast message={toast.message} variant={toast.variant} />
    </div>
  )
}
