// Portuguese site copy: static labels, categories, countries and formats.
// Per-quiz Portuguese display copy lives in scripts/pt-meta/<slug>.json and the
// Portuguese question banks live in public/assets/data/pt/<slug>.json.

export const sitePt = {
  name: "Three Lions Quiz",
  shortName: "Three Lions Quiz",
  tagline: "O quiz de futebol de Inglaterra",
  description:
    "Cento e cinquenta quizzes de futebol feitos por aficionados: Inglaterra, vinte clubes da Premier League, vinte e quatro da Championship, vinte e quatro da League One, vinte e quatro da League Two, doze clubes amadores, vinte e sete gigantes europeus de sete países, o Boca Juniors, o River Plate, o Independiente, o Racing Club, o Flamengo, o Palmeiras, o Corinthians, o São Paulo, o Vasco da Gama, o Santos, o Peñarol e o Nottingham Forest FC de Macul na América Latina, o E.C. Maresia no separador Amador do Brasil, quatro quizzes de Football culture e um quiz de atualidade sobre o Manchester City-Tottenham no separador Notícias. 7763 perguntas, quatro formatos e quatro modos de jogo.",
};

export const categoriesPt = [
  {
    id: "news",
    label: "Notícias",
    aria: "Quizzes de atualidade",
    blurb:
      "O grande jogo do fim de semana. 20 perguntas sobre o próximo encontro e a história do duelo, da antevisão às melhores noites da rivalidade.",
  },
  {
    id: "premier-league",
    label: "Premier League",
    aria: "Clubes da Premier League",
    blurb: "Vinte clubes da primeira divisão inglesa. Escolhe o teu emblema e mostra o que sabes.",
  },
  {
    id: "championship",
    label: "Championship",
    aria: "Clubes da Championship",
    blurb: "Vinte e quatro clubes da segunda divisão. Escolhe o teu emblema e mostra o que sabes.",
  },
  {
    id: "league-one",
    label: "League One",
    aria: "Clubes da League One",
    blurb: "Vinte e quatro clubes da terceira divisão. Escolhe o teu emblema e mostra o que sabes.",
  },
  {
    id: "league-two",
    label: "League Two",
    aria: "Clubes da League Two",
    blurb: "Vinte e quatro clubes da quarta divisão. Escolhe o teu emblema e mostra o que sabes.",
  },
  {
    id: "amateur-club",
    label: "Futebol amador",
    aria: "Clubes de futebol amador",
    blurb: "Clubes semiprofissionais e das ligas não profissionais da pirâmide inglesa. Escolhe o teu emblema e mostra o que sabes.",
  },
  {
    id: "europe",
    label: "Europa",
    aria: "Clubes europeus",
    blurb: "Vinte e sete gigantes de sete países. Escolhe um país, depois o teu clube, e mostra o que sabes.",
  },
  {
    id: "south-america",
    label: "América Latina",
    aria: "Clubes latino-americanos",
    blurb: "Os gigantes da América Latina. Escolhe um país: o Boca Juniors, o River Plate, o Independiente e o Racing Club na Argentina, o Flamengo, o Palmeiras, o Corinthians, o São Paulo, o Vasco da Gama, o Santos e o E.C. Maresia do Capão Redondo no separador Amador no Brasil, o Peñarol no Uruguai e o Nottingham Forest FC de Macul, da comuna de Macul, no Chile.",
  },
  {
    id: "three-lions",
    label: "Three Lions",
    aria: "Three Lions e Inglaterra",
    blurb: "A seleção, os grandes torneios e as noites que param o país.",
  },
  {
    id: "culture-foot",
    label: "Cultura futebolística",
    aria: "Quizzes de cultura futebolística",
    blurb: "As histórias, tradições e lendas à volta do jogo. Começa pelo Boxing Day, põe à prova a tua vista com os estádios e continua com os goleadores do Manchester City e do Arsenal.",
  },
];

export const southAmericaCountriesPt = [
  { id: "argentina", label: "Argentina" },
  {
    id: "brazil",
    label: "Brasil",
    groups: [
      { id: "pro", label: "Pro" },
      { id: "amateur", label: "Amador" },
    ],
  },
  { id: "uruguay", label: "Uruguay" },
  { id: "chile", label: "Chile" },
];

export const europeCountriesPt = [
  { id: "spain", label: "Espanha" },
  { id: "portugal", label: "Portugal" },
  { id: "france", label: "França" },
  { id: "italy", label: "Itália" },
  { id: "germany", label: "Alemanha" },
  { id: "netherlands", label: "Países Baixos" },
  { id: "scotland", label: "Escócia" },
];

export const formatsPt = [
  { id: "warmup", name: "Aquecimento", count: 8, time: 25, dots: 1, mix: { 1: 5, 2: 3, 3: 0 } },
  { id: "starter", name: "Arranque", count: 10, time: 20, dots: 2, mix: { 1: 3, 2: 4, 3: 3 } },
  { id: "legend", name: "Lenda", count: 12, time: 15, dots: 3, mix: { 1: 1, 2: 4, 3: 7 } },
  { id: "marathon", name: "Maratona", count: 30, time: 20, dots: 3, mix: { 1: 8, 2: 12, 3: 10 } },
];
