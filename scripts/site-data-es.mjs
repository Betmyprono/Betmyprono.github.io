// Spanish site copy: static labels, categories, countries and formats.
// Per-quiz Spanish display copy lives in scripts/es-meta/<slug>.json and the
// Spanish question banks live in public/assets/data/es/<slug>.json.

export const siteEs = {
  name: "Three Lions Quiz",
  shortName: "Three Lions Quiz",
  tagline: "El quiz de fútbol de Inglaterra",
  description:
    "Ciento cincuenta quizzes de fútbol hechos por aficionados: Inglaterra, veinte clubes de la Premier League, veinticuatro de la Championship, veinticuatro de la League One, veinticuatro de la League Two, doce clubes amateur, veintisiete gigantes europeos de siete países, Boca Juniors, River Plate, Independiente, Racing Club, Flamengo, Palmeiras, Corinthians, São Paulo, Vasco da Gama, Santos, Peñarol y el Nottingham Forest FC de Macul en América Latina, el E.C. Maresia en la pestaña Amateur de Brasil, cuatro quizzes de Football culture y un quiz de actualidad sobre el Manchester City-Tottenham en la pestaña Noticias. 7763 preguntas, cuatro formatos y cuatro modos de juego.",
};

export const categoriesEs = [
  {
    id: "news",
    label: "Noticias",
    aria: "Quizzes de actualidad",
    blurb:
      "El partido del fin de semana. 20 preguntas sobre el próximo encuentro y la historia del duelo, desde la previa hasta sus mejores noches.",
  },
  {
    id: "premier-league",
    label: "Premier League",
    aria: "Clubes de la Premier League",
    blurb: "Veinte clubes de la primera división inglesa. Elige tu escudo y demuestra lo que sabes.",
  },
  {
    id: "championship",
    label: "Championship",
    aria: "Clubes de la Championship",
    blurb: "Veinticuatro clubes de la segunda división. Elige tu escudo y demuestra lo que sabes.",
  },
  {
    id: "league-one",
    label: "League One",
    aria: "Clubes de la League One",
    blurb: "Veinticuatro clubes de la tercera división. Elige tu escudo y demuestra lo que sabes.",
  },
  {
    id: "league-two",
    label: "League Two",
    aria: "Clubes de la League Two",
    blurb: "Veinticuatro clubes de la cuarta división. Elige tu escudo y demuestra lo que sabes.",
  },
  {
    id: "amateur-club",
    label: "Fútbol amateur",
    aria: "Clubes de fútbol amateur",
    blurb: "Clubes semiprofesionales y de las ligas no profesionales de la pirámide inglesa. Elige tu escudo y demuestra lo que sabes.",
  },
  {
    id: "europe",
    label: "Europa",
    aria: "Clubes europeos",
    blurb: "Veintisiete gigantes de siete países. Elige un país, luego tu club y demuestra lo que sabes.",
  },
  {
    id: "south-america",
    label: "América Latina",
    aria: "Clubes latinoamericanos",
    blurb: "Los gigantes de América Latina. Elige un país: Boca Juniors, River Plate, Independiente y Racing Club en Argentina, Flamengo, Palmeiras, Corinthians, São Paulo, Vasco da Gama, Santos y el E.C. Maresia de Capão Redondo en la pestaña Amateur en Brasil, Peñarol en Uruguay y el Nottingham Forest FC de Macul, de la comuna de Macul, en Chile.",
  },
  {
    id: "three-lions",
    label: "Three Lions",
    aria: "Three Lions e Inglaterra",
    blurb: "La selección, los grandes torneos y las noches que paralizan al país.",
  },
  {
    id: "culture-foot",
    label: "Football culture",
    aria: "Quiz de cultura futbolística",
    blurb: "Las historias, tradiciones y leyendas del fútbol. Empieza por el Boxing Day, pon a prueba tu vista con los estadios y sigue con los goleadores del Manchester City y del Arsenal.",
  },
];

export const southAmericaCountriesEs = [
  { id: "argentina", label: "Argentina" },
  {
    id: "brazil",
    label: "Brasil",
    groups: [
      { id: "pro", label: "Pro" },
      { id: "amateur", label: "Amateur" },
    ],
  },
  { id: "uruguay", label: "Uruguay" },
  { id: "chile", label: "Chile" },
];

export const europeCountriesEs = [
  { id: "spain", label: "España" },
  { id: "portugal", label: "Portugal" },
  { id: "france", label: "Francia" },
  { id: "italy", label: "Italia" },
  { id: "germany", label: "Alemania" },
  { id: "netherlands", label: "Países Bajos" },
  { id: "scotland", label: "Escocia" },
];

export const formatsEs = [
  { id: "warmup", name: "Calentamiento", count: 8, time: 25, dots: 1, mix: { 1: 5, 2: 3, 3: 0 } },
  { id: "starter", name: "Inicio", count: 10, time: 20, dots: 2, mix: { 1: 3, 2: 4, 3: 3 } },
  { id: "legend", name: "Leyenda", count: 12, time: 15, dots: 3, mix: { 1: 1, 2: 4, 3: 7 } },
  { id: "marathon", name: "Maratón", count: 30, time: 20, dots: 3, mix: { 1: 8, 2: 12, 3: 10 } },
];
