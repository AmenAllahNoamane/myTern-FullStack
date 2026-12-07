import { createBrowserRouter } from "react-router"
import PublicLayout from "../layouts/PublicLayout"
import StudentLayout from "../layouts/StudentLayout"
import CompanyLayout from "../layouts/CompanyLayout"
import ProtectedRoute from "./ProtectedRoute"

const lazy = (loader) => async () => {
  const module = await loader()
  return { Component: module.default }
}

function StudentGuard() {
  return <ProtectedRoute role="student" />
}

function CompanyGuard() {
  return <ProtectedRoute role="company" />
}

export const router = createBrowserRouter([
  {
    Component: PublicLayout,
    children: [
      { index: true, lazy: lazy(() => import("../pages/public/Landing")) },
      { path: "connexion", lazy: lazy(() => import("../pages/auth/Login")) },
      {
        path: "inscription",
        lazy: lazy(() => import("../pages/auth/Register")),
      },
      {
        path: "mot-de-passe-oublie",
        lazy: lazy(() => import("../pages/auth/ForgotPassword")),
      },
      {
        path: "reinitialiser-mot-de-passe",
        lazy: lazy(() => import("../pages/auth/ResetPassword")),
      },
      {
        path: "entreprises/:id",
        lazy: lazy(() => import("../pages/public/CompanyPage")),
      },
    ],
  },
  {
    Component: StudentGuard,
    children: [
      {
        path: "etudiant",
        Component: StudentLayout,
        children: [
          {
            index: true,
            lazy: lazy(() => import("../pages/student/Dashboard")),
          },
          {
            path: "profil",
            lazy: lazy(() => import("../pages/student/Profile")),
          },
          {
            path: "offres",
            lazy: lazy(() => import("../pages/student/Offers")),
          },
          {
            path: "offres/:id",
            lazy: lazy(() => import("../pages/student/OfferDetails")),
          },
          {
            path: "candidatures",
            lazy: lazy(() => import("../pages/student/Applications")),
          },
          {
            path: "candidatures/:id",
            lazy: lazy(() => import("../pages/student/ApplicationDetails")),
          },
          {
            path: "favoris",
            lazy: lazy(() => import("../pages/student/Favorites")),
          },
          {
            path: "competences",
            lazy: lazy(() => import("../pages/student/SkillTrends")),
          },
          {
            path: "notifications",
            lazy: lazy(() => import("../pages/shared/Notifications")),
          },
        ],
      },
    ],
  },
  {
    Component: CompanyGuard,
    children: [
      {
        path: "entreprise",
        Component: CompanyLayout,
        children: [
          {
            index: true,
            lazy: lazy(() => import("../pages/company/Dashboard")),
          },
          {
            path: "offres",
            lazy: lazy(() => import("../pages/company/MyOffers")),
          },
          {
            path: "offres/nouvelle",
            lazy: lazy(() => import("../pages/company/OfferForm")),
          },
          {
            path: "offres/:id",
            lazy: lazy(() => import("../pages/company/OfferDetails")),
          },
          {
            path: "offres/:id/modifier",
            lazy: lazy(() => import("../pages/company/OfferForm")),
          },
          {
            path: "profil",
            lazy: lazy(() => import("../pages/company/Profile")),
          },
          {
            path: "candidatures",
            lazy: lazy(() => import("../pages/company/Applications")),
          },
          {
            path: "candidatures/:id",
            lazy: lazy(() => import("../pages/company/CandidateDetails")),
          },
          {
            path: "stagiaires",
            lazy: lazy(() => import("../pages/company/Interns")),
          },
          {
            path: "notifications",
            lazy: lazy(() => import("../pages/shared/Notifications")),
          },
        ],
      },
    ],
  },
  { path: "*", lazy: lazy(() => import("../pages/public/NotFound")) },
])
