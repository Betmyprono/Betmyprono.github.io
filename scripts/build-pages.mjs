// Generates the English, Spanish, Portuguese and French hub pages and every
// quiz page from scripts/site-data.mjs, scripts/site-data-es.mjs,
// scripts/site-data-pt.mjs, scripts/site-data-fr.mjs, scripts/es-meta/*.json,
// scripts/pt-meta/*.json, scripts/fr-meta/*.json and the validated question
// banks in public/assets/data/.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { categories, europeCountries, formats, site, quizzes, southAmericaCountries } from "./site-data.mjs";
import { categoriesEs, europeCountriesEs, formatsEs, siteEs, southAmericaCountriesEs } from "./site-data-es.mjs";
import { categoriesPt, europeCountriesPt, formatsPt, sitePt, southAmericaCountriesPt } from "./site-data-pt.mjs";
import { categoriesFr, europeCountriesFr, formatsFr, siteFr, southAmericaCountriesFr } from "./site-data-fr.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "public", "assets", "data");
const quizOutDir = join(root, "public", "quiz");
const quizOutDirEs = join(root, "public", "es", "quiz");
const quizOutDirPt = join(root, "public", "pt", "quiz");
const quizOutDirFr = join(root, "public", "fr", "quiz");

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const stripHtml = (value) => String(value).replace(/<[^>]+>/g, "");
const lowerFirst = (value) => String(value).charAt(0).toLowerCase() + String(value).slice(1);
const arrowSvg = (cls = "btn__arrow") =>
  `<svg class="${cls}" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const arrowBack = () =>
  `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M19 12H6M12 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const star = `<span class="star" aria-hidden="true">★</span>`;

const whatsappIcon = `<svg class="btn__icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>`;

const instagramIcon = `<svg class="btn__icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z"/></svg>`;

const flagEs = `<svg class="lang-switch__flag" viewBox="0 0 24 16" aria-hidden="true" focusable="false"><rect width="24" height="16" fill="#aa151b"/><rect y="4" width="24" height="8" fill="#f1bf00"/><path d="M6.4 5.3h2.2v5.4H6.4z" fill="#aa151b"/><path d="M4.5 6.3h6v1.5h-6zM4.5 8.2h6v1.5h-6z" fill="#aa151b"/></svg>`;
const flagEn = `<svg class="lang-switch__flag" viewBox="0 0 24 16" aria-hidden="true" focusable="false"><rect width="24" height="16" fill="#fff"/><path d="M10 0h4v16h-4zM0 6h24v4H0z" fill="#ce1124"/></svg>`;
const flagPt = `<svg class="lang-switch__flag" viewBox="0 0 24 16" aria-hidden="true" focusable="false"><rect width="24" height="16" fill="#da291c"/><rect width="9.6" height="16" fill="#046a38"/><circle cx="9.6" cy="8" r="4.4" fill="none" stroke="#ffd100" stroke-width="1.1"/><rect x="7.9" y="5.7" width="3.4" height="4.6" rx="0.7" fill="#fff" stroke="#046a38" stroke-width="0.7"/><circle cx="9.6" cy="7" r="1" fill="#da291c"/></svg>`;
const flagFr = `<svg class="lang-switch__flag" viewBox="0 0 24 16" aria-hidden="true" focusable="false"><rect width="8" height="16" fill="#002395"/><rect x="8" width="8" height="16" fill="#fff"/><rect x="16" width="8" height="16" fill="#ed2939"/></svg>`;

const apiBaseScript = () => `  <script>window.TL_API_BASE=${JSON.stringify(site.apiBase || "")};</script>\n`;

const themeVars = (colors) =>
  `--theme-primary:${colors.primary};--theme-deep:${colors.deep};--theme-accent:${colors.accent};--theme-hi:${colors.hi};--theme-on:${colors.on}`;

const bgMarkup = (ghost = "1966") => `
  <div class="bg" aria-hidden="true">
    <div class="bg__cross"></div>
    <div class="bg__stripes"></div>
    <div class="bg__halftone"></div>
    <div class="bg__ghost">${esc(ghost)}</div>
    ${skyline}
  </div>`;

const skyline = `
    <svg class="bg__skyline" viewBox="0 0 1440 230" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path d="M0 230v-52c76-24 186-36 314-36 130 0 240 12 318 36v52H0Z"/>
        <path d="M0 178c92-20 198-30 314-30s222 10 318 30v10c-96-19-202-29-318-29S92 169 0 188v-10Z" opacity=".55"/>
        <path d="M704 230v-58h26v-44h18v-20h-7V91l10-23 10 23v17h-7v20h17v44h22v-28h20v28h17v-26h17v26h17v-24h17v24h21v-8h17v8h22v-50h8V76h-4V51l12-25 12 25v25h-4v27h8v50h17v77H704Z"/>
        <path d="M1120 230v-88h20v-35l-8-11 8-14 8 14-8 11v35h20v88h-14v-38h-12v38h-14Zm78 0v-88h20v-35l-8-11 8-14 8 14-8 11v35h20v88h-14v-38h-12v38h-14Z"/>
        <rect x="1168" y="140" width="28" height="8"/>
        <rect x="1168" y="166" width="28" height="8"/>
        <path d="M1068 230v-15l20-7h50v22h-70Zm192 0v-18l20-7h50v25h-70Z"/>
        <rect x="920" y="122" width="8" height="108"/>
      </g>
      <g fill="none" stroke="currentColor" stroke-width="3">
        <path d="M150 180C238 70 366 24 520 22c52-1 92 10 122 28"/>
        <circle cx="924" cy="112" r="63"/>
        <circle cx="924" cy="112" r="53"/>
        <path d="M924 49v126M861 112h126M879 68l90 88M969 68l-90 88"/>
        <path d="M1122 158l37-22 37 22M1278 158l37-22 37 22"/>
      </g>
    </svg>`;

/* ------------------------------------------------------------------ */
/* Copy, per language                                                  */
/* ------------------------------------------------------------------ */

