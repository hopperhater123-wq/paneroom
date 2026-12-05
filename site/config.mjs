// Paneroom – Website-Konfiguration
// SPDX-License-Identifier: AGPL-3.0-only
//
// Die einzige Stelle, an der Domain, Kontakt und Pflichtangaben stehen.
// Nach dem Domainkauf nur SITE_URL ändern und `npm run build` ausführen.
// Der Build schreibt dann auch die CNAME-Datei für GitHub Pages. Zurück: alte Adresse eintragen, neu bauen.

export const SITE_URL = "https://paneroom.com"; // ohne Schrägstrich am Ende. Rückweg: "https://hopperhater123-wq.github.io/paneroom"

export const REPO_URL = "https://github.com/hopperhater123-wq/paneroom";

// Kontakt. null = noch nicht eingerichtet. Dann zeigt die Seite einen Hinweis und den Weg über GitHub.
export const CONTACT_EMAIL = "hallo@paneroom.com"; // Cloudflare Email Routing leitet weiter

// security.txt (RFC 9116) verfällt an diesem Tag. Vorher um höchstens ein Jahr verlängern, sonst schlägt `npm run check` 30 Tage vorher an.
export const SECURITY_TXT_EXPIRES = "2027-11-30T23:00:00.000Z";

// Angaben für Impressum und Datenschutz. null = fehlt noch, die Seite markiert die Lücke sichtbar.
export const LEGAL = {
  name: "Kevin Schleibinger", // vollständiger Name der verantwortlichen Person oder Firma
  street: "St.-Veit-Str. 22", // ladungsfähige Anschrift: Straße und Hausnummer
  city: "81673 München", // PLZ und Ort
  country: "Deutschland",
  email: "hallo@paneroom.com", // E-Mail für das Impressum, darf CONTACT_EMAIL sein
  vatId: null,         // Umsatzsteuer-ID, falls vorhanden
  responsibleContent: null, // Verantwortlich für Inhalte, falls abweichend
  reviewed: false,     // true erst, wenn Impressum und Datenschutz rechtlich geprüft sind. Bis dahin steht dort „Entwurf“.
};
