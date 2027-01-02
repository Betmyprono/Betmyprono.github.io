// French site copy: static labels, categories, countries and formats.
// Per-quiz French display copy lives in scripts/fr-meta/<slug>.json and the
// French question banks live in public/assets/data/fr/<slug>.json.

export const siteFr = {
  name: "Three Lions Quiz",
  shortName: "Three Lions Quiz",
  tagline: "Le quiz de foot anglais",
  description:
    "Cent cinquante quiz de football faits par des passionnés : l'Angleterre, vingt clubs de Premier League, vingt-quatre de Championship, vingt-quatre de League One, vingt-quatre de League Two, douze clubs amateurs, vingt-sept géants européens de sept pays, Boca Juniors, River Plate, Independiente, Racing Club, Flamengo, Palmeiras, Corinthians, São Paulo, Vasco da Gama, Santos, Peñarol et Nottingham Forest FC de Macul en Amérique latine, l'E.C. Maresia dans l'onglet Amateur du Brésil, quatre quiz de culture foot et un quiz d'actualité sur Manchester City-Tottenham dans l'onglet News. 7763 questions, quatre formats et quatre modes de jeu.",
};

export const categoriesFr = [
  {
    id: "news",
    label: "News",
    aria: "Quizzes d'actualité",
    blurb:
      "Le grand match du week-end. 20 questions sur la rencontre à venir et l'histoire de l'affiche, de la présentation des équipes aux plus belles nuits du duel.",
  },
  {
    id: "premier-league",
    label: "Premier League",
    aria: "Clubs de Premier League",
    blurb: "Vingt clubs de première division anglaise. Choisis ton écusson et montre ce que tu sais.",
  },
  {
    id: "championship",
    label: "Championship",
    aria: "Clubs de Championship",
    blurb: "Vingt-quatre clubs de deuxième division. Choisis ton écusson et montre ce que tu sais.",
  },
  {
    id: "league-one",
    label: "League One",
    aria: "Clubs de League One",
    blurb: "Vingt-quatre clubs de troisième division. Choisis ton écusson et montre ce que tu sais.",
  },
  {
    id: "league-two",
    label: "League Two",
    aria: "Clubs de League Two",
    blurb: "Vingt-quatre clubs de quatrième division. Choisis ton écusson et montre ce que tu sais.",
  },
  {
    id: "amateur-club",
    label: "Football amateur",
    aria: "Clubs de football amateur",
    blurb:
      "Clubs semi-professionnels et ligues non professionnelles de la pyramide anglaise. Choisis ton écusson et montre ce que tu sais.",
  },
  {
    id: "europe",
    label: "Europe",
    aria: "Clubs européens",
    blurb: "Vingt-sept géants de sept pays. Choisis un pays, puis ton club, et montre ce que tu sais.",
  },
  {
    id: "south-america",
    label: "Amérique Latine",
    aria: "Clubs latino-américains",
    blurb: "Les géants de l'Amérique latine. Choisis un pays : Boca Juniors, River Plate, Independiente et Racing Club en Argentine, Flamengo, Palmeiras, Corinthians, São Paulo, Vasco da Gama, Santos et l'E.C. Maresia de Capão Redondo dans l'onglet Amateur au Brésil, Peñarol en Uruguay et Nottingham Forest FC de Macul, de la commune de Macul, au Chili.",
  },
  {
    id: "three-lions",
    label: "Three Lions",
    aria: "Three Lions et l'Angleterre",
    blurb: "La sélection, les grands tournois et les soirées qui arrêtent le pays.",
  },
  {
    id: "culture-foot",
    label: "Culture foot",
    aria: "Quizzes de culture football",
    blurb:
      "Les histoires, traditions et légendes autour du jeu. Commence par le Boxing Day, mets-toi au défi des stades, puis découvre les buteurs de Manchester City et d'Arsenal.",
  },
];

export const southAmericaCountriesFr = [
  { id: "argentina", label: "Argentine" },
  {
    id: "brazil",
    label: "Brésil",
    groups: [
      { id: "pro", label: "Pro" },
      { id: "amateur", label: "Amateur" },
    ],
  },
  { id: "uruguay", label: "Uruguay" },
  { id: "chile", label: "Chili" },
];

export const europeCountriesFr = [
  { id: "spain", label: "Espagne" },
  { id: "portugal", label: "Portugal" },
  { id: "france", label: "France" },
  { id: "italy", label: "Italie" },
  { id: "germany", label: "Allemagne" },
  { id: "netherlands", label: "Pays-Bas" },
  { id: "scotland", label: "Écosse" },
];

export const formatsFr = [
  { id: "warmup", name: "Échauffement", count: 8, time: 25, dots: 1, mix: { 1: 5, 2: 3, 3: 0 } },
  { id: "starter", name: "Départ", count: 10, time: 20, dots: 2, mix: { 1: 3, 2: 4, 3: 3 } },
  { id: "legend", name: "Légende", count: 12, time: 15, dots: 3, mix: { 1: 1, 2: 4, 3: 7 } },
  { id: "marathon", name: "Marathon", count: 30, time: 20, dots: 3, mix: { 1: 8, 2: 12, 3: 10 } },
];
