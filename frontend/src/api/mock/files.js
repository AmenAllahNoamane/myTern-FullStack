const MAX_CV_SIZE = 5_242_880
const blobs = new Map()

function placeholderPdf() {
  return new Blob(
    [
      "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF",
    ],
    { type: "application/pdf" },
  )
}

export function storeFile(path, file) {
  blobs.set(path, file instanceof Blob ? file : placeholderPdf())
}

export function getFile(path) {
  if (!blobs.has(path)) blobs.set(path, placeholderPdf())
  return blobs.get(path)
}

export function resetFiles() {
  blobs.clear()
}

export async function validatePdf(file, { requiredMessage }) {
  if (!(file instanceof Blob)) {
    return { status: 400, message: requiredMessage }
  }
  if (file.size > MAX_CV_SIZE) {
    return {
      status: 400,
      message: "Le fichier dépasse la taille maximale autorisée de 5 Mo.",
    }
  }
  const name = file.name || ""
  if (
    file.type !== "application/pdf" ||
    !name.toLowerCase().endsWith(".pdf")
  ) {
    return { status: 400, message: "Seuls les fichiers PDF sont autorisés." }
  }
  const signature = new TextDecoder().decode(
    await file.slice(0, 5).arrayBuffer(),
  )
  if (signature !== "%PDF-") {
    return {
      status: 400,
      message: "Le fichier fourni n'est pas un PDF valide.",
    }
  }
  return null
}

export { MAX_CV_SIZE }