const STR = {
  en: {
    skip: "Skip to content",
    homeAria: "home",
    navQuizAria: "Quiz navigation",
    allQuizzes: "All quizzes",
    pill: "Unofficial quiz",
    hubPill: "Unofficial quiz · England",
    hubTitle: "Three Lions Quiz — The beautiful game, club by club.",
    hubDescription: site.description,
    hubTagline: "The England football quiz",
    hubKicker: "English football · 100% fan-made",
    hubH1: "The beautiful game,<span>club by club.</span>",
    hubLead: (n, q) =>
      `One hundred and forty-six quizzes. ${q} questions. From Wembley to Anfield, from the Premier League and the Championship to League One, League Two, the amateur game, Europe's biggest clubs, Boca Juniors, River Plate, Independiente, Racing Club, Flamengo, Palmeiras, Corinthians, São Paulo, Vasco da Gama, Santos and Peñarol in Latin America, E.C. Maresia in the Brazil amateur tab, and the history of the game in Football culture. Pick your badge and prove you know your football.`,
    crestAlt: "Three Lions Quiz crest: three golden lions above a red cross shield and a football",
    tabsAria: "Choose a quiz category",
    statsAria: "The site in numbers",
    quizzesLabel: "quizzes",
    questionsLabel: "questions",
    formatsLabel: "formats",
    modesLabel: "game modes",
    scribble: "It's coming home!",
    shareWhatsApp: "Share on WhatsApp",
    followInstagram: "Follow us on Instagram",
    shareSite: "Share the quiz",
    ticker: [
      "1966 &amp; counting",
      "Three lions on a shirt",
      "It's coming home",
      "Wembley nights",
      "Up to 53 questions per quiz",
      "4 formats · 4 modes",
      "Europe's biggest nights",
    ],
    featuresKicker: "Matchday, sorted",
    featuresTitle: "Simple, fast,<br><em>made for fans.</em>",
    featuresLead:
      "No account. No ads. No transfer-fee spreadsheets. Just you, your mates and the clubs you shout for every weekend.",
    flagSmall: "Est. 2026 · For the love of the game",
    feature1Title: "Four formats, four tempos",
    feature1Text:
      "Start with a Warm-up (8 questions, 25 seconds each). Step up to Starter, Legend, or the full 30-question Marathon on our biggest quizzes. Every right answer is worth 100 points, plus up to 50 extra for speed.",
    feature2Title: "Solo, duel, multi or online",
    feature2Text:
      "Play alone. Go head-to-head in a duel. Pass the phone around with three or four friends in Multi mode. Or open an online room and take on up to three mates, each on their own phone.",
    feature3Title: "A story with every answer",
    feature3Text:
      "Every question comes with a short, checked fact. Learn something new, settle an argument, and come back for a place in your club's local hall of fame.",
    signoff: "One hundred and forty-six quizzes. Ten countries. <span>Pick your quiz and sing your song.</span>",
    footerHub:
      "Three Lions Quiz — an unofficial quiz made by fans. Not linked to the FA, the Premier League, the EFL or any club.",
    footerHand: "Made with love in England.",
    footerClub: (name) => `Three Lions Quiz — an unofficial quiz made by fans, not linked to ${name}.`,
    startAria: (title) => `Start ${title}`,
    cardQuestions: (n) => `${n} questions`,
    cardFormats: "4 formats",
    cardModes: "4 modes",
    cardCta: (cta) => `Start ${cta}`,
    quizWord: "quiz",
    quizzesWord: "quizzes",
    jumpAria: (aria) => `Jump to a quiz in ${aria}`,
    chooseCountry: "Choose a country",
    chooseGroup: "Choose a group",
    panelCount: (num, total, n) => `${num} / ${total} · ${n} ${n === 1 ? "quiz" : "quizzes"}`,
    whatsappText: (url) =>
      `Three Lions Quiz — 146 free football quizzes. Pick your badge and prove your football knowledge: ${url}`,
    metaDescSuffix: (n) => `${n} questions, four formats and four game modes.`,
    heroStatsAria: "Quiz in numbers",
    matchSheet: "Match sheet",
    chooseFormat: "Choose your format",
    modeLegend: "Game mode",
    modeNames: { solo: "Solo", duel: "Duel", multi: "Multi", online: "Online" },
    modeHintSolo: "Solo run. Your score can go in the hall of fame.",
    formatLegend: "Quiz format",
    formatMeta: (n, time) => `${n} questions · ${time} s`,
    onlineLegend: "Online action",
    createRoom: "Create a room",
    joinRoom: "Join a room",
    roomCode: "Room code",
    roomCodePlaceholder: "e.g. K7M2",
    playerCount: "Number of players",
    yourNickname: "Your nickname",
    playerN: (n) => `Player ${n}`,
    rules:
      "<strong>100 pts</strong> per correct answer, plus up to <strong>+50 pts</strong> speed bonus. The top five solo scores go in the hall of fame.",
    startButton: "Kick-off",
    consoleFoot: (badge) => `No account, no ads. Just ${badge}.`,
    hallKicker: "Hall of fame",
    hallTitle: (badge) => `The <em>${esc(badge)}</em> hall of fame`,
    hallIntro: "The five best solo scores, saved on this device. Enter your name, then challenge your friends.",
    clearList: "Clear list",
    moreKicker: "More quizzes",
    moreTitle: "Keep the ball rolling",
    seeAll: (n) => `See all ${n} quizzes`,
    play: "Play",
    passPhone: "Pass the phone",
    yourTurn: "Your turn",
    copyCode: "Copy code",
    shareLink: "Share link",
    imReady: "I'm ready",
    startGame: "Start the game",
    backSheet: "Back to match sheet",
    quizBrand: (badge) => `${badge} quiz`,
    progressAria: "Quiz progress",
    timeLeftAria: "Time left",
    questionAria: "Question",
    questionCounter: (current, total) => `Question ${current} / ${total}`,
    qBadge: (n) => `${n} Q`,
    nextQuestion: "Next question",
    keyboardHint: "Keyboard tip: press 1–4 (or A–D) to answer, Enter to continue.",
    languageAria: "Choose a language",
  },
  es: {
    skip: "Saltar al contenido",
    homeAria: "inicio",
    navQuizAria: "Navegación de quizzes",
    allQuizzes: "Todos los quizzes",
    pill: "Quiz no oficial",
    hubPill: "Quiz no oficial · Inglaterra",
    hubTitle: "Three Lions Quiz — El bello juego, club a club.",
    hubDescription: siteEs.description,
    hubTagline: "El quiz de fútbol de Inglaterra",
    hubKicker: "Fútbol inglés · 100 % hecho por aficionados",
    hubH1: "El bello juego,<span>club a club.</span>",
    hubLead: (n, q) =>
      `Ciento cuarenta y seis quizzes. ${q} preguntas. De Wembley a Anfield, de la Premier League y la Championship a la League One, la League Two, el fútbol amateur, los grandes clubes de Europa, Boca Juniors, River Plate, Independiente, Racing Club, Flamengo, Palmeiras, Corinthians, São Paulo, Vasco da Gama, Santos y Peñarol en América Latina, el E.C. Maresia en la pestaña amateur de Brasil y la historia del juego en Football culture. Elige tu escudo y demuestra cuánto sabes de fútbol.`,
    crestAlt: "Escudo de Three Lions Quiz: tres leones dorados sobre un escudo con cruz roja y un balón",
    tabsAria: "Elige una categoría de quiz",
    statsAria: "El sitio en cifras",
    quizzesLabel: "quizzes",
    questionsLabel: "preguntas",
    formatsLabel: "formatos",
    modesLabel: "modos de juego",
    scribble: "¡Vuelve a casa!",
    shareWhatsApp: "Compartir en WhatsApp",
    followInstagram: "Síguenos en Instagram",
    shareSite: "Compartir el quiz",
    ticker: [
      "1966 y contando",
      "Tres leones en la camiseta",
      "Vuelve a casa",
      "Noches de Wembley",
      "Hasta 53 preguntas por quiz",
      "4 formatos · 4 modos",
      "Las grandes noches de Europa",
    ],
    featuresKicker: "Día de partido, resuelto",
    featuresTitle: "Simple, rápido,<br><em>hecho para aficionados.</em>",
    featuresLead:
      "Sin cuenta. Sin anuncios. Sin hojas de cálculo de fichajes. Solo tú, tus amigos y los clubes por los que gritas cada fin de semana.",
    flagSmall: "Desde 2026 · Por amor al juego",
    feature1Title: "Cuatro formatos, cuatro ritmos",
    feature1Text:
      "Empieza con un Calentamiento (8 preguntas, 25 segundos cada una). Sube a Inicio, Leyenda o al Maratón completo de 30 preguntas en nuestros quizzes más grandes. Cada respuesta correcta vale 100 puntos, más hasta 50 extra por velocidad.",
    feature2Title: "Solo, duelo, multi u online",
    feature2Text:
      "Juega solo. Mide tus fuerzas en un duelo. Pasa el móvil a tres o cuatro amigos en el modo Multi. O abre una sala online y reta a hasta tres amigos, cada uno en su propio móvil.",
    feature3Title: "Una historia en cada respuesta",
    feature3Text:
      "Cada pregunta incluye un dato breve y comprobado. Aprende algo nuevo, resuelve una discusión y vuelve a por un puesto en el salón de la fama de tu club.",
    signoff: "Ciento cuarenta y seis quizzes. Diez países. <span>Elige tu quiz y canta tu canción.</span>",
    footerHub:
      "Three Lions Quiz — un quiz no oficial hecho por aficionados. Sin vínculo con la FA, la Premier League, la EFL ni ningún club.",
    footerHand: "Hecho con cariño en Inglaterra.",
    footerClub: (name) =>
      `Three Lions Quiz — un quiz no oficial hecho por aficionados, sin vínculo con ${name}.`,
    startAria: (title) => `Empezar: ${title}`,
    cardQuestions: (n) => `${n} preguntas`,
    cardFormats: "4 formatos",
    cardModes: "4 modos",
    cardCta: (cta) => `Empezar ${cta}`,
    quizWord: "quiz",
    quizzesWord: "quizzes",
    jumpAria: (aria) => `Ir a un quiz de ${aria}`,
    chooseCountry: "Elige un país",
    chooseGroup: "Elige un grupo",
    panelCount: (num, total, n) => `${num} / ${total} · ${n} ${n === 1 ? "quiz" : "quizzes"}`,
    whatsappText: (url) =>
      `Three Lions Quiz — 146 quizzes de fútbol gratis. Elige tu escudo y demuestra lo que sabes de fútbol: ${url}`,
    metaDescSuffix: (n) => `${n} preguntas, cuatro formatos y cuatro modos de juego.`,
    heroStatsAria: "El quiz en cifras",
    matchSheet: "Ficha del partido",
    chooseFormat: "Elige tu formato",
    modeLegend: "Modo de juego",
    modeNames: { solo: "Solo", duel: "Duelo", multi: "Multi", online: "Online" },
    modeHintSolo: "Partida en solitario. Tu puntuación puede entrar en el salón de la fama.",
    formatLegend: "Formato del quiz",
    formatMeta: (n, time) => `${n} preguntas · ${time} s`,
    onlineLegend: "Acción online",
    createRoom: "Crear una sala",
    joinRoom: "Unirse a una sala",
    roomCode: "Código de sala",
    roomCodePlaceholder: "p. ej. K7M2",
    playerCount: "Número de jugadores",
    yourNickname: "Tu apodo",
    playerN: (n) => `Jugador ${n}`,
    rules:
      "<strong>100 pts</strong> por respuesta correcta, y hasta <strong>+50 pts</strong> de bonus por velocidad. Las cinco mejores puntuaciones en solitario entran en el salón de la fama.",
    startButton: "Empezar partido",
    consoleFoot: (badge) => `Sin cuenta ni anuncios. Solo ${badge}.`,
    hallKicker: "Salón de la fama",
    hallTitle: (badge) => `El salón de la fama de <em>${esc(badge)}</em>`,
    hallIntro:
      "Las cinco mejores puntuaciones en solitario, guardadas en este dispositivo. Escribe tu nombre y reta a tus amigos.",
    clearList: "Borrar lista",
    moreKicker: "Más quizzes",
    moreTitle: "Que siga rodando el balón",
    seeAll: (n) => `Ver los ${n} quizzes`,
    play: "Jugar",
    passPhone: "Pasa el móvil",
    yourTurn: "Tu turno",
    copyCode: "Copiar código",
    shareLink: "Compartir enlace",
    imReady: "Estoy listo",
    startGame: "Empezar la partida",
    backSheet: "Volver a la ficha",
    quizBrand: (badge) => `Quiz de ${badge}`,
    progressAria: "Progreso del quiz",
    timeLeftAria: "Tiempo restante",
    questionAria: "Pregunta",
    questionCounter: (current, total) => `Pregunta ${current} / ${total}`,
    qBadge: (n) => `${n} preg.`,
    nextQuestion: "Siguiente pregunta",
    keyboardHint: "Consejo: pulsa 1–4 (o A–D) para responder y Enter para continuar.",
    languageAria: "Elige un idioma",
  },
  pt: {
    skip: "Saltar para o conteúdo",
    homeAria: "início",
    navQuizAria: "Navegação dos quizzes",
    allQuizzes: "Todos os quizzes",
    pill: "Quiz não oficial",
    hubPill: "Quiz não oficial · Inglaterra",
    hubTitle: "Three Lions Quiz — O belo jogo, clube a clube.",
    hubDescription: sitePt.description,
    hubTagline: "O quiz de futebol de Inglaterra",
    hubKicker: "Futebol inglês · 100% feito por aficionados",
    hubH1: "O belo jogo,<span>clube a clube.</span>",
    hubLead: (n, q) =>
      `Cento e quarenta e seis quizzes. ${q} perguntas. De Wembley a Anfield, da Premier League e da Championship à League One, à League Two, ao futebol amador, aos maiores clubes da Europa, ao Boca Juniors, ao River Plate, ao Independiente, ao Racing Club, ao Flamengo, ao Palmeiras, ao Corinthians, ao São Paulo, ao Vasco da Gama, ao Santos e ao Peñarol na América Latina, ao E.C. Maresia no separador amador do Brasil e à história do jogo em Football culture. Escolhe o teu emblema e prova que percebes de futebol.`,
    crestAlt: "Emblema do Three Lions Quiz: três leões dourados sobre um escudo com uma cruz vermelha e uma bola",
    tabsAria: "Escolhe uma categoria de quiz",
    statsAria: "O site em números",
    quizzesLabel: "quizzes",
    questionsLabel: "perguntas",
    formatsLabel: "formatos",
    modesLabel: "modos de jogo",
    scribble: "Está a voltar a casa!",
    languageAria: "Escolhe um idioma",
    shareWhatsApp: "Partilhar no WhatsApp",
    followInstagram: "Segue-nos no Instagram",
    shareSite: "Partilhar o quiz",
    ticker: [
      "1966 e a contar",
      "Três leões na camisola",
      "Está a voltar a casa",
      "Noites de Wembley",
      "Até 53 perguntas por quiz",
      "4 formatos · 4 modos",
      "As grandes noites da Europa",
    ],
    featuresKicker: "Dia de jogo, resolvido",
    featuresTitle: "Simples, rápido,<br><em>feito para aficionados.</em>",
    featuresLead:
      "Sem conta. Sem anúncios. Sem folhas de cálculo de transferências. Só tu, os teus amigos e os clubes por quem gritas todos os fins de semana.",
    flagSmall: "Desde 2026 · Por amor ao jogo",
    feature1Title: "Quatro formatos, quatro ritmos",
    feature1Text:
      "Começa com um Aquecimento (8 perguntas, 25 segundos cada). Sobe para Arranque, Lenda ou a Maratona completa de 30 perguntas nos nossos maiores quizzes. Cada resposta certa vale 100 pontos, mais até 50 extra por rapidez.",
    feature2Title: "Solo, duelo, multi ou online",
    feature2Text:
      "Joga sozinho. Desafia um amigo num duelo. Passa o telemóvel a três ou quatro amigos no modo Multi. Ou abre uma sala online e enfrenta até três amigos, cada um no seu telemóvel.",
    feature3Title: "Uma história em cada resposta",
    feature3Text:
      "Cada pergunta vem com um facto curto e verificado. Aprende algo novo, resolve uma discussão e volta para conquistar um lugar no salão da fama do teu clube.",
    signoff: "Cento e quarenta e seis quizzes. Dez países. <span>Escolhe o teu quiz e canta o teu hino.</span>",
    footerHub:
      "Three Lions Quiz — um quiz não oficial feito por aficionados. Sem ligação à FA, à Premier League, à EFL ou a qualquer clube.",
    footerHand: "Feito com amor em Inglaterra.",
    footerClub: (name) => `Three Lions Quiz — um quiz não oficial feito por aficionados, sem ligação a ${name}.`,
    startAria: (title) => `Começar: ${title}`,
    cardQuestions: (n) => `${n} perguntas`,
    cardFormats: "4 formatos",
    cardModes: "4 modos",
    cardCta: (cta) => `Começar ${cta}`,
    quizWord: "quiz",
    quizzesWord: "quizzes",
    jumpAria: (aria) => `Ir para um quiz de ${aria}`,
    chooseCountry: "Escolhe um país",
    chooseGroup: "Escolhe um grupo",
    panelCount: (num, total, n) => `${num} / ${total} · ${n} ${n === 1 ? "quiz" : "quizzes"}`,
    whatsappText: (url) =>
      `Three Lions Quiz — 146 quizzes de futebol gratuitos. Escolhe o teu emblema e prova que percebes de futebol: ${url}`,
    metaDescSuffix: (n) => `${n} perguntas, quatro formatos e quatro modos de jogo.`,
    heroStatsAria: "O quiz em números",
    matchSheet: "Ficha do jogo",
    chooseFormat: "Escolhe o teu formato",
    modeLegend: "Modo de jogo",
    modeNames: { solo: "Solo", duel: "Duelo", multi: "Multi", online: "Online" },
    modeHintSolo: "Partida a solo. A tua pontuação pode entrar no salão da fama.",
    formatLegend: "Formato do quiz",
    formatMeta: (n, time) => `${n} perguntas · ${time} s`,
    onlineLegend: "Ação online",
    createRoom: "Criar uma sala",
    joinRoom: "Entrar numa sala",
    roomCode: "Código da sala",
    roomCodePlaceholder: "p. ex. K7M2",
    playerCount: "Número de jogadores",
    yourNickname: "A tua alcunha",
    playerN: (n) => `Jogador ${n}`,
    rules:
      "<strong>100 pts</strong> por resposta certa, e até <strong>+50 pts</strong> de bónus por rapidez. As cinco melhores pontuações a solo entram no salão da fama.",
    startButton: "Apito de início",
    consoleFoot: (badge) => `Sem conta nem anúncios. Só ${badge}.`,
    hallKicker: "Salão da fama",
    hallTitle: (badge) => `O salão da fama de <em>${esc(badge)}</em>`,
    hallIntro:
      "As cinco melhores pontuações a solo, guardadas neste dispositivo. Escreve o teu nome e desafia os teus amigos.",
    clearList: "Limpar lista",
    moreKicker: "Mais quizzes",
    moreTitle: "Que a bola continue a rolar",
    seeAll: (n) => `Ver todos os ${n} quizzes`,
    play: "Jogar",
    passPhone: "Passa o telemóvel",
    yourTurn: "É a tua vez",
    copyCode: "Copiar código",
    shareLink: "Partilhar link",
    imReady: "Estou pronto",
    startGame: "Começar o jogo",
    backSheet: "Voltar à ficha do jogo",
    quizBrand: (badge) => `Quiz de ${badge}`,
    progressAria: "Progresso do quiz",
    timeLeftAria: "Tempo restante",
    questionAria: "Pergunta",
    questionCounter: (current, total) => `Pergunta ${current} / ${total}`,
    qBadge: (n) => `${n} perg.`,
    nextQuestion: "Pergunta seguinte",
    keyboardHint: "Dica: carrega em 1–4 (ou A–D) para responder e em Enter para continuar.",
  },
  fr: {
    skip: "Aller au contenu",
    homeAria: "accueil",
    navQuizAria: "Navigation des quiz",
    allQuizzes: "Tous les quiz",
    pill: "Quiz non officiel",
    hubPill: "Quiz non officiel · Angleterre",
    hubTitle: "Three Lions Quiz — Le beau jeu, club par club.",
    hubDescription: siteFr.description,
    hubTagline: "Le quiz de foot anglais",
    hubKicker: "Football anglais · 100 % fait par des passionnés",
    hubH1: "Le beau jeu,<span>club par club.</span>",
    hubLead: (n, q) =>
      `Cent quarante-six quiz. ${q} questions. De Wembley à Anfield, de la Premier League et de la Championship à la League One, à la League Two, au football amateur, aux plus grands clubs d'Europe, à Boca Juniors, à River Plate, à Independiente, à Racing Club, à Flamengo, à Palmeiras, à Corinthians, à São Paulo, à Vasco da Gama, à Santos et à Peñarol en Amérique latine, à l'E.C. Maresia dans l'onglet amateur du Brésil et à l'histoire du jeu dans Culture foot. Choisis ton écusson et montre que tu connais ton football.`,
    crestAlt: "Écusson de Three Lions Quiz : trois lions dorés au-dessus d'un écusson à croix rouge et d'un ballon",
    tabsAria: "Choisis une catégorie de quiz",
    statsAria: "Le site en chiffres",
    quizzesLabel: "quiz",
    questionsLabel: "questions",
    formatsLabel: "formats",
    modesLabel: "modes de jeu",
    scribble: "It's coming home !",
    languageAria: "Choisis une langue",
    shareWhatsApp: "Partager sur WhatsApp",
    followInstagram: "Suis-nous sur Instagram",
    shareSite: "Partager le quiz",
    ticker: [
      "1966 et on compte",
      "Trois lions sur un maillot",
      "It's coming home",
      "Les soirées de Wembley",
      "Jusqu'à 53 questions par quiz",
      "4 formats · 4 modes",
      "Les grandes soirées d'Europe",
    ],
    featuresKicker: "Jour de match, réglé",
    featuresTitle: "Simple, rapide,<br><em>fait pour les passionnés.</em>",
    featuresLead:
      "Sans compte. Sans pub. Sans tableur de transferts. Juste toi, tes amis et les clubs pour qui tu cries chaque week-end.",
    flagSmall: "Depuis 2026 · Par amour du jeu",
    feature1Title: "Quatre formats, quatre rythmes",
    feature1Text:
      "Commence par un Échauffement (8 questions, 25 secondes chacune). Passe à Départ, Légende ou au Marathon complet de 30 questions sur nos plus grands quiz. Chaque bonne réponse vaut 100 points, plus jusqu'à 50 points de bonus pour la rapidité.",
    feature2Title: "Solo, duel, multi ou en ligne",
    feature2Text:
      "Joue seul. Défie un ami en duel. Passe le téléphone à trois ou quatre amis en mode Multi. Ou ouvre une salle en ligne et affronte jusqu'à trois amis, chacun sur son téléphone.",
    feature3Title: "Une histoire dans chaque réponse",
    feature3Text:
      "Chaque question vient avec un fait court et vérifié. Apprends quelque chose de nouveau, tranche un débat et reviens conquérir une place dans le panthéon de ton club.",
    signoff: "Cent quarante-six quiz. Dix pays. <span>Choisis ton quiz et chante ton hymne.</span>",
    footerHub:
      "Three Lions Quiz — un quiz non officiel fait par des passionnés. Sans lien avec la FA, la Premier League, l'EFL ni aucun club.",
    footerHand: "Fait avec amour en Angleterre.",
    footerClub: (name) => `Three Lions Quiz — un quiz non officiel fait par des passionnés, sans lien avec ${name}.`,
    startAria: (title) => `Jouer : ${title}`,
    cardQuestions: (n) => `${n} questions`,
    cardFormats: "4 formats",
    cardModes: "4 modes",
    cardCta: (cta) => `Jouer ${cta}`,
    quizWord: "quiz",
    quizzesWord: "quiz",
    jumpAria: (aria) => `Aller à un quiz : ${aria}`,
    chooseCountry: "Choisis un pays",
    chooseGroup: "Choisis un groupe",
    panelCount: (num, total, n) => `${num} / ${total} · ${n} ${n === 1 ? "quiz" : "quiz"}`,
    whatsappText: (url) =>
      `Three Lions Quiz — 146 quiz de foot gratuits. Choisis ton écusson et montre ce que tu sais de foot : ${url}`,
    metaDescSuffix: (n) => `${n} questions, quatre formats et quatre modes de jeu.`,
    heroStatsAria: "Le quiz en chiffres",
    matchSheet: "Feuille de match",
    chooseFormat: "Choisis ton format",
    modeLegend: "Mode de jeu",
    modeNames: { solo: "Solo", duel: "Duel", multi: "Multi", online: "En ligne" },
    modeHintSolo: "Partie en solo. Ton score peut entrer dans le panthéon du club.",
    formatLegend: "Format du quiz",
    formatMeta: (n, time) => `${n} questions · ${time} s`,
    onlineLegend: "Partie en ligne",
    createRoom: "Créer une salle",
    joinRoom: "Rejoindre une salle",
    roomCode: "Code de la salle",
    roomCodePlaceholder: "p. ex. K7M2",
    playerCount: "Nombre de joueurs",
    yourNickname: "Ton pseudo",
    playerN: (n) => `Joueur ${n}`,
    rules:
      "<strong>100 pts</strong> par bonne réponse, plus jusqu'à <strong>+50 pts</strong> de bonus pour la rapidité. Les cinq meilleurs scores en solo entrent dans le panthéon.",
    startButton: "Coup d'envoi",
    consoleFoot: (badge) => `Sans compte, sans pub. Juste ${badge}.`,
    hallKicker: "Panthéon",
    hallTitle: (badge) => `Le panthéon de <em>${esc(badge)}</em>`,
    hallIntro:
      "Les cinq meilleurs scores en solo, gardés sur cet appareil. Entre ton nom, puis défie tes amis.",
    clearList: "Vider la liste",
    moreKicker: "Plus de quiz",
    moreTitle: "Que le ballon continue de rouler",
    seeAll: (n) => `Voir les ${n} quiz`,
    play: "Jouer",
    passPhone: "Passe le téléphone",
    yourTurn: "À toi",
    copyCode: "Copier le code",
    shareLink: "Partager le lien",
    imReady: "Je suis prêt",
    startGame: "Lancer la partie",
    backSheet: "Retour à la feuille de match",
    quizBrand: (badge) => `Quiz ${badge}`,
    progressAria: "Progression du quiz",
    timeLeftAria: "Temps restant",
    questionAria: "Question",
    questionCounter: (current, total) => `Question ${current} / ${total}`,
    qBadge: (n) => `${n} quest.`,
    nextQuestion: "Question suivante",
    keyboardHint: "Astuce : appuie sur 1–4 (ou A–D) pour répondre, sur Entrée pour continuer.",
  },
};

