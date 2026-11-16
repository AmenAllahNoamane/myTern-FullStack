import AppLayout from "./AppLayout"
import { STUDENT_NAV } from "../utils/constants"

export default function StudentLayout() {
  return <AppLayout role="student" nav={STUDENT_NAV} />
}
