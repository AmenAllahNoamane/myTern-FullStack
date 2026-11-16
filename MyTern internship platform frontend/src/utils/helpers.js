export const delay = (ms = 450) =>
  new Promise((resolve) => setTimeout(resolve, ms))
export const formatDate = (value) =>
  new Intl.DateTimeFormat("fr-TN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
export const cn = (...classes) => classes.filter(Boolean).join(" ")
export const getInitials = (name = "") =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