/* ------------------------------------------------------------------ */
/* Load and validate question banks                                    */
/* ------------------------------------------------------------------ */

const loadMeta = (dirName, label) => {
  const map = new Map();
  const dir = join(root, "scripts", dirName);
  if (existsSync(dir)) {
    for (const entry of readdirSync(dir)) {
      if (!entry.endsWith(".json")) continue;
      const slug = entry.replace(/\.json$/, "");
      try {
        map.set(slug, JSON.parse(readFileSync(join(dir, entry), "utf8")));
      } catch (error) {
        console.error(`${label} metadata for ${slug} is not valid JSON: ${error.message}`);
      }
    }
  }
  return map;
};
const esMeta = loadMeta("es-meta", "Spanish");
const ptMeta = loadMeta("pt-meta", "Portuguese");
const frMeta = loadMeta("fr-meta", "French");
const langMeta = { es: esMeta, pt: ptMeta, fr: frMeta };

const banks = { en: new Map(), es: new Map(), pt: new Map(), fr: new Map() };
const errors = [];
let totalQuestions = 0;
const listedQuizzes = quizzes.filter((q) => !q.unlisted);

function validateBank(bank, slug, lang) {
  const whereLang = lang === "es" ? " (ES)" : lang === "pt" ? " (PT)" : lang === "fr" ? " (FR)" : "";
  if (bank.id !== slug) errors.push(`${slug}${whereLang}: id mismatch (${bank.id})`);
  if (!Array.isArray(bank.questions) || bank.questions.length < 20) {
    errors.push(`${slug}${whereLang}: needs at least 20 questions`);
    return false;
  }
  const seen = new Set();
  let ok = true;
  bank.questions.forEach((q, index) => {
    const where = `${slug}${whereLang} question ${index + 1}`;
    if (!q || typeof q.q !== "string" || q.q.length < 8) {
      errors.push(`${where}: bad question text`);
      ok = false;
    }
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      errors.push(`${where}: needs 4 options`);
      ok = false;
    } else {
      if (new Set(q.options.map((o) => String(o).trim().toLowerCase())).size !== 4) {
        errors.push(`${where}: duplicate options`);
        ok = false;
      }
      if (q.options.some((o) => typeof o !== "string" || !o.trim())) {
        errors.push(`${where}: empty option`);
        ok = false;
      }
    }
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) {
      errors.push(`${where}: bad answer index`);
      ok = false;
    }
    if (![1, 2, 3].includes(q.level)) {
      errors.push(`${where}: bad level`);
      ok = false;
    }
    if (typeof q.fact !== "string" || q.fact.length < 8) {
      errors.push(`${where}: missing fact`);
      ok = false;
    }
    if (typeof q.theme !== "string" || !q.theme.trim()) {
      errors.push(`${where}: missing theme`);
      ok = false;
    }
    if (seen.has(q.q)) {
      errors.push(`${where}: duplicate question`);
      ok = false;
    }
    seen.add(q.q);
  });
  return ok;
}

