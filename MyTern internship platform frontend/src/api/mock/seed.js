const ids = {
  student: "64a000000000000000000001",
  company: "64a000000000000000000002",
  otherCompany: "64a000000000000000000003",
}

const internshipId = (index) =>
  `64b${String(index).padStart(21, "0")}`
const applicationId = (index) =>
  `64c${String(index).padStart(21, "0")}`

const relativeDate = (days, hour = 12) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hour, 0, 0, 0)
  return date.toISOString()
}

const internship = (
  index,
  company,
  {
    title,
    description,
    missions,
    requirements,
    requiredSkills,
    type,
    domain,
    city,
    durationValue,
    durationUnit,
    deadlineDays,
    status = "active",
    publishedDays = -index,
  },
) => {
  const publishedAt = relativeDate(publishedDays)
  return {
    _id: internshipId(index),
    company,
    title,
    description,
    missions,
    requirements,
    requiredSkills,
    type,
    domain,
    city,
    durationValue,
    durationUnit,
    deadline: relativeDate(deadlineDays),
    status,
    publishedAt,
    createdAt: publishedAt,
    updatedAt: publishedAt,
  }
}

export function createSeed() {
  const users = [
    {
      _id: ids.student,
      fullName: "Nadia Exemple",
      email: "etudiant@demo.com",
      password: "Demo1234",
      role: "student",
      studentProfile: {
        currentCv: {
          storagePath: `profile-cvs/${ids.student}/cv-nadia.pdf`,
          originalName: "CV_Nadia_Exemple.pdf",
          mimeType: "application/pdf",
          size: 86,
          uploadedAt: relativeDate(-20),
        },
        skills: ["React", "JavaScript", "Figma", "SQL"],
      },
      isActive: true,
      createdAt: relativeDate(-120),
      updatedAt: relativeDate(-20),
    },
    {
      _id: ids.company,
      fullName: "Responsable Exemple",
      email: "entreprise@demo.com",
      password: "Demo1234",
      role: "company",
      companyProfile: {
        companyName: "Exemple SA",
        sector: "Technologies",
        size: "50–100",
        city: "Tunis",
        website: "https://example.test",
        description: "Entreprise technologique tunisienne.",
        logoPath: "",
      },
      isActive: true,
      createdAt: relativeDate(-180),
      updatedAt: relativeDate(-15),
    },
    {
      _id: ids.otherCompany,
      fullName: "Responsable Autre",
      email: "autre@demo.com",
      password: "Demo1234",
      role: "company",
      companyProfile: {
        companyName: "Autre SA",
        sector: "Services numériques",
        size: "10–25",
        city: "Sousse",
        website: "",
        description: "Une autre entreprise de démonstration.",
        logoPath: "",
      },
      isActive: true,
      createdAt: relativeDate(-160),
      updatedAt: relativeDate(-10),
    },
  ]

  const internships = [
    internship(1, ids.company, {
      title: "PFE Développement React",
      description: "Concevoir une interface métier moderne avec React.",
      missions: ["Développer des composants", "Participer aux revues de code"],
      requirements: ["Bonnes bases en JavaScript"],
      requiredSkills: ["React", "JavaScript", "Git"],
      type: "PFE",
      domain: "Web",
      city: "Tunis",
      durationValue: 6,
      durationUnit: "month",
      deadlineDays: 45,
    }),
    internship(2, ids.company, {
      title: "Stage Data Analyst",
      description: "Construire des tableaux de bord pour les équipes métier.",
      missions: ["Nettoyer les données", "Créer des visualisations"],
      requirements: ["Esprit analytique"],
      requiredSkills: ["Python", "SQL", "Power BI"],
      type: "Stage d'été",
      domain: "Data",
      city: "Sfax",
      durationValue: 12,
      durationUnit: "week",
      deadlineDays: 38,
    }),
    internship(3, ids.company, {
      title: "PFE Application mobile Flutter",
      description: "Développer une application mobile destinée aux étudiants.",
      missions: ["Intégrer les écrans", "Consommer une API REST"],
      requirements: ["Connaissance de la programmation orientée objet"],
      requiredSkills: ["Flutter", "Dart", "Git"],
      type: "PFE",
      domain: "Mobile",
      city: "Bizerte",
      durationValue: 5,
      durationUnit: "month",
      deadlineDays: 52,
    }),
    internship(4, ids.company, {
      title: "Stage Cybersécurité",
      description: "Participer à l'analyse et au suivi des alertes de sécurité.",
      missions: ["Analyser les alertes", "Documenter les incidents"],
      requirements: ["Bases solides en réseaux"],
      requiredSkills: ["Linux", "Réseaux", "Python"],
      type: "Stage d'été",
      domain: "Cybersécurité",
      city: "Tunis",
      durationValue: 8,
      durationUnit: "week",
      deadlineDays: 30,
    }),
    internship(5, ids.company, {
      title: "PFE DevOps et Cloud",
      description: "Automatiser le déploiement de services conteneurisés.",
      missions: ["Créer des pipelines CI/CD", "Superviser les déploiements"],
      requirements: ["Pratique de Linux"],
      requiredSkills: ["Docker", "Linux", "Git"],
      type: "PFE",
      domain: "Cloud",
      city: "Sousse",
      durationValue: 6,
      durationUnit: "month",
      deadlineDays: 60,
    }),
    internship(6, ids.company, {
      title: "Stage UI UX",
      description: "Prototyper des parcours simples et accessibles.",
      missions: ["Créer des prototypes", "Préparer des tests utilisateurs"],
      requirements: ["Portfolio demandé"],
      requiredSkills: ["Figma", "UI Design"],
      type: "Stage d'été",
      domain: "Design",
      city: "Tunis",
      durationValue: 10,
      durationUnit: "week",
      deadlineDays: 25,
    }),
    internship(7, ids.company, {
      title: "Ancien stage Front-end",
      description: "Offre fermée conservée pour tester les statuts.",
      missions: [],
      requirements: [],
      requiredSkills: ["HTML", "CSS"],
      type: "Stage d'été",
      domain: "Web",
      city: "Tunis",
      durationValue: 6,
      durationUnit: "week",
      deadlineDays: 20,
      status: "closed",
    }),
    internship(8, ids.otherCompany, {
      title: "PFE Intelligence artificielle",
      description: "Expérimenter un modèle de classification de documents.",
      missions: ["Préparer les données", "Évaluer les modèles"],
      requirements: ["Bases en statistiques"],
      requiredSkills: ["Python", "Machine Learning"],
      type: "PFE",
      domain: "IA",
      city: "Sousse",
      durationValue: 6,
      durationUnit: "month",
      deadlineDays: 50,
    }),
    internship(9, ids.otherCompany, {
      title: "Stage Développement Node.js",
      description: "Participer au développement de services backend.",
      missions: ["Développer des endpoints", "Écrire des tests"],
      requirements: ["Connaissance de JavaScript"],
      requiredSkills: ["Node.js", "MongoDB", "JavaScript"],
      type: "Stage d'été",
      domain: "Web",
      city: "Sfax",
      durationValue: 12,
      durationUnit: "week",
      deadlineDays: 42,
    }),
    internship(10, ids.otherCompany, {
      title: "PFE Réseaux et supervision",
      description: "Mettre en place un tableau de bord de supervision réseau.",
      missions: ["Configurer la collecte", "Créer les alertes"],
      requirements: ["Connaissances TCP/IP"],
      requiredSkills: ["Réseaux", "Linux"],
      type: "PFE",
      domain: "Réseaux",
      city: "Tunis",
      durationValue: 5,
      durationUnit: "month",
      deadlineDays: 47,
    }),
    internship(11, ids.otherCompany, {
      title: "Stage QA logiciel",
      description: "Contribuer à la qualité d'une plateforme numérique.",
      missions: ["Écrire des scénarios", "Automatiser des tests"],
      requirements: ["Rigueur et curiosité"],
      requiredSkills: ["Tests", "Selenium"],
      type: "Stage d'été",
      domain: "Qualité",
      city: "Bizerte",
      durationValue: 8,
      durationUnit: "week",
      deadlineDays: 34,
    }),
    internship(12, ids.otherCompany, {
      title: "Stage expiré en développement web",
      description: "Offre expirée conservée pour tester le filtrage.",
      missions: ["Intégrer des pages"],
      requirements: [],
      requiredSkills: ["HTML", "CSS"],
      type: "Stage d'été",
      domain: "Web",
      city: "Sousse",
      durationValue: 6,
      durationUnit: "week",
      deadlineDays: -3,
      publishedDays: -30,
    }),
  ]

  const statuses = [
    "pending",
    "preselected",
    "accepted",
    "rejected",
    "cancelled",
  ]
  const applications = statuses.map((status, index) => {
    const appliedAt = relativeDate(-10 + index)
    const changedAt = relativeDate(-5 + index)
    return {
      _id: applicationId(index + 1),
      student: ids.student,
      internship: internshipId(index + 1),
      company: ids.company,
      cvSnapshot: {
        storagePath: `application-cvs/${ids.student}/seed-${index + 1}.pdf`,
        originalName: "CV_Nadia_Exemple.pdf",
        mimeType: "application/pdf",
        size: 86,
        source: "profile",
      },
      status,
      statusHistory: [
        {
          status: "pending",
          changedAt: appliedAt,
          changedBy: ids.student,
        },
        ...(status === "pending"
          ? []
          : [
              {
                status,
                changedAt,
                changedBy: ids.company,
              },
            ]),
      ],
      appliedAt,
      statusUpdatedAt: status === "pending" ? appliedAt : changedAt,
      createdAt: appliedAt,
      updatedAt: status === "pending" ? appliedAt : changedAt,
    }
  })

  return { users, internships, applications }
}

export const seedIds = ids
