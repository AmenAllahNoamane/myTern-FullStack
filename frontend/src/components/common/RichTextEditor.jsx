import { useEffect, useState } from "react"
import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Underline from "@tiptap/extension-underline"
import TextStyle from "@tiptap/extension-text-style"
import Color from "@tiptap/extension-color"
import {
  Bold,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Palette,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react"

// Couleurs de la charte graphique (les seules acceptées par le backend).
const COLORS = [
  { value: "#1A1A1A", label: "Noir" },
  { value: "#E65826", label: "Orange" },
  { value: "#173B57", label: "Bleu" },
  { value: "#502108", label: "Brun" },
  { value: "#17663A", label: "Vert" },
  { value: "#6B7280", label: "Gris" },
]

function ToolButton({ active, disabled, label, onClick, children }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`grid h-9 w-9 place-items-center rounded-lg transition disabled:opacity-35 ${
        active
          ? "bg-[var(--figue)] text-[var(--papier)]"
          : "text-[var(--encre)] hover:bg-[var(--figue-soft)]"
      }`}
    >
      {children}
    </button>
  )
}

const Separator = () => (
  <span className="mx-1 h-6 w-px self-center bg-[var(--border)]" />
)

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "",
  invalid = false,
}) {
  const [paletteOpen, setPaletteOpen] = useState(false)
  // Force le rafraîchissement de la barre d'outils (états actifs).
  const [, setTick] = useState(0)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        horizontalRule: false,
      }),
      Underline,
      TextStyle,
      Color,
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class: "rich-text min-h-48 px-4 py-3 outline-none",
        "aria-label": "Description de l'offre",
      },
    },
    onUpdate: ({ editor: instance }) => {
      onChange(instance.isEmpty ? "" : instance.getHTML())
    },
    onSelectionUpdate: () => setTick((tick) => tick + 1),
    onTransaction: () => setTick((tick) => tick + 1),
  })

  // Contenu chargé après coup (mode modification).
  useEffect(() => {
    if (!editor) return
    const current = editor.isEmpty ? "" : editor.getHTML()
    if ((value || "") !== current) {
      editor.commands.setContent(value || "", false)
    }
  }, [editor, value])

  if (!editor) return null

  const chain = () => editor.chain().focus()
  const activeColor = editor.getAttributes("textStyle").color

  return (
    <div
      className={`overflow-visible rounded-[var(--r-sm)] border bg-[var(--papier)] transition focus-within:border-[var(--figue)] focus-within:ring-4 focus-within:ring-[var(--figue-soft)] ${
        invalid ? "border-[#a32121] bg-[#fdf3f3]" : "border-[var(--border)]"
      }`}
    >
      <div
        role="toolbar"
        aria-label="Mise en forme"
        className="flex flex-wrap items-center gap-0.5 border-b border-[var(--border)] p-1.5"
      >
        <ToolButton
          label="Gras (Ctrl+B)"
          active={editor.isActive("bold")}
          onClick={() => chain().toggleBold().run()}
        >
          <Bold size={17} />
        </ToolButton>
        <ToolButton
          label="Italique (Ctrl+I)"
          active={editor.isActive("italic")}
          onClick={() => chain().toggleItalic().run()}
        >
          <Italic size={17} />
        </ToolButton>
        <ToolButton
          label="Souligné (Ctrl+U)"
          active={editor.isActive("underline")}
          onClick={() => chain().toggleUnderline().run()}
        >
          <UnderlineIcon size={17} />
        </ToolButton>
        <ToolButton
          label="Barré"
          active={editor.isActive("strike")}
          onClick={() => chain().toggleStrike().run()}
        >
          <Strikethrough size={17} />
        </ToolButton>

        <Separator />

        <div className="relative">
          <ToolButton
            label="Couleur du texte"
            active={paletteOpen}
            onClick={() => setPaletteOpen((open) => !open)}
          >
            <span className="relative">
              <Palette size={17} />
              <span
                className="absolute -bottom-1.5 left-0 h-1 w-full rounded-full"
                style={{ background: activeColor || "#1A1A1A" }}
              />
            </span>
          </ToolButton>
          {paletteOpen && (
            <div className="absolute left-0 top-11 z-20 flex gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--papier)] p-2 shadow-[var(--shadow-lift)]">
              {COLORS.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  title={color.label}
                  aria-label={`Couleur ${color.label}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (color.value === "#1A1A1A") chain().unsetColor().run()
                    else chain().setColor(color.value).run()
                    setPaletteOpen(false)
                  }}
                  className={`h-7 w-7 rounded-full border-2 transition hover:scale-110 ${
                    activeColor?.toLowerCase() === color.value.toLowerCase()
                      ? "border-[var(--encre)]"
                      : "border-white"
                  }`}
                  style={{ background: color.value }}
                />
              ))}
            </div>
          )}
        </div>

        <Separator />

        <ToolButton
          label="Sous-titre"
          active={editor.isActive("heading", { level: 3 })}
          onClick={() => chain().toggleHeading({ level: 3 }).run()}
        >
          <Heading2 size={17} />
        </ToolButton>
        <ToolButton
          label="Liste à puces"
          active={editor.isActive("bulletList")}
          onClick={() => chain().toggleBulletList().run()}
        >
          <List size={17} />
        </ToolButton>
        <ToolButton
          label="Liste numérotée"
          active={editor.isActive("orderedList")}
          onClick={() => chain().toggleOrderedList().run()}
        >
          <ListOrdered size={17} />
        </ToolButton>
        <ToolButton
          label="Citation"
          active={editor.isActive("blockquote")}
          onClick={() => chain().toggleBlockquote().run()}
        >
          <Quote size={17} />
        </ToolButton>

        <Separator />

        <ToolButton
          label="Effacer la mise en forme"
          onClick={() => chain().unsetAllMarks().clearNodes().run()}
        >
          <RemoveFormatting size={17} />
        </ToolButton>
        <ToolButton
          label="Annuler (Ctrl+Z)"
          disabled={!editor.can().undo()}
          onClick={() => chain().undo().run()}
        >
          <Undo2 size={17} />
        </ToolButton>
        <ToolButton
          label="Rétablir (Ctrl+Y)"
          disabled={!editor.can().redo()}
          onClick={() => chain().redo().run()}
        >
          <Redo2 size={17} />
        </ToolButton>
      </div>

      <div className="relative">
        {editor.isEmpty && placeholder && (
          <p className="pointer-events-none absolute left-4 top-3 mb-0 text-[var(--olive-muted)]/70">
            {placeholder}
          </p>
        )}
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