for (const meta of quizzes) {
  for (const lang of ["en", "es", "pt", "fr"]) {
    const file = join(dataDir, ...(lang === "en" ? [] : [lang]), `${meta.slug}.json`);
    const tag = lang === "en" ? "" : ` (${lang.toUpperCase()})`;
    if (!existsSync(file)) {
      errors.push(`${meta.slug}${tag}: missing ${file}`);
      continue;
    }
    let bank;
    try {
      bank = JSON.parse(readFileSync(file, "utf8"));
    } catch (error) {
      errors.push(`${meta.slug}${tag}: invalid JSON (${error.message})`);
      continue;
    }
    if (validateBank(bank, meta.slug, lang)) {
      banks[lang].set(meta.slug, bank);
      if (lang === "en") totalQuestions += bank.questions.length;
    }
  }
  for (const lang of ["es", "pt", "fr"]) {
    if (banks.en.has(meta.slug) && banks[lang].has(meta.slug)) {
      if (banks.en.get(meta.slug).questions.length !== banks[lang].get(meta.slug).questions.length) {
        errors.push(`${meta.slug} (${lang.toUpperCase()}): question count differs from English`);
      }
      if (!langMeta[lang].has(meta.slug)) {
        errors.push(`${meta.slug} (${lang.toUpperCase()}): missing scripts/${lang}-meta/${meta.slug}.json`);
      }
    }
  }
}

function writeIfChanged(file, content) {
  mkdirSync(dirname(file), { recursive: true });
  if (existsSync(file) && readFileSync(file, "utf8") === content) return false;
  writeFileSync(file, content);
  return true;
}

if (errors.length) {
  console.error("Question bank validation failed:\n - " + errors.join("\n - "));
  process.exit(1);
}

/* ------------------------------------------------------------------ */
/* Language configuration and localized quiz metadata                  */
/* ------------------------------------------------------------------ */

const CONFIG = {
  en: {
    lang: "en",
    prefix: "",
    dataSub: "",
    site: site,
    categories: categories,
    subCountries: { europe: europeCountries, "south-america": southAmericaCountries },
    formats: formats,
    quizDir: quizOutDir,
    T: STR.en,
  },
  es: {
    lang: "es",
    prefix: "/es",
    dataSub: "es/",
    site: { ...site, ...siteEs, url: `${site.url}/es` },
    categories: categoriesEs,
    subCountries: { europe: europeCountriesEs, "south-america": southAmericaCountriesEs },
    formats: formatsEs,
    quizDir: quizOutDirEs,
    T: STR.es,
  },
  pt: {
    lang: "pt",
    prefix: "/pt",
    dataSub: "pt/",
    site: { ...site, ...sitePt, url: `${site.url}/pt` },
    categories: categoriesPt,
    subCountries: { europe: europeCountriesPt, "south-america": southAmericaCountriesPt },
    formats: formatsPt,
    quizDir: quizOutDirPt,
    T: STR.pt,
  },
  fr: {
    lang: "fr",
    prefix: "/fr",
    dataSub: "fr/",
    site: { ...site, ...siteFr, url: `${site.url}/fr` },
    categories: categoriesFr,
    subCountries: { europe: europeCountriesFr, "south-america": southAmericaCountriesFr },
    formats: formatsFr,
    quizDir: quizOutDirFr,
    T: STR.fr,
  },
};

const quizHref = (lang, slug) => `${CONFIG[lang].prefix}/quiz/${slug}/`;
const langAttr = (lang) => (lang === "en" ? "" : ` data-lang="${lang}" data-bank-base="/assets/data/${lang}"`);

const LOC_BITS = {
  es: {
    heroTop: "El gran quiz",
    kicker: (since, count) => `Desde ${since} · ${count} preguntas`,
    lead: (since, count, badge) =>
      `Desde ${since} hasta hoy: <strong>${count} preguntas</strong> para descubrir si de verdad lo sabes todo sobre ${badge}. Juega en solitario, en duelo, con 3 o 4 amigos en Multi, o abre una sala online y juega con tus amigos desde sus propios móviles.`,
  },
  pt: {
    heroTop: "O grande quiz",
    kicker: (since, count) => `Desde ${since} · ${count} perguntas`,
    lead: (since, count, badge) =>
      `Desde ${since} até hoje: <strong>${count} perguntas</strong> para descobrir se realmente sabes tudo sobre ${badge}. Joga sozinho, num duelo, com 3 ou 4 amigos em Multi, ou abre uma sala online e joga com os amigos nos vossos próprios telemóveis.`,
  },
  fr: {
    heroTop: "Le grand quiz",
    kicker: (since, count) => `Depuis ${since} · ${count} questions`,
    lead: (since, count, badge) =>
      `De ${since} à aujourd'hui : <strong>${count} questions</strong> pour savoir si tu connais vraiment tout sur ${badge}. Joue en solo, en duel, à 3 ou 4 amis en Multi, ou ouvre une salle en ligne et joue avec tes amis sur leurs propres téléphones.`,
  },
};

