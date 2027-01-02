// ===== Lisân Campus · application (Éditions Lisân)
// ---------- stockage local (confort de chaque appareil)
const store = {
  get(k, d) { try { const v = localStorage.getItem('lc.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('lc.' + k, JSON.stringify(v)); } catch (e) {} },
};
const state = {
  done: store.get('done', {}), quiz: store.get('quiz', {}), known: store.get('known', {}),
  words: store.get('words', {}), time: store.get('time', {}), rate: store.get('rate', 1), last: store.get('last', null),
  theme: store.get('theme', 'auto'), size: store.get('size', 'm'),
  rev: store.get('rev', {}), days: store.get('days', {}), minis: store.get('minis', {}), xpb: store.get('xpb', {}), shadow: store.get('shadow', {}), perso: store.get('perso', {}), lues: store.get('lues', {}),
};
const save = k => { store.set(k, state[k]); if (window.LisanAuth && window.LisanAuth.onSave) window.LisanAuth.onSave(k, state[k]); };

// ---------- temps minimum d'étude : une leçon ne se marque « terminée » qu'après un temps égal à la durée
// de son écoute (« Écouter la leçon », vitesse normale), au moins 40 secondes. Le temps n'avance que lorsque
// la page de la leçon est ouverte et visible, et que l'élève lit (activité récente) ou écoute ; il s'arrête
// dès qu'on quitte la page et reprend au retour.
// texte lu à voix haute : le français, et l'arabe entre [[...]] (lu par la voix arabe, ou formule transcrite)
// (chaque bloc : paragraphe, titre, liste, encadré, citation et tableaux, lus ligne par ligne avec le nom des colonnes ;
// parenthèses, guillemets, crochets et barres marquent une pause : voir blockSpeech() et pausePunct() plus bas)
const lessonSpeech = l => speechBlocks(l).join('. ');
const lessonText = l => lessonSpeech(l).replace(/\[\[.+?\]\]/g, '').replace(/\{\{|\}\}/g, '');
// durée de l'écoute à vitesse normale : 0,36 s par mot français, 0,7 s par mot arabe, 0,25 s de pause par phrase
function audioSeconds(text) {
  const t = String(text), ar = (t.match(/\[\[(.+?)\]\]/g) || []).map(x => x.slice(2, -2)).filter(x => x.split(/\s+/).length <= 8);
  const fr = t.replace(/\[\[.+?\]\]/g, ' ').split(/\s+/).filter(w => /\p{L}/u.test(w)).length;
  const arw = ar.reduce((n, x) => n + x.split(/\s+/).length, 0), pauses = (t.match(/[.!?;:]/g) || []).length;
  return fr * 0.36 + arw * 0.7 + pauses * 0.25;
}
// les romans en anglais comptent aussi le texte anglais (récit et dialogues) dans le temps d'étude
const storySeconds = l => l.body.some(b => b.enstory) ? audioSeconds(l.body.map(b => b.enstory ? b.enstory.map(p => p[0]).join(' ') : b.endialog ? b.endialog.lines.map(x => x[2]).join(' ') : '').join(' ')) : 0;
const needFor = l => Math.max(40, Math.min(1800, Math.round(audioSeconds(lessonSpeech(l)) + storySeconds(l))));
const fmtLeft = n => n >= 60 ? `${Math.floor(n / 60)} min ${String(n % 60).padStart(2, '0')} s` : `${n} s`;
// le mini-exercice doit être réussi (toutes les réponses justes) pour terminer la leçon et passer à la suivante
const miniNeeded = key => !state.minis[key] && !!document.querySelector(`.mini[data-mini="${key}"]`);
function doneBtnState(b) {
  const key = b.dataset.done, need = +b.dataset.need || 0, t = state.time[key] || 0, d = !!state.done[key], left = Math.max(0, need - t);
  b.setAttribute('aria-pressed', d); b.classList.toggle('wait', !d && left > 0); b.style.setProperty('--t', (need ? Math.min(100, Math.round(t / need * 100)) : 100) + '%');
  const mini = !d && miniNeeded(key);
  b.classList.toggle('wait', !d && (left > 0 || mini));
  b.innerHTML = d ? '✓ Leçon terminée' : left > 0 ? `Marquer comme terminée <small>· encore ${fmtLeft(left)} d’étude${mini ? ' et le mini-exercice' : ''}</small>` : mini ? 'Marquer comme terminée <small>· réussissez d’abord le mini-exercice</small>' : 'Marquer comme terminée';
}
let lessonClock = null, lastAct = Date.now();
['scroll', 'pointerdown', 'keydown', 'touchstart', 'wheel', 'mousemove'].forEach(ev => window.addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true }));
function startLessonClock() {
  clearInterval(lessonClock);
  const b0 = document.querySelector('[data-done]'); if (!b0) return;
  const key = b0.dataset.done, need = +b0.dataset.need || 0; let n = 0, tick = Date.now();
  lessonClock = setInterval(() => {
    const now = Date.now(), dt = Math.max(1, Math.min(90, Math.round((now - tick) / 1000))); tick = now;
    const b = document.querySelector('[data-done]');
    if (!b || b.dataset.done !== key) { clearInterval(lessonClock); return; }
    const listening = (TTS.on && !TTS.paused) || !player.paused;
    // sur la page de la leçon, en lisant (page visible, activité récente) ou en écoutant, même écran éteint
    if (!listening && (document.visibilityState !== 'visible' || !document.hasFocus() || Date.now() - lastAct > 90000)) return;
    if ((state.time[key] || 0) >= need) return;
    const add = Math.min(listening ? dt : 1, Math.max(1, need - (state.time[key] || 0)));
    state.time[key] = (state.time[key] || 0) + add; n++; studied(add, false);
    if (n % 10 === 0 || state.time[key] >= need) { save('time'); save('days'); }
    doneBtnState(b);
  }, 1000);
}

// ---------- jours d'étude (sur cet appareil) : série de jours et objectif quotidien de 10 minutes
const DAY_GOAL = 600;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function studied(sec, now = true) {
  const k = dayKey(); state.days[k] = (state.days[k] || 0) + sec;
  const keys = Object.keys(state.days).sort(); while (keys.length > 120) delete state.days[keys.shift()];
  if (now) save('days');
}
// points d'expérience (XP) : bonus du jour (leçon terminée, mini-exercice, évaluation, révision), en plus d'1 XP par minute d'étude
function xpAdd(n) { const k = dayKey(); state.xpb[k] = (state.xpb[k] || 0) + n; save('xpb'); if (typeof boardTouch === 'function') boardTouch(); if (n >= 10 && typeof xpToast === 'function') xpToast(n); }
function streak() {
  const d = new Date(); if (!state.days[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0; while (state.days[dayKey(d)] > 0) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
// ---------- mes révisions : chaque question manquée (mini-exercice, quiz) revient à intervalles croissants
// (1, 3, 7 puis 21 jours) ; une question réussie quatre fois de suite est acquise et quitte la liste.
const REV_GAPS = [1, 3, 7, 21];
const revId = q => { let h = 5381; for (const c of q.q + '|' + q.a[q.c]) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
function revAdd(q, src) {
  const id = revId(q); state.rev[id] = { q: q.q, a: q.a, c: q.c, e: q.e || '', src, box: 0, due: dayKey(), t: Date.now() }; save('rev');
}
const revDue = () => Object.entries(state.rev).filter(([, r]) => !r.ok && r.due <= dayKey());
const revOpen = () => Object.values(state.rev).filter(r => !r.ok);
function revAnswer(id, ok) {
  const r = state.rev[id]; if (!r || r.ok) return; questAdd('rev');
  if (ok) { xpAdd(2); r.box++; if (r.box > REV_GAPS.length) state.rev[id] = { ok: 1, t: Date.now() }; else { const d = new Date(); d.setDate(d.getDate() + REV_GAPS[r.box - 1]); r.due = dayKey(d); r.t = Date.now(); } }
  else { r.box = 0; r.due = dayKey(); r.t = Date.now(); }
  save('rev');
}

// ---------- outils de texte
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const md = s => esc(s).replace(/\[\[(.+?)\]\]/g, '<span class="ara" lang="ar" dir="rtl">$1</span>').replace(/\{\{(.+?)\}\}/g, '<span class="nko" lang="nqo" dir="rtl">$1</span>').replace(/\[([^\]]+)\]\((#[\w.~-]+)\)/g, '<a href="$2">$1</a>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
const plain = s => String(s).replace(/\[\[.+?\]\]|\{\{.+?\}\}/g, '').replace(/\*\*|\*/g, '');
const arOnly = s => String(s).replace(/\[\[|\]\]/g, '');
const ICON = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z"/></svg>';
const subj = id => SUBJECTS.find(s => s.id === id);
const spaceOf = s => s.space || 'droit';
// numéros des leçons : quand le parcours s'ouvre sur une introduction (« Pour commencer ») suivie de « Leçon 1 »,
// l'introduction porte le numéro 0, pour que le numéro affiché corresponde au titre de la leçon
const lessonOff = s => (s.lessons.length > 1 && !/^Leçon\b/.test(s.lessons[0].title) && /^Leçon 1\b/.test(s.lessons[1].title)) ? 1 : 0;
const lessonNum = (s, i) => i + 1 - lessonOff(s);
const lessonPos = (s, i) => lessonOff(s) && i === 0 ? 'Introduction' : lessonNum(s, i) + ' / ' + (s.lessons.length - lessonOff(s));
const EN_CARDS = new Set(['en', 'lit', 'lit2', 'ang1', 'angr1', 'ang2', 'angr2', 'ang3', 'angr3']); // parcours dont les cartes sont en anglais (anglais juridique, romans, espace Anglais)
const cardLang = s => s.lang === 'ar' ? 'ar' : (EN_CARDS.has(s.id) || s.lang === 'en' ? 'en' : 'fr');

// ---------- les espaces
const SPACES = [
  { id: 'droit', title: 'Droit · Licence 1', eyebrow: 'Première année de droit', icon: '⚖️', color: 'a',
    lead: 'Les matières de la Licence 1 Droit, enrichies au fil des cours : leçons, quiz et cartes de révision.',
    intro: ['Les matières de la première année de droit, rédigées à partir des cours et des textes officiels : introduction au droit, droit civil, droit musulman, organisation judiciaire, droit constitutionnel, méthodologie, expression écrite, anglais juridique, informatique et économie politique, ainsi que deux romans juridiques en anglais.',
      'Chaque leçon s’écoute à voix haute. Le quiz et les cartes de révision de chaque matière servent à vérifier ce que vous avez retenu. Vérifiez toujours avec le cours de vos enseignants.'] },
  { id: 'ia', title: 'Formation à l’IA avec Claude', eyebrow: 'Ouvert à tous', icon: '🤖', color: 'i',
    lead: 'Comprendre l’intelligence artificielle et maîtriser Claude dans toutes les disciplines : étudier, enseigner, travailler, le droit, en toute sécurité.',
    intro: ['Huit parcours pour tous les profils : comprendre l’IA, bien formuler ses demandes, étudier (sciences, lettres, sciences humaines, religions et textes sacrés), enseigner et former, travailler (bureau, commerce, projets), l’IA juridique, l’éthique et la sécurité, et des projets pratiques.',
      'Chaque parcours a son évaluation, ses cartes de révision et son certificat. Les consignes de la bibliothèque se copient d’un geste pour être collées dans Claude.'] },
  { id: 'arabe', title: 'Apprendre l’arabe', eyebrow: 'Collections « Je lis l’arabe ! » et « Je parle arabe ! »', icon: '💬', color: 'k',
    lead: 'Les compagnons des livres, du niveau 0 au niveau 3 : écouter les lettres, les mots et les dialogues, s’exercer et réviser.',
    intro: ['Ces quatre espaces accompagnent les livres des Éditions Lisân. Vous y écoutez les lettres, les syllabes, le vocabulaire et les dialogues de chaque leçon, vous vous entraînez avec les quiz et révisez avec les cartes.',
      'Le cours complet, les règles, les exercices écrits et leurs corrigés sont dans les livres : chaque leçon indique les pages correspondantes du livre et du cahier d’exercices.',
      'La voix arabe est celle de votre téléphone : vérifiez dans les **Paramètres** qu’elle est bien installée.'] },
  { id: 'anglais', title: 'Parler anglais', eyebrow: 'Du débutant à l’intermédiaire', icon: '🗣️', color: 'h',
    lead: 'Comprendre l’anglais qu’on entend, le parler et bien le prononcer : trois niveaux, des dialogues de la vie à Abidjan et un mini-roman après chaque niveau.',
    intro: ['Trois niveaux pour passer de « hello » à une vraie conversation : **Premiers pas** (A1), **Se débrouiller** (A2) et **S’exprimer** (B1). Chaque leçon a ses mots à écouter, un dialogue, la grammaire expliquée en français, un point de prononciation, une dictée et un exercice corrigé.',
      'On apprend en **parlant** : touchez 🎤 **Répéter**, dites la phrase, et le téléphone vous montre les mots bien ou mal prononcés. Dans chaque dialogue, vous pouvez **jouer le rôle** d’un personnage. Toutes les phrases sont enregistrées par des voix anglaises ; réglez la vitesse d’écoute dans les **Paramètres**.',
      'Après chaque niveau, un **mini-roman** écrit avec les mots et la grammaire du niveau terminé : on lit, on écoute, on comprend une histoire entière en anglais.'] },
  { id: 'nko', title: 'Lire et écrire le N’ko', eyebrow: 'L’écriture des langues mandingues', icon: '✍🏾', color: 'd',
    lead: 'Vous parlez dioula ? Apprenez à l’écrire dans l’alphabet créé à Bingerville par Solomana Kanté : lettres, sons du nez, tons, règles d’écriture, un atelier pour écrire votre langue, puis les mots des livres en N’ko.',
    intro: ['Le **N’ko** est l’écriture des langues mandingues, achevée à Bingerville en 1949. Le **niveau 1** s’adresse à ceux qui **parlent déjà le dioula** : il part de ce que vous dites (l’écriture latine du dioula, avec ses tons) pour arriver à ce que vous écrivez.',
      'Vous y apprenez les 7 voyelles et les 19 consonnes, les voyelles nasales, la façon de **noter les tons** que vous entendez, la règle du **gbàralí**, les chiffres, puis vous écrivez votre dioula dans l’**atelier**, qui applique les règles et vous fait relire un texte N’ko en lettres latines.',
      'Le **niveau 2** vous fait **lire et écrire le N’ko des livres** (le kangbè, la langue commune des textes imprimés) : plus de cent mots courants — famille, corps, maison, marché, animaux, temps, nombres, verbes, école — et des phrases à lire, tirés du dictionnaire Malidaba, qui reprend le dictionnaire français-n’ko de Solomana Kanté.',
      'Les exemples sont des graphies publiées en N’ko ; les mots se font entendre, enregistrés par un locuteur du dioula.'] },
  { id: 'islam', title: 'Vivre l’islam en famille', eyebrow: 'Collection « Vivre l’islam en famille »', icon: '🕌', color: 'b',
    lead: 'L’enseignement islamique pour toute la famille, rite mâlikite : les récits de Mamie Kadi, les leçons, les versets et les hadiths, niveaux 1 et 2.',
    intro: ['Le compagnon des livres « Vivre l’islam en famille » : **niveau 1, l’Islâm** (je pratique ma religion) et **niveau 2, l’Îmân** (je crois et je comprends). Chaque séance part d’une histoire racontée par Mamie Kadi à la famille Traoré, conduit à une leçon et se termine par une pratique.',
      'Les versets et les hadiths sont donnés en arabe vocalisé, avec leur traduction et leur référence. Les exercices écrits, les carnets et les ateliers sont dans le **cahier d’activités** ; le déroulement des séances et les précisions de fiqh mâlikite, dans le **livret de l’animateur**.',
      'La religion se transmet auprès de maîtres qualifiés : ce compagnon accompagne les séances en famille, à la mosquée ou à l’école, il ne les remplace pas.'] },
  { id: 'coran', title: 'Lire le Coran pas à pas', eyebrow: 'Collection « Lire le Coran pas à pas »', icon: '📖', color: 'n',
    lead: 'Les compagnons des deux livres : la lecture en 43 leçons, puis le tajwîd en 40 leçons, avec la récitation lente d’al-Ḥouṣarî pour vérifier.',
    intro: ['Le premier parcours suit les dix étapes et les 43 leçons du niveau 1 (la lecture) : objectifs, lettres et signes étudiés, lignes de lecture, mots du Coran et sourates courtes.',
      'Le second, « Lire le Coran pas à pas 2 », suit les dix étapes et les 40 leçons du niveau 2 : le **tajwîd** (points de sortie, qualités des lettres, noûn et mîm sâkin, madd, arrêts, particularités de Ḥafṣ) et la récitation de sourates du dernier hizb. Il s’ouvre quand le premier parcours est réussi.',
      'Les récitations sont celles du cheikh **Maḥmoûd Khalîl al-Ḥouṣarî**, en lecture lente d’enseignement (Ḥafṣ ‘an ‘Âṣim). Aucune voix de synthèse n’est utilisée pour le Coran.',
      'La lecture du Coran s’apprend auprès d’un maître : ce compagnon sert à réviser entre deux séances.'] },
];
const space = id => SPACES.find(x => x.id === id);

// ---------- voix (synthèse du téléphone) : français, anglais, arabe
const synth = window.speechSynthesis || null;
let voices = { fr: null, en: null, ar: null }, playingBtn = null, voicesLoaded = false;
function pickVoices() {
  if (!synth) return;
  const vs = synth.getVoices();
  if (vs.length) voicesLoaded = true;
  voices.en = vs.find(v => v.lang === 'en-US' && /Google|Samantha|Aaron|Ava|Allison/i.test(v.name)) || vs.find(v => /^en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  voices.fr = vs.find(v => /^fr[-_]FR/i.test(v.lang) && /Google|Thomas|Amélie|Audrey/i.test(v.name)) || vs.find(v => /^fr/i.test(v.lang)) || null;
  voices.ar = vs.find(v => /^ar[-_]SA/i.test(v.lang) && /Google/i.test(v.name)) || vs.find(v => /^ar/i.test(v.lang)) || null;
}
if (synth) { pickVoices(); synth.onvoiceschanged = () => { pickVoices(); checkArVoice(); }; }
function stopVoice() { ttsStop(); if (synth) synth.cancel(); if (playingBtn) { playingBtn.classList.remove('playing'); playingBtn = null; } stopAudio(); }
// ---------- prononciation : mots arabes transcrits et formules islamiques
// Les transcriptions (Mouḥammad, Moûsâ, rak‘a, Ismâ‘îl…) sont réécrites pour la voix française ; l'arabe entre
// [[...]] est lu par la voix arabe de l'appareil, ou, à défaut, les formules connues sont dites en transcription.
const ARV = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;                  // voyelles, signes coraniques, tatwîl
const arKey = t => String(t).replace(ARV, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/[.,؛،!؟?:«»"()]/g, '').replace(/\s+/g, ' ').trim();
const LIG = { 'ﷺ': 'صَلَّى ٱللَّهُ عَلَيْهِ وَسَلَّمَ', 'ﷻ': 'جَلَّ جَلَالُهُ', '﷽': 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', 'ﷲ': 'ٱللَّه' };
const arSpeak = t => String(t).replace(/[ﷺﷻ﷽ﷲ]/g, c => ' ' + LIG[c] + ' ').replace(/ٱ/g, 'ا').replace(/\u0640/g, '');
const FORMULES = {
  'صلى الله عليه وسلم': 'ṣalla Llâhou ‘alayhi wa sallam', 'جل جلاله': 'jalla jalâlouh',
  'بسم الله': 'bismi Llâh', 'بسم الله الرحمن الرحيم': 'bismi Llâhi r-raḥmâni r-raḥîm',
  'الحمد لله': 'al-ḥamdou li-Llâh', 'الحمد لله رب العالمين': 'al-ḥamdou li-Llâhi rabbi l-‘âlamîn',
  'سبحان الله': 'soubḥâna Llâh', 'الله اكبر': 'Allâhou akbar', 'لا اله الا الله': 'lâ ilâha illa Llâh',
  'محمد رسول الله': 'Mouḥammadoun rasoûlou Llâh', 'ان شاء الله': 'in châ’a Llâh', 'ما شاء الله': 'mâ châ’a Llâh',
  'استغفر الله': 'astaghfirou Llâh', 'السلام عليكم': 'as-salâmou ‘alaykoum', 'وعليكم السلام': 'wa ‘alaykoumou s-salâm',
  'السلام عليكم ورحمة الله وبركاته': 'as-salâmou ‘alaykoum wa raḥmatou Llâhi wa barakâtouh',
  'جزاك الله خيرا': 'jazâka Llâhou khayran', 'بارك الله فيك': 'bâraka Llâhou fîk', 'عليه السلام': '‘alayhi s-salâm',
  'عليها السلام': '‘alayhâ s-salâm', 'رضي الله عنه': 'raḍiya Llâhou ‘anhou', 'رضي الله عنها': 'raḍiya Llâhou ‘anhâ',
  'رضي الله عنهم': 'raḍiya Llâhou ‘anhoum', 'رحمه الله': 'raḥimahou Llâh', 'سبحانه وتعالى': 'soubḥânahou wa ta‘âlâ',
  'تبارك وتعالى': 'tabâraka wa ta‘âlâ', 'عز وجل': '‘azza wa jall', 'لا حول ولا قوة الا بالله': 'lâ ḥawla wa lâ qouwwata illâ bi-Llâh',
  'اعوذ بالله من الشيطان الرجيم': 'a‘oûdhou bi-Llâhi mina ch-chayṭâni r-rajîm', 'انا لله وانا اليه راجعون': 'innâ li-Llâhi wa innâ ilayhi râji‘oûn',
  'حسبنا الله ونعم الوكيل': 'ḥasbouna Llâhou wa ni‘ma l-wakîl', 'امين': 'âmîn', 'الله': 'Allâh',
};
const FORM_KEYS = Object.fromEntries(Object.entries(FORMULES).map(([k, v]) => [arKey(k), v]));
const ELIS = /^(?:jusqu|lorsqu|puisqu|quoiqu|quelqu|qu|[dlcjmnst])[’']/i;
const TRANSCR = /[âîûÂÎÛḥṣḍṭẓḤṢḌṬẒ‘ʿʾ]/;
// termes arabes écrits à l'universitaire (u pour « ou », consonne finale prononcée) : comment la voix française doit les dire
const AR_LEX = { qiyas: 'qiyâss', kanun: 'qânoûne', qanun: 'qânoûne', urf: 'ourf', idjma: 'idjmâ', ijma: 'idjmâ', ijtihad: 'ijtihâde', mujtahid: 'moujtahide', mujtahids: 'moujtahides',
  hukm: 'houkm', sunna: 'sounna', usul: 'ousoûl', muqatil: 'mouqâtil', qurtubi: 'qourtoubî', 'al-qurtubi': 'al-qourtoubî', bukhari: 'boukhârî', 'al-bukhari': 'al-boukhârî',
  muslim: 'mouslim', mushaf: 'mous-haf', suhuf: 'souhouf', uthman: 'outhmâne', uthmani: 'outhmânî', umar: 'oumar', hasan: 'hassane', matn: 'matne', isnad: 'isnâde',
  tawhid: 'tawhîde', 'ra-y': 'raï', ray: 'raï', istihsan: 'istihsâne', istislah: 'istislâh', talfiq: 'talfîq', thabit: 'thâbite', abbas: 'abbâss', hadiths: 'hadîthe', hadith: 'hadîthe',
  daif: 'daïf', sahih: 'sahîh', ayat: 'âyâte', 'al-insan': 'al-insâne', far: 'far', asl: 'asl', illa: 'illa', wahy: 'wah-y', mursala: 'moursala', qawl: 'qawl', taqrir: 'taqrîr',
  jibril: 'jibrîl', hira: 'hirâ', yamama: 'yamâma', hafsa: 'hafsa', 'abu': 'aboû', zahirisme: 'zâhirisme', majalla: 'majalla', 'char-iyya': 'char‘iyya', siyasa: 'siyâssa', tanzil: 'tanzîl', ghayb: 'ghaïb', khadija: 'khadîja', umm: 'oumm', lawh: 'lawh', mahfuz: 'mahfoûz',
  ikhlas: 'ikhlâss', riba: 'ribâ', sawm: 'sawm', hajj: 'hajj', naskh: 'naskh', thamud: 'thamoûd', tanzîl: 'tanzîl' };
const lexKey = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ḥṣḍṭẓ]/gi, c => c.normalize('NFD')[0]).toLowerCase().replace(/^['’‘ʿʾ]+|['’‘ʿʾ]+$/g, '').replace(/['’‘ʿʾ]/g, '-');
function pronWord(w) {
  const m = w.match(ELIS), pre = m ? m[0] : '', x0 = w.slice(pre.length);
  if (!TRANSCR.test(x0)) return w;
  // mot français à accent circonflexe (maîtrise, coûteuse…) : inchangé
  if (!/[ḥṣḍṭẓḤṢḌṬẒ‘’ʿʾ]/.test(x0) && /(?:e|es|ent|er)$/.test(x0)) return w;
  let x = x0.replace(/dh/g, 'z').replace(/Dh/g, 'Z');                                 // dhikr → zikr (avant ḍ + ḥ)
  x = x.replace(/[ḥḤṣṢḍḌṭṬẓẒ]/g, c => ({ 'ḥ': 'h', 'Ḥ': 'H', 'ṣ': 's', 'Ṣ': 'S', 'ḍ': 'd', 'Ḍ': 'D', 'ṭ': 't', 'Ṭ': 'T', 'ẓ': 'z', 'Ẓ': 'Z' })[c]);
  x = x.replace(/([aeiouâîûAEIOUÂÎÛ])[‘’ʿʾ]([iîIÎ])/g, '$1ï')        // Ismâ‘îl → Ismâïl, Isrâ’îl → Isrâïl
       .replace(/[‘’ʿʾ]/g, '')                                         // ‘ayn et hamza : une simple attaque
       .replace(/ay(?=[^aeiouâîûy]|$)/g, 'aï').replace(/Ay(?=[^aeiouâîûy]|$)/g, 'Aï')   // Soulaymân → Soulaïmân
       .replace(/([aeiouâîûAEIOUÂÎÛ])s(?=[aeiouâîûAEIOUÂÎÛ])/g, '$1ss');           // Moûsâ → Moûssâ
  return pre + x;
}
// article assimilé collé au mot précédent, comme on le prononce : « rabbi l-‘âlamîn » → « rabbil ‘âlamîn »,
// « bismi Llâhi r-raḥmâni » → « bismi Llâhir raḥmâni »
// chiffres romains, « n° », signes = − → dits en toutes lettres : « XVIIe siècle » → « dix-septième siècle »,
// « Chapitre II » → « Chapitre deux », « III. Les systèmes » → « trois. Les systèmes »
const NUM_FR = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const numFr = n => n <= 16 ? NUM_FR[n] : n < 20 ? 'dix-' + NUM_FR[n - 10] : n === 20 ? 'vingt' : n < 30 ? 'vingt' + (n === 21 ? ' et un' : '-' + NUM_FR[n - 20]) : String(n);
const ordFr = n => n === 1 ? 'premier' : numFr(n).replace(/e$/, '').replace(/cinq$/, 'cinqu').replace(/neuf$/, 'neuv') + 'ième';
const romain = r => { const v = { I: 1, V: 5, X: 10, L: 50 }; let n = 0; for (let i = 0; i < r.length; i++) n += v[r[i]] < (v[r[i + 1]] || 0) ? -v[r[i]] : v[r[i]]; return n; };
const frNorm = t => String(t)
  // titres de civilité lus d'un seul trait avec le nom (sans la pause du point) : M. Yao, Mme Konan, Dr Kouadio, Me Bamba
  .replace(/\bMM\.\s/g, 'messieurs ').replace(/\bM\.\s(?=\p{Lu})/gu, 'monsieur ').replace(/\bMmes\b/g, 'mesdames').replace(/\bMme\b/g, 'madame').replace(/\bMlle\b/g, 'mademoiselle')
  .replace(/\bDr\.?\s(?=\p{Lu})/gu, 'docteur ').replace(/\bPr\.?\s(?=\p{Lu})/gu, 'professeur ').replace(/\bMe\s(?=\p{Lu}\p{L})/gu, 'maître ')
  .replace(/\bIer(?=[\s,.;:!?)-]|$)/g, 'premier')
  .replace(/\b1ᵉʳ/g, 'premier').replace(/(\d)ᵉ/g, '$1e').replace(/\b([IVXL]{1,6})(e|ème|ᵉ)(?=[\s,.;:!?)-]|$)/g, (m, r) => romain(r) < 30 ? ordFr(romain(r)) : m)
  .replace(/\b(Chapitre|Titre|Partie|Section|Livre|Tome|Leçon|Unité|Annexe|Niveau)\s+([IVX]{1,5})\b/g, (m, w, r) => w + ' ' + numFr(romain(r)))
  .replace(/\b(chapitre|titre|article|livre|tome|Article|Louis|Henri|Charles|Napoléon|Philippe|Édouard|George|Guillaume|Hassan|Mohammed)\s+([IVX]{1,6})\b/g, (m, w, r) => w + ' ' + numFr(romain(r)))
  .replace(/(^|[.,;:]\s+)([IVX]{1,5})\.(?=\s|$)/g, (m, p, r) => p + numFr(romain(r)) + '.')
  .replace(/₍([₀-₉]+)₎/g, '$1')
  .replace(/\b([0-9A-F]+)₁₆/g, (m, d) => d.split('').join(' ') + ' en base seize')
  .replace(/\b([01]+)₂/g, (m, d) => d.split('').join(' ') + ' en base deux')
  .replace(/(\d|\))₁₀/g, '$1 en base dix').replace(/₁₀/g, ' en base dix')
  .replace(/(\d|n)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m, b, e) => b + ' puissance ' + [...e].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''))
  .replace(/#([0-9A-F]{6})\b/g, (m, d) => 'dièse ' + d.split('').join(' ')).replace(/\b([0-9A-F]{2}(?::[0-9A-F]{2}){5})\b/g, m => m.split(':').map(x => x.split('').join(' ')).join(', ')).replace(/\s\+\s/g, ' plus ').replace(/\s÷\s/g, ' divisé par ').replace(/\s×\s/g, ' fois ')
  .replace(/(\d)\s?(Go|Mo|Ko|To)\b/g, (m, d, u) => d + ' ' + { Go: 'gigaoctets', Mo: 'mégaoctets', Ko: 'kilooctets', To: 'téraoctets' }[u])
  .replace(/\b(GHz|MHz|kHz)\b/g, u => ({ GHz: 'gigahertz', MHz: 'mégahertz', kHz: 'kilohertz' })[u]).replace(/\bFCFA\b/g, 'francs CFA')
  .replace(/\bn°\s*/g, 'numéro ').replace(/\s=\s/g, ' égale ').replace(/\s−\s/g, ' moins ').replace(/\s*→\s*/g, ', ');
const pronLex = t => String(t).replace(/[^\s()«»"“”,.;:!?]+/g, w => { const m = w.match(ELIS), pre = m ? m[0] : '', x0 = w.slice(pre.length), lx = AR_LEX[lexKey(x0)];
  return lx ? pre + (/^['’‘ʿʾ]?\p{Lu}/u.test(x0) ? lx.charAt(0).toUpperCase() + lx.slice(1) : lx) : w; });
// dernier passage : mots que le phonétiseur français lit à l'anglaise (« Sounna » → « saona ») ou déforme (« Bismillah » → « bismiya »,
// « ourf » sans f) ; contrôle : outils/audio/controle_prononciation.py, à relancer après tout nouveau terme arabe
const DIT_FR = {
  'bismillah': 'bismil-lâh', 'bismillâh': 'bismil-lâh', 'bismillâhi': 'bismil-lâhi', 'bismillâhir': 'bismil-lâhir', 'lillâhil': 'lil-lâhil', 'ourf': 'ourfe',
  'sounna': 'soun-na', 'sounnas': 'soun-na', 'hawwâ': 'haouwâ', 'hadîthe': 'hadîss', 'hadîth': 'hadîss', 'qourayshites': 'qouraïchites',
  'tawhîde': 'taouhîde', 'tawhîd': 'taouhîde', 'outhmâne': 'ousmâne', 'outhmân': 'ousmâne', 'outhmânî': 'ousmânî', 'soundjata': 'soun-djata',
  'mous-haf': 'mousse-haff', 'chawwâl': 'chaouwâl', 'thâbite': 'sâbite', 'at-tahâra': 'attahâra', 'yaghoûth': 'yaghoûss', 'at-tawhîd': 'attaouhîde',
  'mounkar': 'moun-kar', 'hâritha': 'hârissa', 'al-jâthiya': 'al-jâssiya', 'al-insâne': 'al-innsâne', 'al-insâneal': 'al-innsâne al', 'qawl': 'qaoul',
  'asl': 'asle', 'thamoûd': 'samoûde', 'sawm': 'saoum', 'naskh': 'naskhe', 'moudd': 'moude', 'tawrât': 'taourâte',
  'at-tawrât': 'attaourâte', 'khabâïth': 'khabâïss', 'khoubouthi': 'khoubouci', 'wah-y': 'ouah-ye', 'koulthoûm': 'koulsoûm', 'khouwaylid': 'khouwaïlide',
  'thaqîf': 'saqîf', 'mountahâ': 'moun-tahâ', 'at-toumanîna': 'attoumanîna', 'at-tablîgh': 'attablîgh', 'at-tilâwa': 'attilâwa', 'ath-thaâlib': 'assaâlib',
  'al-âs': 'al-âsse',
  'bakary': 'bakari', 'coulibaly': 'coulibali', 'cocody': 'cocodi', 'were-were': 'ouéré-ouéré', 'were': 'ouéré', 'yathrib': 'yasrib', 'calife': 'califfe', 'chirk': 'chirque',
  'ach-chirk': 'ache-chirque', 'maghrib': 'magrib', 'al-maghrib': 'al-magrib', 'seing': 'sin', 'cedeao': 'cédéao', 'bceao': 'bécéao', 'rythme': 'ritme', 'rythmés': 'ritmés',
  'dos': 'dau', 'yacht': 'yote', 'vécut': 'vécu', 'emprunts': 'emprunt', 'jury': 'juri', 'waraqa': 'ouarakâ', 'at-tawakkoul': 'attaouakkoul', 'awwalahou': 'aouwalahou',
  'wabi': 'ouabi', 'hawla': 'haoula', 'at-tawba': 'attaouba', 'al-bath': 'al-baass', 'bath': 'baass', 'al-awwal': 'al-aouwal', 'wadd': 'ouaadd', 'thawr': 'saour',
  'kawthar': 'kaouçar', 'awf': 'aouf', 'assieds-toi': 'assiez-toi', 'yawmal': 'yaoumal', 'al-yawmal': 'al-yaoumal', 'witr': 'ouitre', 'walad': 'oualade', 'wahdahou': 'ouahdahou',
  'nawm': 'naoum', 'mawt': 'maoute', 'al-mawt': 'al-maoute', 'othmanienne': 'osmanienne', 'ghfir': 'ghefir', 'coud': 'cou', 'as-sounna': 'assoun-na', 'as-sawm': 'assaoum',
  'as-sadl': 'as-sadel', 'al-waqt': 'al-ouakt', 'al-wahy': 'al-ouahi', 'al-ghousl': 'al-rhousle', 'al-fawr': 'al-faour', 'al-hawd': 'al-haoude', 'ad-dalk': 'ad-dalque', 'walîd': 'oualide',
  'nawfal': 'naoufal', 'hadramawt': 'hadramaoute', 'jahl': 'djahle', 'gény': 'jéni', 'ahmed': 'ahmède', 'al-fath': 'al-fate', 'an-nâs': 'ann-nâss', 'wôrô-wôrô': 'woro-woro',
  'touchpad': 'toutch-pad', 'adressee': 'adressée' };
const DIT_RE = lexReDit(Object.keys(DIT_FR));
function lexReDit(k) { return new RegExp("(?<![\\p{L}\\p{N}-])(" + k.sort((a, b) => b.length - a.length).join('|') + ")(?![\\p{L}\\p{N}-])", 'giu'); }
const ditFr = t => t.replace(/auth(?=enti)/gi, 'aut').replace(/(?<=d['’])aujourd['’]hui/gi, 'aujourdui').replace(/(?<![\p{L}-])an-(?=[nN])/giu, 'ann-').replace(DIT_RE, w => { const d = DIT_FR[w.toLowerCase()]; return w[0] !== w[0].toLowerCase() ? d[0].toUpperCase() + d.slice(1) : d; });
const pronFr = t => ditFr(frNorm(pronLex(lexLive(t, 'fr').replace(/\s+·\s+/g, ', '))).replace(/(\p{L})\s+([b-df-hj-np-tvwxz]{1,2})-(?=\p{L})/gu, '$1$2 ').replace(/[^\s()«»"“”,.;:!?]+/g, pronWord));
// découpe en morceaux : [{ lang, text }] ; l'arabe entre [[...]] devient un morceau arabe (ou une formule transcrite)
// ---------- voix anglaise : titres lus d'un seul trait avec le nom (Mr. Gnagne → « Mister Gnagne », sans pause après le point)
// et noms ivoiriens, d'Afrique de l'Ouest ou français réécrits pour que la voix anglaise les dise comme en français
// (orthographe vérifiée avec espeak-ng, le phonétiseur des voix Piper) ; compléter EN_NAMES pour tout nouveau nom.
const EN_TITLES = [[/\bMrs\.?(?=\s)/g, 'Missus'], [/\bMr\.?(?=\s)/g, 'Mister'], [/\bMs\.?(?=\s)/g, 'Miz'], [/\bDr\.?(?=\s)/g, 'Doctor'], [/\bProf\.(?=\s)/g, 'Professor'], [/\bSt\.(?=\s)/g, 'Saint']];
const EN_NAMES = {
  "Côte d’Ivoire": 'Kote deevwahr', "Côte d'Ivoire": 'Kote deevwahr', 'Grand-Bassam': 'Grahn Bahsahm', 'Abidjan-Plateau': 'Ahbeejahn Plahtoh', 'Marie-Claire': 'Mahree Klair',
  "N’Guessan": 'Engaysahn', "N'Guessan": 'Engaysahn', 'Abidjan': 'Ahbeejahn', 'Yopougon': 'Yopoogon', 'Bouaké': 'Boo-ahkay', 'Yamoussoukro': 'Yahmoosookro',
  'Cocody': 'Kokodee', 'Adjamé': 'Ahjahmay', 'Angré': 'Ahngray', 'Anyama': 'Ahn yahma', 'Abobo': 'Ahbobo', 'Koumassi': 'Koomahsee', 'Plateau': 'Plahtoh',
  'Korhogo': 'Korhohgo', 'Tiébissou': 'Tee-aybeesoo', 'Dimbokro': 'Deembokro', 'Ébrié': 'Eh-breeyay', 'Baoulé': 'Bahoolay', 'Dioula': 'Joola', 'Tonkpi': 'Tonkpee',
  'Attiéké': 'Ahchaykay', 'attiéké': 'ahchaykay', 'Placali': 'Plahkahlee', 'placali': 'plahkahlee', 'alloco': 'ahlokoh',
  'Awa': 'Ahwah', 'Koffi': 'Koffee', 'Moussa': 'Moosa', 'Ibrahim': 'Ibraheem', 'Traoré': 'Trah-oray', 'Yao': 'Yah-o', 'Ama': 'Ahma', 'Gnagne': 'Nyang-yeh',
  'Adjoua': 'Ahjwah', 'Adjo': 'Ahjo', 'Gervais': 'Zhairveh', 'Akissi': 'Ahkeesee', 'Konan': 'Kohnahn', 'Serge': 'Sairzh', 'Kouassi': 'Kwahsee', 'Ehui': 'Ehwee',
  'Sékou': 'Saykoo', 'Kouamé': 'Kwahmay', 'Koné': 'Kohnay', 'Brou': 'Broo', 'Diby': 'Deebee', 'Yapo': 'Yahpo', 'Nanan': 'Nahnahn', 'Gbané': 'Guh-bahnay',
  'Espérance': 'Esspayrahnss', 'Mariam': 'Mahreeyam', 'Bintou': 'Beentoo', 'Ahou': 'Ahoo', 'Bertin': 'Bairtan', 'Bamba': 'Bahmba', 'Fatou': 'Fahtoo',
  'Kouadio': 'Kwahdeeoh', 'Henriette': 'Ahnreeyet', 'Fofana': 'Fofahnah', 'Seydou': 'Saydoo', 'Issa': 'Eessa', 'Didier': 'Deed-yay', 'Diarra': 'Deeyarra',
  'Ernest': 'Airnest', 'Assi': 'Ahsee', 'Bakary': 'Bahkahree', 'Aïcha': 'Aheesha', 'Cissé': 'Seessay', 'Odile': 'Odeel', 'Yacouba': 'Yahkooba', 'Aka': 'Ahkah',
  'Sylvie': 'Seelvee', 'Maître': 'Metruh', 'Gnangbo': 'Nyang-bo', 'Gban': 'Guh-bahn', 'Salimata': 'Sahleemahtah', 'Mamadou': 'Mahmahdoo', 'Aminata': 'Ahmeenahtah',
};
const EN_NAME_RE = new RegExp('(?<![\\p{L}])(' + Object.keys(EN_NAMES).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}])', 'gu');
// ---------- lexique en ligne : prononciations validées par l'administrateur depuis les suggestions vocales des élèves (#admin,
// onglet « Suggestions vocales ») ; document Firestore lexique/actif { en: { mot: dit }, fr: { mot: dit } }, lu au démarrage (auth.js,
// copie lc.lexique sur l'appareil) et appliqué aussitôt à la voix du téléphone. Un enregistrement MP3 dont le texte contient un de ces
// mots n'est plus joué (recFor) tant qu'il n'a pas été refait : la voix du téléphone, déjà corrigée, prend le relais.
let LEXL = { en: null, fr: null, any: null, m: { en: {}, fr: {} } };
const lexRe = keys => keys.length ? new RegExp('(?<![\\p{L}\\p{N}])(' + keys.sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}\\p{N}])', 'giu') : null;
function setLexique(d) {
  const m = { en: {}, fr: {} };
  ['en', 'fr'].forEach(l => Object.entries((d && d[l]) || {}).forEach(([k, v]) => { k = String(k).trim(); v = String(v || '').trim(); if (k && v && k.length <= 60 && v.length <= 80) m[l][k.toLowerCase()] = v; }));
  LEXL = { m, en: lexRe(Object.keys(m.en)), fr: lexRe(Object.keys(m.fr)), any: lexRe([...new Set(Object.keys(m.en).concat(Object.keys(m.fr)))]) };
}
// règles intégrées aux enregistrements (outils/suggestions/appliquer.js les ajoute ici, puis les retire du lexique en ligne)
const LEX_FIXE = {
  en: {},
  fr: {},
};
const LEX_FIXE_RE = { en: lexRe(Object.keys(LEX_FIXE.en)), fr: lexRe(Object.keys(LEX_FIXE.fr)) };
const lexFixe = (t, l) => { const m = {}; Object.entries(LEX_FIXE[l]).forEach(([k, v]) => { m[k.toLowerCase()] = v; }); return LEX_FIXE_RE[l] ? String(t).replace(LEX_FIXE_RE[l], w => m[w.toLowerCase()] || w) : String(t); };
const lexLive = (t, l) => { t = lexFixe(t, l); return LEXL[l] ? t.replace(LEXL[l], w => LEXL.m[l][w.toLowerCase()] || w) : t; };
const lexHit = t => !!(LEXL.any && (LEXL.any.lastIndex = 0, LEXL.any.test(String(t))));
try { setLexique(JSON.parse(localStorage.getItem('lc.lexique') || 'null')); } catch (e) {}
const enSay = t => EN_TITLES.reduce((x, [re, r]) => x.replace(re, r), lexLive(t, 'en')).replace(EN_NAME_RE, m => EN_NAMES[m]);
function speechParts(text, lang) {
  if (lang === 'en') return [{ lang, text: enSay(text) }];
  if (lang !== 'fr') return [{ lang, text: lang === 'ar' ? arSpeak(text) : text }];
  const out = []; let last = 0; const t = String(text);
  for (const m of t.matchAll(/\[\[(.+?)\]\]/g)) {
    if (m.index > last) out.push({ lang: 'fr', text: pronFr(t.slice(last, m.index)) });
    const a = m[1], f = FORM_KEYS[arKey(a.replace(/[ﷺﷻ﷽ﷲ]/g, c => LIG[c]))];
    if (voices.ar && a.split(/\s+/).length <= 8) out.push({ lang: 'ar', text: arSpeak(a) });
    else if (f) out.push({ lang: 'fr', text: pronFr(f) });
    last = m.index + m[0].length;
  }
  if (last < t.length) out.push({ lang: 'fr', text: pronFr(t.slice(last)) });
  return out.filter(p => /[\p{L}\p{N}]/u.test(p.text));
}
// texte parlé d'une leçon, bloc par bloc (le même découpage sert à « écouter à partir d'ici »)
// les tableaux sont lus ligne par ligne : « Tableau : colonne 1, colonne 2. Ligne. Colonne 2 : valeur. »
const tableSpeech = T => { const h = (T.h || []).map(x => String(x).trim()), r = T.r || [];
  return [`Tableau : ${h.filter(Boolean).join(', ')}`].concat(r.map(row => { const c = row.map(x => String(x).trim());
    if (c.length <= 2) return c.filter(Boolean).join(' : ');
    return [c[0], ...c.slice(1).map((v, i) => v && v !== '—' ? (h[i + 1] ? h[i + 1] + ' : ' : '') + v : '').filter(Boolean)].filter(Boolean).join('. '); })).join('. '); };
const blockSpeech = b => b.p || b.h || (b.ul || b.ol || []).join('. ') || b.box || b.quote || (b.table ? tableSpeech(b.table) : '');
// pauses : parenthèses, guillemets, crochets, barres et tirets deviennent des virgules (l'arabe [[...]] reste intact)
const pausePunct = t => String(t).split(/(\[\[.+?\]\])/).map((x, i) => i % 2 ? x : x
    .replace(/\s*[()«»“”"{}]\s*/g, ', ').replace(/(?<!\[)\[(?!\[)|(?<!\])\](?!\])/g, ', ')
    .replace(/\s+[\/|]\s+|(?<=\p{L})\/(?=\p{L})/gu, ', ').replace(/\s[–—]\s/g, ', ')).join('')
  .replace(/,(\s*,)+/g, ',').replace(/,\s*([.;:!?])/g, '$1').replace(/([.;:!?])\s*,/g, '$1').replace(/^\s*,\s*/, '').replace(/\s*,\s*$/, '').replace(/ {2,}/g, ' ');
const speechClean = x => pausePunct(String(x).replace(/\*\*|\*/g, '').replace(/\[([^\]]+)\]\(#[^)]*\)/g, '$1'));
const speechBlocks = l => [l.title, ...l.body.map(blockSpeech)].filter(Boolean).map(speechClean).filter(x => /[\p{L}\p{N}]/u.test(x));
// ---------- écoute : vitesses, écoute en arrière-plan et commandes sur l'écran verrouillé
// Sept vitesses, pour tous les publics : 0,5× pour découvrir ou mémoriser, 2× pour réviser vite.
const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const rateLabel = r => String(r).replace('.', ',') + '×';
if (!RATES.includes(+state.rate)) { state.rate = +state.rate && +state.rate < 1 ? 0.75 : 1; save('rate'); }   // ancienne « Lente »
const baseRate = lang => lang === 'ar' ? 0.8 : (lang === 'en' ? 0.95 : 1);
const LOC = { en: 'en-US', ar: 'ar-SA', fr: 'fr-FR' };
// Une lecture longue (une leçon, une fable, une sourate) continue quand on quitte l'application ou qu'on éteint
// l'écran : un son de veille inaudible garde la page active et affiche les commandes sur l'écran verrouillé.
const veille = new Audio(); veille.loop = true; veille.preload = 'none'; veille.setAttribute('playsinline', '');
const TTS = { items: [], idx: 0, btn: null, title: '', on: false, paused: false, gen: 0, long: false };
const MS = 'mediaSession' in navigator ? navigator.mediaSession : null;
// Le même son de veille garde aussi la sortie audio ouverte pendant toute écoute, même courte : sur téléphone (surtout avec
// des écouteurs Bluetooth), la sortie met une fraction de seconde à s'ouvrir et avalait les premières lettres de la phrase.
// lcWarm() l'ouvre avant de jouer (première fois : petite attente, le temps qu'elle s'ouvre) ; elle reste ouverte 6 s après
// la fin de l'écoute, pour que les sons qui s'enchaînent (bulles, cartes, phrases) partent sans perte.
let veilleLong = false, veilleT = 0;
const veillePlay = () => { if (!veille.src) veille.src = 'media/veille.mp3'; if (veille.paused) { const pr = veille.play(); if (pr && pr.catch) pr.catch(() => {}); } };
const veilleRest = ms => { clearTimeout(veilleT); veilleT = setTimeout(() => { if (!veilleLong) try { veille.pause(); } catch (e) {} }, ms); };
function keepAwake(on) {
  try { veilleLong = !!on; clearTimeout(veilleT); if (on) veillePlay(); else veilleRest(6000); } catch (e) {}
}
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.lcWarm = function () {
  let cold = false;
  try { cold = veille.paused; veillePlay(); if (!veilleLong) veilleRest(30000); } catch (e) {}
  return new Promise(r => setTimeout(r, cold && !IOS ? 250 : 0));   // iPhone : lecture immédiate (le geste de l'élève doit lancer le son)
};
window.lcCool = () => { if (!veilleLong) veilleRest(6000); };
const PRE = 0.15;   // une phrase se joue en partant 0,15 s avant son début (dans le silence qui la précède) : aucune lettre n'est coupée
function ttsChunks(text, lang) {
  const out = [];
  speechParts(text, lang).forEach(p => (p.text.match(/(?:[^.!?;:؟،]|\.(?=\d))+[.!?;:؟،]*/g) || [p.text]).forEach(c => {
    if (/[\p{L}\p{N}]/u.test(c)) out.push({ text: c.trim(), lang: p.lang });
  }));
  return out;
}
function ttsPlayFrom(i) {
  if (!synth || !TTS.items.length) return;
  synth.cancel(); const g = ++TTS.gen;
  TTS.idx = Math.max(0, Math.min(i, TTS.items.length - 1)); TTS.on = true; TTS.paused = false;
  lcWarm().then(() => { if (g === TTS.gen) ttsQueue(g); });
}
function ttsQueue(g) {
  for (let k = TTS.idx; k < TTS.items.length; k++) {
    const it = TTS.items[k], u = new SpeechSynthesisUtterance(it.text), v = voices[it.lang] || null;
    u.lang = LOC[it.lang] || 'fr-FR'; if (v) u.voice = v;
    u.rate = Math.max(0.1, Math.min(4, baseRate(it.lang) * (+state.rate || 1)));
    u.onstart = () => { if (g === TTS.gen) { TTS.idx = k; lpUpdate(); } };
    u.onend = () => { if (g === TTS.gen && k === TTS.items.length - 1) ttsStop(); };
    u.onerror = e => { if (g === TTS.gen && k === TTS.items.length - 1 && !/interrupted|canceled/.test(e.error || '')) ttsStop(); };
    synth.speak(u);
  }
  if (TTS.btn) { TTS.btn.classList.add('playing'); playingBtn = TTS.btn; }
  if (TTS.long) { keepAwake(true); mediaFor('tts'); lpShow(); }
  lpUpdate();
}
function ttsPause() { if (!TTS.on || TTS.paused) return; TTS.paused = true; TTS.gen++; if (synth) synth.cancel(); keepAwake(false); lpUpdate(); }
function ttsResume() { if (!TTS.on) return; ttsPlayFrom(TTS.idx); }
function ttsStop() {
  audioIdle(); const was = TTS.on; TTS.on = false; TTS.paused = false; TTS.gen++;
  if (was && synth) synth.cancel();
  if (TTS.btn) TTS.btn.classList.remove('playing'); if (playingBtn === TTS.btn) playingBtn = null; TTS.btn = null;
  keepAwake(false); markSpeaking(-1); if (was) { lpHide(); mediaClear(); }
}
function speak(text, lang, btn, noRec) {
  if (btn && (btn === playingBtn || btn === audioBtn)) { stopVoice(); return; }
  // leçon ou dialogue enregistré (data/audio.js) : vrai fichier audio, qui continue dans une autre application
  if (btn) { LISTEN.route = location.hash; LISTEN.text = String(text); }
  const rec = !noRec && btn && recFor(text); if (rec) { playRecorded(rec, btn, text, lang); return; }
  if (!synth) { showNoVoice(); return; }
  stopVoice();
  const items = ttsChunks(text, lang);
  if (!items.length) return;
  TTS.items = items; TTS.btn = btn || null; TTS.long = !!btn && (items.length >= 4 || String(text).length > 160);
  const h = document.querySelector('#view h1');
  TTS.title = (btn && btn.closest('.verse') && btn.closest('.verse').querySelector('h3') ? btn.closest('.verse').querySelector('h3').textContent : (h ? h.textContent : 'Lisân Campus')).trim();
  ttsPlayFrom(0);
}
// vitesse : s'applique aussitôt, y compris pendant une écoute (reprise à la phrase en cours)
function setRate(r) {
  state.rate = r; save('rate');
  try { player.playbackRate = r; } catch (e) {}
  if (TTS.on && !TTS.paused) ttsPlayFrom(TTS.idx);
  document.querySelectorAll('[data-set="rate"]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.val === r)));
  lpUpdate();
}
// commandes de l'écran verrouillé et de la notification
function mediaFor(kind) {
  if (!MS) return;
  try {
    MS.metadata = new MediaMetadata({ title: kind === 'tts' ? TTS.title : (AUD.title || 'Écoute'), artist: 'Lisân Campus', album: 'Éditions Lisân',
      artwork: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'logo.png', sizes: '512x512', type: 'image/png' }] });
    const H = kind === 'tts'
      ? { play: ttsResume, pause: ttsPause, stop: () => stopVoice(), previoustrack: () => ttsPlayFrom(TTS.idx - 1), nexttrack: () => ttsPlayFrom(TTS.idx + 1),
          seekbackward: () => ttsPlayFrom(TTS.idx - 3), seekforward: () => ttsPlayFrom(TTS.idx + 3) }
      : { play: () => { player.play().catch(() => {}); lpUpdate(); }, pause: () => { player.pause(); lpUpdate(); }, stop: () => stopVoice(), previoustrack: AUD.rec ? () => recPrev() : null, nexttrack: AUD.rec ? () => recNext() : null,
          seekbackward: () => { const t = Math.max(0, player.currentTime - 10); if (AUD.rec) recGo(t); else player.currentTime = t; }, seekforward: () => { const t = Math.min(player.duration || 0, player.currentTime + 10); if (AUD.rec) recGo(t); else player.currentTime = t; } };
    Object.entries(H).forEach(([k, f]) => { try { MS.setActionHandler(k, f); } catch (e) {} });
    MS.playbackState = 'playing';
  } catch (e) {}
}
function mediaClear() { if (!MS) return; try { MS.playbackState = 'none'; MS.metadata = null; } catch (e) {} }
// lecteur en bas de l'écran : pause, phrase précédente / suivante, vitesse
let lp = null;
function lpBuild() {
  if (lp) return lp;
  lp = document.createElement('div'); lp.id = 'lp'; lp.setAttribute('role', 'region'); lp.setAttribute('aria-label', 'Lecteur audio'); lp.hidden = true;
  lp.innerHTML = `<div class="lp-bar"><i></i></div><div class="lp-row">
    <img src="logo.png" alt="" width="34" height="34"><div class="lp-t" title="Revenir à la page écoutée"><b></b><small></small></div>
    <button type="button" class="lp-b" data-lp="prev" aria-label="Phrase précédente"><svg viewBox="0 0 24 24"><path d="M6 5v14M19 5l-10 7 10 7z"/></svg></button>
    <button type="button" class="lp-b lp-main" data-lp="toggle" aria-label="Pause"><svg viewBox="0 0 24 24"><path class="i-pause" d="M8 5v14M16 5v14"/><path class="i-play" d="M7 4l13 8-13 8z"/></svg></button>
    <button type="button" class="lp-b" data-lp="next" aria-label="Phrase suivante"><svg viewBox="0 0 24 24"><path d="M18 5v14M5 5l10 7-10 7z"/></svg></button>
    <button type="button" class="lp-rate" data-lp="rate" aria-haspopup="true" aria-expanded="false"></button>
    <button type="button" class="lp-b lp-x" data-lp="stop" aria-label="Arrêter l'écoute"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="lp-menu" role="menu" hidden><span>Vitesse d'écoute</span><div>${RATES.map(r => `<button type="button" role="menuitemradio" data-lp-rate="${r}">${rateLabel(r)}</button>`).join('')}</div>
    <small>Plus lent pour découvrir ou mémoriser, plus rapide pour réviser.</small></div>`;
  document.body.appendChild(lp);
  lp.addEventListener('click', e => {
    const r = e.target.closest('[data-lp-rate]'); if (r) { setRate(+r.dataset.lpRate); lpMenu(false); return; }
    if (e.target.closest('.lp-t') && LISTEN.route && location.hash !== LISTEN.route) { location.hash = LISTEN.route; return; }   // retour à la page écoutée
    const b = e.target.closest('[data-lp]'); if (!b) return;
    const a = b.dataset.lp, isT = TTS.on;
    if (a === 'rate') { lpMenu(lp.querySelector('.lp-menu').hidden); return; }
    if (a === 'stop') { stopVoice(); return; }
    if (a === 'toggle') { if (isT) (TTS.paused ? ttsResume() : ttsPause()); else if (player.paused) { player.play().catch(() => {}); keepAwake(false); } else player.pause(); lpUpdate(); return; }
    if (a === 'prev') { if (isT) ttsPlayFrom(TTS.idx - 1); else if (AUD.rec) recPrev(); else player.currentTime = Math.max(0, player.currentTime - 10); return; }
    if (a === 'next') { if (isT) ttsPlayFrom(TTS.idx + 1); else if (AUD.rec) recNext(); else if (player.duration) player.currentTime = Math.min(player.duration - .2, player.currentTime + 10); return; }
  });
  document.addEventListener('click', e => { if (lp && !lp.hidden && !e.target.closest('#lp')) lpMenu(false); });
  return lp;
}
function lpMenu(on) { if (!lp) return; const m = lp.querySelector('.lp-menu'); m.hidden = !on; lp.querySelector('.lp-rate').setAttribute('aria-expanded', String(!!on)); }
function lpShow() { lpBuild(); lp.hidden = false; document.body.classList.add('lp-on'); requestAnimationFrame(() => lp.classList.add('on')); }
function lpHide() { if (!lp) return; lp.classList.remove('on'); document.body.classList.remove('lp-on'); lpMenu(false); setTimeout(() => { if (!lp.classList.contains('on')) lp.hidden = true; }, 260); }
function lpUpdate() {
  if (!lp || lp.hidden) return;
  const isT = TTS.on, paused = isT ? TTS.paused : player.paused;
  lp.classList.toggle('paused', paused);
  lp.querySelector('[data-lp="toggle"]').setAttribute('aria-label', paused ? 'Reprendre' : 'Pause');
  lp.querySelector('.lp-t b').textContent = isT ? TTS.title : (AUD.title || 'Écoute');
  const n = isT ? TTS.items.length : (AUD.total || 1), k = isT ? TTS.idx + 1 : (AUD.rec ? recIdx() + 1 : AUD.total - playlist.length);
  lp.querySelector('.lp-t small').textContent = !isT && AUD.rec && AUD.story ? `Paragraphe ${AUD.story.i + 1}/${AUD.story.texts.length} · phrase ${k}/${n} · ${rateLabel(+state.rate || 1)}`
    : isT || AUD.rec ? `Phrase ${k} sur ${n} · vitesse ${rateLabel(+state.rate || 1)}` : `Piste ${Math.max(1, k)} sur ${n} · vitesse ${rateLabel(+state.rate || 1)}`;
  lp.querySelector('.lp-bar i').style.transform = `scaleX(${AUD.rec && !isT && player.duration ? Math.min(1, player.currentTime / player.duration) : n ? Math.min(1, k / n) : 0})`;
  lp.querySelector('.lp-rate').textContent = rateLabel(+state.rate || 1);
  lp.querySelectorAll('[data-lp-rate]').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.lpRate === (+state.rate || 1))));
  if (MS) try { MS.playbackState = paused ? 'paused' : 'playing'; } catch (e) {}
  markSpeaking(isT ? TTS.idx : AUD.rec ? recIdx() : -1);
  lp.classList.toggle('away', !!LISTEN.route && location.hash !== LISTEN.route && longPlaying());
}
function showNoVoice() { const n = document.getElementById('novoice'); if (n) n.hidden = false; }
function checkArVoice() { const n = document.getElementById('noar'); if (n && synth && voicesLoaded) n.hidden = !!voices.ar; }

// ---------- écoute continue et « écouter à partir d'ici »
// Une écoute longue (leçon, récitation) continue quand on change de page dans l'application : le lecteur du bas reste
// affiché, et toucher son titre ramène à la page écoutée. Dans une leçon, ▶ à côté d'un titre lance l'écoute à partir
// de ce passage ; pendant l'écoute, toucher un paragraphe y conduit, et le passage lu est surligné.
const LISTEN = { route: '', text: '', cache: {} };
const longPlaying = () => (TTS.on && TTS.long) || (AUD.rec && AUD.long) || (AUD.total > 1 && !!audioBtn);
// pour boot.js : une écoute est en cours (en lecture, ou en pause sur l'écran verrouillé) : pas de rechargement de mise à jour
window.lcAudioBusy = () => longPlaying() || (!player.paused && !player.ended);
function audioIdle() { setTimeout(() => { try { if (window.lcAudioIdle) window.lcAudioIdle(); } catch (e) {} }, 300); }
function chunkCount(text, forRec) { const sv = voices.ar; if (forRec) voices.ar = voices.ar || true; try { return ttsChunks(text, 'fr').length; } finally { voices.ar = sv; } }
function lessonStarts(l, forRec) {                       // premier morceau lu de chaque bloc (même découpage que l'enregistrement)
  const k = l.id + '|' + forRec + '|' + l.body.length; if (LISTEN.cache[k]) return LISTEN.cache[k];
  const st = []; let n = chunkCount(speechClean(l.title) + '. ', forRec);
  l.body.forEach((b, bi) => { st[bi] = n; const t = blockSpeech(b), c = t ? speechClean(t) : ''; if (/[\p{L}\p{N}]/u.test(c)) n += chunkCount(c + '. ', forRec); });
  return (LISTEN.cache[k] = st);
}
const listenLesson = () => { const h = decodeURIComponent(location.hash.slice(1)); return h.startsWith('l-') && h === decodeURIComponent(LISTEN.route.slice(1)) ? findLesson(h.slice(2)) : null; };
let speakingEl = null;
function markSpeaking(idx) {                             // surligne le passage en cours de lecture
  let el = null;
  if (idx >= 0 && longPlaying()) { const f = listenLesson();
    if (f) { const st = lessonStarts(f.l, !!AUD.rec); let bi = -1; st.forEach((v, i) => { if (v <= idx && document.querySelector(`article.lesson [data-bi="${i}"]`)) bi = i; });
      if (bi >= 0) el = document.querySelector(`article.lesson [data-bi="${bi}"]`); } }
  if (el === speakingEl) return;
  if (speakingEl) speakingEl.classList.remove('speaking'); speakingEl = el; if (el) el.classList.add('speaking');
}
function listenFrom(bi) {
  const f = findLesson(decodeURIComponent(location.hash.slice(3))), btn = document.querySelector('article.lesson .actions [data-say]');
  if (!f || !btn) return;
  if (longPlaying() && listenLesson()) { if (AUD.rec) recSeek(lessonStarts(f.l, true)[bi] || 0); else if (TTS.on) ttsPlayFrom(lessonStarts(f.l, false)[bi] || 0); return; }
  const rec = recFor(btn.dataset.say);
  speak(btn.dataset.say, 'fr', btn);
  if (rec) { const go = () => { player.removeEventListener('loadedmetadata', go); recSeek(lessonStarts(f.l, true)[bi] || 0); };
    if (player.readyState >= 1) go(); else player.addEventListener('loadedmetadata', go); }
  else if (TTS.on) ttsPlayFrom(lessonStarts(f.l, false)[bi] || 0);
}
function lessonListenUi() {                             // après l'affichage d'une leçon : boutons ▶ et reprise de l'écoute en cours
  if (AUD.rec && AUD.story) { const el = storyEl(AUD.story); if (el) { el.classList.add('playing'); audioBtn = el; } }   // roman : le paragraphe en cours de lecture
  const art = document.querySelector('article.lesson'), lb = art && art.querySelector('.actions [data-say]'); if (!lb) return;
  art.querySelectorAll('h2[data-bi], h3[data-bi]').forEach(h => h.insertAdjacentHTML('beforeend', `<button type="button" class="say-from" data-from="${h.dataset.bi}" aria-label="Écouter à partir d’ici" title="Écouter à partir d’ici">▶</button>`));
  if (longPlaying() && listenLesson() && lb.dataset.say === LISTEN.text) { lb.classList.add('playing'); if (TTS.on) { TTS.btn = lb; playingBtn = lb; } else audioBtn = lb;
    markSpeaking(TTS.on ? TTS.idx : recIdx()); }
}
document.addEventListener('click', e => {
  const f = e.target.closest('[data-from]'); if (f) { e.preventDefault(); listenFrom(+f.dataset.from); return; }
  if (!longPlaying() || !listenLesson()) return;
  const blk = e.target.closest('article.lesson [data-bi]');
  if (!blk || e.target.closest('a, button, input, select, textarea, summary, label, [data-say], .mini, .corrige')) return;
  if (getSelection && String(getSelection()).length) return;
  listenFrom(+blk.dataset.bi);
});

// ---------- récitations (fichiers audio)
const player = new Audio();
let audioBtn = null, playlist = [];
const AUD = { title: '', total: 0, rec: false, marks: null, long: false, story: null };
// ---------- leçons et dialogues enregistrés (MP3 de audio/, liste dans data/audio.js) : ce sont de vrais fichiers
// audio, que le téléphone continue de lire quand on passe à une autre application ou qu'on éteint l'écran ;
// sans fichier (ou s'il ne se charge pas), la voix du téléphone prend le relais. Un fichier n'est utilisé que si
// son empreinte (h) correspond au texte actuel de la leçon : une leçon modifiée n'est jamais lue avec un ancien son.
const audioHash = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
const REC = (() => { const m = {}; Object.values(window.AUDIO || {}).forEach(x => { if (x && x.h) m[x.h] = x; }); return m; })();
// keep : le shadowing garde l'enregistrement (c'est le modèle à imiter), même si le lexique en ligne a changé un de ses mots
const recFor = (text, keep) => (!keep && lexHit(text)) ? null : REC[audioHash(String(text))] || null;
const recIdx = () => { const m = AUD.marks || [], t = player.currentTime; let k = 0; while (k + 1 < m.length && m[k + 1] <= t + PRE + 0.05) k++; return k; };
function recSeek(i) { const m = AUD.marks || []; if (!m.length) return; i = Math.max(0, Math.min(m.length - 1, i)); recGo(Math.max(0, m[i] - PRE)); lpUpdate(); }
// Aller à un moment de l'enregistrement. Si l'hébergeur ne permet pas de lire le fichier par morceaux (pas de requêtes
// « Range »), le téléphone ne sait pas sauter plus loin que ce qu'il a déjà reçu et repart du début : on lit alors le
// fichier entier, téléchargé une fois en mémoire (préparé dès le début de l'écoute), où l'on peut se placer partout.
let recBlob = { f: null, url: null, p: null };
function recBlobFor(f) {
  if (recBlob.f === f && recBlob.p) return recBlob.p;
  if (recBlob.url) try { URL.revokeObjectURL(recBlob.url); } catch (e) {}
  const me = recBlob = { f, url: null, p: null };
  me.p = fetch(f).then(r => r.ok ? r.blob() : Promise.reject(new Error(r.status))).then(b => (me.url = URL.createObjectURL(b)));
  me.p.catch(() => { if (recBlob === me) recBlob = { f: null, url: null, p: null }; });
  return me.p;
}
const canSeek = t => { const s = player.seekable; for (let k = 0; k < s.length; k++) if (t >= s.start(k) - 0.05 && t <= s.end(k) + 0.05) return true; return false; };
function recGo(t) {
  if (canSeek(t) || (recBlob.url && player.src === recBlob.url)) { player.currentTime = t; if (player.paused) lcWarm().then(() => player.play().catch(() => {})); return; }
  const f = AUD.file;
  recBlobFor(f).then(url => {
    if (!AUD.rec || AUD.file !== f) return;
    const go = () => { player.removeEventListener('loadedmetadata', go); try { player.playbackRate = +state.rate || 1; } catch (e) {} player.currentTime = t; player.play().catch(() => {}); lpUpdate(); };
    if (player.src !== url) { player.addEventListener('loadedmetadata', go); player.src = url; } else go();
  }, () => { try { player.currentTime = t; } catch (e) {} });
}
// Romans (récit enstory) : toucher un paragraphe le fait entendre, puis la lecture continue d'elle-même au paragraphe
// suivant jusqu'à la fin du chapitre, comme un livre audio ; le paragraphe lu est surligné et ramené au-dessus du lecteur.
function storyCtx(btn) {
  const box = btn && btn.classList.contains('sp-en') && btn.closest('article.lesson .enstory'); if (!box) return null;
  const els = [...document.querySelectorAll('article.lesson .enstory .sp-en')];
  return { route: location.hash, texts: els.map(e => e.dataset.say), i: els.indexOf(btn) };
}
const storyEl = s => s && location.hash === s.route ? document.querySelectorAll('article.lesson .enstory .sp-en')[s.i] || null : null;
function storyGo(d) {                                     // paragraphe suivant (d = 1) ou précédent (d = -1) ; false s'il n'y en a pas
  const s = AUD.story; if (!s) return false;
  const j = s.i + d, t = s.texts[j], rec = t != null && recFor(t); if (!rec) return false;
  const ns = { route: s.route, texts: s.texts, i: j };
  playRecorded(rec, storyEl(ns), t, 'en', ns); return true;
}
function storyShow(el) {                                  // le paragraphe lu reste visible entre l'en-tête et le lecteur du bas
  if (!el) return;
  requestAnimationFrame(() => {
    const r = el.getBoundingClientRect(), hd = document.querySelector('header.top'), cr = document.querySelector('.crumbs');
    const top = (hd ? hd.offsetHeight : 0) + (cr && getComputedStyle(cr).position === 'sticky' ? cr.offsetHeight : 0) + 12;
    const bottom = innerHeight - (lp && !lp.hidden ? lp.offsetHeight + 28 : 24);
    if (r.top >= top && r.bottom <= bottom) return;
    const dy = r.height > bottom - top || r.top < top ? r.top - top : r.bottom - bottom;
    window.scrollBy({ top: dy, behavior: MOTION ? 'smooth' : 'auto' });
  });
}
function recPrev() {
  if (AUD.story && recIdx() === 0 && player.currentTime - ((AUD.marks || [])[0] || 0) <= 2 && storyGo(-1)) return;
  recSeek(player.currentTime - ((AUD.marks || [])[recIdx()] || 0) > 2 ? recIdx() : recIdx() - 1);
}
function recNext() {
  if (AUD.story && recIdx() >= (AUD.marks || []).length - 1 && storyGo(1)) return;
  recSeek(recIdx() + 1);
}
function playRecorded(rec, btn, text, lang, story) {
  stopVoice();
  AUD.story = story || storyCtx(btn);
  audioBtn = btn || null; if (audioBtn) audioBtn.classList.add('playing');
  const h = document.querySelector('#view h1'); AUD.title = (h ? h.textContent : 'Lisân Campus').trim();
  AUD.total = rec.t.length; AUD.marks = rec.t; AUD.rec = true; AUD.long = rec.d >= 6 || !!AUD.story; AUD.file = rec.f; playlist = []; audioFallback = null;
  player.preload = 'auto'; player.src = rec.f;
  try { player.preservesPitch = true; player.playbackRate = +state.rate || 1; } catch (e) {}
  player.onended = () => { if (!storyGo(1)) stopAudio(); };
  player.onerror = () => { const b = audioBtn; stopAudio(); speak(text, lang, b, true); };
  if (AUD.story) { storyShow(btn); const nx = AUD.story.texts[AUD.story.i + 1], nr = nx != null && recFor(nx); if (nr) fetch(nr.f).catch(() => {}); }   // le paragraphe suivant est préparé pendant la lecture
  const f0 = rec.f; lcWarm().then(() => { if (AUD.rec && AUD.file === f0) player.play().catch(() => {}); });
  if (rec.d >= 6 || AUD.story) { lpShow(); mediaFor('audio'); lpUpdate(); recBlobFor(rec.f).catch(() => {}); }   // un mot de carte (quelques secondes) se joue sans le lecteur du bas ; une leçon : fichier entier préparé pour pouvoir s'y déplacer
}
let recTick = 0;
player.addEventListener('timeupdate', () => { if (!AUD.rec) return; const n = Date.now(); if (n - recTick < 400) return; recTick = n; lpUpdate();
  if (MS && MS.setPositionState && player.duration) try { MS.setPositionState({ duration: player.duration, position: Math.min(player.currentTime, player.duration), playbackRate: player.playbackRate || 1 }); } catch (e) {} });
player.addEventListener('play', () => { if (AUD.rec) lpUpdate(); });
player.addEventListener('pause', () => { if (AUD.rec) lpUpdate(); });
player.preload = 'none';
function stopAudio() { audioIdle(); window.lcCool(); const was = (AUD.total > 1 || AUD.rec) && audioBtn; AUD.rec = false; AUD.story = null; AUD.long = false; AUD.marks = null; markSpeaking(-1); try { player.pause(); } catch (e) {} if (audioBtn) audioBtn.classList.remove("playing"); audioBtn = null; playlist = []; audioFallback = null; if (was) { AUD.total = 0; if (!TTS.on) { lpHide(); mediaClear(); } } }
let audioFallback = null;   // fichier de secours (le verset) si l'audio du mot seul ne se charge pas
function playAudio(urls, btn, fallback) {
  if (btn && btn === audioBtn) { stopAudio(); if (synth) synth.cancel(); return; }
  if (synth) synth.cancel(); if (playingBtn) { playingBtn.classList.remove('playing'); playingBtn = null; }
  stopAudio();
  playlist = urls.slice(); audioBtn = btn || null; audioFallback = fallback || null; if (audioBtn) audioBtn.classList.add('playing');
  AUD.total = urls.length; const h = document.querySelector('#view h1'); AUD.title = (h ? h.textContent : 'Récitation').trim();
  if (AUD.total > 1) { LISTEN.route = location.hash; LISTEN.text = ''; lpShow(); mediaFor('audio'); }
  const next = () => { if (!playlist.length) { stopAudio(); return; } const src = playlist.shift(); player.src = src; try { player.preservesPitch = true; player.playbackRate = +state.rate || 1; } catch (e) {}
    player.play().catch(e => { if (!e || e.name !== 'AbortError') audioError(src); }); lpUpdate(); };
  player.onended = next; player.onerror = () => audioError(player.src); player.onratechange = null; const me = audioBtn; lcWarm().then(() => { if (audioBtn === me && playlist.length) next(); });
}
// une erreur ne compte que pour le fichier en cours (le refus de lecture et l'événement d'erreur arrivent tous deux)
function audioError(src) {
  if (src && src !== player.src) return;
  if (audioFallback) { const f = audioFallback; audioFallback = null; playlist = []; player.src = f; player.play().catch(e => { if (!e || e.name !== 'AbortError') audioError(f); }); return; }
  stopAudio(); const n = document.getElementById('noaudio'); if (n) n.hidden = false; }

// ---------- calculs de progression
function subjectProgress(s) {
  const n = s.lessons.length, d = s.lessons.filter(l => state.done[s.id + '/' + l.id]).length;
  return { n, d, pct: n ? Math.round(d / n * 100) : 0 };
}
function spaceProgress(sp) {
  const ss = SUBJECTS.filter(s => spaceOf(s) === sp.id);
  const n = ss.reduce((a, s) => a + s.lessons.length, 0), d = ss.reduce((a, s) => a + subjectProgress(s).d, 0);
  return { n, d, pct: n ? Math.round(d / n * 100) : 0, count: ss.length };
}

// ---------- accès : aperçu libre, puis connexion et inscription par espace (si la connexion est configurée)
const AUTH = () => window.LisanAuth && window.LisanAuth.enabled ? window.LisanAuth : null;
// Parcours en ordre : une leçon ne s'ouvre que si toutes les précédentes sont terminées
// (une leçon déjà terminée reste toujours accessible, pour la relire) ; le quiz, après la dernière leçon.
const firstUndone = s => s.lessons.findIndex(l => !state.done[s.id + '/' + l.id]);
// Espace Droit : les matières sont enseignées en parallèle à l'université, elles sont donc toutes ouvertes ;
// à l'intérieur de chaque matière, les leçons restent dans l'ordre.
const FREE_ORDER = ['droit'];
const freeOrder = s => FREE_ORDER.includes(spaceOf(s));
// le compte d'administration relit tout le contenu sans suivre l'ordre ; les évaluations et certificats restent soumis à la règle
const chief = () => libAdmin();
function inOrder(s, i) {
  if (i === 'quiz') return firstUndone(s) === -1;
  if (chief()) return true;
  if (state.done[s.id + '/' + s.lessons[i].id]) return true;
  const f = firstUndone(s); return f === -1 || i <= f;
}
// Espaces en ordre : un parcours ne s'ouvre qu'une fois le précédent du même espace réussi
// (toutes ses leçons terminées et son évaluation réussie, au moins 80 %).
const PASS = () => (typeof CERT_QUIZ !== 'undefined' ? CERT_QUIZ : 80);
const spaceSubjects = s => SUBJECTS.filter(x => spaceOf(x) === spaceOf(s));
const subjectPassed = s => firstUndone(s) === -1 && (typeof quizOk === 'function' ? quizOk(s) : (state.quiz[s.id] || 0) >= PASS());
function prevSubject(s) { const ss = spaceSubjects(s), k = ss.indexOf(s); return k > 0 ? ss[k - 1] : null; }
function blockingSubject(s) { const ss = spaceSubjects(s); for (const x of ss) { if (x === s) return null; if (!subjectPassed(x)) return x; } return null; }
// parcours ouvert à un élève par l'administrateur (onglet Comptes de #admin) sans avoir réussi le précédent
const granted = s => { const A = AUTH(); return !!(A && A.unlocked && A.unlocked(s.id)); };
const subjectOpen = s => chief() || freeOrder(s) || granted(s) || !blockingSubject(s);
// prochaine étape d'un espace : première leçon non terminée du premier parcours non réussi, sinon son quiz
function nextStep(spId) {
  const todo = SUBJECTS.filter(s => spaceOf(s) === spId && !subjectPassed(s));
  const x = todo.find(granted) || todo[0]; if (!x) return null;          // un parcours ouvert par l'administrateur passe en premier
  const f = firstUndone(x);
  return f === -1 ? { s: x, href: '#q-' + x.id, label: `Évaluation : ${x.title}` } : { s: x, href: `#l-${x.id}.${x.lessons[f].id}`, label: `${x.title} — ${/^\d/.test(x.lessons[f].title) ? '' : `leçon ${f + 1} : `}${x.lessons[f].title}` };
}
function access(s, lessonIndex) {
  const A = AUTH();
  if (chief()) return 'ok';
  if (!subjectOpen(s)) return 'prev';
  if (lessonIndex === 0) return 'ok';
  if (A && !A.user()) return 'login';
  if (A && !A.enrolled(spaceOf(s))) return 'enroll';
  return inOrder(s, lessonIndex) ? 'ok' : 'order';
}

// ---------- blocs de contenu
function renderBlock(b, s) {
  // corrigé d'exercice : caché jusqu'à ce que l'élève le demande
  // mini-romans de l'espace Parler anglais : l'épisode en bande dessinée (bd.js, monté après l'affichage de la page)
  if (b.comic) return `<div class="bd" data-bd="${esc(b.comic)}">Chargement de la BD…</div>`;
  if (b.corrige) return `<details class="corrige"><summary><span>Voir le corrigé</span><small>Cherche d'abord au brouillon</small></summary><div class="corrige-b">${b.corrige.map(x => renderBlock(x, s)).join('')}</div></details>`;
  // anglais juridique : illustration, vocabulaire à écouter, dialogue anglais avec traduction
  if (b.illus) return `<figure class="illus"><img src="img/${b.illus.includes('/') ? '' : 'en/'}${esc(b.illus)}.svg" alt="${esc(b.cap || '')}" width="640" height="320" loading="lazy" decoding="async">${b.cap ? `<figcaption>${esc(b.cap)}</figcaption>` : ''}</figure>`;
  if (b.nkw) return window.lcNko ? lcNko.sayBlock(b.nkw) : '';
  if (b.nkfig) return window.lcNko ? lcNko.figure(b.nkfig) : '';
  if (b.nkex) return window.lcNko ? lcNko.exercise(b.nkex) : '';
  if (b.envocab) return `<div class="envocab">${b.envocab.map(([e, w, fr, ex]) => `<button type="button" class="envw" data-say="${esc(w + '. ' + (ex || ''))}" data-lang="en"><span class="envw-e" aria-hidden="true">${e || ''}</span><span class="envw-t"><b>${esc(w)}</b><small>${esc(fr)}</small>${ex ? `<i>${esc(ex)}</i>` : ''}</span><span class="envw-p" aria-hidden="true">▶</span></button>`).join('')}</div>`;
  if (b.endialog) { const L = b.endialog.lines, all = L.map(l => l[2]).join(' '), who = [...new Set(L.map(l => l[0]))];
    // espace Anglais : l'élève peut jouer le rôle d'un personnage (oral.js) ; ses répliques sont cachées et se disent au micro
    const roles = b.endialog.play ? `<div class="roles" role="group" aria-label="Jouer le dialogue"><span class="meta">Jouer le rôle de :</span>${who.map(w => `<button type="button" class="chip" data-role="${esc(w)}" aria-pressed="false">${esc(w)}</button>`).join('')}</div>` : '';
    return `<div class="dialog endialog${b.endialog.play ? ' playable' : ''}"><p class="situ">${md(b.endialog.situation)}</p>
      <div class="actions"><button type="button" class="btn small" data-say="${esc(all)}" data-lang="en">${ICON}Écouter tout le dialogue</button><button type="button" class="btn ghost small" data-trad="1" aria-pressed="false">Traduction</button></div>${roles}
      ${L.map(([w, col, en, fr]) => `<div class="dl dl-e" data-who="${esc(w)}"><span class="who" style="color:${esc(col)}">${esc(w)}</span><button type="button" class="dl-en" data-say="${esc(en)}" data-lang="en">${esc(en)}</button><span class="fr">${md(fr)}</span></div>`).join('')}</div>`; }
  // espace Anglais : écouter et répéter au micro, dictée, paires de sons (oral.js)
  if (b.repeat) return `<div class="oral rep"><p class="meta">Écoutez ▶, puis touchez 🎤 et dites la phrase : les mots reconnus s’affichent en vert, ceux à retravailler en rouge.</p>${b.repeat.map(([en, fr]) => `<div class="rp" data-t="${esc(en)}"><div class="rp-l"><button type="button" class="dl-en" data-say="${esc(en)}" data-lang="en">${esc(en)}</button><span class="fr show">${md(fr)}</span></div><button type="button" class="btn small rp-mic" data-rep="1">🎤 Répéter</button><div class="rp-res" aria-live="polite"></div></div>`).join('')}</div>`;
  if (b.dictee) return `<div class="oral dict"><p class="meta">Écoutez la phrase (autant de fois qu’il faut), écrivez-la, puis vérifiez.</p>${b.dictee.map(([en, fr], i) => `<div class="dt" data-t="${esc(en)}" data-fr="${esc(fr)}"><button type="button" class="btn small" data-say="${esc(en)}" data-lang="en">${ICON}Phrase ${i + 1}</button><input type="text" class="dt-in" aria-label="Phrase ${i + 1} : écrivez ce que vous entendez" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Écrivez ce que vous entendez"><button type="button" class="btn ghost small" data-dt="1">Vérifier</button><div class="dt-res" aria-live="polite"></div></div>`).join('')}</div>`;
  if (b.pairs) return `<div class="pairs">${b.pairs.map(([a, c]) => `<span class="pair"><button type="button" class="say" data-say="${esc(a)}" data-lang="en">${esc(a)}</button><span aria-hidden="true">/</span><button type="button" class="say" data-say="${esc(c)}" data-lang="en">${esc(c)}</button></span>`).join('')}</div>`;
  // romans en anglais : écoute du chapitre entier (voix enregistrées) et récit avec traduction à afficher
  if (b.listen) return `<div class="actions"><button type="button" class="btn small" data-say="${esc(b.listen)}" data-lang="en">${ICON}${esc(b.label || 'Écouter le chapitre')}</button></div>`;
  if (b.enstory) return `<div class="dialog enstory"><div class="actions"><button type="button" class="btn ghost small" data-trad="1" aria-pressed="false">Traduction</button></div>${b.enstory.map(([en, fr]) => `<div class="sp"><button type="button" class="dl-en sp-en" data-say="${esc(en)}" data-lang="en">${md(en)}</button><span class="fr">${md(fr)}</span></div>`).join('')}</div>`;
  if (b.p) return `<p>${md(b.p)}</p>`;
  if (b.h) return `<h3>${md(b.h)}</h3>`;
  if (b.ul) return `<ul>${b.ul.map(x => `<li>${md(x)}</li>`).join('')}</ul>`;
  if (b.ol) return `<ol>${b.ol.map(x => `<li>${md(x)}</li>`).join('')}</ol>`;
  if (b.table) { const stk = b.table.h.length >= 3, lab = b.table.h.map(x => esc(String(x).replace(/[*_`]/g, '')));
    return `<div class="tablewrap${stk ? ' stk' : ''}"><table><thead><tr>${b.table.h.map(x => `<th>${md(x)}</th>`).join('')}</tr></thead><tbody>${b.table.r.map(r => `<tr>${r.map((x, j) => `<td${stk ? ` data-l="${lab[j] || ''}"` : ''}>${md(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
  if (b.box) return `<div class="box ${b.kind || 'marge'}"><b class="k">${esc(b.title || 'En marge')}</b><div>${md(b.box)}</div></div>`;
  if (b.quote) return `<div class="quote">${md(b.quote)}</div>`;
  if (b.prompt) return `<div class="pbox"><div class="pb-h"><b>${esc(b.label || 'Consigne à copier')}</b><button type="button" class="btn ghost small" data-copy="1">Copier</button></div><pre class="pb-t">${esc(b.prompt)}</pre></div>`;
  if (b.ayah) return `<figure class="ayah"><p class="ara" lang="ar" dir="rtl">${esc(b.ayah)}</p><figcaption><i>${md(b.fr)}</i><small>${md(b.ref)}</small></figcaption></figure>`;
  if (b.verse) return `<div class="verse"><header><div><h3>${esc(b.title)}</h3><small>${esc(b.src)}</small></div>
      <button type="button" class="btn small" data-say="${esc(b.verse.join(' '))}" data-lang="fr">${ICON}Écouter la fable</button></header>
      <div class="lines">${b.verse.map(l => `<div>${esc(l)}</div>`).join('')}</div></div>`;
  if (b.schema === 'oj') {
    const col = (h, top, rest, cls) => `<div class="scol"><div class="h">${h}</div><div class="n ${cls || 'top'}">${top}</div>${rest.map(([ar, n]) => `<div class="ar">${ar}</div><div class="n">${n}</div>`).join('')}</div>`;
    return `<div class="schema">${col('Ordre judiciaire', 'Cour de cassation', [['▲ pourvoi', "Cours d'appel"], ['▲ appel', 'Tribunaux de première instance et de commerce']])}${col('Ordre administratif', "Conseil d'État", [['▲ recours', 'Tribunaux administratifs']])}${col('Juridictions financières', 'Cour des comptes', [['▲ recours', 'Chambres régionales des comptes']])}${col('À part', 'Conseil constitutionnel', [], 'cc')}</div>`;
  }
  if (b.rules) return `<div class="tablewrap"><table><thead><tr><th>Règle</th><th>Explication</th><th>Exemples</th></tr></thead><tbody>${RULES.map(([r, e, ex]) =>
      `<tr><td><b>${esc(r)}</b></td><td>${esc(e)}</td><td>${ex.map(w => `<button type="button" class="say" data-say="${esc(w)}" data-lang="en">${esc(w)}</button>`).join(', ')}</td></tr>`).join('')}</tbody></table></div>`;
  if (b.words) {
    const list = WORDS[b.words] || [];
    return `<h3>${esc(WORD_TITLES[b.words])}</h3><p class="meta" data-wcount="${b.words}"></p><div class="words">${list.map(w => {
      const id = b.words + ':' + w.word, m = !!state.words[id];
      return `<div class="word${m ? ' mastered' : ''}" data-wid="${esc(id)}">
        <div class="w"><b>${esc(w.word)}</b><span class="ipa">${esc(w.ipa)}</span></div>
        <div class="fig">${esc(w.fig)}</div><div>${esc(w.sens)}</div><div class="tip">${esc(w.tip)}</div>
        <div class="row"><button type="button" class="btn small" data-say="${esc(w.word.replace(/^to /, 'to '))}" data-lang="en">${ICON}Écouter</button>
        <a class="ext" href="${esc(w.url)}" target="_blank" rel="noopener">Cambridge ↗</a>
        <button type="button" class="mark" aria-pressed="${m}">${m ? '✓ Maîtrisé' : 'Maîtrisé ?'}</button></div></div>`;
    }).join('')}</div>`;
  }
  if (b.sents) {
    const list = WORDS[b.sents] || [];
    return `<div class="sents">${list.map((x, i) => `${b.paras.includes(i) ? `<div class="para">${b.labels ? esc(b.labels[b.paras.indexOf(i)]) : 'Paragraphe ' + (b.paras.indexOf(i) + 1)}</div>` : ''}
      <div class="sent"><p>${esc(x.text)}</p><button type="button" class="btn small" data-say="${esc(x.text)}" data-lang="en">${ICON}Écouter</button></div>`).join('')}</div>`;
  }
  if (b.tool === 'conception') return `<div class="tool"><b>Calculateur de la période légale de conception</b>
      <div class="grid2"><label for="cc-birth">Date de naissance<input id="cc-birth" type="date" value="2008-05-30"></label>
      <label for="cc-death">Décès du père (facultatif)<input id="cc-death" type="date" value="2007-11-18"></label></div>
      <div class="res" id="cc-res"></div></div>`;
  if (b.tool === 'nom') return `<div class="tool"><label for="nom-sel"><b>Quel nom porte l'enfant ?</b></label>
      <p class="meta">Exemple : le père s'appelle KOUASSI, la mère TRAORÉ.</p>
      <select id="nom-sel" class="search" style="font-size:16px">
        <option value="mar">Parents mariés</option>
        <option value="m1">Hors mariage : reconnu par la mère seulement</option>
        <option value="p1">Hors mariage : reconnu par le père seulement</option>
        <option value="both">Hors mariage : reconnu par les deux en même temps</option>
        <option value="mp">Hors mariage : reconnu par la mère, puis par le père</option>
        <option value="adp">Enfant adultérin du père (père marié à une autre femme)</option>
        <option value="adm">Enfant adultérin de la mère (mère mariée à un autre homme)</option>
        <option value="inc">Parents inconnus (enfant trouvé)</option>
      </select><div class="res" id="nom-res"></div></div>`;
  if (b.tool === 'mineur') return `<div class="tool"><label for="min-sel"><b>Le mineur peut-il faire cet acte seul ?</b></label>
      <select id="min-sel" class="search" style="font-size:16px">
        <option value="cahier">Acheter un cahier ou un livre</option>
        <option value="taxi">Prendre un taxi wôrô-wôrô</option>
        <option value="assur">Assurer la maison dont il est propriétaire</option>
        <option value="bail">Mettre sa maison en location</option>
        <option value="vente">Vendre sa maison</option>
        <option value="voiture">Acheter une voiture</option>
        <option value="testament">Rédiger un testament</option>
        <option value="reco">Reconnaître son enfant</option>
        <option value="t17">Signer un contrat de travail (17 ans)</option>
        <option value="t15">Signer un contrat de travail (15 ans)</option>
        <option value="adop">Être adopté (17 ans)</option>
        <option value="proces">Engager un procès</option>
      </select><div class="res" id="min-res"></div></div>`;
  if (b.tool === 'prompt') return `<div class="tool"><b>Atelier : compose ta consigne</b>
      <label class="prompt-field" for="pr-role">1. Rôle<textarea id="pr-role" rows="2">Tu es un professeur de droit civil, patient et rigoureux.</textarea></label>
      <label class="prompt-field" for="pr-ctx">2. Contexte<textarea id="pr-ctx" rows="2">Je suis étudiant en L1 Droit à Abidjan ; mon examen est dans deux semaines.</textarea></label>
      <label class="prompt-field" for="pr-task">3. Tâche<textarea id="pr-task" rows="2">Explique-moi la différence entre abrogation expresse et abrogation tacite.</textarea></label>
      <label class="prompt-field" for="pr-fmt">4. Format<textarea id="pr-fmt" rows="2">Un tableau comparatif, puis deux exemples de la vie courante.</textarea></label>
      <label class="prompt-field" for="pr-cst">5. Contraintes<textarea id="pr-cst" rows="2">En droit ivoirien, 250 mots au plus. Signale ce que je dois vérifier dans mon cours.</textarea></label>
      <b>Ta consigne</b><div class="prompt-out" id="pr-out"></div>
      <div class="actions"><button type="button" class="btn small" id="pr-copy">Copier la consigne</button><a class="btn ghost small" href="https://claude.ai/new" target="_blank" rel="noopener">Ouvrir Claude ↗</a></div>
      <p class="meta" id="pr-msg" aria-live="polite"></p></div>`;
  if (b.tool === 'nko') return window.lcNko ? lcNko.atelier() : '';
  if (b.tool === 'bindec') return `<div class="tool"><label for="bd-in"><b>Convertisseur binaire → décimal</b></label>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><input id="bd-in" type="text" maxlength="16" value="11110" inputmode="numeric" autocomplete="off" spellcheck="false"><span class="out" id="bd-out"></span></div>
      <div class="meta" id="bd-steps"></div></div>`;
  if (b.tool === 'binary') return `<div class="tool"><label for="bin-in"><b>Convertisseur décimal → binaire</b></label>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><input id="bin-in" type="number" min="0" max="1023" value="13" inputmode="numeric"><span class="out" id="bin-out"></span></div>
      <div class="meta" id="bin-steps"></div></div>`;
  // ---- blocs des compagnons de livres (arabe et Coran)
  const SAY = (t, label) => `<button type="button" class="btn small" data-say="${esc(t)}" data-lang="ar">${ICON}${label || 'Écouter'}</button>`;
  // dialogue ou texte dont chaque ligne a été enregistrée par une vraie voix (studio) : les enregistrements s'enchaînent
  const SAYALL = (lines, all, label) => { const r = lines.map(t => recFor(t)); return r.length && r.every(Boolean)
    ? `<button type="button" class="btn small" data-audio="${esc(JSON.stringify(r.map(x => x.f)))}">${ICON}${label}</button>` : SAY(all, label); };
  if (b.ref) return `<div class="bookref"><b class="k">📘 Dans le livre</b><ul>${b.ref.map(([k, v]) => `<li><b>${esc(k)}</b> : ${md(v)}</li>`).join('')}</ul></div>`;
  if (b.syl) return `<div class="syl">${b.syl.map(([a, fr]) => `<button type="button" class="sylb" data-say="${esc(a)}" data-lang="ar"><span class="ara" lang="ar" dir="rtl">${esc(a)}</span>${fr ? `<small>${md(fr)}</small>` : ''}</button>`).join('')}</div>`;
  if (b.letters) return `<div class="letters">${b.letters.map(x => `<div class="letter">
      <div class="lt-top"><span class="ara big" lang="ar">${esc(x.c)}</span><div><b>${esc(x.name)}</b><span class="meta">${x.sound === 'support' ? 'support de la hamza · « â »' : `se prononce « ${esc(x.sound)} »`}</span></div></div>
      <div class="lt-forms" dir="rtl">${x.forms.map(f => `<span class="ara" lang="ar">${esc(f)}</span>`).join('')}</div>
      <p>${md(x.how)}</p><p class="meta">${md(x.shape)}</p>
      <div class="lt-word"><span class="emo" aria-hidden="true">${x.word.e}</span><span class="ara" lang="ar">${esc(x.word.ar)}</span><span>${esc(x.word.fr)} <i>(${esc(x.word.tr)})</i></span></div>
      <div class="actions">${SAY(x.name_ar, 'Le nom')}${SAY(x.word.ar, 'Le mot')}</div></div>`).join('')}</div>`;
  if (b.qletters) return `<div class="letters">${b.qletters.map(x => `<div class="letter">
      <div class="lt-top"><span class="ara big" lang="ar">${esc(x.c)}</span><div><b>${esc(x.name)}</b><span class="meta">${x.sound === 'support' ? 'support de la hamza · « â »' : `se prononce « ${esc(x.sound)} »`}</span></div></div>
      <div class="lt-forms" dir="rtl">${x.forms.map(f => `<span class="ara" lang="ar">${esc(f)}</span>`).join('')}</div>
      <p>${md(x.how)}</p><p class="meta">${md(x.shape)}</p></div>`).join('')}</div>`;
  if (b.vocab) return `<div class="vocab">${b.vocab.map(([e, a, fr]) => `<button type="button" class="voc" data-say="${esc(a)}" data-lang="ar">${e ? `<span class="emo" aria-hidden="true">${e}</span>` : ''}<span class="ara" lang="ar" dir="rtl">${esc(a)}</span><small>${md(fr)}</small></button>`).join('')}</div>`;
  if (b.dialog) {
    const all = b.dialog.lines.map(l => l[2]).join(' ');
    return `<div class="dialog"><p class="situ">${md(b.dialog.situation)}</p>
      <div class="actions">${SAYALL(b.dialog.lines.map(l => l[2]), all, 'Écouter tout le dialogue')}<button type="button" class="btn ghost small" data-trad="1" aria-pressed="false">Traduction</button></div>
      ${b.dialog.lines.map(([who, col, a, fr]) => `<div class="dl"><span class="who" style="color:${esc(col)}">${esc(who)}</span>
        <button type="button" class="dl-ar" data-say="${esc(a)}" data-lang="ar"><span class="ara" lang="ar" dir="rtl">${esc(a)}</span></button>
        <span class="fr">${md(fr)}</span></div>`).join('')}</div>`;
  }
  if (b.texte) return `<div class="dialog texte"><div class="emo big" aria-hidden="true">${b.texte.e}</div>
      <div class="actions">${SAYALL(b.texte.lines, b.texte.lines.join(' '), 'Écouter tout le texte')}<button type="button" class="btn ghost small" data-trad="1" aria-pressed="false">Traduction</button></div>
      ${b.texte.lines.map(a => `<button type="button" class="dl-ar" data-say="${esc(a)}" data-lang="ar"><span class="ara" lang="ar" dir="rtl">${esc(a)}</span></button>`).join('')}
      <p class="fr">${md(b.texte.fr)}</p></div>`;
  if (b.lines) return `<div class="rlines" dir="rtl">${b.lines.map(r => `<div class="rline">${(Array.isArray(r) ? r : [r]).map(w => `<span class="ara" lang="ar">${esc(w)}</span>`).join('')}</div>`).join('')}</div>`;
  // mot du Coran : « Le mot » fait entendre exactement ce qui est écrit (extrait de la récitation, lu comme la leçon le
  // demande) ; « Le verset » fait entendre le verset entier et en affiche le texte
  if (b.qwords) return `<div class="qwords">${b.qwords.map(([w, r, u, wu, v]) => `<div class="qw"><span class="ara" lang="ar" dir="rtl">${esc(w)}</span><span class="meta">${esc(r)}</span>
      ${v ? `<span class="ara qw-v" lang="ar" dir="rtl">${esc(v)}</span>` : ''}
      <div class="qw-act">${wu ? `<button type="button" class="btn small" data-audio="${esc(JSON.stringify([wu]))}" data-fallback="${esc(u)}">${ICON}Le mot</button>` : ''}<button type="button" class="btn ${wu ? 'ghost ' : ''}small" data-verse="1" data-audio="${esc(JSON.stringify([u]))}">${ICON}Le verset</button></div></div>`).join('')}</div>`;
  if (b.qverses) return `<div class="qverses"><div class="actions"><button type="button" class="btn small" data-audio="${esc(JSON.stringify(b.qverses.verses.map(v => v[2])))}">${ICON}Écouter toute la sourate</button></div>
      ${b.qverses.verses.map(([v, r, u], i) => `<div class="qv"><span class="ara" lang="ar" dir="rtl">${esc(v)} <span class="vnum">﴿${(i + 1).toLocaleString('ar-EG')}﴾</span></span>
      <button type="button" class="btn ghost small" data-audio="${esc(JSON.stringify([u]))}">${ICON}Verset ${i + 1}</button></div>`).join('')}</div>`;
  return '';
}
const WORD_TITLES = { law: "Vocabulaire de la définition du droit", jur: "Mots juridiques à prononcer", pres: "Les mots de la présentation", c21: "Le procès, les métiers et les faux amis" };
const RULES = [
  ["L'accent tonique", "Chaque mot a une syllabe plus forte.", ["lawyer", "evidence", "defendant"]],
  ["Le r prononcé", "Le r se prononce partout, langue recourbée.", ["court", "lawyer", "clerk"]],
  ["Le t « flap »", "Entre deux voyelles, le t devient un d léger.", ["beautiful", "university", "community"]],
  ["Le o court = « â »", "Le o de not, job, contract se dit comme un a ouvert.", ["knowledge", "contract", "process"]],
  ["Le « th »", "Langue entre les dents, en soufflant.", ["the", "thank", "think"]],
  ["Le h soufflé", "On expire de l'air.", ["hello", "have", "hearing"]],
  ["Voyelles longues et courtes", "La durée change le sens.", ["ship", "sheep", "live", "leave"]],
  ["La terminaison -ed", "« t », « d », ou « id » après t et d.", ["worked", "signed", "motivated"]],
  ["Les lettres muettes", "Lettres écrites non prononcées.", ["knowledge", "island", "Wednesday"]],
];

// ---------- vues
const V = document.getElementById('view');
const noVoice = `<div class="notice" id="novoice" hidden>La voix n'est pas disponible dans ce navigateur. Ouvrez Lisân Campus dans <b>Chrome</b> (Android) ou <b>Safari</b> (iPhone).</div>`;
const noAr = `<div class="notice" id="noar" hidden>La voix arabe n’est pas installée sur cet appareil. Voir <a href="#parametres">Paramètres → Voix arabe</a>.</div>`;
const noAudio = `<div class="notice" id="noaudio" hidden>La récitation n’a pas pu être chargée : vérifiez votre connexion internet, puis réessayez.</div>`;
// fil d'Ariane (« Vous êtes ici ») : toujours visible sous l'en-tête, sur une ligne ; l'espace porte son pictogramme
const crumbIc = h => { const m = /^espace-(.+)$/.exec(h || ''); const sp = m && SPACES.find(x => x.id === m[1]); return sp ? `<i aria-hidden="true">${sp.icon}</i> ` : ''; };
const crumbs = (...parts) => `<nav class="crumbs" aria-label="Vous êtes ici"><a href="#accueil" class="cr-home" aria-label="Accueil"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 5l8 6.5V20h-5v-5H9v5H4z"/></svg></a>${parts.map(([t, h]) => ` › ${h ? `<a href="#${h}">${crumbIc(h)}${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`}`).join('')}</nav>`;

function lastLesson() {
  return state.last && state.last.route && state.last.route.startsWith('l-') ? findLesson(state.last.route.slice(2)) : null;
}
const BOOKS = [['je-lis-l-arabe', 'Je lis l’arabe !', 'Niveau 0 · les lettres', 'm-a0'], ['je-parle-arabe-1', 'Je parle arabe !', 'Niveau 1 · A1 – A2', 'm-a1'],
  ['je-parle-arabe-2', 'Je parle arabe ! 2', 'Niveau 2 · A2 – B1', 'm-a2'], ['je-parle-arabe-3', 'Je parle arabe ! 3', 'Niveau 3 · B1 – B2', 'm-a3'],
  ['lire-le-coran', 'Lire le Coran pas à pas', '10 étapes · 43 leçons', 'm-qr'], ['lire-le-coran-2', 'Lire le Coran pas à pas 2', 'Niveau 2 · le tajwîd', 'm-qr2'], ['vivre-l-islam-1', 'Vivre l’islam en famille', 'Niveau 1 · L’Islâm', 'm-is1'],
  ['vivre-l-islam-2', 'Vivre l’islam en famille 2', 'Niveau 2 · L’Îmân', 'm-is2']];
const nf = n => n.toLocaleString('fr-FR');
// découpe un titre en mots animés un à un (la virgule reste collée au mot précédent)
const words = (t, i0) => t.split(' ').filter(Boolean).map((w, k) => `<span class="wd" style="--i:${i0 + k}">${esc(w)}</span>`).join(' ');
// tableau de bord de l'accueil : voir campus.js (campusTop, objectifs du jour, parcours)
// mises à jour de Lisân Campus (cours, livres, fonctions du site) : envoyées par WhatsApp ou par e-mail à tous les inscrits ;
// l'élève connecté en est informé une fois sur l'accueil et peut les refuser (maj = false), ici ou dans « Mes informations »
// ---------- remerciement : une suggestion vocale de l'élève a été prise en compte (merci/{uid}, écrit par l'administration)
// une lecture au plus par jour ; chaque remerciement n'est montré qu'une fois sur l'appareil (lc.merciVu)
const MERCI_CAT = { pron: 'de prononciation', erreur: 'sur une erreur', flou: 'sur un passage pas clair', idee: '' };
async function merciCheck() {
  const A = AUTH(); if (!A || !A.user() || !A.merciGet) return;
  const day = new Date().toISOString().slice(0, 10); if (store.get('merciJour', '') === day) return; store.set('merciJour', day);
  const vu = store.get('merciVu', []), items = (await A.merciGet()).filter(x => x && x.id && !vu.includes(x.id)); if (!items.length) return;
  const x = items[0], n = items.length, d = document.createElement('div'); d.className = 'merci-note'; d.setAttribute('role', 'status');
  d.innerHTML = `<button type="button" class="pr-x" aria-label="Fermer">×</button><b>🙏 Merci pour votre suggestion !</b>
    <p>${n > 1 ? `${n} de vos suggestions vocales ont été prises en compte, dont votre suggestion ${MERCI_CAT[x.cat] || ''}` : `Votre suggestion ${MERCI_CAT[x.cat] || ''}`}${x.sujet ? ` « ${esc(x.sujet)} »` : ''}${n > 1 ? '.' : ' a été prise en compte.'} Le site a été amélioré grâce à vous.</p>`;
  d.querySelector('button').addEventListener('click', () => d.remove()); document.body.appendChild(d);
  store.set('merciVu', vu.concat(items.map(i => i.id)).slice(-200)); setTimeout(() => { if (d.isConnected) d.remove(); }, 20000);
}
function newsAsk() {
  const A = AUTH(), i = A && A.user() && A.info && A.info();
  if (!i || i.majVu || i.maj === false) return '';
  return `<section class="notice news-ask" id="news-ask"><b>📬 Les mises à jour de Lisân Campus</b>
    <p>Nous vous envoyons les mises à jour de Lisân Campus par WhatsApp ou par e-mail : cours, livres et fonctions du site. Jamais de publicité. Vous pouvez les refuser ici ou à tout moment dans « Mes informations ».</p>
    <div class="actions"><button type="button" class="btn small" data-news="1">D’accord</button><button type="button" class="btn ghost small" data-news="0">Je ne souhaite pas les recevoir</button></div></section>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-news]'); if (!b) return;
  const A = AUTH(), i = A && A.info && A.info(); if (!i) return;
  const yes = b.dataset.news === '1', box = document.getElementById('news-ask');
  b.disabled = true;
  A.saveInfo(Object.assign({}, i, { maj: yes, majVu: new Date().toISOString().slice(0, 10) })).then(() => {
    if (box) box.innerHTML = `<b>${yes ? '✅ C’est noté : vous recevrez les mises à jour de Lisân Campus.' : 'C’est noté : vous ne recevrez pas les mises à jour. Vous pouvez changer d’avis dans « Mes informations ».'}</b>`;
  }, () => { b.disabled = false; });
});
// ornements : l'étoile à huit branches (khatam) des Éditions Lisân
const ORN = '<svg viewBox="0 0 120 16" width="120" height="16" focusable="false"><path d="M0 8H46M74 8H120" stroke="currentColor" stroke-width="1"/><path d="M8.0 1.0L10.1 3.1L12.9 3.1L12.9 5.9L15.0 8.0L12.9 10.1L12.9 12.9L10.1 12.9L8.0 15.0L5.9 12.9L3.1 12.9L3.1 10.1L1.0 8.0L3.1 5.9L3.1 3.1L5.9 3.1Z" transform="translate(52 0)" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="60" cy="8" r="1.8" fill="currentColor"/></svg>';
const ROSETTE = '<svg class="rosette" viewBox="0 0 200 200" aria-hidden="true" focusable="false"><circle class="d" pathLength="1" cx="100" cy="100" r="97" style="--i:0"/><circle class="d" pathLength="1" cx="100" cy="100" r="90" style="--i:1"/><path class="d" pathLength="1" d="M134.4 16.9L134.4 183.1M183.1 65.6L65.6 183.1M183.1 134.4L16.9 134.4M134.4 183.1L16.9 65.6M65.6 183.1L65.6 16.9M16.9 134.4L134.4 16.9M16.9 65.6L183.1 65.6M65.6 16.9L183.1 134.4" style="--i:2"/><path class="d" pathLength="1" d="M100.0 42.0L117.0 59.0L141.0 59.0L141.0 83.0L158.0 100.0L141.0 117.0L141.0 141.0L117.0 141.0L100.0 158.0L83.0 141.0L59.0 141.0L59.0 117.0L42.0 100.0L59.0 83.0L59.0 59.0L83.0 59.0Z" style="--i:3"/><path class="d" pathLength="1" d="M113.0 68.6L118.4 81.6L131.4 87.0L126.0 100.0L131.4 113.0L118.4 118.4L113.0 131.4L100.0 126.0L87.0 131.4L81.6 118.4L68.6 113.0L74.0 100.0L68.6 87.0L81.6 81.6L87.0 68.6L100.0 74.0Z" style="--i:4"/><circle class="d" pathLength="1" cx="129.1" cy="29.8" r="5" style="--i:5"/><circle class="d" pathLength="1" cx="170.2" cy="70.9" r="5" style="--i:5"/><circle class="d" pathLength="1" cx="170.2" cy="129.1" r="5" style="--i:5"/><circle class="d" pathLength="1" cx="129.1" cy="170.2" r="5" style="--i:5"/><circle class="d" pathLength="1" cx="70.9" cy="170.2" r="5" style="--i:5"/><circle class="d" pathLength="1" cx="29.8" cy="129.1" r="5" style="--i:5"/><circle class="d" pathLength="1" cx="29.8" cy="70.9" r="5" style="--i:5"/><circle class="d" pathLength="1" cx="70.9" cy="29.8" r="5" style="--i:5"/><circle class="d" pathLength="1" cx="100" cy="100" r="12" style="--i:6"/></svg>';
function viewHome() {
  const last = lastLesson(), A = AUTH();
  const totalL = SUBJECTS.reduce((a, s) => a + s.lessons.length, 0);
  const doneL = SUBJECTS.reduce((a, s) => a + subjectProgress(s).d, 0);
  const nQ = SUBJECTS.reduce((a, s) => a + s.quiz.length, 0), nC = SUBJECTS.reduce((a, s) => a + s.cards.length, 0);
  // nouveau visiteur (aucune leçon, pas connecté) : la présentation d'abord ; sinon le tableau de bord personnel d'abord
  const fresh = !last && !doneL && !(A && A.user());
  const kpi = (ic, b, t, c) => `<div class="kpi" style="--kc:var(--s-${c})"><i aria-hidden="true">${ic}</i><b${typeof b === 'number' ? ` data-count="${b}"` : ''}>${typeof b === 'number' ? nf(b) : b}</b><span>${t}</span></div>`;
  const step = (ic, t, d) => `<div class="step"><span class="ic" aria-hidden="true">${ic}</span><h3>${t}</h3><p>${d}</p></div>`;
  const kpis = `<section class="kpis" aria-label="Lisân Campus en chiffres">${kpi('🧭', SPACES.length, 'espaces', 'a')}${kpi('📚', totalL, 'leçons', 'n')}${kpi('✍️', nQ, 'questions de quiz', 'i')}${kpi('🃏', nC, 'cartes de révision', 'l')}${kpi('📶', 'Hors ligne', 'fonctionne même sans internet', 'm').replace('<b>', '<b class="txt">')}</section>`;
  const hero = `<div class="home-hero">${ROSETTE}<section class="hero">
      <span class="eyebrow hz" style="--hd:.05s">Éditions Lisân · la langue qui ouvre les portes</span>
      <h1>${words('Apprendre, réviser et', 0)} <em>${words('se', 3)}</em> <span class="nw"><em>${words('former', 4)}</em>${words(',', 5)}</span> ${words('à son rythme', 6)}</h1>
      <p class="lead hz" style="--hd:.85s">L’arabe du niveau 0 au niveau 3, l’anglais parlé, l’écriture N’ko, la lecture du Coran, la Licence 1 Droit et une formation à l’intelligence artificielle : des leçons courtes, la voix pour écouter, des quiz corrigés et des cartes de révision, sur téléphone et même hors connexion.</p>
      <div class="hero-cta hz" style="--hd:1.05s"><button type="button" class="btn" data-scrollto="espaces">Choisir un espace</button><a class="btn ghost" href="#apropos">Découvrir Lisân</a></div>
    </section>${heroVideo(!fresh)}</div>`;
  // accueil de l'élève : où j'en suis, reprendre, mes espaces, objectifs, outils ; la présentation du Campus a sa propre page (#apropos)
  const campus = fresh ? `<div class="campus">${campusTop()}${campusResume()}</div>`
    : `<div class="campus duo"><div class="c-main">${campusResume()}${typeof campusSpaces === 'function' ? campusSpaces() : ''}${campusVideo()}</div>
      <div class="c-side">${campusTop()}${campusQuests()}${campusLeague()}${campusShortcuts()}</div></div>`;
  // quatre portes d'aide, chacune dans sa couleur, avec son symbole en filigrane
  const hh = (href, cls, ic, t, sub) => `<a class="hh ${cls}" href="${href}"><span class="hh-ic" aria-hidden="true">${ic}</span><b>${t}</b><small>${sub}</small><span class="wm" aria-hidden="true">${ic}</span></a>`;
  const help = `<section class="home-help" aria-label="Aide et ressources">${hh('#apprendre', 'h-esp', '🧭', 'Tous les espaces', 'Arabe, anglais, N’ko, Coran, islam, droit, IA')}${hh('#guide', 'h-vid', '🎬', 'Mode d’emploi en vidéo', `${GUIDE_DUR} pour tout comprendre`)}${hh('#bibliotheque', 'h-lib', '📚', 'Bibliothèque', 'Livres, cours, textes officiels')}${hh('#apropos', 'h-dec', '✨', 'Découvrir Lisân Campus', 'Les espaces, les outils, les certificats')}</section>`;
  const spaces = `<div class="sec-h" id="espaces"><span class="orn" aria-hidden="true">${ORN}</span><h2>Les sept espaces</h2><p>Choisissez votre espace et commencez : ici, apprendre est gratuit. La première leçon s’ouvre même sans compte.</p></div>
    <section class="spaces">${SPACES.map(sp => { const p = spaceProgress(sp);
      const ins = A && A.user() ? (A.enrolled(sp.id) ? '<span class="tag ok">Inscrit</span>' : '<span class="tag">Non inscrit</span>') : '';
      return `<a class="spacecard c-${sp.color}" href="#espace-${sp.id}"><span class="sp-icon" aria-hidden="true">${sp.icon}</span>
        <span class="eyebrow">${esc(sp.eyebrow)}</span><h2>${esc(sp.title)}</h2><p>${esc(sp.lead)}</p>
        <div class="bar"><i style="width:${p.pct}%"></i></div><span class="meta">${p.count} parcours · ${p.d} / ${p.n} leçons ${ins}</span>
        <span class="go">Entrer <span aria-hidden="true">→</span></span></a>`; }).join('')}
    </section>`;
  const steps = `<div class="sec-h"><span class="orn" aria-hidden="true">${ORN}</span><h2>Comment ça marche ?</h2></div>
    <section class="steps">${step('🧭', 'Choisissez un espace', 'L’arabe, le Coran, le droit ou l’intelligence artificielle : commencez par la première leçon, sans compte, puis suivez les étapes dans l’ordre. C’est gratuit.')}
      ${step('🎧', 'Apprenez et écoutez', 'Des leçons courtes, lues à voix haute, sur téléphone ou sur ordinateur, même sans connexion.')}
      ${step('✅', 'Vérifiez vos acquis', 'Un mini-exercice corrigé après chaque leçon ; vos erreurs reviennent dans « Mes révisions » jusqu’à ce qu’elles soient acquises.')}
      ${step('🎓', 'Recevez votre certificat', 'Toutes les leçons terminées et l’évaluation finale réussie à 80 % : votre certificat, vérifiable en ligne.')}</section>`;
  const books = `<div class="sec-h"><span class="orn" aria-hidden="true">${ORN}</span><h2>Les livres des Éditions Lisân</h2><p>Les espaces « Apprendre l’arabe », « Lire le Coran pas à pas » et « Vivre l’islam en famille » accompagnent ces livres.</p></div>
    <section class="books" aria-label="Les livres">${BOOKS.map(([f, t, d, h]) => { const inner = `<img src="img/${f}.webp" alt="Couverture du livre « ${esc(t)} »" width="150" height="212" loading="lazy" decoding="async"><b>${esc(t)}</b><small>${esc(d)}</small>`;
      return h ? `<a class="book" href="#${h}">${inner}</a>` : `<div class="book">${inner}</div>`; }).join('')}</section>`;
  if (fresh) return `${hero}${kpis}${newsAsk()}${campus}${spaces}${steps}${actusHome()}${guideHome()}${books}`;
  return `${newsAsk()}${campus}${actusHome()}${help}`;
}
// ---------- navigateur intégré à une application (Facebook, Instagram, TikTok…) : Google y refuse la connexion ;
// on explique comment ouvrir le site dans Chrome ou Safari au lieu de laisser la connexion échouer
const IN_APP = [[/FBAN|FBAV|FB_IAB|FBIOS/, 'Facebook'], [/Instagram/, 'Instagram'], [/musical_ly|TikTok|BytedanceWebview/i, 'TikTok'], [/Snapchat/, 'Snapchat'], [/LinkedInApp/, 'LinkedIn'], [/Line\//, 'LINE'], [/; wv\)/, '']];
function inAppBrowser() { const ua = navigator.userAgent || ''; const m = IN_APP.find(([r]) => r.test(ua)); return m ? (m[1] || 'une application') : ''; }
function inAppNotice(el) {
  const app = inAppBrowser();
  if (el.closest('#drawer')) { const n = document.getElementById('ios-help'); if (n) { n.querySelector('.notice').textContent = `Vous êtes dans le navigateur de ${app}, où Google n’autorise pas la connexion : touchez le menu (⋮ ou ···) puis « Ouvrir dans le navigateur » (Chrome ou Safari).`; n.hidden = false; scrollTo(0, 0); } return; }
  const box = el.closest('.actions') || el.parentElement; if (!box || (box.nextElementSibling && box.nextElementSibling.classList.contains('inapp'))) return;
  box.insertAdjacentHTML('afterend', `<div class="notice inapp" role="alert"><b>Ouvrez Lisân Campus dans votre navigateur pour vous connecter.</b> Vous êtes dans le navigateur de ${esc(app)}, où Google n’autorise pas la connexion. Touchez le menu (⋮ ou ···) puis « Ouvrir dans le navigateur » (Chrome ou Safari), ou copiez l’adresse :
    <div class="actions"><button type="button" class="btn small" data-copy-url="1">Copier l’adresse du site</button></div></div>`);
  const c = box.parentElement.querySelector('[data-copy-url]'); if (c) c.onclick = () => { const u = 'https://lisancampus.com/' + location.hash;
    try { navigator.clipboard.writeText(u).then(() => { c.textContent = 'Adresse copiée : collez-la dans Chrome ou Safari'; }); } catch (e) { c.textContent = u; } };
}
// ---------- mode d'emploi en vidéo (format téléphone, outils/video/guide) : accueil et page #guide ; lecture seulement au toucher
const GUIDE_DUR = '2 min 13';                            // durée de media/guide-720.mp4 (à changer quand la vidéo est refaite)
const GUIDE_STEPS = ['Ouvrez lisancampus.com sur téléphone ou sur ordinateur (sur téléphone, ajoutez-le à l’écran d’accueil)', 'Choisissez votre espace', 'Essayez la première leçon, sans compte',
  'Connectez-vous avec votre compte Google', 'Remplissez votre fiche d’inscription', 'Recevez votre numéro d’inscription', 'Lisez ou écoutez chaque leçon',
  'Validez la leçon avec le mini-exercice', 'Révisez avec les cartes', 'Passez l’évaluation, donnez votre avis et demandez votre certificat, signé après vérification', 'Suivez l’actualité juridique, expliquée pas à pas', 'Suivez votre campus : objectifs du jour, série, XP, progrès et distinctions ; comparez-vous chaque semaine et programmez un rappel', 'Naviguez avec la barre du bas (Accueil, Apprendre : les espaces, leurs parcours et leurs leçons, Réviser, Bibliothèque, Progrès), le fil « Vous êtes ici » et les flèches ← → de l’en-tête ; tout le reste est dans le menu, rangé par groupes, avec vos dernières pages'];
const NB_FR = ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze'];
const guideVideo = () => `<div class="gv-frame"><video class="gv" controls preload="none" playsinline poster="media/guide-poster.webp" controlslist="nodownload"
    aria-label="Mode d’emploi de Lisân Campus en vidéo : créer son compte, s’inscrire, suivre une leçon et obtenir son certificat"><source src="media/guide-720.mp4" type="video/mp4"><source src="media/guide-720.webm" type="video/webm"></video><button type="button" class="gv-play" aria-label="Lire la vidéo du mode d’emploi">${HV_ICON.play}<span>Regarder · ${GUIDE_DUR}</span></button></div>`;
// vidéo « Réviser le droit (L1) avec Lisân Campus » (outils/video/droit), en tête de l'espace Droit
const DROIT_DUR = '1 min 13';
const droitVideo = () => `<div class="gv-frame"><video class="gv" controls preload="none" playsinline poster="media/droit-poster.webp" controlslist="nodownload"
    aria-label="Réviser le droit de première année avec Lisân Campus : écouter les leçons, s’exercer, cas pratiques, évaluations, cours en PDF"><source src="media/droit-720.mp4" type="video/mp4"><source src="media/droit-720.webm" type="video/webm"></video><button type="button" class="gv-play" aria-label="Lire la vidéo des révisions de droit">${HV_ICON.play}<span>Regarder · ${DROIT_DUR}</span></button></div>`;
const droitRevisions = () => `<section class="guide droit-rev">${droitVideo()}<div class="guide-txt"><h2>Réviser le droit, même sans coin calme</h2><ul>
    <li><b>Écoutez</b> chaque leçon : la voix continue écran éteint, dans le gbaka comme à la maison.</li>
    <li><b>Vérifiez</b> vos acquis : trois questions à la fin de chaque leçon.</li>
    <li><b>Cas pratiques</b> et exercices d’application, avec le corrigé rédigé : les faits, la règle, l’application, la conclusion.</li>
    <li><b>Cartes</b> de vocabulaire et <a href="#revisions">Mes révisions</a> : vos erreurs reviennent jusqu’à ce qu’elles soient acquises.</li>
    <li><b>Évaluation</b> de chaque matière : 20 questions avec le chrono, comme le jour de la compo.</li>
    <li><b>Cours complets en PDF</b> et Constitution à jour : <a href="#bibliotheque-droit">la bibliothèque</a>.</li></ul></div></section>`;
function guideHome() {
  return `<div class="sec-h"><span class="orn" aria-hidden="true">${ORN}</span><h2>Le mode d’emploi en vidéo</h2><p>Créer son compte, s’inscrire, suivre une leçon et obtenir son certificat, sur téléphone comme sur ordinateur : tout en ${GUIDE_DUR}.</p></div>
    <section class="guide">${guideVideo()}<div class="guide-txt"><ol>${GUIDE_STEPS.map(t => `<li>${t}</li>`).join('')}</ol>
      <a class="btn ghost small" href="#guide">Ouvrir le mode d’emploi</a></div></section>`;
}
function viewGuide() {
  return `${crumbs(['Mode d’emploi'])}<div class="page guide-page"><h1>Mode d’emploi en vidéo</h1>
    <p class="lead">Lisân Campus en ${GUIDE_DUR} : de la création du compte au certificat, sur téléphone comme sur ordinateur, avec le même compte et la même progression. Le son est commenté et le texte s’affiche à l’écran, pour suivre aussi sans le son.</p>
    <section class="guide">${guideVideo()}<div class="guide-txt"><h2>Les ${NB_FR[GUIDE_STEPS.length] || GUIDE_STEPS.length} étapes</h2><ol>${GUIDE_STEPS.map(t => `<li>${t}</li>`).join('')}</ol>
      <p class="meta">Une question ? <a href="#contact">Écrivez-nous</a>.</p></div></section></div>`;
}
function bindGuide() {                                  // la vidéo du mode d'emploi met en pause la présentation et l'écoute en cours
  document.querySelectorAll('video.gv').forEach(v => {
    const btn = v.parentElement.querySelector('.gv-play'), show = on => { if (btn) btn.hidden = !on; };
    if (btn) btn.onclick = () => { v.play().catch(() => {}); };
    v.addEventListener('play', () => { show(false);
      const hv = document.getElementById('hv'); if (hv && !hv.paused) hv.pause();
      try { if (longPlaying()) stopVoice(); } catch (e) {} });
    v.addEventListener('ended', () => show(true)); });
}
// ---------- actualité juridique et judiciaire en Côte d'Ivoire (data/actus.js) : page #actualites et encadré de l'accueil
const actuDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const actuHost = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
// procédures suivies pas à pas sur la page d'une information (data/actus.js : etapes: [procédure, étape atteinte])
const PROCEDURES = {
  loi: ['Projet adopté en Conseil des ministres', 'Dépôt sur le bureau d’une chambre', 'Commission puis séance plénière de la première chambre', 'Commission puis séance plénière de la seconde chambre', 'Promulgation par le Président de la République', 'Publication au Journal officiel', 'Entrée en vigueur'],
  finances: ['Projet adopté en Conseil des ministres', 'Dépôt à l’Assemblée nationale', 'Commission des affaires économiques et financières', 'Séance plénière de l’Assemblée nationale', 'Sénat : commission puis séance plénière', 'Promulgation', 'Publication au Journal officiel', 'Entrée en vigueur le 1er janvier'],
  ordonnance: ['Loi d’habilitation votée par le Parlement', 'Ordonnance adoptée en Conseil des ministres', 'Publication : l’ordonnance s’applique', 'Dépôt du projet de loi de ratification', 'Examen par les deux chambres : commissions, séances plénières', 'Promulgation et publication de la loi de ratification'],
};
const actuHref = a => a.id ? '#actu-' + a.id : '#actualites';
// actualités lues et à lire : state.lues { identifiant: heure } — heure positive : lue ; négative : remise à lire (la marque la plus récente
// l'emporte d'un appareil à l'autre, voir auth.js). Ouvrir la page d'une actualité la marque comme lue.
const actuLue = a => !!a.id && (state.lues[a.id] || 0) > 0;
const actuItems = () => (window.ACTUS || {}).items || [];
const actuALire = () => actuItems().filter(a => a.id && !actuLue(a));
const actuNb = () => actuItems().some(actuLue) ? actuALire().length : 0;   // nombre signalé dans les menus, une fois la première actualité lue
function actuMark(ids, lue) { const t = Date.now(); [].concat(ids).forEach(id => { state.lues[id] = lue ? t : -t; }); save('lues'); }
if (!Object.keys(state.lues).length) {   // première fois : les actualités des dernières pages ouvertes sont déjà lues
  const vus = (store.get('recent', []) || []).map(r => String((r && r.h) || '')).filter(h => h.startsWith('actu-')).map(h => h.slice(5));
  if (vus.length) { vus.forEach(id => { state.lues[id] = Date.now(); }); store.set('lues', state.lues); }
}
function actuCard(a, short) {
  const R = (window.RUBRIQUES || {})[a.cat] || [a.cat, '📰'], lue = actuLue(a);
  const more = a.comprendre && a.comprendre.length;
  const etat = a.id ? `<span class="actu-e">${lue ? '✓ Lue' : 'À lire'}</span>` : '';
  const btn = a.id && !short ? `<button type="button" class="actu-b" data-lue="${esc(a.id)}">${lue ? 'Remettre à lire' : '✓ Marquer comme lue'}</button>` : '';
  return `<article class="actu${lue ? ' lue' : ''}" data-cat="${esc(a.cat)}"><span class="wm" aria-hidden="true">${R[1]}</span><div class="actu-m"><span class="tag">${R[1]} ${esc(R[0])}</span><time datetime="${esc(a.d)}">${actuDate(a.d)}</time>${etat}</div>
    <h3>${a.id ? `<a href="${actuHref(a)}">${esc(a.titre)}</a>` : esc(a.titre)}</h3>${short || lue ? '' : `<p>${esc(a.texte)}</p>`}
    ${more && !(lue && !short) ? `<a class="actu-go" href="${actuHref(a)}">${lue ? 'Relire cette actualité' : '🎓 Comprendre cette actualité'} <span aria-hidden="true">→</span></a>` : ''}
    ${short ? '' : `<div class="actu-f">${a.src && !lue ? `<a class="actu-src" href="${esc(a.src[1])}" target="_blank" rel="noopener noreferrer">Source : ${esc(a.src[0])} <span aria-hidden="true">↗</span></a>` : ''}${btn}</div>`}</article>`;
}
function actusHome() {
  const A = window.ACTUS; if (!A || !A.items || !A.items.length) return '';
  const L = actuALire(), some = A.items.some(actuLue);
  const show = L.concat(A.items.filter(a => !L.includes(a))).slice(0, 3);   // d'abord celles qui restent à lire
  return `<div class="sec-h"><span class="orn" aria-hidden="true">${ORN}</span><h2>Actualité juridique</h2><p>${some && !L.length ? 'Vous avez tout lu : les prochaines nouvelles apparaîtront ici.' : 'Les dernières nouvelles du droit et de la justice en Côte d’Ivoire, expliquées pas à pas et reliées aux leçons.'}</p></div>
    <section class="actus-home">${show.map(a => actuCard(a, true)).join('')}
    <a class="btn ghost small" href="#actualites">Toute l’actualité juridique${some && L.length ? ` · ${L.length} à lire` : ''}</a></section>`;
}
let actuCat = '', actuUndo = null;   // rubrique choisie (gardée au retour d'une actualité) ; derniers changements, pour « Annuler »
function viewActus() {
  const A = window.ACTUS || { items: [] }, R = window.RUBRIQUES || {};
  const cats = Object.keys(R).filter(k => A.items.some(a => a.cat === k));
  if (actuCat && !cats.includes(actuCat)) actuCat = '';
  return `${crumbs(['Actualité juridique'])}<div class="page actus-page"><h1>Actualité juridique et judiciaire</h1>
    <p class="lead">Lois, justice, institutions, concours : l’actualité du droit en Côte d’Ivoire, lue avec un regard de juriste. Chaque information est accompagnée d’un commentaire qui explique les notions et les mécanismes qu’elle met en jeu (commissions, majorités, navette, promulgation, juridictions…), des textes en vigueur qui s’appliquent et d’un petit test.</p>
    <p class="meta">Mise à jour : ${A.maj ? actuDate(A.maj) : '—'} · ${A.items.length} information${A.items.length > 1 ? 's' : ''}</p>
    ${cats.length > 1 ? `<div class="chips actu-chips" role="group" aria-label="Rubriques"><button type="button" class="chip" aria-pressed="${!actuCat}" data-acat="">Tout</button>${cats.map(k => `<button type="button" class="chip" aria-pressed="${actuCat === k}" data-acat="${k}">${R[k][1]} ${esc(R[k][0])}</button>`).join('')}</div>` : ''}
    <div id="actu-list">${actuLists()}</div>
    <p class="meta actu-note">Une information à signaler (nouvelle loi, décision, concours) ? <a href="#contact">Écrivez-nous</a>.</p></div>`;
}
// la liste en deux parties : à lire, puis déjà lues (présentées en plus court)
function actuLists() {
  const all = actuItems().filter(a => !actuCat || a.cat === actuCat), L = all.filter(a => !actuLue(a)), V = all.filter(actuLue);
  return `<p class="actu-msg" role="status">${actuUndo ? `${esc(actuUndo.txt)} <button type="button" class="actu-b" data-lue-undo>Annuler</button>` : ''}</p>
    <div class="actu-h"><h2>À lire <span class="actu-n">${L.length}</span></h2>${L.length > 1 ? '<button type="button" class="actu-b" data-lue-all>✓ Tout marquer comme lu</button>' : ''}</div>
    ${L.length ? `<div class="actus">${L.map(a => actuCard(a, false)).join('')}</div>` : `<p class="actu-ok">Vous avez tout lu${actuCat ? ' dans cette rubrique' : ''}. Les prochaines actualités apparaîtront ici.</p>`}
    ${V.length ? `<div class="actu-h"><h2>Déjà lues <span class="actu-n">${V.length}</span></h2></div><div class="actus lues">${V.map(a => actuCard(a, false)).join('')}</div>` : ''}`;
}
function bindActus() {
  const box = document.getElementById('actu-list'); if (!box) return;
  const draw = () => { box.innerHTML = actuLists(); };
  document.querySelectorAll('[data-acat]').forEach(b => b.onclick = () => {
    actuCat = b.dataset.acat; actuUndo = null;
    document.querySelectorAll('[data-acat]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    draw();
  });
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.lue) { const a = actuFind(b.dataset.lue), lue = !actuLue(a); actuMark(a.id, lue); actuUndo = { ids: [a.id], lue, txt: lue ? 'Marquée comme lue.' : 'Remise dans « À lire ».' }; draw(); }
    else if (b.dataset.lueAll !== undefined) { const ids = actuALire().filter(a => !actuCat || a.cat === actuCat).map(a => a.id); actuMark(ids, true); actuUndo = { ids, lue: true, txt: `${ids.length} actualités marquées comme lues.` }; draw(); window.scrollTo({ top: Math.max(0, box.getBoundingClientRect().top + scrollY - 160) }); }
    else if (b.dataset.lueUndo !== undefined && actuUndo) { actuMark(actuUndo.ids, !actuUndo.lue); actuUndo = null; draw(); }
  };
}
const actuFind = id => ((window.ACTUS || {}).items || []).find(a => a.id === id);
function actuSteps(e) {
  const P = PROCEDURES[e[0]]; if (!P) return '';
  return `<section class="actu-sec"><h2>Où en est le texte ?</h2><ol class="psteps">${P.map((t, i) => `<li class="${i < e[1] ? 'done' : i === e[1] ? 'here' : 'next'}"${i === e[1] ? ' aria-current="step"' : ''}><span class="pn" aria-hidden="true">${i < e[1] ? '✓' : i + 1}</span><span class="pt">${esc(t)}${i === e[1] ? ' <b class="pnow">← cette actualité</b>' : ''}</span></li>`).join('')}</ol></section>`;
}
function viewActu(id) {
  const a = actuFind(id); if (!a) return viewActus();
  const R = (window.RUBRIQUES || {})[a.cat] || [a.cat, '📰'];
  const T = a.test || [];
  return `${crumbs(['Actualité juridique', 'actualites'], [a.titre.length > 48 ? a.titre.slice(0, 46) + '…' : a.titre])}<div class="page actu-page">
    <div class="actu-m"><span class="tag">${R[1]} ${esc(R[0])}</span><time datetime="${esc(a.d)}">${actuDate(a.d)}</time></div>
    <h1>${esc(a.titre)}</h1>
    <section class="actu-sec actu-fait"><h2>L’information</h2><p>${esc(a.texte)}</p>
      ${a.src ? `<p class="actu-f"><a class="actu-src" href="${esc(a.src[1])}" target="_blank" rel="noopener noreferrer">Source : ${esc(a.src[0])} <span aria-hidden="true">↗</span></a></p>` : ''}</section>
    ${a.etapes ? actuSteps(a.etapes) : ''}
    ${a.comprendre && a.comprendre.length ? `<section class="actu-sec"><h2>Comprendre cette actualité</h2><p class="meta">Les questions qu’un étudiant de première année se pose en lisant cette information, et les réponses du cours.</p>
      ${a.comprendre.map(([q, r], i) => `<div class="cq"><h3><span class="cqn">${i + 1}</span>${md(q)}</h3><p>${md(r)}</p></div>`).join('')}</section>` : ''}
    ${a.retenir ? `<div class="box cle"><b class="k">À retenir</b><div>${md(a.retenir)}</div></div>` : ''}
    ${a.textes && a.textes.length ? `<section class="actu-sec"><h2>Textes cités</h2><ul class="actu-txt">${a.textes.map(t => `<li>${md(t)}</li>`).join('')}</ul>
      <p class="meta">Vérifiés en vigueur le ${actuDate(a.verif || (window.ACTUS || {}).maj)}, dans leur dernière rédaction (Constitution de 2016 révisée en 2020 et en 2023). La <a href="#bibliotheque-droit">Constitution</a> est dans la bibliothèque.</p></section>` : ''}
    ${T.length ? `<section class="actu-sec"><h2>Testez-vous</h2><div class="atest">${T.map(([q, opts, e], i) => `<div class="atq" data-i="${i}"><p class="atq-q">${md(q)}</p><div class="atq-o">${shuffle(opts.map((o, k) => [o, k])).map(([o, k]) => `<button type="button" class="opt" data-ok="${k === 0 ? 1 : 0}">${md(o)}</button>`).join('')}</div><p class="atq-e" hidden>${md(e)}</p></div>`).join('')}</div></section>` : ''}
    ${a.cours && a.cours.length ? `<section class="actu-sec"><h2>Pour aller plus loin dans le cours</h2><div class="actu-cours">${a.cours.map(([t, h]) => `<a class="btn ghost small" href="${esc(h)}">📘 ${esc(t)}</a>`).join('')}</div></section>` : ''}
    ${actuNext(a)}
    <p class="actu-back"><a href="#actualites">← Toute l’actualité juridique</a><button type="button" class="actu-b" id="actu-garder">Garder « à lire »</button></p></div>`;
}
// à la fin d'une actualité : la prochaine qui reste à lire
function actuNext(a) {
  const I = actuItems(), k = I.indexOf(a), L = I.slice(k + 1).concat(I.slice(0, k)).filter(x => x.id && !actuLue(x));
  if (!L.length) return '<p class="actu-ok">Vous avez lu toute l’actualité juridique. Les prochaines nouvelles vous attendront dans « À lire ».</p>';
  return `<a class="actu-suite" href="${actuHref(L[0])}"><small>Prochaine actualité à lire · ${L.length} restante${L.length > 1 ? 's' : ''}</small><b>${esc(L[0].titre)}</b><span aria-hidden="true">→</span></a>`;
}
function bindActu() {
  const id = decodeURIComponent(location.hash).slice(6), garder = document.getElementById('actu-garder');
  actuUndo = null; if (actuFind(id) && !actuLue({ id })) actuMark(id, true);
  if (garder) garder.onclick = () => { actuMark(id, false); location.hash = '#actualites'; };
  document.querySelectorAll('.atq').forEach(q => q.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    if (q.classList.contains('done')) return; q.classList.add('done');
    q.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (x.dataset.ok === '1') x.classList.add('right'); });
    if (b.dataset.ok !== '1') b.classList.add('wrong');
    const e = q.querySelector('.atq-e'); e.hidden = false;
    e.insertAdjacentHTML('afterbegin', `<b>${b.dataset.ok === '1' ? 'Bonne réponse.' : 'Pas tout à fait.'}</b> `);
  }));
}
// ---------- vidéo de présentation (accueil) : lecture automatique sans le son, sauf économie de données ou animations réduites
const HV_ICON = { pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>', play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>' };
function heroAuto() {
  const c = navigator.connection; let reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  return !reduce && !(c && c.saveData);
}
function heroVideo(noAuto) {
  const auto = !noAuto && heroAuto();
  return `<section class="hero-video" aria-label="Présentation de Lisân Campus en vidéo"><div class="hv-frame">
    <video id="hv" ${auto ? 'autoplay preload="auto"' : 'preload="none"'} muted loop playsinline poster="media/poster.webp" disablepictureinpicture
      aria-label="Lisân Campus en une minute : les livres des Éditions Lisân, les sept espaces, les outils pour apprendre, la bibliothèque et les certificats">
      <source src="media/campus-720.mp4" type="video/mp4" media="(min-width: 700px)"><source src="media/campus-720.webm" type="video/webm" media="(min-width: 700px)">
      <source src="media/campus-480.mp4" type="video/mp4"><source src="media/campus-480.webm" type="video/webm"></video>
    <div class="hv-ctrl"><button type="button" class="hv-btn hv-snd" id="hv-snd" aria-label="Activer le son" aria-pressed="false">${HV_ICON.mute}<span>Son</span></button>
    <button type="button" class="hv-btn" id="hv-btn" aria-label="${auto ? 'Mettre la vidéo en pause' : 'Lire la vidéo'}">${auto ? HV_ICON.pause : HV_ICON.play}</button></div></div></section>`;
}
// la vidéo de présentation sur le tableau de bord de l'élève (sans lecture automatique : affiche, puis lecture au toucher)
function campusVideo() {
  return `<section class="cvideo" aria-labelledby="cvideo-h"><div class="cv-head"><div><h2 id="cvideo-h">Lisân Campus en vidéo</h2>
    <p>1 min 30 : les livres des Éditions Lisân, les sept espaces, les outils pour apprendre, la bibliothèque et les certificats.</p></div>
    <a class="cv-guide" href="#guide">Mode d’emploi (${GUIDE_DUR}) <span aria-hidden="true">→</span></a></div>${heroVideo(true)}</section>`;
}
function bindHeroVideo() {
  const v = document.getElementById('hv'), b = document.getElementById('hv-btn'); if (!v || !b) return;
  const ready = () => v.classList.add('ready');
  if (v.readyState >= 2) ready(); else { v.addEventListener('loadeddata', ready, { once: true }); setTimeout(ready, 2500); }
  const sync = () => { const on = !v.paused; b.innerHTML = on ? HV_ICON.pause : HV_ICON.play; b.setAttribute('aria-label', on ? 'Mettre la vidéo en pause' : 'Lire la vidéo'); };
  v.addEventListener('play', sync); v.addEventListener('pause', sync);
  b.onclick = () => { if (v.paused) v.play().catch(() => {}); else v.pause(); };
  const sb = document.getElementById('hv-snd');
  if (sb) sb.onclick = () => { v.muted = !v.muted; if (!v.muted) { v.volume = 0.8; if (v.paused) v.play().catch(() => {}); }
    sb.innerHTML = (v.muted ? HV_ICON.mute : HV_ICON.sound) + '<span>Son</span>'; sb.setAttribute('aria-pressed', String(!v.muted)); sb.setAttribute('aria-label', v.muted ? 'Activer le son' : 'Couper le son'); };
  if (v.autoplay) v.play().catch(sync);
}
function viewSpace(sp) {
  const ss = SUBJECTS.filter(s => spaceOf(s) === sp.id), p = spaceProgress(sp), A = AUTH();
  const card = (s, k) => { const q = subjectProgress(s); const best = quizBest(s), open = subjectOpen(s), ok = subjectPassed(s);
    return `<a class="subj c-${s.color}${open ? '' : ' locked'}" href="#m-${s.id}"><span class="subj-step">${ok ? '✓ Réussi' : open ? 'Étape ' + (k + 1) : '🔒 Étape ' + (k + 1)}</span><h3>${esc(s.title)}</h3><p>${esc(s.subtitle)}</p>
      <div class="bar"><i style="width:${q.pct}%"></i></div>
      <span class="meta">${q.d} / ${q.n} leçons${best !== undefined ? ` · évaluation ${best} %` : ''}</span></a>`; };
  let reg = '';
  if (A) {
    if (!A.user()) reg = `<div class="notice">Cet espace est gratuit. La première leçon s’ouvre sans compte ; pour la suite, <button type="button" class="linkbtn" data-auth="signin">connectez-vous avec Google</button> puis inscrivez-vous à cet espace.</div>`;
    else if (!A.enrolled(sp.id)) reg = `<div class="notice reg-n"><span>Vous n’êtes pas encore inscrit à cet espace. L’inscription est gratuite et ouvre toutes les leçons.</span> <a class="btn small" href="#inscription-${sp.id}">M’inscrire à « ${esc(sp.title)} »</a></div>`;
    else reg = `<div class="notice ok">Vous êtes inscrit à cet espace (n° <b>${esc(A.enrollment(sp.id).num)}</b>) : les leçons s’ouvrent au fil de votre progression. <a href="#inscription-${sp.id}">Ma fiche d’inscription</a></div>`;
  }
  const ns = nextStep(sp.id);
  const nextBox = ns ? `<div class="next-step c-${ns.s.color}"><span class="eyebrow">${p.d ? 'Reprendre où vous en êtes' : 'Par où commencer'}</span><b>${esc(ns.label)}</b><a class="btn small" href="${ns.href}">${p.d ? 'Continuer' : 'Commencer'} →</a></div>`
    : `<div class="next-step done-all"><span class="eyebrow">Espace terminé</span><b>Tous les parcours de cet espace sont réussis. Bravo !</b></div>`;
  const S = typeof spaceStatus === 'function' ? spaceStatus(sp) : null;
  // ressources propres à l'espace : Mouss-haf (Coran), vidéo de révision et actualité (Droit), documents, certificat
  const res = [sp.id === 'coran' && typeof mushafCard === 'function' ? mushafCard() : '', sp.id === 'droit' ? droitRevisions() : '', window.lcShadow ? lcShadow.spaceCard(sp.id) : '',
    sp.id === 'droit' && window.ACTUS ? `<a class="lib-link" href="#actualites"><span aria-hidden="true">📰</span><span><b>L’actualité juridique${actuNb() ? ` · ${actuNb()} à lire` : ''}</b><small>Les nouvelles du droit en Côte d’Ivoire, expliquées pas à pas</small></span></a>` : '',
    libLink(sp.id), certPanelSpace(sp)].filter(Boolean).join('');
  return `${crumbs([sp.title])}
    <div class="esp-page c-${sp.color}">
      <header class="esp-head c-${sp.color}"><span class="wm" aria-hidden="true">${sp.icon}</span><span class="esp-hic" aria-hidden="true">${sp.icon}</span><div class="esp-hm"><span class="eyebrow">${esc(sp.eyebrow)}</span><h1>${esc(sp.title)}</h1>
        <div class="bar"><i style="width:${p.pct}%"></i></div><span class="meta">${p.d} / ${p.n} leçons${S ? ` · ${S.done} / ${ss.length} parcours réussi${S.done > 1 ? 's' : ''}` : ''} · ${FREE_ORDER.includes(sp.id) ? 'matières ouvertes en parallèle' : 'les parcours se suivent dans l’ordre'}</span></div></header>
      ${nextBox}${reg}
      <nav class="esp-jump" aria-label="Dans cet espace"><button type="button" class="chip" data-scrollto="esp-parcours">📚 Les parcours · ${ss.length}</button>${res ? '<button type="button" class="chip" data-scrollto="esp-res">🧰 Ressources</button>' : ''}<button type="button" class="chip" data-scrollto="esp-pres">ℹ️ Présentation</button></nav>
      <div class="esp-grid">
        <section id="esp-parcours" class="esp-sec"><h2>Les parcours de l’espace</h2>${typeof spaceParcours === 'function' ? spaceParcours(sp) : `<section class="subjects">${ss.map(card).join('')}</section>`}</section>
        <div class="esp-side">${res ? `<section id="esp-res" class="esp-sec"><h2>Ressources de l’espace</h2>${res}</section>` : ''}
          <section id="esp-pres" class="esp-sec"><h2>Présentation</h2>${sp.intro.map(t => `<p>${md(t)}</p>`).join('')}</section></div>
      </div>
    </div>`;
}
// ---------- bibliothèque : les livres des Éditions Lisân (élève, maître, exercices) et les documents de cours.
// Lecture et téléchargement après connexion et inscription à l’espace du livre (comme les leçons) ; sans connexion
// configurée (aperçu), tout est libre.
const DOC_ICON = { eleve: '📗', maitre: '📘', exercices: '📙', cours: '📄', Cours: '📄', TD: '📝', 'Méthode': '🧭', Exercices: '✍️', Lectures: '📖', Code: '📕', 'Texte officiel': '⚖️' };
const DOC_KIND = { Cours: 'cours', TD: 'travaux dirigés', 'Méthode': 'fiche méthode', 'Texte officiel': 'Constitution', Code: 'Code civil' };
const libList = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : (l[0] || '');
function libLink(spId) {
  const nb = (window.LIVRES || []).filter(b => b.space === spId).length, D = (window.DOCS || []).filter(d => d.space === spId);
  if (!nb && !D.length) return '';
  const t = nb ? (nb > 1 ? 'Les livres de cet espace' : 'Le livre de cet espace') : 'Les documents de cet espace';
  let sub = nb ? 'Livre de l’élève et cahier d’exercices, à lire en ligne' : libList(D.map(d => DOC_KIND[d.kind] || String(d.kind || 'document').toLowerCase()).filter((k, i, a) => a.indexOf(k) === i)) + ', à lire ou à télécharger';
  sub = sub.charAt(0).toUpperCase() + sub.slice(1);
  return `<a class="lib-link" href="#bibliotheque-${spId}"><span aria-hidden="true">📚</span><span><b>${t}</b><small>${esc(sub)}</small></span></a>`;
}
// Compte d'administration (vérifié par la règle Firestore isAdmin, voir probeAdmin() dans admin.js) : tous les livres
// sont aussi téléchargeables, sans inscription aux espaces ; le livret du maître n'est jamais dans livres/ : voir maitreRow().
const libAdmin = () => { const A = AUTH(); return !!(A && A.user() && typeof isAdminCached === 'function' && isAdminCached()); };
function libAccess(spId) {
  const A = AUTH(); if (!A) return 'ok';
  if (libAdmin()) return 'ok';
  if (!A.user()) return 'signin';
  return A.enrolled(spId) ? 'ok' : 'enroll';
}
// Livret du maître, pour le compte d'administration seulement : déposé par l'administrateur depuis son appareil et rangé
// dans Firestore (règles v6, lecture et écriture par l'administrateur seul) ; il n'est jamais placé dans livres/ ni visible des élèves.
let MAITRE = { state: 'idle', info: {}, up: {} };            // state : idle | load | ok | rules
function maitreLoad() {
  const A = AUTH(); if (!A || !A.adminMaitreInfo || MAITRE.state === 'load') return;
  MAITRE.state = 'load';
  A.adminMaitreInfo().then(info => { MAITRE = Object.assign(MAITRE, { state: 'ok', info }); })
    .catch(e => { MAITRE.state = /permission/i.test((e && (e.code || e.message)) || '') ? 'rules' : 'idle'; })
    .then(() => { if (/^#bibliotheque/.test(location.hash)) route(); });
}
function maitreRow(d) {
  const lock = '<span class="lib-ic" aria-hidden="true">📘</span>', name = `<b>${esc(d.name)}</b>`;
  if (MAITRE.state === 'idle') setTimeout(maitreLoad, 0);
  if (MAITRE.state !== 'ok') return `<div class="lib-doc lib-res">${lock}<div class="lib-dt">${name}<small>${MAITRE.state === 'rules'
    ? 'Compte d’administration : pour déposer et lire les livrets du maître, publiez d’abord les nouvelles règles Firebase (page Administration, bandeau rouge).'
    : 'Compte d’administration : vérification du livret…'}</small></div></div>`;
  const m = MAITRE.info[d.book], up = MAITRE.up[d.book];
  const pick = label => `<label class="btn ghost small lib-up">${label}<input type="file" accept="application/pdf,.pdf" data-maitre-up="${esc(d.book)}" hidden></label>`;
  const info = up ? `Envoi en cours : ${up}` : m ? `Réservé au compte d’administration · ${(m.size / 1048576).toFixed(1).replace('.', ',')} Mo${m.at ? ' · déposé le ' + new Date(m.at).toLocaleDateString('fr-FR') : ''}`
    : `Réservé au compte d’administration : déposez le PDF ${d.book === 'perso-fiche' ? 'de la fiche' : /^perso-roman-/.test(d.book) ? 'du roman' : 'du livret'} depuis votre appareil ; il restera invisible pour les élèves.`;
  const act = up ? '' : m ? `<a class="btn small" href="#lire-${esc(d.book)}~maitre">Lire en ligne</a><button type="button" class="btn ghost small" data-maitre-dl="${esc(d.book)}">Télécharger</button>${pick('Remplacer')}` : pick('Déposer le PDF');
  return `<div class="lib-doc">${lock}<div class="lib-dt"><span class="tag">Administration</span>${name}<small>${esc(info)}</small></div><div class="lib-act">${act}</div></div>`;
}
function maitreDownload(id, btn) {
  const A = AUTH(); if (!A || !A.adminMaitreGet) return;
  if (btn) { btn.disabled = true; btn.textContent = 'Préparation…'; }
  A.adminMaitreGet(id).then(buf => {
    if (!buf) throw new Error('absent');
    const url = URL.createObjectURL(new Blob([buf], { type: 'application/pdf' })), a = document.createElement('a');
    a.href = url; a.download = id === 'perso-fiche' ? 'Fiche_de_revision_L1_Droit_illustree.pdf' : /^perso-roman-/.test(id) ? `Mizan_Abidjan_tome_${id.slice(12)}.pdf` : `Lisan_${id}_maitre.pdf`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }).catch(() => { if (typeof adminToast === 'function') adminToast('Le livret n’a pas pu être téléchargé. Réessayez.'); })
    .then(() => { if (btn) { btn.disabled = false; btn.textContent = 'Télécharger'; } });
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-maitre-dl]'); if (b) maitreDownload(b.dataset.maitreDl, b); });
document.addEventListener('change', e => {
  const inp = e.target; if (!inp || !inp.dataset || !inp.dataset.maitreUp) return;
  const id = inp.dataset.maitreUp, f = inp.files && inp.files[0], A = AUTH(); if (!f || !A || !A.adminMaitrePut) return;
  if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') { if (typeof adminToast === 'function') adminToast('Choisissez un fichier PDF.'); return; }
  if (f.size > 40 * 1048576) { if (typeof adminToast === 'function') adminToast('Fichier trop lourd (40 Mo au plus).'); return; }
  MAITRE.up[id] = 'lecture du fichier…'; route();
  f.arrayBuffer().then(ab => A.adminMaitrePut(id, new Uint8Array(ab), f.name, (i, n) => { MAITRE.up[id] = `${i} / ${n}`; if (/^#bibliotheque/.test(location.hash)) route(); }))
    .then(() => { delete MAITRE.up[id]; MAITRE.state = 'idle'; if (typeof adminToast === 'function') adminToast(id === 'perso-fiche' ? 'Fiche de révision déposée.' : /^perso-roman-/.test(id) ? 'Roman déposé.' : 'Livret du maître déposé.'); })
    .catch(() => { delete MAITRE.up[id]; if (typeof adminToast === 'function') adminToast('L’envoi a échoué. Vérifiez la connexion, puis réessayez.'); })
    .then(() => { if (/^#bibliotheque/.test(location.hash)) route(); else maitreLoad(); });
});
function libDocRow(file, d, spId) {
  if (d.k === 'maitre' && d.book && libAdmin()) return maitreRow(d);
  if (d.k === 'maitre') return `<div class="lib-doc lib-res"><span class="lib-ic" aria-hidden="true">🔒</span><div class="lib-dt"><b>${esc(d.name)}</b><small>Réservé aux enseignants et aux animateurs : il n’est pas proposé en ligne.</small></div><div class="lib-act"><a class="btn ghost small" href="#contact">Le demander</a></div></div>`;
  const acc = libAccess(spId), meta = [d.pages ? d.pages + ' pages' : '', d.mb ? String(d.mb).replace('.', ',') + ' Mo' : ''].filter(Boolean).join(' · ');
  // livres des Éditions Lisân : lecture en ligne seulement (lecteur du site) ; documents de cours : lecture et téléchargement
  const dlName = d.book ? file.split('/').pop() : '';
  const act = acc === 'ok' ? (d.book ? `<a class="btn small" href="#lire-${d.book}~${d.k}">Lire en ligne</a>${libAdmin() ? `<a class="btn ghost small" href="${file}" download="${dlName}">Télécharger</a>` : ''}` : `<a class="btn small" href="${file}" target="_blank" rel="noopener">Lire</a><a class="btn ghost small" href="${file}" download>Télécharger</a>`)
    : acc === 'signin' ? `<button type="button" class="btn ghost small" data-auth="signin">Se connecter pour lire</button>`
    : `<a class="btn ghost small" href="#inscription-${spId}">S’inscrire pour lire</a>`;
  return `<div class="lib-doc"><span class="lib-ic" aria-hidden="true">${DOC_ICON[d.k] || '📄'}</span><div class="lib-dt">${d.kind ? `<span class="tag">${esc(d.kind)}</span>` : ''}<b>${esc(d.name)}</b><small>${esc([d.desc, meta].filter(Boolean).join(' · '))}</small></div><div class="lib-act">${act}</div></div>`;
}
// Bibliothèque en rubriques : « Tout » (vue par espace, adresse #bibliotheque et #bibliotheque-<espace>), « Éditions Lisân »
// (livres de la collection et documents de cours rédigés par les Éditions Lisân), « Textes officiels » (Constitution, codes…)
// et « Livres conseillés » (window.CONSEILS : ouvrages protégés, présentés sans téléchargement) : #bibliotheque~<rubrique>.
const LIB_OFFICIEL = ['Code', 'Texte officiel'];
const LIB_TABS = [['tout', '📚', 'Tout'], ['bd', '🎨', 'Bandes dessinées'], ['lisan', '📗', 'Éditions Lisân'], ['textes', '⚖️', 'Textes officiels'], ['conseils', '🎓', 'Livres conseillés']];
const libDocLine = d => libDocRow('livres/' + d.file + (d.v ? '?v=' + d.v : ''), { k: d.kind || 'cours', kind: d.kind, name: d.title, desc: d.desc, pages: d.pages, mb: d.mb }, d.space);
function libConseil(c) {
  const tags = [c.niveau, ...(c.matieres || [])].filter(Boolean).map(t => `<span class="tag">${esc(t)}</span>`).join('');
  return `<article class="lib-cons"><div class="lib-cons-h"><span class="lib-ic" aria-hidden="true">📕</span><div><h3>${esc(c.titre)}</h3>
      <p class="meta">${esc(c.auteurs)} · ${esc(c.editeur)}${c.edition ? ' · ' + esc(c.edition) : ''}</p></div></div>
    <p>${esc(c.resume)}</p><p><b>Pour l’étudiant :</b> ${esc(c.interet)}</p>
    ${c.droit === 'fr' ? '<p class="lib-cons-fr">Ouvrage écrit pour le droit français : vérifiez toujours la règle applicable en Côte d’Ivoire dans les textes ivoiriens et dans les leçons du Campus.</p>' : ''}
    <div class="lib-cons-f"><div class="lib-cons-t">${tags}</div>${c.lien ? `<a class="btn ghost small" href="${esc(c.lien.url)}" target="_blank" rel="noopener noreferrer">${esc(c.lien.label)} ↗</a>` : ''}</div></article>`;
}
function viewLibrary(tab = 'tout') {
  if (!LIB_TABS.some(t => t[0] === tab)) tab = 'tout';
  const L = window.LIVRES || [], D = window.DOCS || [], C = window.CONSEILS || [];
  const docsOf = d => tab === 'textes' ? LIB_OFFICIEL.includes(d.kind) : tab === 'lisan' ? !LIB_OFFICIEL.includes(d.kind) : true;
  const groups = SPACES.map(sp => ({ sp, books: tab === 'textes' ? [] : L.filter(b => b.space === sp.id), docs: D.filter(d => d.space === sp.id && docsOf(d)) })).filter(g => g.books.length || g.docs.length);
  const A = AUTH(), u = A && A.user();
  if (u && !libAdmin() && typeof probeAdmin === 'function') setTimeout(() => probeAdmin(() => { if (/^#bibliotheque/.test(location.hash)) route(); }), 0);
  const LEAD = {
    tout: 'Les livres de la collection, avec le livre de l’élève et le cahier d’exercices, à lire en ligne sur le site, les documents des cours de droit, les livres « Parler anglais » et les textes officiels, à lire ou à télécharger en PDF. Le livret du maître est réservé aux enseignants et aux animateurs.',
    bd: 'Des histoires en images pour apprendre une langue avec plaisir : touchez une bulle pour l’entendre, affichez la traduction quand vous en avez besoin. Chaque épisode se télécharge aussi en PDF. Le premier épisode est ouvert à tous, sans compte.',
    lisan: 'Les ressources conçues par les Éditions Lisân : les livres de la collection, à lire en ligne, et les documents des cours, rédigés à partir des leçons du Campus, à lire ou à télécharger.',
    textes: 'Les textes officiels en vigueur, à lire ou à télécharger : chaque document indique sa date de mise à jour et, quand un texte a changé, ce qui est encore applicable.',
    conseils: 'Des ouvrages de référence recommandés aux étudiants. Ils sont protégés par le droit d’auteur et ne se téléchargent pas ici : empruntez-les à la bibliothèque de votre université ou procurez-les auprès de l’éditeur ou d’une librairie.' };
  const tabs = `<nav class="lib-tabs" aria-label="Rubriques de la bibliothèque">${LIB_TABS.map(([id, ic, t]) => `<a class="chip${id === tab ? ' on' : ''}" href="#bibliotheque${id === 'tout' ? '' : '~' + id}"${id === tab ? ' aria-current="page"' : ''}>${ic} ${t}</a>`).join('')}</nav>`;
  const bds = (tab === 'tout' || tab === 'bd') && window.lcBD ? lcBD.shelf() : '';
  const body = tab === 'bd' ? bds : tab === 'conseils' ? `<section class="lib-sec" id="lib-conseils"><h2>🎓 Livres conseillés</h2>${C.map(libConseil).join('')}</section>` : `
    ${groups.length > 1 ? `<nav class="lib-nav" aria-label="Rayons">${bds ? '<button type="button" class="chip" data-scrollto="lib-bd">🎨 Bandes dessinées</button>' : ''}${groups.map(g => `<button type="button" class="chip" data-scrollto="lib-${g.sp.id}">${g.sp.icon} ${esc(g.sp.title)}</button>`).join('')}</nav>` : ''}${bds}
    ${groups.map(g => `<section class="lib-sec" id="lib-${g.sp.id}"><h2>${g.sp.icon} ${esc(g.sp.title)}</h2>
      ${g.books.map(b => `<article class="lib-book"><img class="lib-cover" src="livres/couv/Lisan_${b.id}_eleve.webp" alt="Couverture : ${esc(b.title)}" loading="lazy" width="160" height="226">
        <div class="lib-info"><h3>${esc(b.title)}</h3><p class="meta">${esc(b.sub)} · Éditions Lisân</p>
        ${b.docs.map(d => libDocRow(`livres/Lisan_${b.id}_${d.k}.pdf`, Object.assign({ book: b.id }, d), b.space)).join('')}</div></article>`).join('')}
      ${g.docs.length ? `<article class="lib-book lib-docs"><div class="lib-info"><h3>${tab === 'textes' ? 'Textes officiels' : 'Documents de cours'}</h3>${g.docs.map(libDocLine).join('')}</div></article>` : ''}
    </section>`).join('')}`;
  return `${crumbs(['Bibliothèque'])}
      ${libAdmin() && tab !== 'conseils' && tab !== 'bd' ? '<p class="meta">Compte d’administration : tous les livres de la collection sont aussi téléchargeables.</p>' : ''}
    <div class="subject-head c-a"><span class="eyebrow">Éditions Lisân</span><h1>📚 Bibliothèque</h1>
      <p class="lead">${LEAD[tab]}</p>
      ${A && !u && tab !== 'conseils' && tab !== 'bd' ? `<p class="meta">La lecture demande la connexion Google et l’inscription à l’espace concerné. <button type="button" class="linkbtn" data-auth="signin">Se connecter</button></p>` : ''}</div>
    ${tabs}${tab !== 'conseils' && tab !== 'bd' && window.lcPerso ? lcPerso.libRow() : ''}${body}`;
}
function findLesson(key) {
  const [sid, lid] = key.split('.');
  const s = subj(sid); if (!s) return null;
  const i = s.lessons.findIndex(l => l.id === lid); if (i < 0) return null;
  return { s, l: s.lessons[i], i };
}
function viewSubject(s) {
  const p = subjectProgress(s), sp = space(spaceOf(s));
  return `${crumbs([sp.title, 'espace-' + sp.id], [s.title])}
    <div class="duo"><aside class="duo-side"><div class="subject-head c-${s.color}"><span class="eyebrow">${(() => { const ss = SUBJECTS.filter(x => spaceOf(x) === sp.id); return `Parcours ${ss.indexOf(s) + 1} sur ${ss.length} · `; })()}${p.d} / ${p.n} leçons terminées</span><h1>${esc(s.title)}</h1><p class="lead">${esc(s.subtitle)}</p>
      <div class="bar"><i style="width:${p.pct}%"></i></div>
      <div class="actions"><a class="btn${inOrder(s, 'quiz') && subjectOpen(s) ? '' : ' is-locked'}" href="#q-${s.id}">${inOrder(s, 'quiz') && subjectOpen(s) ? '' : '🔒 '}Évaluation du certificat</a><a class="btn ghost${subjectOpen(s) ? '' : ' is-locked'}" href="#f-${s.id}">${subjectOpen(s) ? '' : '🔒 '}Cartes de révision (${s.cards.length})</a></div></div>
    ${subjectOpen(s) ? '' : `<div class="notice">🔒 Ce parcours s’ouvre après « ${esc(blockingSubject(s).title)} » : terminez-en toutes les leçons et réussissez son évaluation (au moins ${PASS()} %). <a href="#m-${blockingSubject(s).id}">Y aller</a></div>`}
    ${certPanelSubject(s)}</aside>
    <div class="duo-main"><div class="lessons c-${s.color}">${s.lessons.map((l, i) => { const d = state.done[s.id + '/' + l.id]; const lock = access(s, i) !== 'ok' || !inOrder(s, i) || !subjectOpen(s);
      const cur = !d && state.last && state.last.route === 'l-' + s.id + '.' + l.id;
      return `<a class="lesson-link${d ? ' done' : ''}${cur ? ' cur' : ''}" href="#l-${s.id}.${l.id}"><span class="num">${d ? '✓' : lessonNum(s, i)}</span><span class="t">${esc(l.title)}${l.ar ? ` <span class="ara" lang="ar">${esc(l.ar)}</span>` : ''}</span>${d ? `<small>Terminée${state.minis[s.id + '/' + l.id] ? ' · exercice réussi' : ''}</small>` : cur ? '<small class="now">En cours</small>' : (lock ? '<small class="lock">🔒</small>' : (i === 0 && AUTH() ? '<small>Aperçu libre</small>' : ''))}</a>`; }).join('')}</div></div></div>`;
}
function viewGate(s, why, i) {
  const sp = space(spaceOf(s)), A = AUTH();
  const u = A && A.user();
  return `${crumbs([sp.title, 'espace-' + sp.id], [s.title, 'm-' + s.id], [i === undefined ? 'Accès' : i === 'quiz' ? 'Évaluation' : lessonPos(s, i)])}
    <div class="gate c-${sp.color}"><span class="sp-icon" aria-hidden="true">🔒</span>
    ${why === 'prev' ? (() => { const x = blockingSubject(s), f = firstUndone(x), xp = subjectProgress(x), best = quizBest(x);
      const go = f === -1 ? `#q-${x.id}` : `#l-${x.id}.${x.lessons[f].id}`;
      return `<h1>Ce parcours s’ouvre après « ${esc(x.title)} »</h1>
      <p class="lead">Dans l’espace « ${esc(sp.title)} », les parcours se suivent dans l’ordre. Pour ouvrir « ${esc(s.title)} », terminez d’abord toutes les leçons de « ${esc(x.title)} » et réussissez son évaluation (au moins ${PASS()} %).</p>
      <p>Où vous en êtes : <b>${xp.d} / ${xp.n} leçons</b>${best !== undefined ? ` · évaluation <b>${best} %</b>` : ' · évaluation pas encore faite'}.</p>
      <div class="actions"><a class="btn" href="${go}">${f === -1 ? 'Passer l’évaluation' : `Reprendre à la leçon ${f + 1}`}</a><a class="btn ghost" href="#espace-${sp.id}">Voir l’espace</a></div>`; })()
    : why === 'order' ? (() => { const f = firstUndone(s), fl = s.lessons[f];
      return `<h1>${i === 'quiz' ? 'L’évaluation s’ouvre à la fin du parcours' : 'Une étape à la fois'}</h1>
      <p class="lead">Les leçons de « ${esc(s.title)} » se suivent dans l’ordre : chacune s’appuie sur la précédente. ${i === 'quiz' ? 'Terminez toutes les leçons pour ouvrir l’évaluation du certificat.' : 'Cette leçon s’ouvrira quand les précédentes seront terminées.'}</p>
      <p>Prochaine étape : <b>leçon ${f + 1} · ${esc(fl.title)}</b></p>
      <div class="actions"><a class="btn" href="#l-${s.id}.${fl.id}">Reprendre à la leçon ${f + 1}</a><a class="btn ghost" href="#m-${s.id}">Voir le parcours</a></div>`; })()
    : why === 'login' ? `<h1>Connectez-vous pour continuer</h1>
      <p class="lead">Ici, apprendre est gratuit. La première leçon s’ouvre sans compte ; pour la suite, connectez-vous avec votre compte Google, puis inscrivez-vous à l’espace « ${esc(sp.title)} ».</p>
      <div class="actions"><button type="button" class="btn" data-auth="signin">Se connecter avec Google</button></div>
      <p class="meta">En vous connectant, vous acceptez les <a href="#conditions">conditions d’utilisation</a> et la <a href="#confidentialite">politique de confidentialité</a>.</p>`
    : `<h1>Inscription à l’espace « ${esc(sp.title)} »</h1>
      <p class="lead">Bonjour ${esc(u ? (u.displayName || '').split(' ')[0] : '')} ! Pour ouvrir toutes les leçons de cet espace, remplissez votre fiche d’inscription. Chaque espace demande une inscription séparée ; vos autres inscriptions ne changent pas.</p>
      <div class="actions"><a class="btn" href="#inscription-${sp.id}">Remplir ma fiche d’inscription</a><a class="btn ghost" href="#espace-${sp.id}">Voir l’espace</a></div>`}
    </div>`;
}
function viewLesson(found) {
  const { s, l, i } = found;
  const prev = s.lessons[i - 1], next = s.lessons[i + 1], sp = space(spaceOf(s));
  const key = s.id + '/' + l.id, d = !!state.done[key];
  const text = lessonSpeech(l), mins = Math.max(1, Math.round(audioSeconds(text) / 60));
  const P = subjectProgress(s);
  const side = `<aside class="lside c-${s.color}" aria-label="Le parcours"><div class="ls-head"><span class="eyebrow">Le parcours</span><a href="#m-${s.id}"><b>${esc(s.title)}</b></a>
      <div class="bar"><i style="width:${P.pct}%"></i></div><span class="meta">${P.d} / ${P.n} leçons terminées</span></div>
    <nav class="ls-list">${s.lessons.map((x, j) => { const dn = !!state.done[s.id + '/' + x.id], lk = !dn && !inOrder(s, j);
      return `<a href="#l-${s.id}.${x.id}" class="${j === i ? 'on' : ''}${dn ? ' done' : ''}${lk ? ' locked' : ''}"${j === i ? ' aria-current="page"' : ''}><span>${dn ? '✓' : lk ? '🔒' : j + 1}</span>${esc(x.title)}</a>`; }).join('')}</nav>
    <div class="ls-act"><a class="btn small" href="#q-${s.id}">${inOrder(s, 'quiz') ? '' : '🔒 '}Évaluation</a><a class="btn ghost small" href="#f-${s.id}">Cartes</a></div></aside>`;
  return `${crumbs([sp.title, 'espace-' + sp.id], [s.title, 'm-' + s.id], [lessonPos(s, i)])}
    <div class="duo duo-r"><article class="lesson read c-${s.color} s-${s.id}">
      <span class="eyebrow">${esc(s.title)} · ${lessonPos(s, i)}</span>
      <h1>${esc(l.title)}</h1>${l.ar ? `<p class="ara title-ar" lang="ar" dir="rtl">${esc(l.ar)}</p>` : ''}
      ${noVoice}${(s.lang === 'ar' && !s.noVoice) || (!s.noLessonVoice && /\[\[/.test(text)) ? noAr : ''}${s.noVoice ? noAudio : ''}
      ${!s.noLessonVoice && s.id !== 'en' ? `<div class="actions"><button type="button" class="btn ghost small" data-say="${esc(text)}" data-lang="fr">${ICON}Écouter la leçon <small>· ${mins} min</small></button></div><p class="meta listen-tip">▶ à côté d’un titre : écouter à partir de là. Pendant l’écoute, touchez un paragraphe pour y aller ; l’écoute continue si vous changez de page.</p>` : ''}
      ${l.body.map((b, bi) => renderBlock(b, s).replace(/^(\s*<[a-zA-Z][\w-]*)/, `$1 data-bi="${bi}"`)).join('')}
      ${typeof mushafLessonLinks === 'function' ? mushafLessonLinks(s, l) : ''}
      ${window.lcShadow ? `<div class="actions sh-link">${lcShadow.lessonLink(s, l)}</div>`.replace('<div class="actions sh-link"></div>', '') : ''}
      ${viewMini(key)}
      <div class="lesson-foot">
        <button type="button" class="btn done-toggle" data-done="${key}" data-need="${needFor(l)}" aria-pressed="${d}">${d ? '✓ Leçon terminée' : 'Marquer comme terminée'}</button>
        <p class="meta done-msg" id="done-msg" aria-live="polite"></p>
        <button type="button" class="linkbtn sugg-link" data-suggest="${esc(s.title + ' · ' + l.title)}">💡 Suggérer une amélioration</button>
        ${window.lcPron ? lcPron.voice(s.title + ' · ' + l.title, '', 'pron') : ''}
        <div class="actions">${prev ? `<a class="btn ghost small" href="#l-${s.id}.${prev.id}">← Précédente</a>` : ''}<a class="btn small${d ? '' : ' is-locked'}" data-next="1" href="${next ? `#l-${s.id}.${next.id}` : `#q-${s.id}`}">${next ? 'Suivante →' : 'Passer l’évaluation →'}</a></div>
      </div>
    </article>${side}</div>`;
}
// mini-exercice de fin de leçon (data/mini.js) : quelques questions corrigées aussitôt, que l'on peut refaire
// pour les leçons de vocabulaire (espace arabe), le mini-exercice est composé à partir des mots de la leçon
const miniGen = {};
function autoMini(key) {
  const f = findLesson(key.replace('/', '.')); if (!f) return null;
  const items = (l, all) => { const out = [];
    l.body.forEach(b => {
      if (b.letters) b.letters.forEach(x => { out.push({ ar: x.c, fr: x.name, k: 'name' }); if (x.word && x.word.ar) out.push({ ar: x.word.ar, fr: x.word.fr, k: 'w' }); });
      if (b.vocab) b.vocab.forEach(x => out.push({ ar: x[1], fr: x[2], k: 'w' }));
      if (b.syl) b.syl.forEach(x => { if (x[1]) out.push({ ar: x[0], fr: x[1], k: 'w' }); });
      if (!all && b.dialog) b.dialog.lines.forEach(x => { if (x[2] && x[2].split(/\s+/).length <= 6) out.push({ ar: x[2], fr: x[3], k: 'p' }); });
    });
    return out; };
  const own = items(f.l), pool = own.concat(...f.s.lessons.filter(x => x !== f.l).map(x => items(x, true)));
  const uniq = (a, key) => a.filter((x, i) => a.findIndex(y => y[key] === x[key]) === i);
  const pick = (a, n) => shuffle(a).slice(0, n);
  const q = (it, dir, kind) => { const same = uniq(pool.filter(x => x.k === it.k && x.fr !== it.fr && x.ar !== it.ar), dir === 'fr' ? 'fr' : 'ar');
    if (same.length < 2) return null; const wrong = pick(same, 2);
    return dir === 'fr' ? { q: kind === 'name' ? `Comment s'appelle la lettre [[${it.ar}]] ?` : kind === 'p' ? `Que veut dire : [[${it.ar}]] ?` : `Que signifie [[${it.ar}]] ?`, a: [it.fr, ...wrong.map(x => x.fr)], c: 0, e: `[[${it.ar}]] : ${it.fr}.` }
      : { q: `Comment dit-on « ${it.fr} » en arabe ?`, a: [`[[${it.ar}]]`, ...wrong.map(x => `[[${x.ar}]]`)], c: 0, e: `« ${it.fr} » : [[${it.ar}]].` }; };
  const words = shuffle(uniq(own.filter(x => x.k === 'w'), 'ar')), names = shuffle(own.filter(x => x.k === 'name')), phr = shuffle(own.filter(x => x.k === 'p'));
  const out = [];
  if (words[0]) out.push(q(words[0], 'fr', 'w'));
  if (words[1]) out.push(q(words[1], /[«:]/.test(words[1].fr) ? 'fr' : 'ar', 'w'));
  if (names[0]) out.push(q(names[0], 'fr', 'name')); else if (phr[0]) out.push(q(phr[0], 'fr', 'p')); else if (words[2]) out.push(q(words[2], 'fr', 'w'));
  const r = out.filter(Boolean); return r.length ? r : null;
}
// Chaque tentative propose des questions différentes : chaque notion de la leçon peut revenir en QCM ou en
// « vrai ou faux » (avec une autre proposition fausse), et l'on évite ce qui vient d'être posé.
const miniLast = {};
const miniDur = {};
// Questions difficiles (2 janvier 2027, demande répétée des élèves). 1. « Affirmations à comparer » : quatre notions du cours réunies, une seule
// est fausse (ou exacte) ; tout vient des questions déjà vérifiées, avec la proposition fausse la plus proche en longueur de la bonne, pour que
// la longueur ne trahisse rien. 2. Cas pratiques écrits : data/defis.js. Espaces de langue (sens et lecture des mots) : formes habituelles.
const DUR_SPACES = ['droit', 'ia', 'islam', 'coran'], DUR_NON = ['en', 'tee'];
const durOn = s => s && DUR_SPACES.includes(spaceOf(s)) && !DUR_NON.includes(s.id);
const DUR_SKIP = /^(corrigez|laquelle|lequel|lesquel|parmi|quelle (phrase|affirmation|proposition)|combien|complétez|exemple)|n['’]est pas|n['’]est PAS|\bpas\b.*…$|sauf|fausse?\b|incorrect|intrus|ces (phrases|actes|affirmations|propositions)|suivante?s?\b/i;
const durOk = q => q && q.a && q.a.length >= 3 && !DUR_SKIP.test(String(q.q).trim()) && !q.a.some(x => /^(vrai|faux|oui|non|aucun|toutes?|les deux|tous)\b/i.test(String(x))) && String(q.q).length <= 130 && q.a.every(x => String(x).length <= 110);
const durCite = t => '« ' + String(t).replace(/«\s*/g, '“').replace(/\s*»/g, '”') + ' »';   // guillemets intérieurs : “ ”
const durSay = (q, k) => miniStatement(q.q, q.a[k]).replace(' — réponse proposée : ', ' → ');
const durProche = q => q.a.map((x, k) => k).filter(k => k !== q.c).sort((x, y) => Math.abs(String(q.a[x]).length - String(q.a[q.c]).length) - Math.abs(String(q.a[y]).length - String(q.a[q.c]).length))[0];
function durCombo(pool, one) {                           // one = true : une seule exacte ; sinon une seule fausse
  const seen = new Set(), four = [];
  for (const q of shuffle(pool.filter(durOk))) { const k = String(q.q).replace(/[*\s]/g, '').slice(0, 20).toLowerCase(), r = String(q.a[q.c]).toLowerCase(); if (seen.has(k) || seen.has(r)) continue; seen.add(k); seen.add(r); four.push(q); if (four.length === 4) break; }
  if (four.length < 4) return null;
  const [x, ...o] = four, juste = q => durSay(q, q.c);
  return one
    ? { q: 'Une seule de ces affirmations est **exacte**. Laquelle ?', a: [juste(x), ...o.map(q => durSay(q, durProche(q)))], c: 0, e: 'Il fallait dire : ' + o.map(q => durCite(juste(q))).join(' ; ') + '.', dur: 1 }
    : { q: 'Une seule de ces affirmations est **fausse**. Laquelle ?', a: [durSay(x, durProche(x)), ...o.map(juste)], c: 0, e: `Il fallait dire : ${durCite(juste(x))}. ${x.e || ''}`, dur: 1 };
}
const defisOf = (id, lid) => ((window.DEFIS || {})[id] || []).filter(d => !lid || d[0] === lid).map(d => ({ q: '**Cas pratique.** ' + d[1], a: d[2], c: 0, e: d[3], dur: 2 }));
// une question dont la bonne réponse est nettement plus longue que les autres se devine : elle passe après les autres
const trahit = q => { const g = String(q.a[q.c]).length, m = Math.max(...q.a.filter((_, k) => k !== q.c).map(x => String(x).length)); return g > 1.3 * m && g - m > 8 ? 1 : 0; };
function miniStatement(stem, ans) {
  const t = String(ans), st = String(stem).trim(), blanks = (st.match(/…/g) || []).length;
  if (/^corrigez/i.test(st)) return `${st} → correction proposée : ${t}`;
  if (blanks && !/…$/.test(st)) { const parts = blanks > 1 ? t.split(/\s*\/\s*/) : [t];
    if (parts.length === blanks) { let k = 0; return 'Cette phrase est correcte : ' + st.replace(/…/g, () => parts[k++]).replace(/\s*:$/, '').replace(/\s{2,}/g, ' '); } }
  if (/…$/.test(st)) return `${st.slice(0, -1).trim()} ${t}`;
  if (/:$/.test(st)) return `${st} ${t}`;
  return `${st} — réponse proposée : ${t}`;
}
function miniVariants(q, i) {
  const out = [{ id: i + 'm', q: q.q, a: q.a, c: q.c, e: q.e }];
  out.push({ id: i + 't', q: 'Vrai ou faux ? ' + miniStatement(q.q, q.a[q.c]), a: ['Vrai', 'Faux'], c: 0, e: q.e, vf: 1 });
  q.a.forEach((w, k) => { if (k !== q.c) out.push({ id: i + 'f' + k, q: 'Vrai ou faux ? ' + miniStatement(q.q, w), a: ['Vrai', 'Faux'], c: 1, e: `La bonne réponse : ${q.a[q.c]}. ${q.e || ''}`, vf: 1 }); });
  return out;
}
function miniDraw(key) {
  const base = (window.MINI || {})[key];
  if (!base) { // leçons de vocabulaire : nouvelles questions à chaque tentative, différentes de la précédente
    let qs = null, tries = 0; const prev = (miniLast[key] || []).join('|');
    do { qs = autoMini(key); tries++; } while (qs && tries < 6 && qs.map(q => q.q).join('|') === prev);
    if (qs) miniLast[key] = qs.map(q => q.q); return qs; }
  const last = new Set(miniLast[key] || []);
  const lastIdx = new Set([...last].map(x => parseInt(x, 10)));
  const order = shuffle(base.map((_, i) => i)).sort((a, b) => lastIdx.has(a) - lastIdx.has(b));
  const sub = SUBJECTS.find(x => x.id === key.split('/')[0]), nq = (sub && sub.miniN) || 3;   // l'espace N’ko pose plus de questions (miniN)
  const picked = order.slice(0, nq).map(i => { const v = miniVariants(base[i], i), fresh = v.filter(x => !last.has(x.id)); return shuffle(fresh.length ? fresh : v)[0]; });
  miniLast[key] = picked.map(x => x.id);
  if (durOn(sub) && picked.length >= 3) {                // la dernière question demande de réfléchir : cas pratique de la leçon, ou affirmations à comparer
    const lid = key.split('/')[1], n = sub.lessons.findIndex(l => l.id === lid), cas = defisOf(sub.id, lid), prev = miniDur[key];
    const pool = [0, 1, 2].flatMap(d => (n - d >= 0 && (window.MINI || {})[sub.id + '/' + sub.lessons[n - d].id]) || []);
    const fresh = cas.filter(q => q.q !== prev), d = fresh.length && Math.random() < 0.7 ? shuffle(fresh)[0] : durCombo(pool, Math.random() < 0.4);
    if (d) { picked[picked.length - 1] = d; miniDur[key] = d.q; }
  }
  return picked;
}
function viewMini(key) {
  const qs = miniDraw(key); if (qs) miniGen[key] = qs;
  if (!qs || !qs.length) return '';
  return `<section class="mini" data-mini="${esc(key)}" aria-labelledby="mini-h"><h2 id="mini-h">Mini-exercice</h2>
    <p class="meta">Vérifiez ce que vous avez retenu : touchez une réponse, la correction s'affiche aussitôt. Toutes les réponses justes valident le mini-exercice et ouvrent la leçon suivante.</p>
    ${qs.map((q, n) => { const order = q.vf ? [0, 1] : shuffle(q.a.map((_, k) => k));
      return `<div class="q" data-mq="${n}"><b>${n + 1}. ${md(q.q)}</b><div class="opts">${order.map((k, j) => `<button type="button" class="opt" data-k="${k}"><span class="ol" aria-hidden="true">${'ABCDEF'[j]}</span><span class="ot${/^[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\s]+$/.test(q.a[k]) ? ' ara" lang="ar" dir="rtl' : ''}">${md(q.a[k])}</span></button>`).join('')}</div>
      <p class="expl" hidden>${md(q.e || '')}</p></div>`; }).join('')}
    <div class="mini-end" hidden aria-live="polite"></div></section>`;
}
function shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
// ---------- évaluation du certificat : 20 questions tirées au sort parmi celles du parcours (quiz et notions de
// chaque leçon, en QCM ou en « vrai ou faux »), temps limité, aucune correction avant la fin, 80 % requis ; après
// un échec, nouvelle tentative au bout de 10 minutes, avec d'autres questions.
const EVAL_N = 20, EVAL_SEC = 40, EVAL_DUR = 70, EVAL_WAIT = 10 * 60 * 1000;
let quizRun = null, evalTimer = null;
const evalWait = () => store.get('evalwait', {});
function evalBank(s) {
  const fromQuiz = s.quiz.map(q => ({ q: q.q, a: q.a, c: q.c, e: q.e }));
  const fromLessons = s.lessons.flatMap(l => { const key = s.id + '/' + l.id, base = (window.MINI || {})[key];
    if (base) return base.map((q, i) => { const v = miniVariants(q, i); return Math.random() < 0.65 ? v[0] : shuffle(v.slice(1))[0]; });   // surtout en QCM
    return autoMini(key) || []; });
  const tri = l => shuffle(l).sort((x, y) => trahit(x) - trahit(y)), dur = [];
  if (durOn(s)) {                                          // 5 cas pratiques (quand il y en a) et des affirmations à comparer : environ 12 questions sur 20
    dur.push(...shuffle(defisOf(s.id)).slice(0, 5));
    const notions = fromQuiz.concat(s.lessons.flatMap(l => (window.MINI || {})[s.id + '/' + l.id] || [])), max = Math.min(12 - dur.length, 9, Math.floor(notions.filter(durOk).length / 4));
    for (let t = 0; t < max; t++) { const c = durCombo(notions, t % 3 === 2); if (c) dur.push(c); }
  }
  const reste = EVAL_N - dur.length, nq = Math.min(fromQuiz.length, Math.ceil(reste * 0.6));
  const pick = dur.concat(tri(fromQuiz).slice(0, nq), (dur.length ? tri(fromLessons.filter(q => !q.vf)) : shuffle(fromLessons)).slice(0, reste - nq));
  // doublons écartés ; s'il manque des questions (petit parcours), on complète avec le reste des deux réserves
  const seen = new Set(), keep = q => { const k = q.q + (q.dur === 1 ? q.a[q.c] : ''); if (seen.has(k)) return false; seen.add(k); return true; };
  const out = pick.filter(keep);
  for (const q of shuffle(fromQuiz.concat(fromLessons))) { if (out.length >= EVAL_N) break; if (keep(q)) out.push(q); }
  return shuffle(out).slice(0, EVAL_N);
}
function viewQuiz(s) {
  clearInterval(evalTimer);
  const best = quizBest(s), sp = space(spaceOf(s)), wait = (evalWait()[s.id] || 0) - Date.now();
  const head = `${crumbs([sp.title, 'espace-' + sp.id], [s.title, 'm-' + s.id], ['Évaluation'])}
    <div class="subject-head c-${s.color}"><h1>Évaluation du certificat : ${esc(s.title)}</h1>`;
  if (wait > 0) { quizRun = null;
    return head + `<p class="lead">Prochaine tentative possible dans <b>${Math.ceil(wait / 60000)} minute${wait > 60000 ? 's' : ''}</b>. Profitez-en pour revoir les leçons et faire « Mes révisions » : la prochaine évaluation posera d’autres questions.</p></div>
      <div class="actions"><a class="btn" href="#revisions">Mes révisions</a><a class="btn ghost" href="#m-${s.id}">Retour au parcours</a></div>`; }
  const qs = evalBank(s).map(q => ({ ...q, order: q.vf ? [0, 1] : shuffle(q.a.map((_, k) => k)) })), N = qs.length, total = qs.reduce((t, q) => t + (q.dur ? EVAL_DUR : EVAL_SEC), 0), nd = qs.filter(q => q.dur).length;
  quizRun = { s, answered: 0, right: 0, qs, picks: [], end: 0, total, started: false, over: false };
  return head + `<p class="lead">${N} questions tirées au sort parmi toutes celles du parcours${nd ? ` (dont ${nd} de réflexion : cas pratiques, affirmations à comparer)` : ''} · ${Math.round(total / 60)} minutes en tout · une seule réponse par question, sans correction avant la fin · au moins ${PASS()} % pour réussir.${best !== undefined ? ` Votre meilleur score : ${best} %.` : ''}</p></div>
    <div class="duo duo-r"><div class="quiz read c-${s.color} s-${s.id}" id="evalq">
      <div class="notice" id="eval-start"><b>Prêt ?</b> Le temps démarre dès que vous commencez. En cas d’échec, une nouvelle tentative, avec d’autres questions, sera possible au bout de 10 minutes.
        <div class="actions"><button type="button" class="btn" data-eval-start>Commencer l’évaluation</button></div></div>
      <div id="eval-qs" hidden><div class="etimer" id="etimer" role="timer">⏱ <b>${Math.round(total / 60)}:00</b> <span>0 / ${N} réponses</span></div><div class="qbar" aria-hidden="true"><i id="qbar"></i></div>${qs.map((q, n) => `<div class="q" data-q="${n}"><b>${n + 1}. ${md(q.q)}</b>
      <div class="opts">${q.order.map((k, j) => `<button type="button" class="opt" data-k="${k}"><span class="ol" aria-hidden="true">${'ABCDEF'[j]}</span><span class="ot${/^[؀-ۿݐ-ݿࢠ-ࣿ\s]+$/.test(q.a[k]) ? ' ara" lang="ar" dir="rtl' : ''}">${md(q.a[k])}</span></button>`).join('')}</div>
      <p class="expl" hidden>${md(q.e || '')}</p></div>`).join('')}
      <div class="actions"><button type="button" class="btn ghost" data-eval-finish>Terminer et voir mon résultat</button></div></div>
      <div class="qresult" id="qresult" hidden></div>
      <div class="actions" id="quiz-end" hidden><a class="btn ghost" href="#m-${s.id}">Retour au parcours</a></div>
      <div class="cert-panel ok" id="quiz-cert" hidden><span class="cp-ic" aria-hidden="true">🎓</span><div><b>Parcours réussi !</b><small>Toutes les leçons sont terminées et l’évaluation est réussie : votre certificat vous attend.</small><a class="avis-cta" href="${avisHash((singleSpace(space(spaceOf(s))) ? 'e:' + spaceOf(s) : 'p:' + s.id))}"><span aria-hidden="true">⭐</span> Donner mon avis sur ce parcours</a></div><a class="btn small" href="#m-${s.id}">Obtenir mon certificat</a></div>
    </div>
    <aside class="qside c-${s.color}" aria-label="Évaluation"><span class="eyebrow">Temps restant</span><span class="ring" id="qs-ring" style="--p:100">${Math.round(total / 60)}:00</span>
      <b id="qs-t">0 / ${N} réponses</b><span class="meta" id="qs-m">Les réponses ne sont corrigées qu’à la fin.</span>
      <div class="bar"><i id="qs-bar" style="width:0%"></i></div>${best !== undefined ? `<span class="meta">Meilleur score : ${best} %</span>` : ''}
      <span class="meta">Seuil du certificat : ${PASS()} %</span><a class="btn ghost small" href="#m-${s.id}">Retour au parcours</a></aside></div>`;
}
function evalTick() {
  if (!quizRun || quizRun.over) { clearInterval(evalTimer); return; }
  const left = Math.max(0, Math.round((quizRun.end - Date.now()) / 1000)), rg = document.getElementById('qs-ring');
  if (!rg) { clearInterval(evalTimer); return; }
  rg.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; rg.style.setProperty('--p', Math.round(left / quizRun.total * 100));
  rg.classList.toggle('late', left <= 60);
  const et = document.getElementById('etimer'); if (et) { et.querySelector('b').textContent = rg.textContent; et.classList.toggle('late', left <= 60); }
  if (left <= 0) evalFinish(true);
}
function evalFinish(timeout) {
  const R = quizRun; if (!R || R.over) return; R.over = true; clearInterval(evalTimer);
  const N = R.qs.length; R.right = 0;
  document.querySelectorAll('#eval-qs .q').forEach((box, n) => { const q = R.qs[n], pick = R.picks[n];
    box.querySelectorAll('.opt').forEach(b => { b.disabled = true; b.classList.remove('picked'); if (+b.dataset.k === q.c) b.classList.add('right'); });
    const ok = pick === q.c; if (ok) R.right++;
    if (pick !== undefined && !ok) box.querySelector(`.opt[data-k="${pick}"]`).classList.add('wrong');
    if (pick === undefined) box.insertAdjacentHTML('beforeend', '<p class="meta">Sans réponse.</p>');
    if (!ok) revAdd(q, R.s.title + ' · évaluation');
    const ex = box.querySelector('.expl'); if (ex.textContent.trim()) ex.hidden = false; });
  const et = document.getElementById('etimer'); if (et) et.hidden = true; const fin = document.querySelector('[data-eval-finish]'); if (fin) fin.closest('.actions').hidden = true;
  const pct = Math.round(R.right / N * 100), key = EVAL_KEY(R.s.id), pass = pct >= PASS();
  if (state.quiz[key] === undefined || pct > state.quiz[key]) { state.quiz[key] = pct; save('quiz'); }
  xpAdd(Math.round(pct / 5) + (pass ? 30 : 0));
  const w = evalWait(); if (pass) delete w[R.s.id]; else w[R.s.id] = Date.now() + EVAL_WAIT; store.set('evalwait', w);
  document.getElementById('qs-t').textContent = `${R.right} / ${N} bonnes réponses`; document.getElementById('qs-m').textContent = `Score : ${pct} %`;
  const qr = document.getElementById('qresult');
  qr.innerHTML = `<span class="ring" style="--p:${pct}">${pct} %</span><div><h2>${pass ? (pct === 100 ? 'Parfait, sans faute !' : 'Évaluation réussie, bravo !') : (pct >= 60 ? 'Pas encore : vous y êtes presque' : 'Évaluation non réussie, cette fois')}</h2><p>${timeout ? 'Le temps est écoulé. ' : ''}${R.right} bonne${R.right > 1 ? 's' : ''} réponse${R.right > 1 ? 's' : ''} sur ${N}. ${pass ? `Vous atteignez le seuil de ${PASS()} % du certificat.` : `Il faut ${PASS()} % pour réussir. Revoyez la correction ci-dessous : les questions manquées sont dans « Mes révisions ». Nouvelle tentative, avec d’autres questions, dans 10 minutes.`}</p>${(() => {
      const ss = spaceSubjects(R.s), nx = ss[ss.indexOf(R.s) + 1];
      return pass && nx && subjectOpen(nx) ? `<p class="unlock">🔓 Le parcours suivant est ouvert : <b>${esc(nx.title)}</b></p><a class="btn small" href="#l-${nx.id}.${nx.lessons[0].id}">Commencer « ${esc(nx.title)} » →</a>` : ''; })()}</div>`;
  qr.hidden = false; document.getElementById('quiz-end').hidden = false; qr.scrollIntoView({ behavior: smooth(), block: 'center' });
  if (pass) confetti();
  if (AUTH() && parcoursStatus(R.s).ok) document.getElementById('quiz-cert').hidden = false;
}
let flashRun = null;
function viewFlash(s) {
  const deck = shuffle(s.cards.map((c, i) => i)).sort((a, b) => (state.known[s.id + ':' + a] ? 1 : 0) - (state.known[s.id + ':' + b] ? 1 : 0));
  flashRun = { s, deck, pos: 0, flipped: false };
  const sp = space(spaceOf(s));
  return `${crumbs([sp.title, 'espace-' + sp.id], [s.title, 'm-' + s.id], ['Cartes'])}
    <div class="subject-head c-${s.color}"><h1>Cartes : ${esc(s.title)}</h1><p class="lead">Touchez la carte pour voir la réponse, puis dites si vous la saviez. Les cartes à revoir reviennent en premier.</p></div>
    ${s.lang === 'ar' && !s.noVoice ? noAr : ''}
    <div class="flash c-${s.color} s-${s.id}" id="flash"></div>`;
}
function drawFlash() {
  const el = document.getElementById('flash'); if (!el || !flashRun) return;
  const { s, deck, pos, flipped } = flashRun;
  const knownN = s.cards.filter((_, i) => state.known[s.id + ':' + i]).length;
  if (pos >= deck.length) {
    el.innerHTML = `<div class="cardface"><div class="term">Paquet terminé</div><div class="def">${knownN} carte${knownN > 1 ? 's' : ''} sue${knownN > 1 ? 's' : ''} sur ${s.cards.length}</div></div>
      <div class="controls"><a class="btn" href="#f-${s.id}" data-reload="1">Rejouer</a><a class="btn ghost" href="#m-${s.id}">Retour</a></div>`;
    return;
  }
  const [term, def] = s.cards[deck[pos]];
  const lang = cardLang(s);
  el.innerHTML = `<p class="meta">Carte ${pos + 1} sur ${deck.length} · ${knownN} sue${knownN > 1 ? 's' : ''}</p>
    <div class="cardface${flashRun.anim ? ' ' + flashRun.anim : ''}" id="cardface" role="button" tabindex="0" aria-label="Retourner la carte">
      <div class="term">${md(term)}</div>${flipped ? `<div class="def">${md(def)}</div>` : '<div class="hint">Touchez pour voir la réponse</div>'}</div>
    <div class="controls">${s.noVoice ? '' : `<button type="button" class="btn ghost small" data-say="${esc(lang === 'ar' ? arOnly(term) : plain(term))}" data-lang="${lang}">${ICON}Écouter</button>`}
      ${flipped ? `<button type="button" class="btn bad" data-flash="0">À revoir</button><button type="button" class="btn good" data-flash="1">Je savais</button>` : ''}</div>`;
  flashRun.anim = null;
}
let glossSpace = 'all';
// ---------- page « Mes révisions »
let revRun = null;
function viewRevisions() {
  const due = revDue(), all = revOpen().length, st = streak(), today = Math.min(DAY_GOAL, state.days[dayKey()] || 0);
  const head = `${crumbs(['Mes révisions'])}<div class="subject-head"><h1>Mes révisions</h1>
    <p class="lead">Chaque question manquée dans un mini-exercice ou un quiz revient ici, puis à intervalles croissants (1, 3, 7 et 21 jours). Réussie quatre fois de suite, elle est acquise.</p></div>
    <div class="revstats"><div><b>${due.length}</b><span>à revoir aujourd’hui</span></div><div><b>${all}</b><span>en cours de révision</span></div><div><b>${st}</b><span>jour${st > 1 ? 's' : ''} d’affilée</span></div>
    <div><b>${Math.round(today / 60)} / ${DAY_GOAL / 60}</b><span>minutes aujourd’hui</span></div></div>`;
  if (!due.length) { revRun = null;
    const next = revOpen().map(r => r.due).sort()[0];
    return head + `<div class="notice ok-n">${all ? `🔁 Rien à revoir aujourd’hui. Prochaine révision : <b>${new Date(next + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</b>.` : '🔁 Aucune question à revoir pour l’instant : faites les mini-exercices et les quiz, vos erreurs viendront ici.'}</div>`; }
  revRun = { qs: shuffle(due).slice(0, 10).map(([id, r]) => ({ id, ...r, order: shuffle(r.a.map((_, k) => k)) })), n: 0, right: 0 };
  return head + `<div class="quiz rev read">${revRun.qs.map((q, n) => `<div class="q" data-rq="${n}"><span class="meta">${esc(q.src)}</span><b>${n + 1}. ${md(q.q)}</b>
      <div class="opts">${q.order.map((k, j) => `<button type="button" class="opt" data-k="${k}"><span class="ol" aria-hidden="true">${'ABCDEF'[j]}</span><span class="ot">${md(q.a[k])}</span></button>`).join('')}</div>
      <p class="expl" hidden>${md(q.e)}</p></div>`).join('')}
    <div class="mini-end" id="rev-end" hidden aria-live="polite"></div></div>`;
}
// ---------- recherche dans toutes les leçons
function viewSearch() {
  return `${crumbs(['Rechercher'])}<div><h1>Rechercher</h1><p class="lead">Un mot, une notion, un nom : la recherche parcourt toutes les leçons de tous les espaces.</p></div>
    <input class="search" id="ssearch" type="search" placeholder="Ex. : servitude, prompt, ablutions, tanwîn" aria-label="Rechercher dans les leçons" autocomplete="off">
    <div id="slist" class="slist"></div>`;
}
let searchIdx = null;
const fold = t => String(t).normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655\u0670]/g, '').replace(/[\u0671\u0623\u0625\u0622]/g, '\u0627').toLowerCase();
function drawSearch(q) {
  const el = document.getElementById('slist'); if (!el) return;
  if (!searchIdx) searchIdx = SUBJECTS.flatMap(s => s.lessons.map((l, i) => { const raw = lessonSpeech(l).replace(/\[\[(.+?)\]\]/g, '$1'); return { s, l, i, raw, f: fold(raw), ft: fold(l.title) }; }));
  const w = fold(q.trim()); if (w.length < 2) { el.innerHTML = '<p class="meta">Tapez au moins deux lettres.</p>'; return; }
  const terms = w.split(/\s+/).filter(Boolean);
  const hits = searchIdx.filter(x => terms.every(t => x.f.includes(t))).map(x => ({ ...x, score: terms.reduce((a, t) => a + (x.ft.includes(t) ? 10 : 0) + x.f.split(t).length - 1, 0) })).sort((a, b) => b.score - a.score).slice(0, 40);
  if (!hits.length) { el.innerHTML = `<p class="lead">Aucune leçon ne contient « ${esc(q)} ».</p>`; return; }
  el.innerHTML = `<p class="meta">${hits.length} leçon${hits.length > 1 ? 's' : ''}</p>` + hits.map(x => {
    const pos = x.f.indexOf(terms[0]), a = Math.max(0, pos - 70), snip = (a ? '…' : '') + x.raw.slice(a, pos + 110) + '…';
    let hl = esc(snip); terms.forEach(t => { const i = fold(snip).indexOf(t); if (i >= 0) { const orig = snip.slice(i, i + t.length); hl = hl.replace(esc(orig), `<mark>${esc(orig)}</mark>`); } });
    return `<a class="shit c-${x.s.color}" href="#l-${x.s.id}.${x.l.id}"><span class="eyebrow">${x.s.title.startsWith(space(spaceOf(x.s)).title) ? '' : esc(space(spaceOf(x.s)).title) + ' · '}${esc(x.s.title)} · leçon ${x.i + 1}</span><b>${esc(x.l.title)}</b><span class="snip">${hl}</span></a>`; }).join('');
}
function viewGlossary() {
  return `${crumbs(['Glossaire'])}
    <div><h1>Glossaire</h1><p class="lead">Tous les termes et tous les mots des espaces. Choisissez un espace, puis tapez un mot pour filtrer.</p></div>
    <div class="chips" role="group" aria-label="Espace">${[['all', 'Tous'], ...SPACES.map(sp => [sp.id, sp.title])].map(([id, t]) => `<button type="button" class="chip" data-gspace="${id}" aria-pressed="${glossSpace === id}">${esc(t)}</button>`).join('')}</div>
    <input class="search" id="gsearch" type="search" placeholder="Rechercher (ex. : servitude, prompt, كِتَابٌ)" aria-label="Rechercher un terme">
    <div class="gloss" id="glist"></div>`;
}
function drawGlossary(q) {
  const el = document.getElementById('glist'); if (!el) return;
  const n = s => s.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655\u0670]/g, '').replace(/[\u0671\u0623\u0625\u0622]/g, '\u0627').toLowerCase();
  const items = SUBJECTS.filter(s => glossSpace === 'all' || spaceOf(s) === glossSpace).flatMap(s => s.cards.map(c => ({ s, t: c[0], d: c[1] })))
    .sort((a, b) => plain(a.t).localeCompare(plain(b.t), 'fr'));
  const f = q ? items.filter(x => n(arOnly(x.t) + ' ' + x.d).includes(n(q))) : items;
  const shown = f.slice(0, 300);
  el.innerHTML = shown.length ? shown.map(x => `<div class="gloss-item c-${x.s.color}"><b>${md(x.t)}</b>
      ${x.s.noVoice ? '<span></span>' : `<button type="button" class="say" data-say="${esc(cardLang(x.s) === 'ar' ? arOnly(x.t) : plain(x.t))}" data-lang="${cardLang(x.s)}">Écouter</button>`}
      <div style="grid-column:1/-1">${md(x.d)}</div><span class="s">${esc(x.s.title)}</span></div>`).join('') + (f.length > shown.length ? `<p class="meta">${f.length - shown.length} autres résultats : précisez votre recherche.</p>` : '')
    : `<p class="lead">Aucun terme ne correspond à « ${esc(q)} ».</p>`;
}

// ---------- paramètres
function seg(name, cur, opts) {
  return `<div class="seg" role="group" aria-label="${esc(name)}">${opts.map(([v, t]) => `<button type="button" data-set="${name}" data-val="${v}" aria-pressed="${String(cur) === String(v)}">${esc(t)}</button>`).join('')}</div>`;
}
function viewSettings() {
  const A = AUTH();
  return `${crumbs(['Paramètres'])}
    <div><h1>Paramètres</h1><p class="lead">Réglez Lisân Campus à votre convenance. Ces réglages sont enregistrés sur cet appareil.</p></div>
    <section class="panel"><h2>Voix</h2>
      <div class="setrow"><span>Vitesse d'écoute</span>${seg('rate', state.rate, RATES.map(r => [r, rateLabel(r)]))}</div>
      <div class="setrow"><span>Essayer les voix</span><div class="actions">
        <button type="button" class="btn ghost small" data-say="Bienvenue sur Lisân Campus." data-lang="fr">${ICON}Français</button>
        <button type="button" class="btn ghost small" data-say="Welcome to Lisan Campus." data-lang="en">${ICON}Anglais</button>
        <button type="button" class="btn ghost small" data-say="مَرْحَبًا بِكُمْ فِي حَرَمِ لِسَانٍ." data-lang="ar">${ICON}Arabe</button></div></div>
      <div class="notice" id="voice-status"></div>
      <details class="help"><summary>Installer la voix arabe sur Android</summary>
        <ol><li>Ouvrez les <b>Paramètres</b> du téléphone, puis <b>Accessibilité</b> (ou <b>Gestion générale</b>, ou <b>Langues et saisie</b>).</li>
        <li>Touchez <b>Synthèse vocale</b> (ou « Sortie de la synthèse vocale »), puis l’icône ⚙️ à côté de <b>Services Google</b>.</li>
        <li>Touchez <b>Installer les données vocales</b>, choisissez <b>Arabe</b> et téléchargez la voix.</li>
        <li>Revenez sur Lisân Campus et touchez « Arabe » ci-dessus pour vérifier.</li></ol>
        <p>Sur iPhone : Réglages → Accessibilité → Contenu énoncé → Voix → Arabe.</p></details>
    </section>
    <section class="panel"><h2>Affichage</h2>
      <div class="setrow"><span>Thème</span>${seg('theme', state.theme, [['auto', 'Automatique'], ['light', 'Clair'], ['dark', 'Sombre']])}</div>
      <div class="setrow"><span>Taille du texte</span>${seg('size', state.size, [['m', 'Normale'], ['l', 'Grande'], ['xl', 'Très grande']])}</div>
    </section>
    <section class="panel"><h2>Application</h2>
      <p>Installez Lisân Campus sur votre téléphone : il s’ouvrira comme une application, même sans connexion.</p>
      <div class="actions"><button type="button" class="btn small" data-install="1">Installer l’application</button></div>
      <p class="meta" id="install-msg"></p>
    </section>
    ${typeof remindPanel === 'function' ? remindPanel() : ''}
    ${A ? `<section class="panel"><h2>Compte</h2><p>Gérez votre connexion et vos inscriptions dans <a href="#compte">Mon compte</a>.</p></section>` : ''}
    <section class="panel"><h2>Ma progression</h2>
      <p>Leçons terminées, scores des quiz et cartes sues sont enregistrés sur cet appareil${A ? ' et, si vous êtes connecté, dans votre compte' : ''}.</p>
      ${AUTH() && AUTH().user() ? '<p class="meta">Votre progression est enregistrée dans votre compte : vous la retrouvez sur tous vos appareils, et après une déconnexion, dès que vous vous reconnectez.</p>' : '<div class="actions" id="reset-zone"><button type="button" class="btn ghost small" data-reset="ask">Effacer ma progression</button></div>'}
    </section>`;
}
function voiceStatus() {
  const el = document.getElementById('voice-status'); if (!el) return;
  if (!synth) { el.innerHTML = 'La voix n’est pas disponible dans ce navigateur. Ouvrez Lisân Campus dans <b>Chrome</b> (Android) ou <b>Safari</b> (iPhone).'; return; }
  pickVoices();
  const ok = x => x ? '✓ installée' : '✗ non trouvée';
  el.innerHTML = `Voix française : <b>${ok(voices.fr)}</b> · anglaise : <b>${ok(voices.en)}</b> · arabe : <b>${ok(voices.ar)}</b>`;
}
function applyDisplay() {
  const r = document.documentElement;
  if (state.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', state.theme);
  r.classList.remove('fs-l', 'fs-xl'); if (state.size !== 'm') r.classList.add('fs-' + state.size);
}

// ---------- mon compte (visible quand la connexion est configurée)
function viewAccount() {
  const A = AUTH(); if (!A) return viewHome();
  const u = A.user();
  if (!u) return `${crumbs(['Mon compte'])}<div class="gate"><span class="sp-icon" aria-hidden="true">👤</span><h1>Mon compte</h1>
    <p class="lead">Connectez-vous avec votre compte Google pour vous inscrire aux espaces et retrouver votre progression sur tous vos appareils.</p>
    <div class="actions"><button type="button" class="btn" data-auth="signin">Se connecter avec Google</button></div>
    <p class="meta">En vous connectant, vous acceptez les <a href="#conditions">conditions d’utilisation</a> et la <a href="#confidentialite">politique de confidentialité</a>.</p></div>`;
  return `${crumbs(['Mon compte'])}
    <div class="account">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" width="64" height="64" referrerpolicy="no-referrer">` : '<span class="sp-icon">👤</span>'}
      <div><h1>${esc(u.displayName || 'Mon compte')}</h1><p class="meta">${esc(u.email || '')}</p></div></div>
    ${accountPanels(A)}
    ${certAccountPanel(A)}
    <section class="panel"><h2>Session</h2><div class="actions"><button type="button" class="btn ghost small" data-auth="signout">Se déconnecter</button></div></section>
    ${dangerPanel()}`;
}

// ---------- pages d'information
const PAGES = {
  apropos: { title: 'À propos', body: [
    { p: '**Lisân Campus** est le site d’apprentissage des **Éditions Lisân**, maison d’édition fondée à Abidjan par **Mouhamadou CISSEMA**, enseignant et auteur de méthodes. Sa devise : « la langue qui ouvre les portes ».' },
    { h: 'Sept espaces' },
    { ul: ['**Droit · Licence 1** : les matières de la première année de droit, pour tous les étudiants en droit.',
      '**Formation à l’IA avec Claude** : comprendre l’intelligence artificielle et s’en servir avec méthode et prudence, dans toutes les disciplines.',
      '**Vivre l’islam en famille** : l’enseignement islamique pour toute la famille, compagnon des livres (niveaux 1 et 2).',
      '**Apprendre l’arabe** : les compagnons des livres « Je lis l’arabe ! » (niveau 0) et « Je parle arabe ! » (niveaux 1 à 3).',
      '**Parler anglais** : trois niveaux pour comprendre l’anglais oral, le parler et bien le prononcer, avec un mini-roman après chaque niveau.',
      '**Lire et écrire le N’ko** : l’alphabet des langues mandingues (dioula, malinké, bambara), créé à Bingerville en 1949 par Solomana Kanté.',
      '**Lire le Coran pas à pas** : les compagnons des livres (niveau 1 : la lecture ; niveau 2 : le tajwîd), avec la récitation lente d’al-Ḥouṣarî, et le **Mouss-haf en couleurs** : le Coran entier, chaque règle du tajwîd dans sa couleur, chaque verset à écouter et à réciter au micro.'] },
    { h: 'Comment utiliser le Campus' },
    { ol: ['Choisissez un espace sur la page d’accueil, puis un parcours.', 'Lisez ou écoutez chaque leçon, réussissez son mini-exercice, puis marquez-la comme terminée.', 'Révisez avec les cartes et « Mes révisions », puis passez l’évaluation du certificat.',
      'Installez l’application depuis les **Paramètres** pour l’utiliser hors connexion.'] },
    { box: 'Les contenus de droit résument des cours et des textes publics : vérifiez toujours avec vos enseignants.', title: 'À savoir', kind: 'marge' },
  ] },
  confidentialite: { title: 'Politique de confidentialité', body: [
    { p: '*Dernière mise à jour : 4 décembre 2026.*' },
    { p: 'Les Éditions Lisân attachent une grande importance à la protection de vos données personnelles, conformément à la **loi ivoirienne n° 2013-450 du 19 juin 2013** relative à la protection des données à caractère personnel.' },
    { h: '1. Responsable du traitement' },
    { p: 'Éditions Lisân, représentées par Mouhamadou CISSEMA, Abidjan, Côte d’Ivoire. Contact : la page [Contact](#contact) du site.' },
    { h: '2. Les données que nous traitons' },
    { ul: ['**Votre progression** (leçons terminées, mini-exercices réussis, temps de lecture de chaque leçon, temps d’étude de chaque jour, questions à revoir, scores, cartes sues, compteurs des objectifs du jour, actualités juridiques déjà lues ; les distinctions de « Mes progrès » sont calculées à partir de ces données, rien de plus n’est enregistré), **vos réglages** et la liste de **vos dernières pages** (pour les flèches de retour et le menu « Reprendre où j’étais ») sont enregistrés **sur votre appareil**, dans le stockage du navigateur. Sans connexion, ils ne nous sont pas transmis ; si vous vous connectez, votre progression (y compris la dernière leçon ouverte, pour « Reprendre », et l’historique des objectifs du jour) est aussi enregistrée dans votre compte, au fur et à mesure, pour la retrouver sur tous vos appareils. La déconnexion ne l’efface pas : la copie reste sur l’appareil ; si un autre compte se connecte sur le même appareil, elle est mise de côté et rendue à votre compte à votre prochaine connexion.',
      '**Si vous vous connectez avec Google** : le nom, l’adresse e-mail et la photo de votre compte Google.',
      '**Si vous vous inscrivez à un espace** : votre fiche d’inscription (civilité, nom, prénoms, date de naissance, téléphone, pays de résidence, situation actuelle et, si vous choisissez de les indiquer, votre ville, votre établissement, votre filière, votre niveau d’études, votre classe, votre formation, votre profession, votre projet d’études et l’année prévue pour le commencer ou le reprendre, ainsi que la manière dont vous avez connu le site ; pour les moins de 18 ans, le nom et le téléphone d’un parent ou tuteur), vos réponses aux questions de l’espace, vos inscriptions et votre progression.',
      '**Si vous demandez un certificat** : votre demande (civilité, prénom et nom, parcours ou espace, date) est enregistrée pour être vérifiée par l’administration de Lisân Campus, qui contrôle votre progression (leçons, temps d’étude, meilleur score de chaque évaluation) puis signe numériquement le certificat ; la demande est alors effacée. Le certificat signé (civilité, prénom et nom, parcours ou espace, nombre de leçons, durée d’écoute des leçons, scores et mention, date, signature et une empreinte chiffrée de votre compte qui ne permet pas de le retrouver) est inscrit au registre des certificats : **toute personne qui connaît le numéro du certificat** (ou scanne son code QR) peut le consulter, afin de vérifier qu’il est authentique. Aucune autre donnée n’y figure. Si vous supprimez votre compte, vos certificats sont retirés du registre.',
      '**Si vous envoyez une suggestion** : son texte, son type et la leçon concernée, enregistrés avec votre fiche pour que nous puissions vous répondre.',
      '**Si vous choisissez d’apparaître dans le classement de la semaine** (facultatif, désactivé par défaut) : le nom affiché que vous choisissez (par défaut votre prénom et l’initiale de votre nom), vos points d’expérience de la semaine et au total, votre série de jours d’étude et les espaces où vous êtes inscrit. Ces informations sont visibles par les **élèves connectés** à Lisân Campus, pour encourager chacun ; aucune autre donnée n’est montrée. Vous pouvez quitter le classement à tout moment depuis sa page : votre ligne est alors effacée.',
      '**Si vous activez les rappels d’étude** : l’heure choisie et le jour de votre dernière étude restent **sur votre appareil** (le téléphone affiche lui-même le rappel) ; le rappel ajouté à votre agenda est un fichier que vous enregistrez vous-même. Rien n’est transmis aux Éditions Lisân.',
      '**Si vous utilisez le micro** dans l’espace Anglais (exercices « Répéter » et « Jouer le dialogue ») : votre navigateur vous demande d’abord l’autorisation d’utiliser le micro. Ce que vous dites est transcrit par le **service de reconnaissance vocale de votre navigateur** (celui de Google pour Chrome, d’Apple pour Safari) ; le texte reconnu est comparé à la phrase attendue **sur votre appareil**. Lisân Campus ne reçoit, n’enregistre et ne conserve **ni votre voix, ni ce texte**. Les réponses écrites des dictées restent elles aussi sur votre appareil.',
      '**Si vous récitez au micro dans le Mouss-haf en couleurs** (bouton « Réciter ») : votre récitation est transcrite de la même façon par le service de reconnaissance vocale de votre navigateur, puis comparée au verset **sur votre appareil**. Votre rythme est estimé à partir du temps de parole que signale cette reconnaissance. Si vous choisissez de vous enregistrer pour vous réécouter (bouton « M’enregistrer »), l’enregistrement reste **en mémoire sur votre appareil, le temps de la page** : il n’est jamais envoyé ni conservé, et disparaît quand vous quittez la page. Seule la liste des versets récités sans faute est gardée, sur votre appareil.',
      '**Si vous faites du shadowing** (espaces Parler anglais et Anglais juridique) : la reconnaissance de la voix fonctionne comme pour les exercices « Répéter » ; seul votre meilleur score de chaque texte est gardé, avec votre progression.',
      '**Si vous envoyez une suggestion vocale** (boutons « 🎙️ Dire ma suggestion » et « 🎙️ Proposer une meilleure prononciation », compte connecté) : votre enregistrement (une minute au plus), le genre de suggestion (prononciation, erreur, passage pas clair, idée), le mot ou le passage concerné, le passage sélectionné ou en cours d’écoute, votre précision éventuelle, votre nom et la page d’où vous l’envoyez sont enregistrés dans notre base Firebase. Ils ne sont écoutés et lus que par l’administration de Lisân Campus, pour corriger et améliorer le site. Une prononciation validée devient une règle de prononciation du site (le mot et la façon de le dire, sans votre nom ni votre voix). Une fois la suggestion prise en compte, l’enregistrement est effacé et un remerciement vous est adressé sur le site (le genre et le sujet de la suggestion sont gardés pour cela dans votre compte) ; vous pouvez aussi demander la suppression à tout moment (page Contact).',
      '**Si vous donnez votre avis** à la fin d’un parcours ou d’un espace : votre note (de 1 à 5 étoiles), vos impressions et vos suggestions d’amélioration, enregistrées avec votre fiche. Elles servent à améliorer les cours ; la note n’a aucune incidence sur le certificat.',
      '**Qui y a accès** : seuls les Éditions Lisân, administrateur du site, consultent les comptes, les fiches d’inscription et la progression enregistrée dans les comptes (leçons terminées, résultats aux évaluations, temps d’étude), pour gérer les inscriptions, suivre et encourager les élèves et les contacter au sujet de leurs cours.',
      '**Si vous nous écrivez** par le formulaire de contact : votre nom, votre adresse e-mail et votre message, uniquement pour vous répondre.'] },
    { p: 'Ces données servent à **gérer vos inscriptions**, à **adapter les cours** à nos élèves et à **vous contacter au sujet de vos cours**. Nous vous envoyons les **mises à jour de Lisân Campus** (cours, livres, fonctions du site, jamais de publicité) par WhatsApp ou par e-mail ; vous pouvez les refuser à tout moment en décochant la case dans « Mes informations » ou en répondant « STOP » à un message. Vos données ne sont **ni vendues, ni cédées**.' },
    { p: 'Lisân Campus n’utilise **ni publicité, ni cookies de suivi, ni outil de mesure d’audience**.' },
    { h: '3. Les prestataires' },
    { ul: ['**Cloudflare** (hébergement du site).',
      '**Google** : connexion avec un compte Google, stockage des comptes et des messages du formulaire de contact (Firebase, serveurs situés en Europe). Les polices de caractères sont hébergées sur le site lui-même.',
      '**everyayah.com** : diffusion des récitations du Coran ; votre navigateur s’y connecte quand vous écoutez un verset.',
      '**Le service de reconnaissance vocale de votre navigateur** (Google ou Apple) : seulement quand vous touchez 🎤 dans l’espace Anglais, selon les conditions de ce service.'] },
    { p: 'Ces prestataires peuvent traiter des données hors de Côte d’Ivoire. La voix de lecture est celle de votre appareil : les textes lus ne nous sont pas envoyés.' },
    { h: '4. Durée de conservation' },
    { p: 'Les données de compte sont conservées tant que votre compte existe : elles sont effacées dès que vous supprimez votre compte. Les messages du formulaire de contact sont conservés le temps nécessaire pour y répondre.' },
    { h: '5. Vos droits' },
    { p: 'Dans **Mon compte**, vous pouvez à tout moment consulter et modifier votre fiche, vous désinscrire d’un espace et supprimer votre compte. Vous pouvez aussi demander l’accès à vos données, leur rectification ou leur suppression, et vous opposer à leur traitement, en nous écrivant depuis la page [Contact](#contact). Vous pouvez aussi saisir l’**ARTCI**, l’autorité ivoirienne de protection des données personnelles. Pour effacer la progression enregistrée sur votre appareil : **Paramètres → Effacer ma progression**.' },
    { h: '6. Les mineurs' },
    { p: 'Les élèves de moins de 18 ans s’inscrivent avec l’accord d’un parent ou d’un tuteur, dont le nom et le téléphone sont demandés dans la fiche d’inscription. Ils utilisent Lisân Campus sous la responsabilité de leurs parents ou de leur établissement.' },
  ] },
  conditions: { title: 'Conditions d’utilisation', body: [
    { p: '*Dernière mise à jour : 12 novembre 2026.*' },
    { h: '1. Objet' },
    { p: 'Lisân Campus est un site d’apprentissage gratuit édité par les Éditions Lisân. En l’utilisant, vous acceptez les présentes conditions.' },
    { h: '2. Accès' },
    { p: 'La page d’accueil, la présentation des espaces et la première leçon de chaque espace s’ouvrent sans compte. Les leçons et les parcours se suivent dans l’ordre : chaque leçon s’ouvre quand la précédente est terminée, chaque parcours quand le précédent est réussi. Dans l’espace « Droit · Licence 1 », dont les matières sont enseignées en parallèle à l’université, toutes les matières sont ouvertes dès l’inscription ; à l’intérieur de chacune, les leçons se suivent dans l’ordre. L’accès au reste des contenus demande une connexion avec un compte Google et une inscription gratuite à chaque espace, avec une fiche d’inscription dont vous certifiez l’exactitude. Le site peut être interrompu pour maintenance ou évoluer sans préavis.' },
    { h: '3. Les contenus' },
    { p: 'Les contenus sont proposés à des fins d’apprentissage. Les leçons de droit ne constituent pas des consultations juridiques ; pour une situation personnelle, adressez-vous à un professionnel. La lecture du Coran s’apprend auprès d’un maître ; le Campus sert à réviser.' },
    { h: '4. Les certificats' },
    { p: 'Un certificat de réussite est délivré à l’élève inscrit qui termine toutes les leçons d’un parcours et réussit son évaluation finale avec au moins 80 %. Le grand certificat d’un espace récompense celui qui réussit tous les parcours de cet espace. Chaque certificat porte un numéro et un code QR, vérifiables sur la page [Vérifier un certificat](#verifier). Il atteste le travail accompli sur Lisân Campus ; ce n’est pas un diplôme d’État. Tout certificat obtenu de manière frauduleuse peut être annulé.' },
    { h: '5. Propriété intellectuelle' },
    { p: 'Les textes, exercices, illustrations, le nom et le logo « Lisân » sont la propriété de Mouhamadou CISSEMA et des Éditions Lisân. Ils sont réservés à votre usage personnel et pédagogique : toute reproduction ou diffusion, même partielle, demande une autorisation écrite. Les livres des Éditions Lisân se lisent en ligne, dans le lecteur du site ; ils ne sont pas proposés au téléchargement. Les documents de cours de l’espace Droit peuvent être téléchargés pour votre usage personnel. Les récitations du Coran appartiennent à leurs ayants droit et sont diffusées par everyayah.com.' },
    { h: '6. Votre compte' },
    { p: 'Votre compte est personnel. Vous vous engagez à utiliser le site de manière loyale, sans chercher à en perturber le fonctionnement. Les Éditions Lisân peuvent suspendre un compte en cas d’abus.' },
    { h: '7. Droit applicable' },
    { p: 'Les présentes conditions sont régies par le droit ivoirien. En cas de litige, et à défaut d’accord amiable, les juridictions d’Abidjan sont compétentes.' },
  ] },
  mentions: { title: 'Mentions légales', body: [
    { h: 'Éditeur' },
    { p: '**Éditions Lisân**, marque de Mouhamadou CISSEMA, Abidjan, Côte d’Ivoire. Directeur de la publication : Mouhamadou CISSEMA. Contact : page [Contact](#contact).' },
    { h: 'Hébergement' },
    { p: '**Cloudflare, Inc.** (service Cloudflare Pages), San Francisco, États-Unis — www.cloudflare.com. Le code du site est conservé sur GitHub ; les comptes et les messages sont enregistrés sur Firebase (Google), en Europe.' },
    { h: 'Crédits' },
    { ul: ['Polices : Literata, Atkinson Hyperlegible et Noto Sans (licence SIL Open Font) ; **Lisan Naskh**, dérivée de Noto Naskh Arabic, avec le code couleur des voyelles des Éditions Lisân (licence SIL Open Font).',
      'Récitations du Coran : cheikh Maḥmoûd Khalîl al-Ḥouṣarî, lecture d’enseignement (al-mou‘allim), diffusées par everyayah.com ; mots du Coran prononcés seuls : audio mot à mot de Quran.com (audio.qurancdn.com) ; dans « Lire le Coran pas à pas 2 », chaque mot est un extrait de la récitation d’al-Ḥouṣarî, calé lettre par lettre (modèle de reconnaissance de la parole Omnilingual ASR de Meta, licence Apache 2.0) et lu comme la leçon le demande. Police coranique Amiri Quran (projet Amiri, licence SIL OFL).',
      'Mouss-haf en couleurs : texte coranique de Tanzil, tanzil.net (écriture ‘outhmânî, version 1.0.2, licence Creative Commons Attribution 3.0, recopié sans aucun changement) ; repérage des règles du tajwîd : projet quran-tajweed, github.com/cpfair/quran-tajweed (licence Creative Commons Attribution 4.0) ; les couleurs, les explications des règles et la vérification de la récitation sont des Éditions Lisân.',
      'Voix de lecture : la synthèse vocale de votre appareil.',
      'Pictogrammes : Fluent Emoji de Microsoft et, pour les drapeaux, flag-icons (licence MIT ; textes des licences dans le fichier emoji/LICENCES.txt du site).',
      'Export des listes au format Excel : SheetJS (licence Apache 2.0) ; codes QR des certificats : qrcode-generator de Kazuhiko Arase (licence MIT).',
      'Vidéo de présentation et sa musique : créations originales des Éditions Lisân.'] },
    { p: '© Mouhamadou CISSEMA — Éditions Lisân. Tous droits réservés.' },
  ] },
};
function viewPage(k) {
  const P = PAGES[k];
  const mdl = s => md(s).replace(/\[([^\]]+)\]\((#[a-z-]+)\)/g, '<a href="$2">$1</a>');
  const block = b => b.p ? `<p>${mdl(b.p)}</p>` : renderBlock(b, null);
  return `${crumbs([P.title])}<article class="lesson read page"><h1>${esc(P.title)}</h1>${P.body.map(block).join('')}</article>`;
}
function viewContact() {
  return `${crumbs(['Contact'])}<article class="lesson read page"><h1>Contact</h1>
    <p>Une question sur un cours ou sur les livres, une erreur à signaler, une demande concernant vos données ? Écrivez-nous : nous vous répondrons à l’adresse que vous indiquez.</p>
    <form class="form" id="contact-form" name="contact">
      <label>Votre nom<input name="nom" required autocomplete="name"></label>
      <label>Votre adresse e-mail<input name="email" type="email" required autocomplete="email" inputmode="email"></label>
      <label>Sujet<select name="sujet"><option>Une question sur un cours</option><option>Les livres des Éditions Lisân</option><option>Signaler une erreur</option><option>Mon compte et mes données</option><option>Autre</option></select></label>
      <label>Votre message<textarea name="message" rows="6" required></textarea></label>
      <p class="hp" aria-hidden="true"><label>Ne pas remplir<input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
      <div class="actions"><button type="submit" class="btn">Envoyer</button></div>
      <p class="meta" id="contact-msg" aria-live="polite"></p>
    </form>
    <p class="meta">Vos informations servent uniquement à vous répondre (voir la <a href="#confidentialite">politique de confidentialité</a>).</p></article>`;
}

// ---------- routeur
// pile des pages visitées : un lien qui ramène à la page précédente fait un vrai « retour »,
// pour que le bouton retour du téléphone ne repasse pas par la même page.
const navStack = [];
function trackNav(h) { const n = navStack.length; if (n > 1 && navStack[n - 2] === h) navStack.pop(); else if (navStack[n - 1] !== h) navStack.push(h); if (navStack.length > 80) navStack.shift(); }
// ---------- flèches ← → de l'en-tête : le parcours de l'élève dans le Campus, page par page, avec la position dans chaque page
// NAV.s : pages visitées dans cet onglet ({ h, y, t } : adresse, position, titre), NAV.i : page affichée (gardé dans
// sessionStorage, pour survivre à un rechargement) ; lc.recent : les dernières pages, d'une visite à l'autre (menu).
const NAV = (() => { try { const x = JSON.parse(sessionStorage.getItem('lc.nav') || 'null'); if (x && Array.isArray(x.s) && x.s.length) return x; } catch (e) {} return { s: [], i: -1 }; })();
const navSave = () => { try { sessionStorage.setItem('lc.nav', JSON.stringify(NAV)); } catch (e) {} };
// la position dans la page suit le défilement (le navigateur ne la rétablit plus lui-même : c'est le Campus qui le fait)
try { history.scrollRestoration = 'manual'; } catch (e) {}
let navScrollT = null;
window.addEventListener('scroll', () => { clearTimeout(navScrollT); navScrollT = setTimeout(() => { const c = NAV.s[NAV.i]; if (c && booted && '#' + c.h === location.hash) { c.y = Math.round(scrollY); navSave(); } }, 250); }, { passive: true });
let navDir = 'new';
function navEnter(h) {
  const cur = NAV.s[NAV.i];
  if (cur && cur.h === h) navDir = 'same';
  else if (NAV.s[NAV.i - 1] && NAV.s[NAV.i - 1].h === h) { NAV.i--; navDir = 'back'; }
  else if (NAV.s[NAV.i + 1] && NAV.s[NAV.i + 1].h === h) { NAV.i++; navDir = 'fwd'; }
  else { NAV.s = NAV.s.slice(0, NAV.i + 1); NAV.s.push({ h, y: 0, t: '' }); if (NAV.s.length > 60) NAV.s.shift(); NAV.i = NAV.s.length - 1; navDir = 'new'; }
  navSave();
}
// titre de la page affichée : dernier élément du fil d'Ariane, sinon le grand titre
const pageTitle = h => h === 'accueil' || V.querySelector('.home-hero, .ctop') ? 'Accueil' : (() => { const c = V.querySelector('.crumbs > span:last-child'), h1 = V.querySelector('h1');
  return ((c && c.textContent) || (h1 && h1.textContent) || 'Accueil').replace(/\s+/g, ' ').trim().slice(0, 70); })();
function navAfter(h, keep) {
  const cur = NAV.s[NAV.i]; if (!cur) return;
  const t = pageTitle(h); cur.t = t; navSave();
  const cb = V.querySelector('.crumbs'); if (cb) cb.scrollLeft = cb.scrollWidth;
  // retour ou avance : on retrouve l'endroit où l'on était dans la page (les leçons gardent déjà le leur)
  if ((navDir === 'back' || navDir === 'fwd') && !keep && cur.y > 0) {
    const y = cur.y; let n = 0;
    const go = () => { const max = document.documentElement.scrollHeight - innerHeight; window.scrollTo(0, Math.min(y, Math.max(0, max)));
      if (max < y && n++ < 8) setTimeout(go, 150); };
    requestAnimationFrame(go);
  }
  if (h !== 'accueil' && t !== 'Accueil') { try { let R = JSON.parse(localStorage.getItem('lc.recent') || '[]'); R = R.filter(x => x.h !== h); R.unshift({ h, t, at: Date.now() }); localStorage.setItem('lc.recent', JSON.stringify(R.slice(0, 10))); } catch (e) {} }
  navButtons();
}
// pages remplies après coup (Mouss-haf) : titre et souvenir mis à jour une fois la page dessinée
window.navRetitle = () => { const c = NAV.s[NAV.i]; if (!c) return; const t = pageTitle(c.h); c.t = t; navSave(); navButtons();
  try { let R = JSON.parse(localStorage.getItem('lc.recent') || '[]'); R = R.map(x => x.h === c.h ? Object.assign(x, { t }) : x); localStorage.setItem('lc.recent', JSON.stringify(R)); } catch (e) {} };
// page parente (fil d'Ariane) quand il n'y a pas de page précédente dans l'onglet (lien ouvert directement)
const navParent = () => { const a = [...V.querySelectorAll('.crumbs a[href^="#"]')].pop(); return a ? a.getAttribute('href') : (location.hash && location.hash !== '#accueil' ? '#accueil' : null); };
function navButtons() {
  const b = document.getElementById('nav-back'), f = document.getElementById('nav-fwd'); if (!b || !f) return;
  const prev = NAV.s[NAV.i - 1], next = NAV.s[NAV.i + 1], par = navParent();
  b.disabled = !prev && !par; f.disabled = !next;
  const lb = prev ? 'Revenir à : ' + (prev.t || 'la page précédente') : par ? 'Remonter : ' + ((V.querySelector('.crumbs a:last-of-type') || {}).textContent || 'Accueil') : 'Revenir en arrière';
  const lf = next ? 'Repartir vers : ' + (next.t || 'la page suivante') : 'Aller à la page suivante';
  b.setAttribute('aria-label', lb); b.title = lb; f.setAttribute('aria-label', lf); f.title = lf;
}
function navGo(d) {
  const target = d < 0 ? NAV.s[NAV.i - 1] : NAV.s[NAV.i + 1];
  if (!target) { if (d < 0) { const p = navParent(); if (p) location.hash = p; } return; }
  const before = location.hash;
  if (d < 0) history.back(); else history.forward();
  // l'historique du navigateur ne suit pas (adresse remplacée, onglet rouvert) : on va directement à la page voulue
  setTimeout(() => { if (location.hash === before) location.hash = '#' + target.h; }, 350);
}
function route() {
  if (!longPlaying()) stopVoice(); else markSpeaking(-1);   // une écoute longue continue d'une page à l'autre
  closeMenu(); clearInterval(lessonClock); clearInterval(evalTimer); if (typeof closeReader === 'function') closeReader();
  if (!location.hash) history.replaceState(null, '', '#accueil');
  let h = decodeURIComponent(location.hash.slice(1)) || 'accueil';
  // une seule page par espace : l'ancienne adresse #apprendre-<espace> mène à la page de l'espace
  if (h.startsWith('apprendre-') && space(h.slice(10))) { h = 'espace-' + h.slice(10); history.replaceState(null, '', '#' + h); }
  trackNav(h); navEnter(h);
  let html = '', after = null, keep = false;
  const gate = (s, i) => { const a = access(s, i); return a === 'ok' ? null : viewGate(s, a, i); };
  // quiz et cartes : connexion et inscription seulement (l'ordre du quiz est vérifié à part)
  const authGate = s => { const a = access(s, 1); return a === 'ok' || a === 'order' ? null : viewGate(s, a, a === 'prev' ? undefined : 1); };
  if (h.startsWith('espace-') && space(h.slice(7))) { html = viewSpace(space(h.slice(7))); after = bindGuide; }
  else if (h.startsWith('m-') && subj(h.slice(2))) html = viewSubject(subj(h.slice(2)));
  else if (h.startsWith('l-') && findLesson(h.slice(2))) { const f = findLesson(h.slice(2)); const g = gate(f.s, f.i);
    if (g) html = g; else { html = viewLesson(f); keep = true; after = afterLesson; } }
  else if (h.startsWith('q-') && subj(h.slice(2))) { const s = subj(h.slice(2)); html = authGate(s) || (inOrder(s, 'quiz') ? viewQuiz(s) : viewGate(s, 'order', 'quiz')); }
  else if (h.startsWith('f-') && subj(h.slice(2))) { const s = subj(h.slice(2)); const g = authGate(s); if (g) html = g; else { html = viewFlash(s); after = () => { drawFlash(); checkArVoice(); }; } }
  else if (h.startsWith('bibliotheque~')) html = viewLibrary(h.slice(13));
  else if (h === 'bibliotheque' || (h.startsWith('bibliotheque-') && space(h.slice(13)))) { html = viewLibrary(); if (h !== 'bibliotheque') after = () => { const el = document.getElementById('lib-' + h.slice(13)); if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 60); }; }
  else if (h.startsWith('lire-') && typeof readTarget === 'function' && readTarget(h)) { const t = readTarget(h); html = viewReader(t); after = () => bindReader(t); }
  else if (h === 'apprendre') html = viewApprendre();
  else if (h === 'progression') html = viewProgression();
  else if (h === 'revisions') html = viewRevisions();
  else if (h === 'classement' && typeof viewBoard === 'function') { html = viewBoard(); after = bindBoard; }
  else if (h === 'recherche') { html = viewSearch(); after = () => { const i = document.getElementById('ssearch'); let t; i.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => drawSearch(i.value), 150); }); drawSearch(''); }; }
  else if (h === 'glossaire') { html = viewGlossary(); after = () => { drawGlossary(''); document.getElementById('gsearch').addEventListener('input', e => drawGlossary(e.target.value)); }; }
  else if (h === 'parametres') { html = viewSettings(); after = voiceStatus; }
  else if (h === 'bibliotheque') html = viewLibrary();
  else if (h === 'compte') html = viewAccount();
  else if (h.startsWith('inscription-') && space(h.slice(12)) && AUTH()) { html = viewEnroll(space(h.slice(12))); after = bindEnroll; }
  else if (h === 'profil' && AUTH() && AUTH().user()) { html = viewProfil(); after = bindProfil; }
  else if (h === 'admin' && AUTH()) { html = viewAdmin(); after = bindAdmin; }
  else if (h.startsWith('certificat-') && AUTH()) { const n = h.slice(11); html = viewCert(n); after = () => bindCert(n); }
  else if (h === 'verifier' || h.startsWith('verifier-')) { const n = h.slice(9).toUpperCase(); html = viewVerify(n); after = () => bindVerify(n); }
  else if (h === 'suggestion') { html = viewSuggest(); after = bindSuggest; }
  else if (h.startsWith('avis-')) { const k = h.slice(5).replace('~', ':'); html = viewAvis(k); after = () => bindAvis(k); }
  else if (h === 'contact') { html = viewContact(); after = bindContact; }
  else if (PAGES[h]) html = viewPage(h);
  else if (h === 'guide') { html = viewGuide(); after = bindGuide; }
  else if (h === 'actualites') { html = viewActus(); after = bindActus; }
  else if (h.startsWith('actu-')) { const id = h.slice(5); html = viewActu(id); after = actuFind(id) ? bindActu : bindActus; }
  else if (typeof isMushafRoute === 'function' && isMushafRoute(h)) { html = viewMushaf(h); after = () => bindMushaf(h); }
  else if (window.lcBD && lcBD.is(h)) html = lcBD.view(h);
  else if (window.lcShadow && lcShadow.is(h)) { html = lcShadow.view(h); after = () => lcShadow.bind(h); }
  else if (window.lcPerso && lcPerso.is(h)) { html = lcPerso.view(h); }
  else if (window.lcStudio && lcStudio.is(h)) { html = lcStudio.view(h); after = () => lcStudio.bind(h); }
  else { html = viewHome(); after = () => { bindHeroVideo(); bindGuide(); }; }
  V.innerHTML = html;
  // apparition douce seulement quand on change de page : une page redessinée sur place (synchronisation, connexion…) ne bouge pas
  const newPage = V.dataset.h !== h; V.dataset.h = h;
  V.classList.remove('enter', 'leave'); if (newPage) { void V.offsetWidth; if (V.firstElementChild && !V.querySelector('.home-hero')) V.classList.add('enter'); }
  revealAll();
  document.body.classList.toggle('reading', h.startsWith('l-') && keep);
  tabbarUpdate(h);
  if (after) after();
  if (window.lcBD) lcBD.mount(V);
  if (h.startsWith('l-') && keep) lessonListenUi();
  lpUpdate();
  checkArVoice();
  if (keep) {
    const saved = state.last && state.last.route === h ? state.last.y : 0;
    window.scrollTo(0, saved || 0);
    state.last = { route: h, y: saved || 0, at: Date.now() }; save('last');
  } else window.scrollTo(0, 0);
  navAfter(h, keep);
}
function bindContact() {
  const f = document.getElementById('contact-form'), msg = document.getElementById('contact-msg');
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (f.elements['bot-field'] && f.elements['bot-field'].value) return;
    const x = { nom: f.elements.nom.value.trim(), email: f.elements.email.value.trim(), sujet: f.elements.sujet.value, message: f.elements.message.value.trim() };
    msg.textContent = 'Envoi en cours…';
    const send = AUTH() && AUTH().sendMessage ? AUTH().sendMessage(x)
      : (() => { const data = new URLSearchParams(new FormData(f)); data.append('form-name', 'contact');
        return fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: data.toString() }).then(r => { if (!r.ok) throw new Error(r.status); }); })();
    send.then(() => { f.reset(); msg.textContent = 'Merci ! Votre message a bien été envoyé. Nous vous répondrons dès que possible.'; })
      .catch(() => { msg.textContent = 'L’envoi n’a pas abouti. Vérifiez votre connexion internet et réessayez.'; });
  });
}

function afterLesson() {
  const db = document.querySelector('[data-done]');
  if (db) {
    doneBtnState(db); startLessonClock(); }
  document.querySelectorAll('[data-wcount]').forEach(updateWordCount);
  const ns = document.getElementById('nom-sel');
  if (ns) {
    const R = {
      mar: "<b>KOUASSI</b>. Le père peut demander d'y ajouter le nom de la mère : <b>KOUASSI TRAORÉ</b> (article 2).",
      m1: "<b>TRAORÉ</b>, le nom du seul parent à l'égard duquel la filiation est établie (article 3).",
      p1: "<b>KOUASSI</b>, le nom du seul parent à l'égard duquel la filiation est établie (article 3).",
      both: "<b>KOUASSI</b> : quand la filiation est établie en même temps à l'égard des deux parents, l'enfant prend le nom du père (article 3).",
      mp: "<b>TRAORÉ KOUASSI</b> : le nom du père s'ajoute après celui de la mère, sans son accord. Avec le <b>consentement de la mère</b>, l'enfant peut porter <b>KOUASSI</b> seul ou <b>KOUASSI TRAORÉ</b> (article 3 al. 3).",
      adp: "<b>KOUASSI</b>, à condition que le père ait informé son épouse de la reconnaissance par acte de commissaire de justice. Sans cette information, la reconnaissance est <b>nulle</b> (article 22 de la loi sur la filiation).",
      adm: "Le nom du <b>mari</b> de la mère, présumé père. L'amant ne peut reconnaître l'enfant et lui donner son nom qu'après le <b>désaveu</b> par le mari (article 22 al. 2).",
      inc: "Un nom attribué par l'<b>officier de l'état civil</b>, en accord avec l'établissement qui a recueilli l'enfant.",
    };
    const f = () => { document.getElementById('nom-res').innerHTML = R[ns.value]; };
    ns.addEventListener('change', f); f();
  }
  const ms = document.getElementById('min-sel');
  if (ms) {
    const Y = '<b style="color:var(--good)">Oui.</b> ', N = '<b style="color:var(--bad)">Non.</b> ', P = '<b style="color:var(--saffron)">Oui, mais pas seul.</b> ';
    const R = {
      cahier: Y + "C'est un acte de la vie courante, un menu achat.",
      taxi: Y + "Le contrat de transport est un acte de la vie courante.",
      assur: Y + "C'est un acte conservatoire : il évite une perte (article 34).",
      bail: Y + "C'est un acte d'administration, de gestion courante.",
      vente: N + "C'est un acte de disposition. Son représentant ne peut lui-même vendre qu'avec l'autorisation du juge des tutelles ou du conseil de famille.",
      voiture: N + "C'est un acte de disposition, qui engage gravement son patrimoine.",
      testament: N + "Le mineur non émancipé ne peut pas rédiger de testament.",
      reco: Y + "Le mineur peut reconnaître seul son enfant.",
      t17: P + "À partir de 16 ans, il conclut lui-même le contrat, assisté de son représentant légal (article 35).",
      t15: N + "Avant 16 ans, c'est son représentant légal qui conclut le contrat en son nom (article 35).",
      adop: P + "Après 16 ans, son consentement personnel est indispensable : personne ne peut consentir à sa place (article 6 de la loi sur l'adoption).",
      proces: N + "Il n'agit en justice qu'assisté de son représentant légal (article 33).",
    };
    const f = () => { document.getElementById('min-res').innerHTML = R[ms.value]; };
    ms.addEventListener('change', f); f();
  }
  const cb = document.getElementById('cc-birth');
  if (cb) {
    const cd = document.getElementById('cc-death'), out = document.getElementById('cc-res');
    const parse = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; };
    const fmt = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const DAY = 864e5;
    const calc = () => {
      const b = parse(cb.value), d = parse(cd.value);
      if (b === null) { out.textContent = 'Saisis une date de naissance.'; return; }
      const start = b - 300 * DAY, end = b - 180 * DAY;
      let html = `Période légale de conception : du <b>${fmt(start)}</b> (300e jour) au <b>${fmt(end)}</b> (180e jour).`;
      if (d !== null) {
        if (d < start) html += `<br>Le père est décédé le ${fmt(d)}, <b>avant</b> le début de la période : l'enfant n'était pas encore conçu à son décès et ne peut pas lui succéder.`;
        else if (d <= end) html += `<br>Le père est décédé le ${fmt(d)}, <b>pendant</b> la période : la conception se situe entre le ${fmt(start)} et le ${fmt(d - DAY)}. L'enfant est considéré comme conçu au décès et peut hériter, à condition de naître vivant.`;
        else if (d < b) html += `<br>Le père est décédé le ${fmt(d)}, <b>après</b> la période : l'enfant était déjà conçu et peut hériter, à condition de naître vivant.`;
        else html += `<br>Le père est décédé après la naissance : l'enfant était déjà né et hérite selon le principe.`;
      }
      out.innerHTML = html;
    };
    cb.addEventListener('input', calc); cd.addEventListener('input', calc); calc();
  }
  const pr = document.getElementById('pr-out');
  if (pr) {
    const ids = ['pr-role', 'pr-ctx', 'pr-task', 'pr-fmt', 'pr-cst'];
    const build = () => { pr.textContent = ids.map(i => document.getElementById(i).value.trim()).filter(Boolean).join('\n\n'); };
    ids.forEach(i => document.getElementById(i).addEventListener('input', build)); build();
    document.getElementById('pr-copy').addEventListener('click', () => {
      const msg = document.getElementById('pr-msg'), txt = pr.textContent;
      const done = () => { msg.textContent = 'Consigne copiée : colle-la dans une conversation avec Claude.'; };
      const fallback = () => { const r = document.createRange(); r.selectNodeContents(pr); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); msg.textContent = 'Le texte est sélectionné : copie-le avec ton appareil.'; };
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fallback); else fallback(); } catch (e) { fallback(); }
    });
  }
  const bd = document.getElementById('bd-in');
  if (bd) { const g = () => { const v = (bd.value.replace(/[^01]/g, '').replace(/^0+(?=.)/, '') || '0').slice(-16); const n = v.length, parts = [];
      for (let k = 0; k < n; k++) if (v[k] === '1') parts.push(String(2 ** (n - 1 - k)));
      document.getElementById('bd-out').textContent = '= ' + parseInt(v, 2);
      document.getElementById('bd-steps').textContent = (bd.value.replace(/[01]/g, '') ? 'Seuls les chiffres 0 et 1 comptent. ' : '') + 'Poids des rangs, de droite à gauche : 1, 2, 4, 8, 16… · ' + v + ' = ' + (parts.join(' + ') || '0') + ' = ' + parseInt(v, 2); };
    bd.addEventListener('input', g); g(); }
  const inp = document.getElementById('bin-in');
  if (inp) { const f = () => { let n = Math.max(0, Math.min(1023, parseInt(inp.value, 10) || 0)); const out = n.toString(2); const steps = []; let m = n; if (m === 0) steps.push('0 ÷ 2 = 0, reste 0'); while (m > 0) { steps.push(`${m} ÷ 2 = ${Math.floor(m / 2)}, reste ${m % 2}`); m = Math.floor(m / 2); } document.getElementById('bin-out').textContent = out; document.getElementById('bin-steps').textContent = steps.join(' · ') + ' → restes lus de bas en haut'; }; inp.addEventListener('input', f); f(); }
}
function updateWordCount(p) {
  const key = p.dataset.wcount, list = WORDS[key] || [];
  const k = list.filter(w => state.words[key + ':' + w.word]).length;
  p.textContent = `${k} mot${k > 1 ? 's' : ''} maîtrisé${k > 1 ? 's' : ''} sur ${list.length}`;
}

// ---------- menu ☰
const drawer = document.getElementById('drawer'), scrim = document.getElementById('scrim'), menuBtn = document.getElementById('menu-btn');
function renderDrawer() {
  const A = AUTH(), u = A && A.user();
  const here = decodeURIComponent(location.hash.slice(1)) || 'accueil';
  const item = (h, icon, t) => `<a href="#${h}"${h === here || (h !== 'accueil' && here.startsWith(h + '-')) ? ' aria-current="page"' : ''}><span aria-hidden="true">${icon}</span>${esc(t)}</a>`;
  drawer.innerHTML = `<div class="dr-head"><img src="logo.png" alt="" width="40" height="40"><div><b>Lisân Campus</b><small>Éditions Lisân</small></div>
      <button type="button" class="dr-close" id="menu-close" aria-label="Fermer le menu">✕</button></div>
    ${A ? (u ? `<a href="#compte" class="dr-user">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" width="32" height="32" referrerpolicy="no-referrer">` : '<span aria-hidden="true">👤</span>'}<span>${esc(u.displayName || 'Mon compte')}<small>Mon compte</small></span></a>`
      : `<button type="button" class="dr-login" data-auth="signin">Se connecter avec Google</button>`) : ''}
    ${(() => { let R = []; try { R = JSON.parse(localStorage.getItem('lc.recent') || '[]'); } catch (e) {}
      R = R.filter(x => '#' + x.h !== location.hash && x.t).slice(0, 5);
      return R.length ? `<nav class="dr-recent" aria-label="Vos dernières pages"><div class="dr-sec">Reprendre où j’étais</div>${R.map(x => `<a href="#${esc(x.h)}"><span aria-hidden="true">↶</span>${esc(x.t)}</a>`).join('')}</nav>` : ''; })()}
    <nav aria-label="Menu principal">
      <div class="dr-sec">Étudier</div>
      ${item('accueil', '🏠', 'Accueil : mon tableau de bord')}
      ${item('apprendre', '🧭', 'Apprendre : les sept espaces')}
      ${item('revisions', '🔁', 'Mes révisions' + (revDue().length ? ` (${revDue().length})` : ''))}
      ${item('progression', '⭐', 'Mes progrès et distinctions')}
      ${typeof viewBoard === 'function' ? item('classement', '🏆', 'Classement de la semaine') : ''}
      <div class="dr-sec">Les espaces</div>
      ${SPACES.map(sp => item('espace-' + sp.id, sp.icon, sp.title)).join('')}
      <div class="dr-sec">Ressources</div>
      ${item('bibliotheque', '📚', 'Bibliothèque')}
      ${typeof viewMushaf === 'function' ? item('mushaf', '📖', 'Le Mouss-haf en couleurs') : ''}
      ${item('actualites', '📰', 'Actualité juridique' + (actuNb() ? ' · ' + actuNb() + ' à lire' : ''))}
      ${item('glossaire', '🔎', 'Glossaire')}
      ${item('recherche', '🔍', 'Rechercher dans les leçons')}
      <div class="dr-sec">Mon compte</div>
      ${A ? item('compte', '👤', 'Mon compte') : ''}
      ${item('parametres', '⚙️', 'Paramètres')}
      ${item('verifier', '✅', 'Vérifier un certificat')}
      ${item('suggestion', '💡', 'Suggérer une idée')}
      ${A && u && isAdminCached() ? item('admin', '📋', 'Administration') : ''}
      ${A && u && isAdminCached() ? item('perso', '🔐', 'Ma révision') : ''}
      ${A && u && isAdminCached() ? item('studio', '🎙️', 'Studio (arabe, N’ko)') : ''}
      <div class="dr-sec">Aide et informations</div>
      ${item('guide', '🎬', 'Mode d’emploi (vidéo)')}
      ${item('apropos', 'ℹ️', 'À propos')}
      ${item('contact', '✉️', 'Contact')}
      ${item('confidentialite', '🔐', 'Confidentialité')}
      ${item('conditions', '📄', 'Conditions d’utilisation')}
      ${item('mentions', '⚖️', 'Mentions légales')}
    </nav>`;
  document.getElementById('menu-close').onclick = closeMenu;
}
function openMenu() { renderDrawer(); if (typeof probeAdmin === 'function') probeAdmin(() => { if (!drawer.hidden) renderDrawer(); }); drawer.hidden = false; scrim.hidden = false; requestAnimationFrame(() => document.body.classList.add('menu-open')); menuBtn.setAttribute('aria-expanded', 'true'); const f = drawer.querySelector('a, button'); if (f) f.focus(); }
function closeMenu() { if (!drawer || drawer.hidden) return; document.body.classList.remove('menu-open'); menuBtn.setAttribute('aria-expanded', 'false'); setTimeout(() => { drawer.hidden = true; scrim.hidden = true; }, 200); }
menuBtn.onclick = () => drawer.hidden ? openMenu() : closeMenu();
scrim.onclick = closeMenu;
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

let navT = null;
function navigate() {
  if (!MOTION || !V.firstElementChild) { route(); return; }
  clearTimeout(navT); V.classList.add('leave');
  navT = setTimeout(() => { try { route(); } finally { V.classList.remove('leave'); } }, 200);
}
window.addEventListener('hashchange', navigate);
// hauteur de l'en-tête : le fil d'Ariane (« Vous êtes ici ») reste collé juste dessous
const hdrH = () => { const hd = document.querySelector('header.top'); if (hd) document.documentElement.style.setProperty('--hdr-h', hd.offsetHeight + 'px'); };
hdrH(); window.addEventListener('resize', hdrH); window.addEventListener('load', hdrH);
// retour depuis une autre page (connexion Google, lien externe) : la page restaurée est réaffichée proprement
window.addEventListener('pageshow', e => { if (e.persisted) { V.classList.remove('leave'); route(); } });
let st = null;
// en-tête, bouton « haut de page » et barre de lecture
const readbar = document.getElementById('readbar'), totop = document.getElementById('totop');
let ticking = false;
function onScroll() {
  ticking = false; const y = window.scrollY, H = document.documentElement.scrollHeight - innerHeight;
  document.body.classList.toggle('scrolled', y > 8);
  if (totop) totop.classList.toggle('on', y > 700);
  if (readbar) readbar.style.transform = `scaleX(${document.body.classList.contains('reading') && H > 0 ? Math.min(1, y / H) : 0})`;
}
window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
window.addEventListener('hashchange', () => requestAnimationFrame(onScroll));
const smooth = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'; } catch (e) { return 'auto'; } };
// apparitions en douceur : sections révélées au défilement, compteurs, images
const MOTION = (() => { try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } })();
let revealIO = null;
function countUp(el) {
  const n = +el.dataset.count; if (!n || !MOTION) return; const t0 = performance.now(), D = 1400;
  (function f(t) { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = nf(Math.round(n * e)); if (k < 1) requestAnimationFrame(f); })(t0);
}
function revealAll() {
  V.querySelectorAll('img[loading="lazy"]').forEach(im => { const ok = () => im.classList.add('ok'); if (im.complete) ok(); else { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); } });
  if (revealIO) { revealIO.disconnect(); revealIO = null; }
  if (!MOTION || !('IntersectionObserver' in window)) return;
  revealIO = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const el = e.target; el.classList.add('in'); revealIO.unobserve(el);
    el.querySelectorAll('[data-count]').forEach(c => setTimeout(() => countUp(c), parseFloat(getComputedStyle(el).getPropertyValue('--d')) * 1000 || 0)); }),
    { rootMargin: '0px 0px -6% 0px', threshold: .06 });
  const add = (el, i) => { el.classList.add('rv'); el.style.setProperty('--d', (Math.min(i, 7) * .09).toFixed(2) + 's'); revealIO.observe(el); };
  V.querySelectorAll(':scope > .sec-h, :scope > .mine').forEach(el => add(el, 0));
  V.querySelectorAll('.kpis, .spaces, .steps, .books, .subjects, .lessons').forEach(g => { g.classList.add('rvg'); [...g.children].forEach(add); });
  if (document.body.classList.contains('veiled')) V.querySelectorAll('.home-hero ~ .kpis > *').forEach(el => el.style.setProperty('--d', (parseFloat(el.style.getPropertyValue('--d')) + 1.1).toFixed(2) + 's'));
  else V.querySelectorAll('.home-hero ~ .kpis > *').forEach(el => el.style.setProperty('--d', (parseFloat(el.style.getPropertyValue('--d')) + .9).toFixed(2) + 's'));
}
// écran d'ouverture : logo en douceur, puis la page se dévoile
const veil = document.getElementById('veil');
function liftVeil() { if (!veil || veil.classList.contains('out')) return; veil.classList.add('out'); document.body.classList.remove('veiled'); setTimeout(() => veil.remove(), 1000); }
if (veil) {
  let seen = false; try { seen = sessionStorage.getItem('lc-intro') === '1'; sessionStorage.setItem('lc-intro', '1'); } catch (e) {}
  // rechargement : pas d'écran d'ouverture complet, la page revient tout de suite
  try { const n = performance.getEntriesByType('navigation')[0]; if (n && n.type === 'reload') seen = true; } catch (e) {}
  // certains téléphones rechargent l'application (tirer vers le bas, mise à jour) dans une nouvelle session :
  // si l'application était ouverte il y a moins de 30 minutes, l'écran d'ouverture complet n'est pas rejoué
  try { const P = JSON.parse(localStorage.getItem('lc.place') || 'null'); if (P && Date.now() - (P.t || 0) < 30 * 60 * 1000) seen = true; } catch (e) {}
  if (!MOTION) veil.remove();
  else if (!seen) document.body.classList.add('veiled');
  else { veil.style.transition = 'opacity .25s ease, visibility .25s ease'; const vi = veil.querySelector('.vl-in'); if (vi) vi.style.animation = 'none'; }
  // le voile se lève quand la page est prête (et les polices chargées), jamais sur une page vide
  const fontsOk = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const pageOk = new Promise(res => { if (document.body.classList.contains('ready')) res(); else window.addEventListener('lc-ready', res, { once: true }); });
  Promise.all([fontsOk, pageOk]).then(() => setTimeout(liftVeil, seen ? 0 : Math.max(0, 1200 - performance.now())));
  setTimeout(liftVeil, 9000);
}
// confettis : petite fête quand une leçon est terminée ou un quiz réussi
function confetti(from) {
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  const c = document.createElement('canvas'); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight; c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
  const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : { left: W / 2, top: H / 3, width: 0, height: 0 };
  const ox = r.left + r.width / 2, oy = r.top + r.height / 2, cols = ['#23468f', '#c8962e', '#0e6b4f', '#9e2e46', '#5a3fc0', '#f0b24a'];
  const P = Array.from({ length: 90 }, () => ({ x: ox, y: oy, vx: (Math.random() - .5) * 11, vy: -Math.random() * 11 - 3, s: 4 + Math.random() * 5, a: Math.random() * 6, va: (Math.random() - .5) * .4, c: cols[Math.random() * cols.length | 0] }));
  const t0 = performance.now();
  (function frame(t) { const k = (t - t0) / 1400; g.clearRect(0, 0, W, H);
    P.forEach(p => { p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; g.save(); g.globalAlpha = Math.max(0, 1 - k); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); });
    if (k < 1) requestAnimationFrame(frame); else c.remove(); })(t0);
}
window.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => { if (state.last && location.hash.slice(1) === state.last.route) { state.last.y = Math.round(window.scrollY); state.last.at = Date.now(); save('last'); } }, 300); }, { passive: true });

// ---------- interactions
document.addEventListener('click', e => {
  const t = e.target;
  // logo de l'en-tête : retour à l'accueil, et installation de la nouvelle version s'il y en a une
  const rf = t.closest('[data-home]');
  if (rf && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); if (location.hash !== '#accueil' && location.hash !== '') location.hash = '#accueil'; else window.scrollTo({ top: 0, behavior: MOTION ? 'smooth' : 'auto' }); window.lcCheckUpdate(); return; }   // déjà sur l'accueil : on remonte, sans redessiner la page
  const nv = t.closest('[data-nav]'); if (nv) { e.preventDefault(); navGo(+nv.dataset.nav); return; }
  const back = t.closest('a[href^="#"]');
  if (back && !back.target && !back.hasAttribute('data-reload') && !e.ctrlKey && !e.metaKey && !e.shiftKey && navStack.length > 1
      && decodeURIComponent(back.getAttribute('href').slice(1)) === navStack[navStack.length - 2]) { e.preventDefault(); history.back(); return; }
  const au = t.closest('[data-audio]');
  if (au) { if (au.hasAttribute('data-verse')) au.closest('.qw')?.classList.add('open'); playAudio(JSON.parse(au.dataset.audio), au, au.dataset.fallback); return; }
  const sayB = t.closest('[data-say]');
  // bouton, paragraphe de texte anglais, ou tout texte qui a son enregistrement (mot, syllabe, réplique enregistrés) : le fichier audio est joué
  if (sayB) { speak(sayB.dataset.say, sayB.dataset.lang, sayB.classList.contains('btn') || sayB.classList.contains('sp-en') || recFor(sayB.dataset.say) ? sayB : null); return; }
  const tr = t.closest('[data-trad]');
  if (tr) { const box = tr.closest('.dialog'); const on = !box.classList.contains('show-fr'); box.classList.toggle('show-fr', on); tr.setAttribute('aria-pressed', on); return; }
  const setB = t.closest('[data-set]');
  if (setB) { const k = setB.dataset.set; let v = setB.dataset.val; if (k === 'rate') { setRate(+v); return; } state[k] = v; save(k); applyDisplay();
    setB.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === setB)); return; }
  const rs = t.closest('[data-reset]');
  if (rs) { const z = document.getElementById('reset-zone');
    if (rs.dataset.reset === 'ask') z.innerHTML = `<p><b>Effacer toute votre progression sur cet appareil ?</b> Cette action est définitive.</p><button type="button" class="btn bad small" data-reset="yes">Oui, tout effacer</button><button type="button" class="btn ghost small" data-reset="no">Annuler</button>`;
    else if (rs.dataset.reset === 'yes') { ['done', 'quiz', 'known', 'words', 'time', 'days', 'rev', 'minis'].forEach(k => { state[k] = {}; save(k); }); state.last = null; save('last'); z.innerHTML = '<p class="meta">Votre progression a été effacée.</p>'; }
    else z.innerHTML = '<button type="button" class="btn ghost small" data-reset="ask">Effacer ma progression</button>';
    return; }
  const ins = t.closest('[data-install]');
  if (ins) { installApp(); return; }
  const gs = t.closest('[data-gspace]');
  if (gs) { glossSpace = gs.dataset.gspace; document.querySelectorAll('[data-gspace]').forEach(b => b.setAttribute('aria-pressed', b === gs)); drawGlossary(document.getElementById('gsearch').value); return; }
  const aut = t.closest('[data-auth]');
  if (aut && AUTH()) { closeMenu(); if (aut.dataset.auth === 'signin' && inAppBrowser()) { inAppNotice(aut); return; } if (aut.dataset.auth === 'signin') AUTH().signIn().then(route, () => {}); else AUTH().signOut().then(() => { if (typeof setAdminCached === 'function') setAdminCached(false); location.hash = '#accueil'; route(); }); return; }
  const en = t.closest('[data-enroll]');
  if (en && AUTH()) { location.hash = '#inscription-' + en.dataset.enroll; return; }
  const sto = t.closest('[data-scrollto]');
  if (sto) { const el = document.getElementById(sto.dataset.scrollto); if (el) el.scrollIntoView({ behavior: smooth(), block: 'start' }); return; }
  if (t.closest('#totop')) { window.scrollTo({ top: 0, behavior: smooth() }); return; }
  const cpy = t.closest('[data-copy]');
  if (cpy) { const pre = cpy.closest('.pbox').querySelector('.pb-t'), txt = pre.textContent;
    const ok = () => { cpy.textContent = '✓ Copié'; setTimeout(() => { cpy.textContent = 'Copier'; }, 1800); };
    const fb = () => { const r = document.createRange(); r.selectNodeContents(pre); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); cpy.textContent = 'Texte sélectionné'; };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fb); else fb(); } catch (err) { fb(); }
    return; }
  const rel = t.closest('[data-reload]');
  if (rel && rel.getAttribute('href') === location.hash) { e.preventDefault(); route(); return; }
  const nx = t.closest('[data-next].is-locked');
  if (nx) { e.preventDefault(); const b = document.querySelector('[data-done]'), m = document.getElementById('done-msg');
    if (m) m.textContent = 'Terminez d’abord cette leçon (bouton « Marquer comme terminée ») : les leçons se suivent dans l’ordre.';
    if (b) { b.scrollIntoView({ block: 'center', behavior: 'smooth' }); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); } return; }
  const dt = t.closest('[data-done]');
  if (dt) { const k = dt.dataset.done, need = +dt.dataset.need || 0, left = need - (state.time[k] || 0), m = document.getElementById('done-msg');
    if (!state.done[k] && left > 0) {
      if (m) m.textContent = `Prenez le temps d’étudier la leçon jusqu’au bout : le temps demandé correspond à la durée de son écoute, et il reste environ ${fmtLeft(left)}. Le temps n’avance que lorsque la leçon est ouverte à l’écran et que vous la lisez ou l’écoutez ; il s’arrête dès que vous quittez la page et reprend à votre retour.`;
      dt.classList.remove('nudge'); void dt.offsetWidth; dt.classList.add('nudge'); return; }
    if (state.done[k]) { if (m) m.textContent = 'Cette leçon est terminée : elle reste ouverte pour la relire quand vous voulez.'; return; }
    if (miniNeeded(k)) { if (m) m.textContent = 'Pour terminer la leçon et passer à la suivante, réussissez le mini-exercice : toutes les réponses doivent être justes. Vous pouvez le recommencer autant de fois que nécessaire.';
      const mi = document.querySelector('.mini'); if (mi) { mi.scrollIntoView({ behavior: smooth(), block: 'start' }); mi.classList.remove('nudge'); void mi.offsetWidth; mi.classList.add('nudge'); } return; }
    state.done[k] = 1; save('done'); xpAdd(20); questAdd('lecon'); if (m) m.textContent = '';
    doneBtnState(dt); const nb = document.querySelector('[data-next]'); if (nb) nb.classList.toggle('is-locked', !state.done[k]);
    if (state.done[k]) confetti(dt); return; }
  const mk = t.closest('.mark');
  if (mk) { const card = mk.closest('.word'), id = card.dataset.wid; if (state.words[id]) delete state.words[id]; else state.words[id] = 1; save('words');
    const m = !!state.words[id]; card.classList.toggle('mastered', m); mk.setAttribute('aria-pressed', m); mk.textContent = m ? '✓ Maîtrisé' : 'Maîtrisé ?';
    const p = card.parentElement.previousElementSibling; if (p && p.dataset.wcount) updateWordCount(p); return; }
  const ropt = t.closest('.rev .opt');
  if (ropt && revRun) { const box = ropt.closest('.q'), q = revRun.qs[+box.dataset.rq]; if (!q || box.dataset.ok) return;
    box.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (+b.dataset.k === q.c) b.classList.add('right'); });
    const ok = +ropt.dataset.k === q.c; if (!ok) ropt.classList.add('wrong'); box.dataset.ok = ok ? '1' : '0'; studied(5);
    if (q.e) box.querySelector('.expl').hidden = false; revAnswer(q.id, ok); revRun.n++; if (ok) revRun.right++;
    if (revRun.n === revRun.qs.length) { const end = document.getElementById('rev-end'), more = revDue().length;
      end.innerHTML = `<b>${revRun.right} / ${revRun.n}</b> ${revRun.right === revRun.n ? '— excellent !' : '— les questions manquées reviendront.'}${more ? ` <a class="btn small" href="#revisions" data-reload="1">Nouvelle série (${more})</a>` : ' <a class="btn ghost small" href="#accueil">Terminer</a>'}`;
      end.hidden = false; if (revRun.right === revRun.n) confetti(end); }
    return; }
  const mopt = t.closest('.mini .opt');
  if (mopt) { const sec = mopt.closest('.mini'), box = mopt.closest('.q'), q = (miniGen[sec.dataset.mini] || [])[+box.dataset.mq]; if (!q) return;
    box.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (+b.dataset.k === q.c) b.classList.add('right'); });
    const ok = +mopt.dataset.k === q.c; if (!ok) mopt.classList.add('wrong'); box.dataset.ok = ok ? '1' : '0'; studied(5);
    if (!ok) { const f = findLesson(sec.dataset.mini.replace('/', '.')); revAdd(q, f ? f.s.title + ' · ' + f.l.title : 'Mini-exercice'); }
    const ex = box.querySelector('.expl'); if (ex.textContent.trim()) ex.hidden = false;
    const all = sec.querySelectorAll('.q'), done = sec.querySelectorAll('.q[data-ok]');
    if (done.length === all.length) { const r = sec.querySelectorAll('.q[data-ok="1"]').length, end = sec.querySelector('.mini-end');
      end.innerHTML = `<b>${r} / ${all.length}</b> ${r === all.length ? '— parfait, vous avez bien retenu la leçon.' : '— relisez les passages concernés, puis recommencez : il faut toutes les bonnes réponses pour valider le mini-exercice et passer à la suite.'}${r === all.length ? '' : ' <button type="button" class="btn ghost small" data-mini-again>Recommencer</button>'}`;
      end.hidden = false; if (r === all.length) { confetti(end); questAdd('mini'); if (!state.minis[sec.dataset.mini]) xpAdd(10); state.minis[sec.dataset.mini] = 1; save('minis'); const db = document.querySelector('[data-done]'); if (db) doneBtnState(db);
        end.insertAdjacentHTML('beforeend', ' <span class="ok-t">Mini-exercice validé : vous pouvez terminer la leçon.</span>'); } }
    return; }
  if (t.closest('[data-mini-again]')) { const sec = t.closest('.mini'); sec.outerHTML = viewMini(sec.dataset.mini); return; }
  if (t.closest('[data-eval-start]') && quizRun && !quizRun.started) { quizRun.started = true; quizRun.end = Date.now() + quizRun.total * 1000;
    document.getElementById('eval-start').hidden = true; document.getElementById('eval-qs').hidden = false; clearInterval(evalTimer); evalTimer = setInterval(evalTick, 500); evalTick(); return; }
  if (t.closest('[data-eval-finish]') && quizRun && quizRun.started) { const left = quizRun.qs.length - quizRun.answered;
    const b = t.closest('[data-eval-finish]');
    if (left && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = `Il reste ${left} question${left > 1 ? 's' : ''} sans réponse : toucher encore pour terminer`; return; }
    evalFinish(false); return; }
  const opt = t.closest('#eval-qs .opt');
  if (opt && quizRun && quizRun.started && !quizRun.over) { const box = opt.closest('.q'), n = +box.dataset.q;
    if (quizRun.picks[n] !== undefined) return;
    quizRun.picks[n] = +opt.dataset.k; quizRun.answered++; studied(5);
    box.querySelectorAll('.opt').forEach(b => { b.disabled = true; }); opt.classList.add('picked'); box.classList.add('done-q');
    const N = quizRun.qs.length; document.getElementById('qbar').style.width = (quizRun.answered / N * 100) + '%';
    document.getElementById('qs-t').textContent = `${quizRun.answered} / ${N} réponses`; document.querySelector('#etimer span').textContent = `${quizRun.answered} / ${N} réponses`; document.getElementById('qs-bar').style.width = (quizRun.answered / N * 100) + '%';
    if (quizRun.answered === N) evalFinish(false);
    return; }
  if (t.closest('#cardface') && flashRun) { flashRun.flipped = !flashRun.flipped; flashRun.anim = 'show'; drawFlash(); return; }
  const fb = t.closest('[data-flash]');
  if (fb && flashRun) { const idx = flashRun.deck[flashRun.pos], key = flashRun.s.id + ':' + idx;
    if (fb.dataset.flash === '1') state.known[key] = 1; else delete state.known[key]; save('known');
    flashRun.pos++; flashRun.flipped = false; flashRun.anim = 'next'; drawFlash(); return; }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'cardface') { e.preventDefault(); flashRun.flipped = !flashRun.flipped; flashRun.anim = 'show'; drawFlash(); const c = document.getElementById('cardface'); if (c) c.focus(); } });

// ---------- installation de l'application
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; const b = document.getElementById('install-btn'); if (b) b.hidden = false; });
window.addEventListener('appinstalled', () => { deferredInstall = null; const b = document.getElementById('install-btn'); if (b) b.hidden = true; });
function installApp() {
  const msg = document.getElementById('install-msg');
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (standalone) { if (msg) msg.textContent = 'Lisân Campus est déjà installé sur cet appareil.'; return; }
  if (deferredInstall) { deferredInstall.prompt(); deferredInstall.userChoice.finally(() => { deferredInstall = null; }); return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const t = ios ? 'Sur iPhone : touchez le bouton Partager de Safari, puis « Sur l’écran d’accueil ».' : 'Ouvrez le menu ⋮ de Chrome, puis « Installer l’application » (ou « Ajouter à l’écran d’accueil »).';
  if (msg) msg.textContent = t; else alertInline(t);
}
function alertInline(t) { const n = document.getElementById('ios-help'); if (n) { n.querySelector('.notice').textContent = t; n.hidden = false; } }

// ---------- démarrage
applyDisplay();
if (!synth) setTimeout(showNoVoice, 0);
// La page s'affiche tout de suite ; on n'attend la connexion Google que si l'élève était connecté
// lors de sa dernière visite (au plus 7 secondes), pour ne pas lui montrer des leçons verrouillées.
let booted = false;
// Rechargement (tirer vers le bas, bouton Actualiser) : on revient sur la page et à l'endroit où l'on était,
// même si le téléphone recharge l'adresse de départ de l'application sans l'ancre de la page.
const isReload = (() => { try { const n = performance.getEntriesByType('navigation')[0]; return n ? n.type === 'reload' : performance.navigation.type === 1; } catch (e) { return false; } })();
// La page en cours et la position sont gardées sur l'appareil (localStorage, car certains téléphones rechargent
// l'application dans une nouvelle session) ; elles sont rétablies au rechargement, après une mise à jour et à la
// réouverture de l'application (jusqu'à 7 jours après) : l'application reprend là où l'on s'était arrêté.
const PLACE_TTL = 7 * 24 * 3600 * 1000;
const keepPlace = () => { try { if (location.hash) localStorage.setItem('lc.place', JSON.stringify({ h: location.hash, y: Math.round(scrollY), t: Date.now() })); } catch (e) {} };
window.addEventListener('pagehide', keepPlace);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keepPlace(); });
window.addEventListener('hashchange', () => setTimeout(keepPlace, 400));
let placeTimer = null; window.addEventListener('scroll', () => { clearTimeout(placeTimer); placeTimer = setTimeout(keepPlace, 800); }, { passive: true });
function restorePlace() {
  let P = null; try { P = JSON.parse(localStorage.getItem('lc.place') || 'null'); } catch (e) {}
  if (!P || !P.h || Date.now() - (P.t || 0) > PLACE_TTL) return null;
  const here = location.hash;
  // rechargement ou réouverture sans page précise (adresse de départ) : on revient où l'on était
  if ((!here || (here === '#accueil' && isReload)) && P.h !== here) history.replaceState(null, '', P.h);
  return P.h === location.hash ? P.y : null;
}
let bootUid = null;
function boot() { if (booted) return; booted = true; const y = restorePlace(); bootUid = LA && LA.user && LA.user() ? LA.user().uid : null;
  route(); document.body.classList.add('ready'); window.dispatchEvent(new Event('lc-ready'));
  if (y && !location.hash.startsWith('#l-')) setTimeout(() => scrollTo(0, y), 60);
  setTimeout(keepPlace, 500); }
const LA = window.LisanAuth;
if (LA && LA.ready) {
  // page affichée tout de suite si l'on connaît l'élève (dernière visite) ou s'il n'était pas connecté ;
  // on ne la redessine à la réponse de Google que si l'élève n'est pas celui que l'on croyait
  if (!LA.likely || LA.user()) boot();
  const sameUser = () => (LA.user() ? LA.user().uid : null) === bootUid;
  LA.ready.then(() => { if (!booted) boot(); else if (!sameUser() || /^#(admin|certificat-|profil|inscription-)/.test(location.hash)) route(); if (typeof probeAdmin === 'function') probeAdmin(); setTimeout(merciCheck, 4000); }, boot);
  setTimeout(boot, 7000);
} else boot();

// ---------- tirer pour actualiser
// Comme dans les applications : on tire la page vers le bas depuis le haut, le logo apparaît et tourne.
// La page ne change pas d'adresse et ne revient jamais à l'accueil. S'il existe une nouvelle version du site,
// elle est rechargée sans écran d'ouverture ni animation, à la même page et au même endroit ; sinon rien ne bouge.
(function () {
  const el = document.getElementById('ptr'), root = document.documentElement;
  if (!el) return;
  const arc = el.querySelector('.ptr-arc'), svg = el.querySelector('svg'), LEN = 132, MAX = 120, ARM = 72;
  const head = document.querySelector('header.top');
  const place = () => { const b = head ? head.getBoundingClientRect().bottom : 0; el.style.top = Math.max(8, Math.round(b) + 14) + 'px'; };
  // empreinte des fichiers du site : elle change quand une nouvelle version est publiée
  const files = [...document.querySelectorAll('script[src], link[rel="stylesheet"][href]')].map(n => n.getAttribute('src') || n.getAttribute('href'))
    .filter(u => u && !/^(https?:)?\/\//.test(u));
  // chaque requête est abandonnée au bout de 4 secondes : un réseau lent ne bloque jamais le logo qui tourne
  const tfetch = (u, o) => { const c = window.AbortController ? new AbortController() : null; const t = setTimeout(() => c && c.abort(), 4000);
    return fetch(u, Object.assign({ signal: c ? c.signal : undefined }, o)).finally(() => clearTimeout(t)); };
  const within = (p, ms, v) => Promise.race([p, new Promise(r => setTimeout(() => r(v), ms))]);
  const one = async u => {
    try {
      const r = await tfetch(u, { method: 'HEAD', cache: 'no-store' });
      const k = r.ok && (r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length'));
      if (k) return k;
    } catch (e) {}
    try { const t = await (await tfetch(u, { cache: 'no-store' })).text(); let h = 5381; for (let i = 0; i < t.length; i += 7) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return t.length + ':' + h; }
    catch (e) { return null; }
  };
  const sign = async () => { const p = await Promise.all(files.map(one)); return p.some(x => x === null) ? null : p.join('|'); };
  let base = null; const baseline = () => { if (base) return base; base = sign(); return base; };
  setTimeout(() => (window.requestIdleCallback || setTimeout)(() => baseline()), 4000);
  // retour après une actualisation : même page, même position, sans écran d'ouverture ni animation
  const unback = () => { root.classList.remove('ptr-back'); el.classList.remove('ready', 'spin'); try { sessionStorage.removeItem('lc-ptr'); } catch (e) {} };
  if (root.classList.contains('ptr-back')) setTimeout(unback, 6000);   // garde-fou : jamais de logo qui tourne sans fin
  function settle() {
    try { if (root.classList.contains('lc-quick')) still(); } catch (e) {}
    if (!root.classList.contains('ptr-back')) return;
    let y = 0; try { y = +sessionStorage.getItem('lc-ptr-y') || 0; sessionStorage.removeItem('lc-ptr'); sessionStorage.removeItem('lc-ptr-y'); } catch (e) {}
    try { still(); } catch (e) {}
    if (y) { scrollTo(0, y); requestAnimationFrame(() => scrollTo(0, y)); setTimeout(() => scrollTo(0, y), 120); }
    place(); el.classList.add('ready');
    setTimeout(() => { el.classList.add('go'); root.classList.remove('ptr-back'); el.classList.remove('ready'); }, 450);
    setTimeout(() => el.classList.remove('go'), 900);
  }
  // fige la page affichée : aucune animation d'entrée (flou, glissement) sur un contenu déjà vu
  function still() {
    V.querySelectorAll('.rv').forEach(n => { n.style.transition = 'none'; n.classList.add('in'); });
    V.querySelectorAll('img').forEach(n => n.classList.add('ok'));
    [V, ...V.querySelectorAll('*')].forEach(n => { const a = getComputedStyle(n).animationName; if (a && a !== 'none') n.style.animation = 'none'; });
  }
  if (document.body.classList.contains('ready')) settle(); else window.addEventListener('lc-ready', () => settle(), { once: true });
  // le geste
  let y0 = null, x0 = 0, pull = 0, active = false, busy = false, may = false;
  const menuOpen = () => document.body.classList.contains('menu-open') || document.body.classList.contains('veiled');
  const field = t => t && t.closest && t.closest('input, textarea, select, [contenteditable], dialog, .modal');
  const innerScrolled = t => { for (let n = t; n && n !== document.body && n !== root; n = n.parentElement) { if (n.scrollTop > 0) return true; } return false; };
  const show = p => {
    const k = Math.min(1, p / ARM);
    el.style.transform = `translateY(${Math.round(p - 90)}px) scale(${(.7 + .3 * k).toFixed(3)})`;
    el.style.opacity = Math.min(1, p / 40).toFixed(2);
    arc.style.strokeDashoffset = (LEN - LEN * .82 * k).toFixed(1);
    svg.style.transform = `rotate(${Math.round(-90 + p * 2.4)}deg)`;
    el.classList.toggle('armed', p >= ARM);
  };
  const reset = () => { el.classList.add('go'); el.classList.remove('spin', 'armed', 'ready'); el.style.transform = ''; el.style.opacity = ''; arc.style.strokeDashoffset = ''; svg.style.transform = '';
    setTimeout(() => el.classList.remove('go'), 350); };
  const atTop = () => (window.scrollY || root.scrollTop || 0) <= 0;
  // toute traction vers le bas en haut de page est prise en charge ici, dès le premier mouvement du doigt :
  // l'actualisation du navigateur (qui rechargeait tout et ramenait à l'accueil) ne se déclenche plus
  document.addEventListener('touchstart', e => {
    y0 = null; active = false; pull = 0;
    if (e.touches.length !== 1 || !atTop() || innerScrolled(e.target)) return;
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX;
    may = !busy && !menuOpen() && !field(e.target);
  }, { passive: true, capture: true });
  document.addEventListener('touchmove', e => {
    if (y0 === null) return;
    const dy = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
    if (!active) {
      if (dy < 0 || !atTop()) { y0 = null; return; }                 // le doigt monte : défilement normal
      if (Math.abs(dx) > dy) { if (Math.abs(dx) > 8) y0 = null; return; } // geste horizontal
      if (e.cancelable) e.preventDefault();                           // bloque l'actualisation du navigateur
      if (!may || dy < 6) return;
      active = true; place(); el.classList.remove('go');
    }
    if (e.cancelable) e.preventDefault();
    pull = Math.min(MAX, Math.max(0, (dy - 6) * .55));
    show(pull);
  }, { passive: false, capture: true });
  const end = () => {
    if (y0 === null) return; y0 = null;
    if (!active) return; active = false;
    if (pull >= ARM) refresh(); else reset();
  };
  document.addEventListener('touchend', end, { passive: true, capture: true });
  document.addEventListener('touchcancel', () => { if (active) { active = false; y0 = null; reset(); } }, { passive: true });
  async function refresh() {
    busy = true; el.classList.add('go', 'spin'); el.style.transform = ''; el.style.opacity = ''; arc.style.strokeDashoffset = ''; svg.style.transform = '';
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
    const t0 = Date.now(); let over = false;
    const stop = () => { if (over) return; over = true; el.classList.add('ready'); setTimeout(() => { reset(); busy = false; }, 380); };
    const guard = setTimeout(stop, 10000);                     // dans tous les cas, le logo s'arrête au bout de 10 secondes
    let changed = false;
    try {
      const [a, b] = await within(Promise.all([baseline(), sign()]), 6000, [null, null]);
      changed = !!(a && b && a !== b); if (!a) base = null;
      if (!changed && window.lcSWNew) changed = await within(window.lcSWNew(), 6000, false);
    } catch (e) {}
    // une seule actualisation par minute : si la nouvelle version vient d'être chargée, on ne recharge pas encore
    let recent = false; try { recent = Date.now() - (+sessionStorage.getItem('lc-ptr-last') || 0) < 60000; } catch (e) {}
    const wait = Math.max(0, 750 - (Date.now() - t0));
    setTimeout(async () => {
      if (over) return;
      if (changed && !recent && navigator.onLine !== false) {
        if (window.lcSWReady) await within(window.lcSWReady(), 5000, false);   // la nouvelle version est installée avant le rechargement
        clearTimeout(guard); over = true;
        try { keepPlace(); sessionStorage.setItem('lc-ptr', String(Date.now())); sessionStorage.setItem('lc-ptr-last', String(Date.now())); sessionStorage.setItem('lc-ptr-y', String(Math.round(scrollY))); sessionStorage.setItem('lc-sw-reload', String(Date.now())); } catch (e) {}
        location.reload(); return;
      }
      clearTimeout(guard); stop();
    }, wait);
  }
  window.addEventListener('resize', place, { passive: true });
})();
