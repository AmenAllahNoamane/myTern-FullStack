import AppLayout from "./AppLayout"
import { COMPANY_NAV } from "../utils/constants"

export default function CompanyLayout() {
  return <AppLayout role="company" nav={COMPANY_NAV} />
}