function localizedQuiz(meta, lang, count) {
  const base = { ...meta, href: quizHref(lang, meta.slug) };
  if (lang === "en") return { ...base, cta: meta.cta };
  const m = langMeta[lang].get(meta.slug);
  const bits = LOC_BITS[lang];
  return {
    ...base,
    badge: m.badge,
    navLabel: m.navLabel,
    cardTitle: m.cardTitle,
    heroTop: bits.heroTop,
    heroAccent: m.heroAccent,
    kicker: bits.kicker(meta.since, count),
    shortLead: m.shortLead,
    lead: bits.lead(meta.since, count, m.badge),
    cta: lowerFirst(m.cardTitle),
    scribble: m.scribble,
    posterTag: m.posterTag,
    posterStamp: m.posterStamp,
    heroStats: meta.heroStats.map((stat, index) => ({ value: stat.value, label: m.heroStats[index] })),
    imageAlt: m.imageAlt,
  };
}

/* ------------------------------------------------------------------ */
/* Shared header / footer                                              */
/* ------------------------------------------------------------------ */

function languageSwitch(lang, slug = null) {
  const items = [
    { code: "en", label: "English", flag: flagEn },
    { code: "es", label: "Español", flag: flagEs },
    { code: "pt", label: "Português", flag: flagPt },
    { code: "fr", label: "Français", flag: flagFr },
  ].map(({ code, label, flag }) => {
    const href = `${code === "en" ? "" : `/${code}`}${slug ? `/quiz/${slug}/` : "/"}`;
    const current = code === lang;
    return `<a class="lang-switch${current ? " is-current" : ""}" href="${href}" hreflang="${code}" lang="${code}" aria-label="${label}" title="${label}"${current ? ' aria-current="true"' : ""}>${flag}<span>${label}</span></a>`;
  });
  return `<nav class="lang-switches" aria-label="${esc(STR[lang].languageAria)}">${items.join("")}</nav>`;
}

function topbar(lang, { activeSlug = null, hub = false } = {}) {
  const cfg = CONFIG[lang];
  const T = cfg.T;
  const homeHref = `${cfg.prefix}/`;
  const brand = `
    <a class="brand" href="${homeHref}" aria-label="${esc(cfg.site.name)} — ${T.homeAria}">
      <span class="brand__badge" aria-hidden="true"><img src="/assets/img/crest-logo.jpg" alt="" width="1024" height="1024"></span>
      <span class="brand__text">
        <span class="brand__name">Three <em>Lions</em> Quiz</span>
        <span class="brand__sub">${esc(cfg.site.tagline)}</span>
      </span>
    </a>`;
  if (hub) {
    return `
  <header class="topbar topbar--hub">
    ${brand}
    <div class="topbar__nav">
      <p class="topbar__pill">${star} ${T.hubPill}</p>
    </div>
    ${languageSwitch(lang)}
  </header>`;
  }
  const links = listedQuizzes
    .map((base) => {
      const q = localizedQuiz(base, lang, banks[lang].get(base.slug).questions.length);
      return `<a class="topbar__link site-link${q.slug === activeSlug ? " is-current" : ""}" href="${q.href}" style="--dot:${q.colors.primary}"${q.slug === activeSlug ? ' aria-current="page"' : ""}><span class="site-link__dot" aria-hidden="true"></span>${esc(q.navLabel)}</a>`;
    })
    .join("\n        ");
  return `
  <header class="topbar">
    ${brand}
    <nav class="topbar__nav" aria-label="${T.navQuizAria}">
      <a class="topbar__link topbar__link--home" href="${homeHref}">${arrowBack()} ${T.allQuizzes}</a>
      ${links}
      <p class="topbar__pill">${star} ${T.pill}</p>
    </nav>
    ${languageSwitch(lang, activeSlug)}
  </header>`;
}

function footer(lang, meta = null) {
  const T = STR[lang];
  const disclaimer = meta ? T.footerClub(meta.footerName) : T.footerHub;
  return `
  <footer class="footer">
    <p>${disclaimer}</p>
    <p class="footer__hand">${T.footerHand}</p>
  </footer>`;
}

/* ------------------------------------------------------------------ */
/* Hub page                                                            */
/* ------------------------------------------------------------------ */

function quizCard(meta, bank, lang) {
  const T = STR[lang];
  const count = bank.questions.length;
  const c = meta.colors;
  return `
        <a class="quiz-card" id="card-${meta.slug}" href="${meta.href}" style="--c-primary:${c.primary};--c-deep:${c.deep};--c-accent:${c.accent};--c-hi:${c.hi};--c-on:${c.on}" aria-label="${esc(T.startAria(meta.cardTitle))}">
          <span class="quiz-card__media">
            <img src="/assets/img/quizzes/${meta.slug}.jpg" alt="${esc(meta.imageAlt)}" width="1184" height="880" loading="lazy" decoding="async">
            <span class="quiz-card__badge">${esc(meta.badge)}</span>
            <span class="quiz-card__count">${esc(T.cardQuestions(count))}</span>
          </span>
          <span class="quiz-card__body">
            <span class="quiz-card__kicker">${esc(meta.kicker)}</span>
            <span class="quiz-card__title">${esc(meta.cardTitle)}</span>
            <span class="quiz-card__lead">${esc(meta.shortLead)}</span>
            <span class="quiz-card__meta">
              <span><strong>${count}</strong> ${T.questionsLabel}</span>
              <span><strong>4</strong> ${T.formatsLabel}</span>
              <span><strong>4</strong> ${T.modesLabel}</span>
            </span>
            <span class="quiz-card__cta">${esc(T.cardCta(meta.cta))} ${arrowSvg("quiz-card__arrow")}</span>
          </span>
        </a>`;
}

