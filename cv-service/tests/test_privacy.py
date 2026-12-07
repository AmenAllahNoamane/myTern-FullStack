import pytest

from app.privacy import EMAIL_TOKEN, LINK_TOKEN, PHONE_TOKEN, redact_contacts


@pytest.mark.parametrize(
    "email",
    ["candidate.one@example.com", "c.exemple+stage@etudiants.example.com", "CONTACT@Example.TN"],
)
def test_emails_are_masked(email):
    assert redact_contacts(f"Email : {email} | Tunis") == f"Email : {EMAIL_TOKEN} | Tunis"


@pytest.mark.parametrize(
    "phone",
    [
        "+216 00 000 000",
        "00 000 000",
        "00.000.000",
        "00-000-000",
        "0021600000000",
        "06 12 34 56 78",
        "+33 6 12 34 56 78",
    ],
)
def test_phones_are_masked(phone):
    assert redact_contacts(f"Tél : {phone}") == f"Tél : {PHONE_TOKEN}"


@pytest.mark.parametrize(
    "text",
    [
        "Licence 2024-2027",
        "Master 2019 - 2022",
        "Diplômé le 12.05.2024",
        "Stage 05.2023-06.2024",
        "2020 2021 2022",
        "Adresse : 1002 Tunis",
        "Moyenne 15.5 / 20",
        "Promotion 2024",
    ],
)
def test_dates_and_numbers_are_kept(text):
    assert redact_contacts(text) == text


@pytest.mark.parametrize(
    "link",
    [
        "https://www.linkedin.com/in/exemple-candidat/",
        "linkedin.com/in/exemple-candidat",
        "tn.linkedin.com/in/exemple-candidat",
        "lnkd.in/abc123",
        "https://github.com/exemple-candidat/mytern",
        "github.com/exemple-candidat",
        "https://exemple-candidat.github.io",
    ],
)
def test_profile_links_are_masked(link):
    assert redact_contacts(f"Profil : {link} - Sousse") == f"Profil : {LINK_TOKEN} - Sousse"


def test_skill_names_and_other_links_are_kept():
    text = "Outils : GitHub, LinkedIn Learning. Portfolio : https://sarra.dev"
    assert redact_contacts(text) == text


def test_full_header():
    header = (
        "Sarra Ben Ali | sarra@example.com | +216 00 000 000 | "
        "linkedin.com/in/exemple-candidat | github.com/exemple-candidat | Sousse"
    )
    assert redact_contacts(header) == (
        f"Sarra Ben Ali | {EMAIL_TOKEN} | {PHONE_TOKEN} | {LINK_TOKEN} | {LINK_TOKEN} | Sousse"
    )
