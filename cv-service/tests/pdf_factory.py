"""Génère de petits PDF texte (une page, Helvetica) pour les tests, sans dépendance."""


def _escape(line: str) -> str:
    return line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def make_pdf(lines: list[str]) -> bytes:
    ops = ["BT", "/F1 11 Tf", "14 TL", "50 790 Td"]
    ops += [f"({_escape(line)}) Tj T*" for line in lines]
    ops.append("ET")
    stream = "\n".join(ops).encode("cp1252")

    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
        b"/Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
        b"<< /Length %d >>\nstream\n" % len(stream) + stream + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    ]

    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += b"%d 0 obj\n" % number + body + b"\nendobj\n"

    xref = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objects) + 1)
    out += b"".join(b"%010d 00000 n \n" % offset for offset in offsets)
    out += b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (len(objects) + 1, xref)
    return bytes(out)


# CV en deux colonnes tel que pdfplumber le restitue : les lignes des deux colonnes se mélangent.
COLUMN_CV_LINES = [
    "Yassine Gharbi                              Étudiant ingénieur",
    "candidat@example.com | +216 00 000 000 | linkedin.com/in/exemple-candidat | github.com/exemple-candidat",
    "COMPÉTENCES                                 FORMATION",
    "TypeScript, Angular, Vue.js                 Licence en informatique - FST",
    "Prisma, JWT, GitHub                         2021 - 2024",
    "Spring Boot (Thymeleaf, MVC)                Cycle ingénieur en informatique - ENIT",
    "OCR avec Tesseract, Svelte                  2024 - présent",
    "EXPÉRIENCES                                 Baccalauréat mathématiques 2021",
    "Stage chez Vermeg (2025) : API REST en architecture MVC, Docker",
    "CERTIFICATIONS",
    "AWS Certified Cloud Practitioner",
    "Ville : Ariana",
]

SAMPLE_CV_LINES = [
    "Sarra Ben Ali - Etudiante en génie logiciel",
    "Adresse : Rue de la Liberté, Sousse",
    "Formation",
    "Licence en informatique de gestion - ISET Sousse (2024-2027)",
    "Compétences",
    "Langages : JavaScript, Python, C++, SQL",
    "Web : React, Node.js, Express.js, HTML5/CSS3, API REST",
    "Outils : Git, Docker, Figma, Postman",
    "Projets",
    "Application de gestion de stages avec MongoDB et tests unitaires Jest.",
    "Vue d'ensemble : travail en méthode Agile Scrum.",
]