function buildHub(lang) {
  const cfg = CONFIG[lang];
  const T = cfg.T;
  const bankList = banks[lang];
  const allQuizzes = quizzes.map((meta) => localizedQuiz(meta, lang, bankList.get(meta.slug).questions.length));
  const listed = allQuizzes.filter((q) => !q.unlisted);
  const listedQuestions = listed.reduce((sum, meta) => sum + bankList.get(meta.slug).questions.length, 0);
  const siteUrl = `${cfg.site.url}/`;
  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(T.whatsappText(siteUrl))}`;

  const tabs = cfg.categories
    .map((cat, index) => {
      const count = listed.filter((q) => q.category === cat.id).length;
      return `<button type="button" class="hub__tab${index === 0 ? " is-active" : ""}" id="hub-tab-${cat.id}" role="tab" aria-selected="${index === 0}" aria-controls="hub-panel-${cat.id}" tabindex="${index === 0 ? "0" : "-1"}" data-hub-tab="${cat.id}">${esc(cat.label)}<span class="hub__tab-count" aria-hidden="true">${count}</span><span class="visually-hidden">, ${count} ${count === 1 ? T.quizWord : T.quizzesWord}</span></button>`;
    })
    .join("\n          ");

  const panels = cfg.categories
    .map((cat, index) => {
      const list = listed.filter((q) => q.category === cat.id);
      const number = String(index + 1).padStart(2, "0");
      const linksFor = (group, aria) =>
        `<nav class="hub__club-links" aria-label="${esc(T.jumpAria(aria))}">
            ${group
              .map(
                (q) =>
                  `<a class="hub__club-link" href="#card-${q.slug}" style="--dot:${q.colors.primary}"><span class="hub__club-dot" aria-hidden="true"></span>${esc(q.navLabel)}</a>`,
              )
              .join("\n            ")}
        </nav>`;
      let body;
      const subCountries = cfg.subCountries[cat.id] || [];
      if (subCountries.length) {
        const countryTabs = subCountries
          .map((country, cIndex) => {
            const count = list.filter((q) => q.country === country.id).length;
            return `<button type="button" class="hub__country-tab${cIndex === 0 ? " is-active" : ""}" id="hub-country-tab-${country.id}" role="tab" aria-selected="${cIndex === 0}" aria-controls="hub-country-${country.id}" tabindex="${cIndex === 0 ? "0" : "-1"}" data-hub-country="${country.id}">${esc(country.label)}<span class="hub__tab-count" aria-hidden="true">${count}</span><span class="visually-hidden">, ${count} ${count === 1 ? T.quizWord : T.quizzesWord}</span></button>`;
          })
          .join("\n          ");
        const countryPanels = subCountries
          .map((country, cIndex) => {
            const cList = list.filter((q) => q.country === country.id);
            const groups = country.groups || [];
            let inner;
            if (groups.length) {
              const groupTabs = groups
                .map((group, gIndex) => {
                  const gCount = cList.filter((q) => (q.group || "pro") === group.id).length;
                  return `<button type="button" class="hub__country-tab hub__country-tab--sub${gIndex === 0 ? " is-active" : ""}" id="hub-group-tab-${country.id}-${group.id}" role="tab" aria-selected="${gIndex === 0}" aria-controls="hub-group-${country.id}-${group.id}" tabindex="${gIndex === 0 ? "0" : "-1"}" data-hub-group="${group.id}">${esc(group.label)}<span class="hub__tab-count" aria-hidden="true">${gCount}</span><span class="visually-hidden">, ${gCount} ${gCount === 1 ? T.quizWord : T.quizzesWord}</span></button>`;
                })
                .join("\n          ");
              const groupPanels = groups
                .map((group, gIndex) => {
                  const gList = cList.filter((q) => (q.group || "pro") === group.id);
                  return `
          <div class="hub__group" id="hub-group-${country.id}-${group.id}" role="tabpanel" aria-labelledby="hub-group-tab-${country.id}-${group.id}" data-hub-group-panel="${group.id}"${gIndex === 0 ? "" : " hidden"}>
            ${linksFor(gList, group.label)}
            <div class="quiz-grid" data-count="${gList.length}">
              ${gList.map((q) => quizCard(q, bankList.get(q.slug), lang)).join("")}
            </div>
          </div>`;
                })
                .join("");
              inner = `
        <div class="hub__country-tabs hub__country-tabs--sub" role="tablist" aria-label="${esc(T.chooseGroup)}">
          ${groupTabs}
        </div>
        <div class="hub__groups">${groupPanels}
        </div>`;
            } else {
              inner = `${linksFor(cList, country.label)}
        <div class="quiz-grid" data-count="${cList.length}">
          ${cList.map((q) => quizCard(q, bankList.get(q.slug), lang)).join("")}
        </div>`;
            }
            return `
        <div class="hub__country" id="hub-country-${country.id}" role="tabpanel" aria-labelledby="hub-country-tab-${country.id}" data-hub-country-panel="${country.id}"${cIndex === 0 ? "" : " hidden"}>${inner}
        </div>`;
          })
          .join("");
        body = `
        <div class="hub__country-tabs" role="tablist" aria-label="${T.chooseCountry}">
          ${countryTabs}
        </div>
        <div class="hub__countries">${countryPanels}
        </div>`;
      } else {
        body = `
        ${linksFor(list, cat.aria)}
        <div class="quiz-grid" data-count="${list.length}">
          ${list.map((q) => quizCard(q, bankList.get(q.slug), lang)).join("")}
        </div>`;
      }
      return `
      <section class="hub__panel" id="hub-panel-${cat.id}" role="tabpanel" aria-labelledby="hub-tab-${cat.id}" data-hub-panel="${cat.id}"${index === 0 ? "" : " hidden"}>
        <div class="hub__panel-head">
          <div>
            <p class="hub__panel-kicker">${T.panelCount(number, String(cfg.categories.length).padStart(2, "0"), list.length)}</p>
            <h2 class="hub__panel-title">${esc(cat.label)}</h2>
          </div>
          <p class="hub__panel-blurb">${esc(cat.blurb)}</p>
        </div>${body}
      </section>`;
    })
    .join("");

  const tickerGroup = T.ticker.map((item) => `<span class="ticker__item">${item} ${star}</span>`).join("");

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(T.hubTitle)}</title>
  <meta name="description" content="${esc(T.hubDescription)}">
  <meta name="theme-color" content="#060b17">
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/img/icons/favicon-32.png">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/img/icons/icon-192.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/img/icons/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Three Lions">
  <link rel="preload" href="/assets/fonts/anton-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/css/base.css">
  <link rel="stylesheet" href="/assets/css/hub.css">
  ${apiBaseScript()}<script src="/assets/js/hub.js" defer></script>
  <script src="/assets/js/visits.js" defer></script>
</head>
<body data-view="hub"${langAttr(lang)}>${bgMarkup("1966")}
  <a class="skip-link" href="#main">${T.skip}</a>
  ${topbar(lang, { hub: true })}

  <main id="main">
    <section class="hub" aria-labelledby="hub-title">
      <div class="hub__hero">
        <div class="hub__crest-frame">
          <img src="/assets/img/crest-logo.jpg" alt="${esc(T.crestAlt)}" width="1024" height="1024" fetchpriority="high" decoding="async">
        </div>
        <p class="hub__wordmark" aria-hidden="true"><span>Three</span><span class="hub__word-lions">Lions</span><span>Quiz</span></p>
        <p class="hub__tagline"><span aria-hidden="true">✦</span> ${esc(T.hubTagline)} <span aria-hidden="true">✦</span></p>
        <p class="kicker">${esc(T.hubKicker)}</p>
        <h1 class="hub__title" id="hub-title">${T.hubH1}</h1>
        <p class="hub__lead">${T.hubLead(listed.length, listedQuestions)}</p>

        <div class="hub__tabs" role="tablist" aria-label="${esc(T.tabsAria)}">
          ${tabs}
        </div>

        <ul class="hub__stats" aria-label="${esc(T.statsAria)}">
          <li><strong>${listed.length}</strong><span>${T.quizzesLabel}</span></li>
          <li><strong>${listedQuestions}</strong><span>${T.questionsLabel}</span></li>
          <li><strong>4</strong><span>${T.formatsLabel}</span></li>
          <li><strong>4</strong><span>${T.modesLabel}</span></li>
        </ul>

        <p class="hub__scribble">${esc(T.scribble)}</p>
        <div class="hub__actions">
          <a class="btn btn--ghost btn--whatsapp" id="share-whatsapp" href="${whatsappShareHref}" target="_blank" rel="noopener">${whatsappIcon} ${T.shareWhatsApp}</a>
          <a class="btn btn--ghost btn--instagram" href="https://www.instagram.com/threelionsquiz/" target="_blank" rel="noopener">${instagramIcon} ${T.followInstagram} <span class="btn__handle">@threelionsquiz</span></a>
          <button class="btn btn--ghost" id="share-site" type="button">${T.shareSite}</button>
        </div>
      </div>

      <div class="ticker-wrap hub__ticker" aria-hidden="true">
        <div class="ticker__track">
          <div class="ticker__group">${tickerGroup}</div>
          <div class="ticker__group">${tickerGroup}</div>
        </div>
      </div>

      <div class="hub__panels" id="quiz-grid">${panels}
      </div>

      <section class="hub__features" aria-labelledby="features-title">
        <div class="hub__features-head">
          <p class="kicker">${esc(T.featuresKicker)}</p>
          <h2 class="hub__features-title" id="features-title">${T.featuresTitle}</h2>
          <p class="hub__features-lead">${esc(T.featuresLead)}</p>
          <div class="hub__flag" aria-hidden="true">
            <span class="hub__flag-cross"></span>
            <span class="hub__flag-copy"><strong>Three Lions Quiz</strong><small>${esc(T.flagSmall)}</small></span>
          </div>
        </div>
        <ol class="hub__features-list">
          <li class="feature">
            <span class="feature__num">01</span>
            <div>
              <h3>${esc(T.feature1Title)}</h3>
              <p>${esc(T.feature1Text)}</p>
            </div>
          </li>
          <li class="feature">
            <span class="feature__num">02</span>
            <div>
              <h3>${esc(T.feature2Title)}</h3>
              <p>${esc(T.feature2Text)}</p>
            </div>
          </li>
          <li class="feature">
            <span class="feature__num">03</span>
            <div>
              <h3>${esc(T.feature3Title)}</h3>
              <p>${esc(T.feature3Text)}</p>
            </div>
          </li>
        </ol>
      </section>

      <div class="hub__signoff">
        <p>${T.signoff}</p>
      </div>
    </section>
  </main>

  ${footer(lang)}
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* Quiz pages                                                          */
/* ------------------------------------------------------------------ */

function modeMarkup(lang) {
  const T = STR[lang];
  return ["solo", "duel", "multi", "online"]
    .map(
      (value, index) =>
        `<label class="mode"><input type="radio" name="mode" value="${value}"${index === 0 ? " checked" : ""}><span>${T.modeNames[value]}</span></label>`,
    )
    .join("\n              ");
}

function formatBaseCount(format, bankLen) {
  return Math.min(format.count, bankLen);
}

function formulasMarkup(lang, bankLen) {
  const cfg = CONFIG[lang];
  const T = cfg.T;
  return cfg.formats
    .map(
      (f, index) => `
              <label class="formula">
                <input type="radio" name="formula" value="${f.id}"${index === 0 ? " checked" : ""}>
                <span class="formula__body">
                  <span class="formula__top">
                    <span class="formula__index">${String(index + 1).padStart(2, "0")}</span>
                    <span class="formula__dots" aria-hidden="true">${[0, 1, 2].map((n) => `<i${n < f.dots ? ' class="is-on"' : ""}></i>`).join("")}</span>
                  </span>
                  <span class="formula__name">${esc(f.name)}</span>
                  <span class="formula__meta">${esc(T.formatMeta(formatBaseCount(f, bankLen), f.time))}</span>
                  <span class="formula__duel" data-split="${f.id}"></span>
                </span>
              </label>`,
    )
    .join("");
}

function relatedQuizzes(lang, meta) {
  const cfg = CONFIG[lang];
  const T = cfg.T;
  const bankList = banks[lang];
  const all = quizzes.map((base) => localizedQuiz(base, lang, bankList.get(base.slug).questions.length));
  const sameCategory = all.filter((q) => q.category === meta.category && q.slug !== meta.slug);
  const others = all.filter((q) => q.category !== meta.category);
  const picks = [...sameCategory, ...others].slice(0, 3);
  return picks
    .map(
      (q) => `
          <a class="mini-card" href="${q.href}" style="--c-primary:${q.colors.primary};--c-hi:${q.colors.hi};--c-on:${q.colors.on}">
            <span class="mini-card__media"><img src="/assets/img/quizzes/${q.slug}.jpg" alt="" width="1184" height="880" loading="lazy" decoding="async"></span>
            <span class="mini-card__body">
              <span class="mini-card__kicker">${esc(q.badge)}</span>
              <span class="mini-card__title">${esc(q.cardTitle)}</span>
              <span class="mini-card__link">${T.play} ${arrowSvg("mini-card__arrow")}</span>
            </span>
          </a>`,
    )
    .join("");
}

function buildQuizPage(lang, baseMeta) {
  const cfg = CONFIG[lang];
  const T = cfg.T;
  const bank = banks[lang].get(baseMeta.slug);
  const meta = localizedQuiz(baseMeta, lang, bank.questions.length);
  const count = bank.questions.length;
  const c = meta.colors;
  const description = `${stripHtml(meta.lead)} ${T.metaDescSuffix(count)}`;
  const examples = ["Alex", "Sam", "Jordan", "Casey"];
  const placeholderPrefix = lang === "es" ? "p. ej." : lang === "pt" ? "p. ex." : lang === "fr" ? "p. ex." : "e.g.";
  const fields = [1, 2, 3, 4]
    .map(
      (n) => `
                <label class="field" data-field="p${n}">
                  <span class="field__label" data-label-for="p${n}">${n === 1 ? T.yourNickname : T.playerN(n)}</span>
                  <input type="text" id="input-p${n}" name="player${n}" maxlength="16" placeholder="${placeholderPrefix} ${examples[n - 1]}" autocomplete="off" autocapitalize="words" spellcheck="false">
                </label>`,
    )
    .join("");

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(cfg.site.name)} — ${esc(meta.cardTitle)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#060b17">
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/img/icons/favicon-32.png">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/img/icons/icon-192.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/img/icons/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Three Lions">
  <link rel="preload" href="/assets/fonts/anton-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/img/quizzes/${meta.slug}.jpg" as="image">
  <link rel="stylesheet" href="/assets/css/base.css">
  <link rel="stylesheet" href="/assets/css/quiz.css">
  ${apiBaseScript()}<script src="/assets/js/quiz.js" defer></script>
  <script src="/assets/js/online.js" defer></script>
  <script src="/assets/js/visits.js" defer></script>
</head>
<body data-view="quiz" data-quiz="${meta.slug}" data-badge="${esc(meta.badge)}" data-scribble="${esc(meta.scribble)}"${langAttr(lang)} style="${themeVars(c)}">${bgMarkup(meta.since)}
  <a class="skip-link" href="#main">${T.skip}</a>
  ${topbar(lang, { activeSlug: meta.slug })}

  <main id="main">
    <!-- ============================ QUIZ HOME ============================ -->
    <section class="screen screen--home" id="screen-home" aria-labelledby="home-title">
      <div class="hero">
        <div class="hero__copy">
          <p class="kicker">${esc(meta.kicker)}</p>
          <h1 class="hero__title" id="home-title">
            <span>${esc(meta.heroTop)}</span>
            <span class="hero__title-accent">${esc(meta.heroAccent)}</span>
          </h1>
          <p class="hero__lead">${meta.lead}</p>
          <ul class="hero__stats" aria-label="${esc(T.heroStatsAria)}">
            <li><strong>${esc(meta.heroStats[0].value)}</strong><span>${esc(meta.heroStats[0].label)}</span></li>
            <li><strong>${esc(meta.heroStats[1].value)}</strong><span>${esc(meta.heroStats[1].label)}</span></li>
            <li><strong>${count}</strong><span>${T.questionsLabel}</span></li>
            <li><strong>4</strong><span>${T.modesLabel}</span></li>
          </ul>
          <p class="hero__scribble">${esc(meta.scribble)}</p>
        </div>

        <div class="hero__side">
          <figure class="poster">
            <div class="poster__frame">
              <img src="/assets/img/quizzes/${meta.slug}.jpg" alt="${esc(meta.imageAlt)}" width="1184" height="880" fetchpriority="high" decoding="async">
            </div>
            <figcaption class="poster__tag">${esc(meta.posterTag)}</figcaption>
            <span class="poster__stamp">${star} ${esc(meta.posterStamp)}</span>
          </figure>

          <div class="console" id="console" data-mode="solo">
            <div class="console__top">
              <div>
                <p class="console__kicker">${T.matchSheet}</p>
                <h2 class="console__title">${T.chooseFormat}</h2>
              </div>
              <span class="console__badge" aria-hidden="true">${esc(T.qBadge(count))}</span>
            </div>

            <fieldset class="modes">
              <legend class="visually-hidden">${T.modeLegend}</legend>
              ${modeMarkup(lang)}
            </fieldset>

            <p class="mode-hint" id="mode-hint">${T.modeHintSolo}</p>

            <form class="setup" id="setup-form" novalidate>
              <fieldset class="formulas">
                <legend class="visually-hidden">${T.formatLegend}</legend>${formulasMarkup(lang, count)}
              </fieldset>

              <div class="online-setup" id="online-setup">
                <fieldset class="online-action">
                  <legend class="visually-hidden">${T.onlineLegend}</legend>
                  <label class="online-choice">
                    <input type="radio" name="onlineAction" value="create" checked>
                    <span>${T.createRoom}</span>
                  </label>
                  <label class="online-choice">
                    <input type="radio" name="onlineAction" value="join">
                    <span>${T.joinRoom}</span>
                  </label>
                </fieldset>
                <label class="field online-code">
                  <span class="field__label">${T.roomCode}</span>
                  <input type="text" id="input-online-code" name="onlineCode" maxlength="4" placeholder="${esc(T.roomCodePlaceholder)}" autocomplete="off" autocapitalize="characters" spellcheck="false">
                </label>
                <p class="online-error" id="online-error" role="alert" hidden></p>
              </div>

              <div class="multi-setup">
                <span class="multi-setup__label">${T.playerCount}</span>
                <fieldset class="count-toggle">
                  <legend class="visually-hidden">${T.playerCount}</legend>
                  <label class="count"><input type="radio" name="playerCount" value="3"><span>3</span></label>
                  <label class="count"><input type="radio" name="playerCount" value="4" checked><span>4</span></label>
                </fieldset>
              </div>

              <div class="fields">${fields}
              </div>

              <p class="setup-error" id="setup-error" role="alert" hidden></p>

              <p class="rules" id="rules">${T.rules}</p>

              <button class="btn btn--primary btn--xl btn--block" id="start-btn" type="submit">
                <span id="start-label">${T.startButton}</span>
                ${arrowSvg()}
              </button>
              <p class="console__foot" id="console-foot">${esc(T.consoleFoot(meta.badge))}</p>
            </form>
          </div>
        </div>
      </div>

      <section class="wall" aria-labelledby="wall-title">
        <div class="wall__head">
          <div>
            <p class="kicker">${T.hallKicker}</p>
            <h2 class="wall__title" id="wall-title">${T.hallTitle(meta.badge)}</h2>
          </div>
          <div class="wall__intro">
            <p>${esc(T.hallIntro)}</p>
            <button class="wall__clear" id="wall-clear" type="button">${T.clearList}</button>
          </div>
        </div>
        <ol class="wall__list" id="hall-list"></ol>
      </section>

      <section class="more" aria-labelledby="more-title">
        <div class="more__head">
          <div>
            <p class="kicker">${T.moreKicker}</p>
            <h2 class="more__title" id="more-title">${T.moreTitle}</h2>
          </div>
          <a class="more__all" href="${cfg.prefix}/">${esc(T.seeAll(listedQuizzes.length))} ${arrowSvg("more__arrow")}</a>
        </div>
        <div class="more__grid">${relatedQuizzes(lang, meta)}
        </div>
      </section>
    </section>

    <!-- ============================ LOBBY / PASS THE PHONE ============================ -->
    <section class="screen screen--lobby" id="screen-lobby" hidden aria-labelledby="lobby-title">
      <div class="pass">
        <div class="pass__crest"><img src="/assets/img/crest-logo.jpg" alt="" width="1024" height="1024"></div>
        <p class="kicker" id="lobby-kicker">${T.passPhone}</p>
        <h1 class="pass__title" id="lobby-title" tabindex="-1">${T.yourTurn}</h1>
        <p class="pass__text" id="lobby-text"></p>
        <div class="pass__room" id="lobby-room" hidden>
          <span class="pass__room-label">${T.roomCode}</span>
          <strong class="pass__room-code" id="lobby-code">----</strong>
          <div class="pass__room-actions">
            <button class="btn btn--ghost btn--small" id="lobby-copy" type="button">${T.copyCode}</button>
            <button class="btn btn--primary btn--small" id="lobby-share" type="button">${T.shareLink}</button>
          </div>
        </div>
        <div class="pass__tokens" id="lobby-tokens"></div>
        <p class="pass__status" id="lobby-status" role="status" aria-live="polite" hidden></p>
        <button class="btn btn--primary btn--xl" id="lobby-ready" type="button">${T.imReady} ${arrowSvg()}</button>
        <button class="btn btn--primary btn--xl" id="lobby-start" type="button" hidden>${T.startGame} ${arrowSvg()}</button>
        <button class="pass__quit" id="lobby-quit" type="button">${T.backSheet}</button>
      </div>
    </section>

    <!-- ============================ QUIZ ============================ -->
    <section class="screen screen--quiz" id="screen-quiz" hidden aria-labelledby="q-question">
      <div class="quiz">
        <div class="quiz__top">
          <div class="quiz__meta">
            <div class="quiz__meta-row">
              <span class="quiz__brand">${esc(T.quizBrand(meta.badge))}</span>
              <span class="quiz__sep" aria-hidden="true">·</span>
              <span id="q-formula-label">${esc(cfg.formats[0].name)} · ${cfg.formats[0].time} s</span>
            </div>
            <div class="progress-track" id="progress-track" role="progressbar" aria-label="${esc(T.progressAria)}" aria-valuemin="0" aria-valuemax="${cfg.formats[0].count}" aria-valuenow="0">
              <div class="progress-track__fill" id="progress-fill"></div>
            </div>
          </div>
          <div class="timer" id="timer" role="timer" aria-label="${esc(T.timeLeftAria)}">
            <svg class="timer__ring" viewBox="0 0 48 48" aria-hidden="true">
              <circle class="timer__bg" cx="24" cy="24" r="20"></circle>
              <circle class="timer__fg" id="timer-circle" cx="24" cy="24" r="20"></circle>
            </svg>
            <span class="timer__num" id="timer-num">${cfg.formats[0].time}</span>
          </div>
        </div>

        <div class="scorebar" id="scorebar"></div>

        <article class="qcard" id="qcard" aria-label="${esc(T.questionAria)}">
          <header class="qcard__head">
            <div class="qcard__meta">
              <span class="chip chip--theme" id="q-theme"></span>
              <span class="chip chip--diff" id="q-diff"></span>
              <span class="chip chip--turn" id="q-turn" hidden></span>
            </div>
            <span class="qcard__count" id="q-counter">${esc(T.questionCounter(1, cfg.formats[0].count))}</span>
          </header>
          <h2 class="qcard__question" id="q-question" tabindex="-1"></h2>
          <div class="answers" id="answers"></div>
          <div class="feedback" id="feedback" hidden>
            <div class="feedback__head">
              <span class="feedback__icon" id="feedback-icon" aria-hidden="true"></span>
              <div class="feedback__text">
                <p class="feedback__title" id="feedback-title"></p>
                <p class="feedback__sub" id="feedback-sub"></p>
              </div>
              <span class="feedback__pts" id="feedback-pts"></span>
            </div>
            <p class="feedback__exp" id="feedback-exp"></p>
            <button class="btn btn--ink" id="next-btn" type="button">
              <span id="next-label">${T.nextQuestion}</span>
              ${arrowSvg()}
            </button>
          </div>
        </article>

        <p class="quiz__hint">${esc(T.keyboardHint)}</p>
      </div>
    </section>

    <!-- ============================ RESULT ============================ -->
    <section class="screen screen--result" id="screen-result" hidden aria-labelledby="result-title">
      <div class="result" id="result-content"></div>
      <canvas class="confetti" id="confetti" aria-hidden="true"></canvas>
    </section>
  </main>

  ${footer(lang, meta)}
  <p class="visually-hidden" id="a11y-live" aria-live="polite"></p>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* Analytics page (visits per quiz, internal dashboard, French)        */
/* ------------------------------------------------------------------ */

function buildAnalyticsPage() {
  const quizList = listedQuizzes.map((meta) => ({
    id: meta.slug,
    name: meta.badge,
    path: `/quiz/${meta.slug}/`,
  }));
  const json = JSON.stringify(quizList).replaceAll("<", "\\u003c");
  const total = listedQuizzes.length;

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Analytics — ${esc(site.name)}</title>
  <meta name="robots" content="noindex, nofollow">
  <meta name="description" content="Statistiques de visites par quiz : visites, visiteurs uniques, origine des visites et langue des quiz.">
  <meta name="theme-color" content="#060b17">
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/img/icons/favicon-32.png">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/img/icons/icon-192.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/img/icons/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Three Lions">
  <link rel="preload" href="/assets/fonts/anton-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/css/analytics.css?v=4">
</head>
<body data-view="analytics">
  <a class="skip-link" href="#main">Aller au contenu</a>

  <div class="bg" aria-hidden="true">
    <div class="bg__glow bg__glow--yellow"></div>
    <div class="bg__glow bg__glow--green"></div>
    <div class="bg__stripes"></div>
    <div class="bg__ghost">LIVE</div>
  </div>

  <header class="topbar">
    <a class="brand" href="/" aria-label="${esc(site.name)} — accueil">
      <span class="brand__badge" aria-hidden="true">
        <img src="/assets/img/crest-logo.jpg" alt="" width="1024" height="1024" decoding="async">
      </span>
      <span class="brand__text">
        <span class="brand__name">Three <em>Lions</em> Quiz</span>
        <span class="brand__sub">${esc(site.tagline)}</span>
      </span>
    </a>
    <p class="topbar__pill"><span aria-hidden="true">★</span> Analytics</p>
  </header>

  <main id="main" class="analytics">
    <section class="analytics__hero" aria-labelledby="analytics-title">
      <p class="kicker">Stats du site</p>
      <h1 class="analytics__title" id="analytics-title">Analytics <span>des quiz</span></h1>
      <p class="analytics__lead">Visites et visiteurs uniques pour chacun des ${total} quiz, aujourd’hui depuis minuit et depuis le début du comptage. La page montre aussi l’origine des visites (accès direct, moteur de recherche, réseau social…), le pays d’où viennent les visiteurs et la langue des quiz (anglais, espagnol, portugais ou français). Le nombre de personnes qui ont installé l’appli est aussi compté. Comptage anonyme, journée calée sur l’heure de Paris.</p>
      <p class="analytics__updated" data-analytics-updated>Chargement des statistiques…</p>
    </section>

    <section class="analytics__summary" aria-label="Résumé des visites">
      <article class="analytics-card analytics-card--live">
        <span class="analytics-card__label">En ligne</span>
        <strong data-analytics-stat="live">—</strong>
        <span class="analytics-card__hint">visiteurs actifs sur le site</span>
      </article>
      <article class="analytics-card">
        <span class="analytics-card__label">Aujourd’hui</span>
        <strong data-analytics-stat="site-today">—</strong>
        <span class="analytics-card__hint">visiteurs uniques sur le site</span>
      </article>
      <article class="analytics-card analytics-card--accent">
        <span class="analytics-card__label">Quiz aujourd’hui</span>
        <strong data-analytics-stat="today-views">—</strong>
        <span class="analytics-card__hint">visites de pages quiz</span>
      </article>
      <article class="analytics-card analytics-card--accent">
        <span class="analytics-card__label">Quiz cumulé</span>
        <strong data-analytics-stat="total-views">—</strong>
        <span class="analytics-card__hint">visites de pages quiz depuis le début</span>
      </article>
      <article class="analytics-card analytics-card--app">
        <span class="analytics-card__label">Appli installée</span>
        <strong data-analytics-stat="installs">—</strong>
        <span class="analytics-card__hint">personnes ayant installé l’appli ou l’ouvrant depuis leur écran d’accueil</span>
      </article>
    </section>

    <section class="analytics__split" aria-label="Origine des visites et langue des quiz">
      <article class="analytics__panel">
        <div class="analytics__panel-head">
          <h2 class="analytics__panel-title" id="analytics-sources-title">Origine des visites</h2>
          <span class="analytics__panel-note">1re origine du jour par visiteur</span>
        </div>
        <div class="analytics__table-wrap">
          <table class="analytics__table analytics__table--compact">
            <thead>
              <tr>
                <th scope="col">Source</th>
                <th scope="col">Visiteurs aujourd’hui</th>
                <th scope="col">Visiteurs uniques</th>
              </tr>
            </thead>
            <tbody data-analytics-sources>
              <tr><td class="analytics__empty" colspan="3">Chargement des statistiques…</td></tr>
            </tbody>
          </table>
        </div>
      </article>
      <article class="analytics__panel">
        <div class="analytics__panel-head">
          <h2 class="analytics__panel-title" id="analytics-langs-title">Langue des quiz</h2>
          <span class="analytics__panel-note">pages quiz vues</span>
        </div>
        <div class="analytics__table-wrap">
          <table class="analytics__table analytics__table--compact">
            <thead>
              <tr>
                <th scope="col">Langue</th>
                <th scope="col">Visites aujourd’hui</th>
                <th scope="col">Visiteurs aujourd’hui</th>
                <th scope="col">Visites cumulées</th>
                <th scope="col">Visiteurs cumulés</th>
              </tr>
            </thead>
            <tbody data-analytics-languages>
              <tr><td class="analytics__empty" colspan="5">Chargement des statistiques…</td></tr>
            </tbody>
          </table>
        </div>
      </article>
    </section>

    <section class="analytics__panel analytics__panel--countries" aria-labelledby="analytics-countries-title">
      <div class="analytics__panel-head">
        <h2 class="analytics__panel-title" id="analytics-countries-title">Origine des visites par pays</h2>
        <span class="analytics__panel-note">pays donné par le réseau, aucune adresse IP n’est stockée</span>
      </div>
      <div class="analytics__table-wrap">
        <table class="analytics__table analytics__table--compact">
          <thead>
            <tr>
              <th scope="col">Pays</th>
              <th scope="col">Visiteurs aujourd’hui</th>
              <th scope="col">Visiteurs uniques</th>
            </tr>
          </thead>
          <tbody data-analytics-countries>
            <tr><td class="analytics__empty" colspan="3">Chargement des statistiques…</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="analytics__panel" aria-labelledby="analytics-table-title">
      <div class="analytics__panel-head">
        <h2 class="analytics__panel-title" id="analytics-table-title">Visites par quiz</h2>
        <div class="analytics__sort" role="group" aria-label="Trier les quiz">
          <button type="button" class="analytics__sort-btn is-active" data-analytics-sort="total" aria-pressed="true">Cumulé</button>
          <button type="button" class="analytics__sort-btn" data-analytics-sort="today" aria-pressed="false">Aujourd’hui</button>
        </div>
      </div>
      <div class="analytics__table-wrap">
        <table class="analytics__table">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Quiz</th>
              <th scope="col">Visites aujourd’hui</th>
              <th scope="col">Visiteurs uniques aujourd’hui</th>
              <th scope="col">Visites cumulées</th>
              <th scope="col">Visiteurs uniques cumulés</th>
              <th scope="col">Dernière visite</th>
            </tr>
          </thead>
          <tbody data-analytics-rows>
            <tr><td class="analytics__empty" colspan="7">Chargement des statistiques…</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>

  <footer class="footer">
    <p>${esc(site.name)} — comptage anonyme des visites par quiz, de leur origine et de la langue, sans donnée personnelle.</p>
    <p class="footer__hand"><a href="/">Retour à l’accueil</a></p>
  </footer>
  <script type="application/json" id="an-quizzes">${json}</script>
  ${apiBaseScript()}<script src="/assets/js/analytics.js?v=7" defer></script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* Write files                                                         */
/* ------------------------------------------------------------------ */

let changed = 0;
if (writeIfChanged(join(root, "index.html"), buildHub("en"))) changed += 1;
if (writeIfChanged(join(root, "public", "es", "index.html"), buildHub("es"))) changed += 1;
if (writeIfChanged(join(root, "public", "pt", "index.html"), buildHub("pt"))) changed += 1;
if (writeIfChanged(join(root, "public", "fr", "index.html"), buildHub("fr"))) changed += 1;
if (writeIfChanged(join(root, "public", "analytics", "index.html"), buildAnalyticsPage())) changed += 1;

// Keep unchanged files untouched so a running dev server does not reload or
// cache stale pages when only one quiz bank changes.
const wantedSlugs = new Set(quizzes.map((meta) => meta.slug));
for (const dir of [quizOutDir, quizOutDirEs, quizOutDirPt, quizOutDirFr]) {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    if (!wantedSlugs.has(entry)) rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

for (const lang of ["en", "es", "pt", "fr"]) {
  const cfg = CONFIG[lang];
  for (const meta of quizzes) {
    const file = join(cfg.quizDir, meta.slug, "index.html");
    if (writeIfChanged(file, buildQuizPage(lang, meta))) changed += 1;
  }
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site.url}/</loc></url>
  <url><loc>${site.url}/es/</loc></url>
  <url><loc>${site.url}/pt/</loc></url>
  <url><loc>${site.url}/fr/</loc></url>
${listedQuizzes.map((q) => `  <url><loc>${site.url}/quiz/${q.slug}/</loc></url>\n  <url><loc>${site.url}/es/quiz/${q.slug}/</loc></url>\n  <url><loc>${site.url}/pt/quiz/${q.slug}/</loc></url>\n  <url><loc>${site.url}/fr/quiz/${q.slug}/</loc></url>`).join("\n")}
</urlset>
`;
if (writeIfChanged(join(root, "public", "sitemap.xml"), sitemap)) changed += 1;

console.log(
  `Built 4 hubs + ${quizzes.length * 4} quiz pages (EN + ES + PT + FR) · ${totalQuestions} questions per language · ${categories.length} categories · ${changed} file${changed === 1 ? "" : "s"} updated.`,
);
