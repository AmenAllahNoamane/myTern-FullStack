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
        ],
      },
    ],
  },
  { path: "*", lazy: lazy(() => import("../pages/public/NotFound")) },
])
