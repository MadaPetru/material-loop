import type { MarketingAd } from '@/lib/types';

/** Ready-to-send mail drafts (no placeholders). */
export const SEED_MAIL_DRAFTS: MarketingAd[] = [
  {
    id: 'draft_welcome',
    title: '[MaterialLoop] Bun venit pe platformă',
    body: `Bună ziua,

Îți mulțumim că te-ai alăturat MaterialLoop — marketplace-ul pentru materiale de construcții și surplusuri.

Publică primul anunț din tab-ul Vinde și ajungi rapid la cumpărători din zonă.

Cu drag,
Echipa MaterialLoop
mada.petru@digitalexplorer.ro`,
    active: true,
    system: false,
    campaignKey: null,
    createdBy: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
  },
  {
    id: 'draft_listing_tip',
    title: '[MaterialLoop] Sfaturi pentru un anunț mai vizibil',
    body: `Bună ziua,

Pentru ca anunțul tău să atragă mai mulți cumpărători:
- adaugă 3–5 poze clare;
- scrie cantitatea, starea și locația de ridicare;
- setează un preț realist sau marchează „Gratuit” dacă oferi surplus.

Poți edita anunțul oricând din Vinde → Anunțurile mele.

Cu drag,
Echipa MaterialLoop
mada.petru@digitalexplorer.ro`,
    active: true,
    system: false,
    campaignKey: null,
    createdBy: null,
    createdAt: '2026-01-01T10:05:00.000Z',
    updatedAt: '2026-01-01T10:05:00.000Z',
  },
  {
    id: 'draft_offer',
    title: '[MaterialLoop] Ofertă săptămânală — materiale aproape de tine',
    body: `Bună ziua,

Săptămâna aceasta pe MaterialLoop găsești anunțuri noi de materiale aproape de tine: ciment, lemn, metal și altele.

Intră în aplicație, filtrează după județ și contactează vânzătorul direct din chat.

Cu drag,
Echipa MaterialLoop
mada.petru@digitalexplorer.ro`,
    active: true,
    system: false,
    campaignKey: null,
    createdBy: null,
    createdAt: '2026-01-01T10:10:00.000Z',
    updatedAt: '2026-01-01T10:10:00.000Z',
  },
  {
    id: 'draft_followup',
    title: '[MaterialLoop] Continuăm conversația despre anunț',
    body: `Bună ziua,

Îți scriem legat de anunțul pe care l-ai publicat sau de interesul tău pe MaterialLoop.

Dacă mai e valabil, răspunde pe email sau din mesajele aplicației ca să finalizăm detaliile (cantitate, preț, ridicare).

Cu drag,
Echipa MaterialLoop
mada.petru@digitalexplorer.ro`,
    active: true,
    system: false,
    campaignKey: null,
    createdBy: null,
    createdAt: '2026-01-01T10:15:00.000Z',
    updatedAt: '2026-01-01T10:15:00.000Z',
  },
  {
    id: 'draft_inactive',
    title: '[MaterialLoop] Te așteptăm înapoi',
    body: `Bună ziua,

Observăm că nu ai mai fost activ pe MaterialLoop de ceva timp. Au apărut anunțuri noi în zona ta.

Revino în aplicație când vrei să cumperi sau să vinzi surplusuri de materiale.

Cu drag,
Echipa MaterialLoop
mada.petru@digitalexplorer.ro`,
    active: true,
    system: false,
    campaignKey: null,
    createdBy: null,
    createdAt: '2026-01-01T10:20:00.000Z',
    updatedAt: '2026-01-01T10:20:00.000Z',
  },
  {
    id: 'draft_holiday_christmas',
    title: '[MaterialLoop] Crăciun fericit!',
    body: `Bună ziua,

Îți urăm un Crăciun liniștit și plin de căldură din partea echipei MaterialLoop.

Mulțumim că faci parte din comunitatea care dă o a doua viață materialelor de construcții — mai puțină risipă, mai multă grijă față de șantiere și vecini.

Dacă ai surplus peste sărbători sau cauți materiale aproape de tine, aplicația rămâne deschisă: publică un anunț sau explorează oferta din județul tău.

Crăciun fericit!
Echipa MaterialLoop
https://www.materialloop.website
mada.petru@digitalexplorer.ro`,
    active: true,
    system: true,
    campaignKey: 'holiday_christmas',
    createdBy: null,
    createdAt: '2026-01-01T11:00:00.000Z',
    updatedAt: '2026-01-01T11:00:00.000Z',
  },
  {
    id: 'draft_holiday_new_year',
    title: '[MaterialLoop] An Nou fericit!',
    body: `Bună ziua,

La mulți ani din partea MaterialLoop! Îți dorim un an nou cu șantiere bine organizate, materiale folosite la potențial și mai puțină risipă.

În noul an poți:
- publica surplusul rămas pe șantier;
- găsi materiale aproape de tine, pe județ;
- contacta vânzători și cumpărători direct din chat.

Îți mulțumim că ești alături de noi. An Nou fericit!

Echipa MaterialLoop
https://www.materialloop.website
mada.petru@digitalexplorer.ro`,
    active: true,
    system: true,
    campaignKey: 'holiday_new_year',
    createdBy: null,
    createdAt: '2026-01-01T11:05:00.000Z',
    updatedAt: '2026-01-01T11:05:00.000Z',
  },
  {
    id: 'draft_holiday_easter',
    title: '[MaterialLoop] Paște fericit!',
    body: `Bună ziua,

Îți urăm un Paște liniștit, alături de cei dragi, din partea echipei MaterialLoop.

Sperăm ca sezonul de primăvară să-ți aducă proiecte reușite — și, dacă rămân materiale după renovări sau șantiere, le poți oferi sau vinde ușor pe platformă, ca să ajungă unde e nevoie.

Paște fericit!
Echipa MaterialLoop
https://www.materialloop.website
mada.petru@digitalexplorer.ro`,
    active: true,
    system: true,
    campaignKey: 'holiday_easter',
    createdBy: null,
    createdAt: '2026-01-01T11:10:00.000Z',
    updatedAt: '2026-01-01T11:10:00.000Z',
  },
  {
    id: 'draft_holiday_national_day',
    title: '[MaterialLoop] La mulți ani, România! — 1 Decembrie',
    body: `Bună ziua,

De Ziua Națională a României, îți transmitem un gând bun din partea MaterialLoop.

Construim împreună o comunitate locală unde materialele de construcții rămase își găsesc locul potrivit — de la un județ la altul, de la un șantier la o renovare.

Îți mulțumim că faci parte din această rețea. La mulți ani, România!

Echipa MaterialLoop
https://www.materialloop.website
mada.petru@digitalexplorer.ro`,
    active: true,
    system: true,
    campaignKey: 'holiday_national_day',
    createdBy: null,
    createdAt: '2026-01-01T11:15:00.000Z',
    updatedAt: '2026-01-01T11:15:00.000Z',
  },
  {
    id: 'draft_holiday_labour_day',
    title: '[MaterialLoop] Primăvară frumoasă — 1 Mai',
    body: `Bună ziua,

Îți urăm o primăvară energică din partea MaterialLoop!

Sezonul cald aduce șantiere și renovări — iar pe platformă găsești (sau oferi) materiale rămase aproape de tine: lemn, izolții, finisaje și altele.

Intră în aplicație, filtrează după județ și ține risipa departe de șantier.

Cu drag,
Echipa MaterialLoop
https://www.materialloop.website
mada.petru@digitalexplorer.ro`,
    active: true,
    system: true,
    campaignKey: 'holiday_labour_day',
    createdBy: null,
    createdAt: '2026-01-01T11:20:00.000Z',
    updatedAt: '2026-01-01T11:20:00.000Z',
  },
];
