import AppLayout from "./AppLayout"
import { FavoritesProvider } from "../context/FavoritesContext"
import { STUDENT_NAV } from "../utils/constants"

export default function StudentLayout() {
  return (
    <FavoritesProvider>
      <AppLayout role="student" nav={STUDENT_NAV} />
    </FavoritesProvider>
  )
}
