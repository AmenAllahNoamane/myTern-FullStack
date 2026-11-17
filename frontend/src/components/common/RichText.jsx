import DOMPurify from "dompurify"

// Mêmes règles que le backend : seule la mise en forme de l'éditeur passe.
const CONFIG = {
  ALLOWED_TAGS: [
    "p",
    "br",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "h2",
    "h3",
    "ul",
    "ol",
    "li",
    "blockquote",
    "span",
  ],
  ALLOWED_ATTR: ["style"],
}

const looksLikeHtml = (value) => /<\/?[a-z][\s\S]*>/i.test(value)

// Affiche une description riche, ou un ancien texte brut tel quel.
export default function RichText({ html, className = "" }) {
  if (!html) return null

  if (!looksLikeHtml(html)) {
    return (
      <p className={`whitespace-pre-line leading-relaxed ${className}`}>
        {html}
      </p>
    )
  }

  return (
    <div
      className={`rich-text ${className}`}
      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html, CONFIG) }}
    />
  )
}
