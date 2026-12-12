# MaterialLoop

Marketplace pentru materiale de construcții rămase — cumpără, vinde sau oferă gratuit, în toată România.

Aplicație **web + mobil** pe un singur codebase: **Expo (React Native) + Expo Router**, cu backend țintă **Supabase**.

## Ce există în v1 (Phase 1)

- Autentificare email/parolă (demo local) + buton Google (activ după credențiale)
- Profil utilizator (locație pe județ/localitate, fără adresă exactă publică; telefon mobil cu verificare SMS)
- Categorii ierarhice de materiale
- Creare / editare / status anunțuri (draft, activ, rezervat, vândut, oferit, șters)
- Fotografii multiple, cantități zecimale, gratuit / negociabil
- Căutare națională: text, categorie, județ, localitate, rază, doar gratuite
- Favorite, pagină detaliu, profil vânzător
- Termeni & siguranță
- Schema SQL România-wide (țară → județ → localitate) pregătită pentru Supabase

Mesagerie, review-uri, admin, hartă interactivă: etapele următoare.

## Rulare locală

```bash
npm install
npm run web          # http://localhost:8081
npm start            # Expo Go pe telefon
```

Fără variabile Supabase, aplicația pornește în **mod demonstrație** (date pe dispozitiv).

Cont demo: `demo@materialloop.ro` / `demo1234`  
Cont admin demo: `admin@materialloop.ro` / `demo1234` (tab **Admin**)

## Publicare — GDPR / legal

Înainte de lansare publică:

1. Completează identitatea operatorului în `lib/legal/operator.ts` (`companyName`, `cui`, `address`).
2. Verifică paginile `/legal/privacy`, `/legal/cookies`, `/legal/terms`, `/legal/safety` (EN + RO) pe web: `https://materialloop.website/legal/privacy`.
3. Bannerul de cookie-uri apare la prima vizită; preferințele se pot redeschide din Profil sau din Politica de cookie-uri.
4. Ștergerea contului există deja în Profil (cerință store / GDPR).

## Publicare Google Play (EAS)

Config: `eas.json` (profil `production` → `.aab`) + `app.json` (`ro.materialloop.app`).

```bash
npx eas-cli login
npx eas-cli init                 # setează projectId real în app.json
npx eas-cli build --platform android --profile production
npx eas-cli submit --platform android --latest
```

Checklist Play Console (în afara repo-ului):

1. Cont developer verificat + app creată cu package `ro.materialloop.app`
2. Store listing: titlu, descriere scurtă/lungă, screenshot-uri telefon, icon 512
3. Privacy policy URL: `https://materialloop.website/legal/privacy`
4. Data safety: location, photos, account info (app-collected, not sold)
5. Ads: **No** (AD_ID e blocat în `app.json`)
6. Content rating + target audience
7. Prima încărcare pe track **Internal testing** / draft (vezi `eas.json` → submit.production)

## Conectare Supabase

