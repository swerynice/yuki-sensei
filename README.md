# 先 Yuki-sensei – Reise-Japanisch sprechen lernen

Ein kostenloser Sprach-Tutor im Browser: Yuki spricht Japanisch mit dir, erklärt auf Englisch, spielt Situationen mit dir durch (Restaurant, Allergien, Bahn, Pokémon-Karten …) und fragt dich ab, bis die Phrasen sitzen.

**👉 Loslegen:** die GitHub-Pages-Adresse dieses Repos öffnen (Chrome, Edge oder Opera am PC, mit Kopfhörern).

## So funktioniert's

1. **Account anlegen:** Benutzername + 6-stelliger Code, keine E-Mail.
2. **Kostenlosen Gemini-Key eintragen:** [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → „Create API key“. Jeder nutzt seinen eigenen.
3. **Lektion wählen → Start → reden.**

Jede Lektion (15–20 Min.) läuft so ab: Wiederholung, neue Phrasen (die Liste ist verdeckt, du sollst dich erinnern), Hörtraining, Rollenspiel und ein Abschlusstest mit Punktzahl. Danach bekommst du automatisch einen **Lernzettel** (als PDF speicherbar) mit deinen Fehlern und einem Selbsttest.

Alle Phrasen kommen in die **Spaced Repetition** (1 → 3 → 7 → 14 → 30 Tage). Fang deshalb jeden Tag mit **🔁 Wiederholen** an.

Unter **👥 Freunde** siehst du, wer wie weit ist.

## Lehrplan

24 Lektionen in 6 Phasen, bis Oktober 2027:
1. Grundlagen
2. Essen & Restaurant
3. Unterwegs
4. Shopping & Hobbys
5. Smalltalk
6. Notfälle

Außerdem gibt es eine **Allergie-Karte** zum Vorzeigen im Restaurant.

## Technik

- Reine statische Web-App in `docs/`, gehostet über GitHub Pages.
- Sprache: Gemini Live API (`gemini-3.8-live`), direkt aus dem Browser mit dem eigenen Key des Nutzers.
- Accounts und Fortschritt: Supabase. Die Tabellen sind gesperrt, Zugriff gibt es nur über `yuki_*`-Funktionen mit Session-Token. Codes werden mit bcrypt gehasht, nach 5 Fehlversuchen ist der Account 15 Minuten gesperrt.
- Lokal starten: `npm run dev` → http://localhost:5173
- Lehrplan ändern: `docs/js/lessons.js`, danach `npm run sheets` für die Downloads.

Hinweis: Im kostenlosen Gemini-Tarif darf Google die Gespräche zur Verbesserung seiner Modelle nutzen.