1. Creează un proiect pe [supabase.com](https://supabase.com) (sau folosește cel legat).
2. Aplică migrările: `npx supabase link --project-ref <ref>` apoi `npx supabase db push --linked`.
3. Copiază URL + anon key în `.env`:

```bash
cp .env.example .env
```

4. Reactivează aplicația. Cu `EXPO_PUBLIC_SUPABASE_*` setate, Auth + anunțuri folosesc cloud-ul (nu demo local).
5. Pentru un **feed de anunțuri-exemplu** (surplus / leftover) până apar vânzători reali: aplică migrarea `017_seed_sample_flags.sql`, apoi rulează (service role):

```bash
# PowerShell
$env:SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="your_service_role_key"
npm run seed:samples
```

`seed:samples` regenerează catalogul pe județe (`data/seed-county.catalog.json`: 1–3 anunțuri/județ) plus catalogul Bihor, creează **utilizatori fake** (`profiles.is_seed`) și anunțuri **deja oferite** (`sold` / `given_away`, `is_seed=true`).

Fake-urile **apar în Home/Search** ca „Exemplu / deja oferit”, dar **contactul e dezactivat**. Anunțurile reale `sold`/`given_away` **nu** apar în feed (doar cele `active`). În Admin vezi clar fake vs reali. Ștergere ulterioară:

```sql
delete from listing_photos where listing_id in (select id from listings where is_seed);
delete from listings where is_seed;
delete from profiles where is_seed;
-- apoi șterge userii Auth seed din Dashboard dacă e nevoie
```

6. Pentru **WhatsApp săptămânal cu statistici** (gratis, fără SMTP — [CallMeBot](https://www.callmebot.com/blog/free-api-whatsapp-messages/)):
   1. Adaugă în contacte numărul CallMeBot și trimite mesajul de activare (vezi ghidul de pe site) — primești un `apikey`.
   2. Deploy: `npx supabase functions deploy stats-email --no-verify-jwt`
   3. Setează secrets (telefon în format internațional, fără `+`, ex. `407xxxxxxxx`):

```bash
npx supabase secrets set STATS_CRON_SECRET=long-random CALLMEBOT_PHONE=407xxxxxxxx CALLMEBOT_APIKEY=your_apikey
```

   - Test manual:

```bash
curl -X POST "$env:EXPO_PUBLIC_SUPABASE_URL/functions/v1/stats-email" -H "x-stats-cron-secret: YOUR_SECRET"
```

   - Programează săptămânal (luni ~07:00 Europe/Bucharest): Supabase Dashboard → Edge Functions → `stats-email` → Schedules, cron `0 5 * * 1` (05:00 UTC), header `x-stats-cron-secret`.
   - În Admin, **Vândute / Oferite gratuit** numără doar anunțurile **reale** (fără seed).

7. Pentru **verificare telefon (SMS)**: Authentication → Providers → Phone → activează un provider SMS (Twilio / MessageBird etc.). Fără SMS provider, OTP-ul nu ajunge pe telefon real; în **mod demo** folosește codul `123456`.
8. Pentru **ștergere cont** (hard delete Auth): deploy Edge Function-ul din repo:
   `npx supabase functions deploy delete-account`
   (necesită proiect link-uit). Fără el, app-ul face un soft-delete (profil dezactivat + anunțuri ascunse) și te deconectează.
9. Pentru **roluri / admin** pe Supabase: aplică migrările `008`–`013` (catalog `roles` + ads marketing), apoi:
   `update profiles set roles = array['user','admin'] where email = 'you@example.com';`
   Rolurile și entitlement-urile se editează din panoul Admin → Roles.
   Accesul UI/API se controlează prin **entitlements** acțiune-cu-acțiune (`lib/entitlements.ts`).
10. **Abuse protection** (migrare `022_abuse_protection.sql` + `supabase/config.toml`):
    - DB rate limits: max 5 listing creates / hour, 30 messages / minute, 10 conversation starts / hour (per user).
    - RLS blocks deactivated writers; conversation inserts must match the listing’s real seller + active organic listing.
    - Anon role cannot select `profiles.email` / `phone` / `phone_verified_at`.
    - Sync hosted Auth settings with local config: Dashboard → **Authentication** → **Rate Limits** → sign-in/sign-up **10 / 5 min / IP**; email send minimum interval **60s**.
    - CAPTCHA is off for now. Next anti-farming step when ready: enable email confirmations (`enable_confirmations`) and/or Cloudflare Turnstile in Dashboard → Auth → Bot and Abuse Protection.
    - After pulling edge changes, redeploy: `npx supabase functions deploy delete-account` and `npx supabase functions deploy stats-email --no-verify-jwt`.
11. **Alerte anunțuri pe județ** (email + push — migrări `023`–`024`, Edge Function `notify-new-listing`):
    - Când un anunț organic devine `active`, utilizatorii din **același județ** (prefix `city_id`) primesc alertă pe canalele activate în Profil → Editează profil.
    - Email folosește un **provider schimbabil** (implicit **Resend** free tier; poți trece pe SMTP fără schimbări de logică).
    - Limite anti-overuse (sub ~100/zi și ~3000/lună Resend): `EMAIL_DAY_LIMIT=80`, `EMAIL_MONTH_LIMIT=2800`, `EMAIL_MAX_PER_LISTING=40`, `EMAIL_MAX_PER_USER_PER_DAY=5`.
    - Deploy:

```bash
npx supabase db push
npx supabase functions deploy notify-new-listing --no-verify-jwt
# Paste your real Resend key (starts with re_) in place of PASTE_RESEND_KEY.
# No verified domain: From = onboarding@resend.dev, Reply-To = your real inbox.
# Resend only delivers to your Resend account email until a domain is verified.
npx supabase secrets set EMAIL_PROVIDER=resend RESEND_API_KEY=PASTE_RESEND_KEY EMAIL_FROM="MaterialLoop <onboarding@resend.dev>" EMAIL_REPLY_TO="mada.petru@digitalexplorer.ro"
```

    - Test drain queue / cron (recomandat la 1–2 min):

```bash
curl -X POST "$env:EXPO_PUBLIC_SUPABASE_URL/functions/v1/notify-new-listing" -H "x-listing-alert-secret: YOUR_SECRET"
```

    - Schimbă pe SMTP (Brevo / SendGrid / SES / propriu):

```bash
npx supabase secrets set EMAIL_PROVIDER=smtp SMTP_HOST=smtp.example.com SMTP_PORT=587 SMTP_USER=… SMTP_PASS=… EMAIL_FROM="MaterialLoop <alerts@yourdomain.ro>"
```

    - Push: necesită development/production build (`expo-notifications`); pe web nu se înregistrează token. Rebuild nativ după adăugarea pluginului.
    - **Emailuri de sărbători** (migrări `029`–`030`, Edge Function `holiday-campaign`): la Crăciun / An Nou / Paște ortodox / 1 Dec / 1 Mai, sistemul trimite șablonul activ din Marketing tuturor utilizatorilor reali (non-seed) până la cota free-tier; continuă în zilele următoare (fereastră 14 zile). Admin → Marketing arată data următoare și zilele rămase.

```bash
npx supabase functions deploy holiday-campaign --no-verify-jwt
npx supabase secrets set HOLIDAY_CAMPAIGN_SECRET=long-random
# Cron zilnic ~12:05 Europe/Bucharest (ex. 10:05 UTC iarna):
# curl -X POST "$SUPABASE_URL/functions/v1/holiday-campaign" -H "x-holiday-campaign-secret: $HOLIDAY_CAMPAIGN_SECRET"
```

    - Admin → Marketing (sau Utilizatori) arată analytics email: provider, From, cotă free-tier rămasă, volum pe sursă, ultimele trimiteri (migrare `026`+`029`). `email_delivery_settings` From (production already set):

```sql
update email_delivery_settings
set provider = 'resend',
    from_email = 'MaterialLoop <onboarding@resend.dev>',
    notes = 'From: onboarding@resend.dev · Reply-To: mada.petru@digitalexplorer.ro',
    updated_at = now()
where id = 1;
```

    - **Vercel:** nu pune `EMAIL_FROM` / `RESEND_*` acolo — trimiterile rulează pe **Supabase Edge Functions**, nu pe Vercel. Pe Vercel rămân doar `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

## Deploy web (Vercel) — Preview → Production

Supabase găzduiește Auth/DB; UI-ul Expo web se publică pe Vercel. Repo-ul e deja legat de GitHub (`MadaPetru/material-loop`); **nu** duplica `vercel deploy` în GitHub Actions — Vercel face Preview + Production din Git.

### Flux recomandat (best practice)

1. **Local** — `npx expo start --web` / `npm run typecheck`
2. **Preview** — deschide un **Pull Request** (sau `git push` pe un branch ≠ `main`). Vercel creează un URL de tip `https://material-loop-….vercel.app`. Testezi acolo.
3. **CI** — GitHub Action `CI` rulează `npm run typecheck` pe PR (vezi `.github/workflows/ci.yml`).
4. **Production** — după ce Preview e OK, **merge pe `main`**. Vercel promovează automat pe `materialloop.website` / `materialloop.vercel.app`.

Alternativ, Preview din CLI (fără `--prod`):

```bash
npx vercel
```

Production doar când ești gata:

```bash
npx vercel --prod
```

### Checklist Vercel (recomandări dashboard)

1. **Speed Insights** — activat în cod (`@vercel/speed-insights` + `VercelInsights`). În dashboard: Project → **Speed Insights** → Enable (dacă apare încă recomandarea).
2. **Web Analytics** — deja în app (`@vercel/analytics`); confirmă Enable în Project → **Analytics**.
3. **BotID** ([docs](https://vercel.com/docs/botid/get-started)) — client `initBotId` + serverless `POST /api/botid/check` (Basic e gratis). Gate pe **signup** și **publicare anunț** (web pe Vercel). În dashboard: Project → **Firewall** → Rules → enable **Vercel BotID Deep Analysis** doar pe Pro (opțional, costă).
4. **Deployment Protection** (recomandat pentru Preview): Settings → **Deployment Protection** → Standard Protection / Vercel Authentication pe **Preview**, ca URL-urile de PR să nu fie publice fără login Vercel.
5. Environment Variables (Preview **și** Production):
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`

### Auth pe Preview URLs

În Supabase Dashboard → Authentication → URL Configuration, adaugă (wildcard):

- `https://*-madapetrus-projects.vercel.app/**`
- `https://material-loop-*-madapetrus-projects.vercel.app/**`

Aceleași pattern-uri sunt în `supabase/config.toml` (`additional_redirect_urls`). După schimbarea Edge CORS, redeploy:

```bash
npx supabase functions deploy delete-account
npx supabase functions deploy stats-email --no-verify-jwt
npx supabase functions deploy notify-new-listing --no-verify-jwt
npx supabase functions deploy holiday-campaign --no-verify-jwt
```

Google OAuth: Console Google nu acceptă wildcard ușor pe redirect URIs — pe Preview poți testa cu email/parolă, sau adaugi manual URL-ul Preview ca Authorized origin când e nevoie.

Build local: `npm run export:web` → folder `dist/`.

---

## Google Sign-In — ce îmi dai, când și cum obții credențialele

Nu ai nevoie de Google acum ca să rulezi v1. Activează Google **după** ce ai un proiect Supabase.

### Ce îmi (sau proiectului) trebuie

| Valoare | Unde se pune | Cine o vede |
| --- | --- | --- |
| **Google Client ID** (Web) | Supabase → Authentication → Providers → Google | Admin Supabase |
| **Google Client Secret** | Același ecran Supabase (secret) | Doar tu / Supabase |
| Opțional: iOS Client ID / Android Client ID | Google Cloud + Expo `app.json` | Pentru store builds native |

**Nu** pune Client Secret în repo, în `.env` public, sau în chat. Secretul rămâne doar în dashboard-ul Supabase.

După ce le configurezi în Supabase, spune-mi doar: „Google e activ în Supabase” — nu e nevoie să trimiți secretul aici. Dacă vrei verificare, poți partaja **doar Client ID-ul Web** (nu secretul).

### Cum le obții (pas cu pas)

1. **Deschide Google Cloud Console**  
   [https://console.cloud.google.com/](https://console.cloud.google.com/)  
   Creează un proiect (ex. `MaterialLoop`) sau folosește unul existent.

2. **Configurează ecranul OAuth consent**  
   APIs & Services → **OAuth consent screen**  
   - Tip: **External** (sau Internal dacă e Google Workspace)  
   - App name: `MaterialLoop`  
   - User support email: emailul tău  
   - Authorized domains: adaugă `supabase.co`  
   - Scopes: `email`, `profile`, `openid`  
   - Adaugă-ți emailul ca test user cât timp app-ul e în Testing

3. **Creează OAuth Client ID de tip Web application**  
   APIs & Services → **Credentials** → Create credentials → **OAuth client ID**  
   - Application type: **Web application**  
   - Name: `MaterialLoop Supabase`  
   - **Authorized JavaScript origins** (cele din Google Console acum):  
     - `http://localhost:8081`  
     - `https://materialloop.vercel.app`  
     - `https://materialloop.website`  
     - `https://www.materialloop.website`  
   - **Authorized redirect URIs** (obligatoriu pe lângă originile de mai sus):  
     - `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`  
   Copiază **Client ID** și **Client Secret**.

4. **Lipește-le în Supabase**  
   Supabase Dashboard → **Authentication** → **Providers** → **Google** → Enable  
   - Client ID = cel din pasul 3  
   - Client Secret = cel din pasul 3  
   Salvează.

5. **Redirect URL-uri în Supabase** (obligatoriu — trebuie să oglindească originile din Google Console)  
   Dashboard → **Authentication** → **URL Configuration**  
   - **Site URL** (prod): `https://materialloop.website`  
   - **Redirect URLs** (adaugă toate):
     - `http://localhost:8081/**`
     - `https://materialloop.vercel.app/**`
     - `https://*-madapetrus-projects.vercel.app/**` (Preview / PR)
     - `https://material-loop-*-madapetrus-projects.vercel.app/**`
     - `https://materialloop.website/**`
     - `https://www.materialloop.website/**`
     - `materialloop://**`
     - `exp://**` (obligatoriu pentru Google login în Expo Go)

   Fără `exp://**`, pe telefon Google se deschide dar app-ul rămâne pe „Se deschide Google…” (redirect-ul înapoi e blocat).

   App-ul trimite `redirectTo`:
   - Web: `{origin}/login` and `{origin}/reset-password` (ex. `https://materialloop.website/login`)
   - Native (build): `materialloop://login`, `materialloop://reset-password`
   - Expo Go: URI `exp://IP:8081/--/login` (și `…/--/reset-password` pentru reset parolă)

6. **(Opțional, pentru iOS/Android store)**  
   Creează și clienți OAuth **iOS** / **Android** în Google Cloud, cu bundle id / package name din `app.json`, apoi configurează-le în Expo / Supabase conform [docs Supabase Google](https://supabase.com/docs/guides/auth/social-login/auth-google).
   Flow-ul actual din app folosește **browser OAuth** (`signInWithOAuth` + `expo-web-browser`), nu SDK-ul nativ Google — Client ID **Web** din Supabase este suficient pentru web + native deep link.

### Când să faci asta

| Moment | Acțiune |
| --- | --- |
| Acum | Rulează demo-ul, testează marketplace-ul |
| Ai creat proiectul Supabase | Rulează migrarea SQL + `.env` |
| Vrei butonul „Continuă cu Google” live | Pașii Google de mai sus |
| Pregătești build store | Adaugă clienții iOS/Android |

---

## Structură

```
app/                 # ecrane Expo Router (web + mobil)
components/          # UI + listing cards
contexts/            # Auth
data/                # categorii + geo România
lib/api/             # marketplace API (demo local sau Supabase)
supabase/migrations/ # SQL
```

## Monetizare

MVP fără plăți. Schema permite featured listings / business accounts mai târziu, fără redesign.

## Licență

Vezi `LICENSE`.
