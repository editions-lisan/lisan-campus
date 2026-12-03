// Document de cours « Anglais juridique » : préparation à la composition, la présentation de soi sur le modèle
// du cours (YAO Abigail), les onze unités du site (data/droit.js, M_EN) et le sujet d'examen corrigé.
// Utilisé par build_cours.js (id « en »).
const fs = require('fs'), path = require('path'), vm = require('vm');
const SITE = path.join(__dirname, '../../site');
const ctx = { window: {}, console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(SITE, 'data/droit.js'), 'utf8') + ';this.E=M_EN;this.W=WORDS;', ctx);
const E = ctx.E, W = ctx.W;

// ---------- schémas (HTML mis en pages par build_cours.js)
const em = c => `<i class="em" data-e="${c}"></i>`;
const grid = (cls, items) => `<div class="eg ${cls}">${items.map(([e, t, d], i) => `<div class="egi"><div class="egn">${em(e)}<span>${cls === 'stairs' ? i + 1 : ''}</span></div><p class="egt">${t}</p>${d ? `<p class="egd">${d}</p>` : ''}</div>`).join('')}</div>`;
const SIX = grid('six', [
  ['📜', 'Definition of law', 'Qu\'est-ce que le droit ?'], ['🗂', 'Types of law', 'Les branches, trois définies'],
  ['🏛', 'The constitution', 'La loi suprême de l\'État'], ['🌟', 'Importance of law', 'À quoi sert le droit ?'],
  ['🤔', 'Law and morality', 'Ton avis, argumenté'], ['🙋🏾', 'Introducing yourself', 'La présentation : à coup sûr'],
]);
const STAIRS = grid('stairs', [
  ['👋', 'Greeting', 'Saluer'], ['🤝', 'Thanks', 'Remercier'], ['📛', 'Identity', 'Nom et origine'], ['🎓', 'Profile', 'Études, qualités'],
  ['❤', 'Values & hobbies', 'Valeurs, loisirs'], ['🎯', 'Goals', 'Projet'], ['✅', 'Closing', 'Conclure'],
]);
const CHARAC = grid('five', [
  ['📜', 'Rules', 'des règles de conduite'], ['🏛', 'Authority', 'posées par une autorité légitime'], ['🛡', 'Enforcement', 'appliquées par les tribunaux'],
  ['⚖', 'Justice', 'pour l\'équité et les droits'], ['🚫', 'Sanctions', 'violer la loi est puni'],
]);
const TREE = `<div class="tree"><div class="troot">${em('⚖')} LAW</div><div class="tcols">
  <div class="tcol"><p class="th">Public law <small>l'État agit</small></p><p class="tn">${em('🏛')} Constitutional law</p><p class="tn">${em('🏢')} Administrative law</p><p class="tn">${em('🚫')} Criminal law</p></div>
  <div class="tcol"><p class="th">Private law <small>entre particuliers</small></p><p class="tn">${em('🤝')} Civil law</p><p class="tn">${em('💼')} Business law</p><p class="tn">${em('👪')} Family law</p></div>
  <div class="tcol"><p class="th">International law <small>entre États</small></p><p class="tn">${em('🌍')} Public international law</p><p class="tn">${em('📜')} Treaties</p></div></div></div>`;

// ---------- le texte modèle
const FR = ['Bonjour à tous.', 'Tout d\'abord, je voudrais vous remercier de me donner l\'occasion de me présenter.', 'Je m\'appelle YAO Abigail.',
  'Je viens de Côte d\'Ivoire, un beau pays d\'Afrique de l\'Ouest.', 'Je suis une professionnelle dans mon domaine, et je m\'intéresse beaucoup à la communication, aux langues et à la coopération internationale.',
  'Je suis une personne motivée, ambitieuse et travailleuse, qui aime acquérir de nouvelles compétences.', 'Je crois en l\'importance de l\'éducation, du travail d\'équipe, du respect et de la diversité culturelle.',
  'Pendant mon temps libre, j\'aime lire sur les idées nouvelles.', 'Mon objectif est de continuer à améliorer mes connaissances et mes compétences, de nouer des relations professionnelles enrichissantes et de contribuer positivement à ma communauté.',
  'Merci de votre attention.', 'C\'est un plaisir de faire votre connaissance à tous.'];
const STEP = [['1', 'Greeting', [0]], ['2', 'Thanks', [1]], ['3', 'Identity', [2, 3]], ['4', 'Profile', [4, 5]], ['5', 'Values & hobbies', [6, 7]], ['6', 'Goals', [8]], ['7', 'Closing', [9, 10]]];
const MODEL = STEP.map(([n, s, ix]) => [`**${n}. ${s}**`, ix.map(i => `*${W.text[i].text}*`).join(' '), ix.map(i => FR[i]).join(' ')]);

const PRES = [
  { id: 'pmodel', title: 'Le texte modèle du cours : YAO Abigail', body: [
    { illus: 'presentation', cap: 'Introducing yourself: seven steps, always in the same order' },
    { p: 'C\'est l\'exercice qui revient le plus : à l\'oral comme à l\'écrit, on vous demande de **vous présenter**. Le cours en donne un modèle, la présentation de **YAO Abigail**. Apprenez-le par cœur : il vous donne la structure, les tournures et le ton. Il suffit ensuite de remplacer ses informations par les vôtres.' },
    { raw: STAIRS },
    { table: { h: ['Étape', 'Le texte de YAO Abigail', 'Traduction'], r: MODEL } },
    { box: 'Le texte ne dure qu\'une minute, mais il coche toutes les cases : il **salue**, il **remercie**, il **identifie**, il **décrit** (profil, qualités, valeurs, loisirs), il **projette** (objectif) et il **conclut**. Le correcteur cherche exactement ces étapes : sautez-en une, et vous perdez des points.', title: 'Pourquoi ce modèle fonctionne', kind: 'cle' },
  ] },
  { id: 'petapes', title: 'Les sept étapes et leurs variantes', body: [
    { p: 'Pour chaque étape, la phrase du modèle (en gras) et d\'autres tournures correctes, pour ne pas réciter mot pour mot et pour vous adapter : à l\'oral devant la classe, à l\'écrit, ou face à un jury.' },
    { table: { h: ['Étape', 'Ce que vous pouvez dire'], r: [
      ['👋 **1. Greeting**', '**Good morning, everyone.** · Good afternoon, ladies and gentlemen. · Good morning, sir / madam (face à un examinateur).'],
      ['🤝 **2. Thanks**', '**First of all, I would like to thank you for giving me the opportunity to introduce myself.** · Thank you for having me. · It is an honor for me to speak in front of you.'],
      ['📛 **3. Identity**', '**My name is… I\'m from…** · I come from Bouaké, in the centre of Côte d\'Ivoire. · I live in Abidjan, in Cocody. · I am nineteen years old.'],
      ['🎓 **4. Profile**', '**I am a first-year law student at the Muslim University of Africa.** · I chose law because I want to defend people\'s rights. · My favorite subject is constitutional law. · I\'m a motivated, ambitious and hardworking person.'],
      ['❤ **5. Values & hobbies**', '**I believe in the importance of education, teamwork and respect.** · I believe in justice and honesty. · **In my free time, I enjoy reading.** · I like playing football and listening to music.'],
      ['🎯 **6. Goals**', '**My goal is to…** become a judge / a lawyer / a notary / a legal adviser. · In the future, I would like to work for an international organization. · I hope to contribute to justice in my country.'],
      ['✅ **7. Closing**', '**Thank you for your attention. It is a pleasure to meet you all.** · I am ready to answer your questions.'],
    ] } },
    { box: '*I am* + âge : **I am nineteen (years old)**, jamais *I have nineteen years*. Devant un métier, l\'article : **a** judge, **a** lawyer, **an** attorney. Les adjectifs ne prennent pas de *s* : *motivated and hardworking people*.', title: 'Trois règles qui sauvent des points', kind: 'piege' },
  ] },
  { id: 'pmodeles', title: 'Deux présentations d\'étudiants en droit', body: [
    { p: 'Voici le modèle appliqué à deux étudiants de première année. Chaque présentation suit les sept étapes ; lisez-les à voix haute, puis écrivez la vôtre sur le même patron.' },
    { h: 'Version 1 · KONÉ Awa, à l\'oral devant la classe (une minute)' },
    { enstory: [
      ['*Good morning, everyone. First of all, I would like to thank you for giving me the opportunity to introduce myself.*', 'Bonjour à tous. Tout d\'abord, je voudrais vous remercier de me donner l\'occasion de me présenter.'],
      ['*My name is KONÉ Awa. I\'m from Bouaké, in the centre of Côte d\'Ivoire, but I live in Abidjan, in Cocody. I am nineteen years old.*', 'Je m\'appelle KONÉ Awa. Je viens de Bouaké, au centre de la Côte d\'Ivoire, mais j\'habite à Abidjan, à Cocody. J\'ai dix-neuf ans.'],
      ['*I am a first-year law student at the Muslim University of Africa. I chose law because I want to defend people\'s rights. I\'m a motivated, honest and hardworking person who enjoys learning new things.*', 'Je suis étudiante en première année de droit à l\'Université Musulmane Africaine. J\'ai choisi le droit parce que je veux défendre les droits des personnes. Je suis une personne motivée, honnête et travailleuse, qui aime apprendre de nouvelles choses.'],
      ['*I believe in justice, respect and education. In my free time, I enjoy reading and playing basketball.*', 'Je crois en la justice, au respect et à l\'éducation. Pendant mon temps libre, j\'aime lire et jouer au basket.'],
      ['*My goal is to become a judge and to contribute to a fair justice system in my country. Thank you for your attention. It is a pleasure to meet you all.*', 'Mon objectif est de devenir juge et de contribuer à une justice équitable dans mon pays. Merci de votre attention. C\'est un plaisir de faire votre connaissance à tous.'],
    ] },
    { h: 'Version 2 · TRAORÉ Moussa, face à un jury' },
    { enstory: [
      ['*Good morning, ladies and gentlemen. Thank you for giving me the opportunity to introduce myself.*', 'Bonjour, mesdames et messieurs. Merci de me donner l\'occasion de me présenter.'],
      ['*My name is TRAORÉ Moussa. I come from Korhogo, in the north of Côte d\'Ivoire. I speak French, Dioula and a little English.*', 'Je m\'appelle TRAORÉ Moussa. Je viens de Korhogo, dans le nord de la Côte d\'Ivoire. Je parle le français, le dioula et un peu l\'anglais.'],
      ['*I am a first-year law student. My favorite subject is constitutional law, because it explains how the State works. I am a curious and ambitious person, and I like working in a team.*', 'Je suis étudiant en première année de droit. Ma matière préférée est le droit constitutionnel, parce qu\'il explique comment fonctionne l\'État. Je suis une personne curieuse et ambitieuse, et j\'aime travailler en équipe.'],
      ['*I believe in honesty and in the rule of law. In my free time, I play football and I follow the news.*', 'Je crois en l\'honnêteté et en l\'État de droit. Pendant mon temps libre, je joue au football et je suis l\'actualité.'],
      ['*In the future, I would like to become a lawyer and to help people who cannot afford legal advice. Thank you for your attention.*', 'Plus tard, j\'aimerais devenir avocat et aider les personnes qui n\'ont pas les moyens de payer un conseil juridique. Merci de votre attention.'],
    ] },
    { h: 'À toi de jouer : ta fiche de présentation' },
    { table: { h: ['Étape', 'Complète avec tes informations'], r: [
      ['1 · 2', '*Good morning, everyone. First of all, I would like to thank you for giving me the opportunity to introduce myself.*'],
      ['3', '*My name is …………… I\'m from …………… I live in …………… I am …………… years old.*'],
      ['4', '*I am a first-year law student at …………… I chose law because …………… I\'m a …………… and …………… person.*'],
      ['5', '*I believe in …………… In my free time, I enjoy ……………*'],
      ['6', '*My goal is to become ……………*'],
      ['7', '*Thank you for your attention. It is a pleasure to meet you all.*'],
    ] } },
  ] },
  { id: 'pprono', title: 'Bien prononcer et éviter les fautes', body: [
    { p: 'Les mots du texte modèle, avec leur prononciation figurée (américaine) : les MAJUSCULES marquent la syllabe accentuée, « â » se dit comme dans « pâte », « eu » est bref, « ii » et « ou » sont longs.' },
    { words: 'pres' },
    { h: 'Les fautes qui coûtent des points' },
    { table: { h: ['❌ À ne pas dire', '✅ À dire', 'Pourquoi'], r: [
      ['I have nineteen years.', '**I am** nineteen (years old).', 'L\'âge se dit avec *to be*.'],
      ['I am study law.', 'I **study** law. / I **am studying** law.', 'Présent simple ou *be* + *-ing*, pas les deux.'],
      ['I am student.', 'I am **a** student.', 'Article devant un nom de métier ou de statut.'],
      ['I am agree with you.', 'I **agree** with you.', '*Agree* est un verbe.'],
      ['I live at Cocody.', 'I live **in** Cocody.', '*In* devant une ville, un quartier, un pays.'],
      ['My name\'s is Awa.', 'My name **is** Awa. / My **name\'s** Awa.', '*Name\'s* contient déjà *is*.'],
      ['I want to become lawyer.', 'I want to become **a** lawyer.', 'Même règle de l\'article.'],
      ['He study law.', 'He stud**ies** law.', '3e personne du singulier : *-s*, *-es*, *-ies*.'],
      ['Since two years.', '**For** two years.', '*For* + durée ; *since* + point de départ (*since 2025*).'],
    ] } },
    { box: 'Parlez lentement, regardez votre public, souriez. Marquez une pause après chaque étape. Si vous oubliez un mot, reformulez simplement : *I mean…* Le correcteur note la **structure**, la **correction** et la **clarté**, pas l\'accent.', title: 'À l\'oral', kind: 'cle' },
  ] },
];

// ---------- préparation et sujet corrigé
const AVANT = { id: 'avant', title: 'Avant la composition : ce qui tombe', body: [
  { p: 'La composition d\'anglais juridique reprend chaque année les mêmes thèmes : la **définition du droit**, ses **branches**, la **constitution**, l\'**importance du droit**, le lien entre **droit et morale**, et surtout la **présentation de soi**. Ce support vous y prépare en trois temps : la présentation (première partie), les onze unités du cours (deuxième partie), puis le sujet d\'examen corrigé (troisième partie).' },
  { raw: SIX },
  { ol: [
    '**Reprenez les mots de la question** pour commencer votre réponse : *What is law?* → *Law is…*',
    '**Écrivez des phrases complètes**, courtes et correctes : sujet, verbe, complément.',
    '**Utilisez les définitions du cours** : elles sont attendues mot pour mot (unité 2).',
    '**Structurez** avec des connecteurs : *First, Second, Finally ; For example ; However ; In my opinion ; In conclusion.*',
    '**Relisez** : le *-s* de la 3e personne, les articles *a / an / the*, les majuscules (*the State, the Constitution*).',
  ] },
] };

const SUJET = { id: 'sujet', title: 'Le sujet : Final English test', body: [
  { p: '*Sujet de composition d\'anglais juridique, Licence 1 Droit. Répondez en anglais.*' },
  { ol: [
    'What is the definition of law?',
    'Tell me about the types of law, defining three of them.',
    'How can you explain the constitution?',
    'Try to define the importance of law.',
    'In your opinion, does law have to be in accordance with morality?',
    'Tell me about the most important elements when introducing yourself.',
  ] },
  { box: 'Le sujet original écrit *« According to you do law have to be… »* : la forme correcte est **« does law have to be… »** (*law* est singulier, donc *does*). De même, *« defining three of them »* et non *« three of it »*. Ne recopiez jamais une faute de l\'énoncé dans votre réponse.', title: 'Attention à l\'énoncé', kind: 'piege' },
] };

const ans = (q, en, fr, tip) => [{ h: q }, { enstory: en.map((e, i) => [e, fr[i]]) }, ...(tip ? [{ box: tip, title: 'Ce qui rapporte des points', kind: 'cle' }] : [])];
const CORR = { id: 'corrige', title: 'Le corrigé : réponses modèles', body: [
  { p: 'Pour chaque question, une réponse modèle en anglais, sa traduction, et ce que le correcteur attend. Les phrases en gras reprennent le cours : apprenez-les.' },
  ...ans('1. What is the definition of law?',
    ['**Law is a system of rules and regulations established and enforced by the State or other legitimate authorities to regulate human behavior, maintain order in society, protect individual rights and ensure justice.**', 'In simple words, law is a set of rules that people must obey in a society. Breaking the law may result in penalties or other legal consequences.'],
    ['Le droit est un système de règles et de règlements établis et appliqués par l\'État ou par d\'autres autorités légitimes, pour encadrer le comportement humain, maintenir l\'ordre dans la société, protéger les droits individuels et garantir la justice.', 'En termes simples, le droit est un ensemble de règles auxquelles chacun doit obéir dans une société. Violer la loi peut entraîner des sanctions ou d\'autres conséquences juridiques.'],
    'La définition du cours (unité 2), puis une reformulation simple et l\'idée de **sanction**. Citez les caractères : *rules, authority, enforcement, justice, sanctions*.'),
  { raw: CHARAC },
  ...ans('2. Tell me about the types of law, defining three of them.',
    ['There are many types of law. The main division is between **public law**, which concerns the State, and **private law**, which concerns relations between individuals. Here are three types of law:', '**Criminal law deals with crimes and their punishment.** For example, theft and murder are crimes, and the State prosecutes the offender.', '**Civil law deals with disputes between individuals or organizations**, for example about a contract, a property or a divorce.', '**Constitutional law governs the structure and powers of the State.** It organizes the President, the Government and Parliament, and protects fundamental rights.', 'There are also administrative law, which regulates the activities of government authorities, and international law, which governs relations between States.'],
    ['Il existe de nombreuses branches du droit. La grande division oppose le **droit public**, qui concerne l\'État, et le **droit privé**, qui concerne les relations entre particuliers. Voici trois branches :', 'Le droit pénal traite des crimes et de leur punition. Par exemple, le vol et le meurtre sont des crimes, et l\'État poursuit leur auteur.', 'Le droit civil traite des litiges entre particuliers ou organisations, par exemple à propos d\'un contrat, d\'un bien ou d\'un divorce.', 'Le droit constitutionnel régit la structure et les pouvoirs de l\'État. Il organise le Président, le Gouvernement et le Parlement, et protège les droits fondamentaux.', 'Il existe aussi le droit administratif, qui encadre l\'action des autorités publiques, et le droit international, qui régit les relations entre États.'],
    'La question demande **trois** définitions : donnez-en trois complètes, avec un exemple chacune, puis citez les autres branches. Commencez par la division *public law / private law*.'),
  { raw: TREE },
  ...ans('3. How can you explain the constitution?',
    ['**A constitution is the supreme law of a country.** It sets out the structure of the State, the powers of its institutions (the President, the Government, Parliament and the courts) and the fundamental rights and duties of citizens.', 'All other laws must respect the constitution. In Côte d\'Ivoire, the Constitutional Council checks that laws comply with it.', 'A constitution can be **written (codified)**, like the Constitution of Côte d\'Ivoire of 8 November 2016, revised in 2020 and 2023, or **uncodified**, like the constitution of the United Kingdom, which is found in statutes, common law and constitutional conventions.'],
    ['Une constitution est la loi suprême d\'un pays. Elle fixe la structure de l\'État, les pouvoirs de ses institutions (le Président, le Gouvernement, le Parlement et les juridictions) et les droits et devoirs fondamentaux des citoyens.', 'Toutes les autres lois doivent la respecter. En Côte d\'Ivoire, le Conseil constitutionnel vérifie que les lois y sont conformes.', 'Une constitution peut être écrite (codifiée), comme la Constitution ivoirienne du 8 novembre 2016, révisée en 2020 et en 2023, ou non codifiée, comme celle du Royaume-Uni, qui se trouve dans des lois, dans la common law et dans des conventions constitutionnelles.'],
    'Trois idées : **loi suprême**, **contenu** (institutions et droits), **forme** (écrite ou non codifiée), avec l\'exemple ivoirien.'),
  ...ans('4. Try to define the importance of law.',
    ['Law is very important for society. **First**, it maintains **order and peace**: without rules, the strongest would dominate the weakest.', '**Second**, it **protects our rights and freedoms**, our property and our safety. **Third**, it allows people to **settle disputes** peacefully before the courts instead of using violence.', '**Finally**, it **limits the power** of rulers: under the rule of law, the State itself must obey the law. It also gives people and businesses the security they need to make contracts and to invest.'],
    ['Le droit est très important pour la société. D\'abord, il maintient l\'ordre et la paix : sans règles, le plus fort dominerait le plus faible.', 'Ensuite, il protège nos droits et nos libertés, nos biens et notre sécurité. De plus, il permet de régler les litiges pacifiquement devant les tribunaux plutôt que par la violence.', 'Enfin, il limite le pouvoir des gouvernants : dans un État de droit, l\'État lui-même doit obéir à la loi. Il donne aussi aux personnes et aux entreprises la sécurité dont elles ont besoin pour contracter et investir.'],
    'Une réponse **en plusieurs points**, annoncés par *First, Second, Third, Finally*. Reprenez le cours : *Law aims to protect rights and promote fairness.*'),
  ...ans('5. In your opinion, does law have to be in accordance with morality?',
    ['In my opinion, law **should** be in accordance with morality, because a just law is more easily accepted and obeyed. Many legal rules are also moral rules: do not kill, do not steal, keep your promises.', '**However**, law and morality are **not the same**. Morality concerns our conscience, and its sanction is internal (remorse) or social. Law is made by the State and enforced by the courts.', 'Some legal rules are morally neutral, like driving on the right, and some moral duties are not legal obligations, like gratitude. **In conclusion**, law should respect fundamental moral values, but it cannot impose all of morality.'],
    ['À mon avis, le droit devrait être conforme à la morale, car une loi juste est plus facilement acceptée et respectée. Beaucoup de règles juridiques sont aussi des règles morales : ne pas tuer, ne pas voler, tenir ses promesses.', 'Cependant, le droit et la morale ne se confondent pas. La morale concerne notre conscience, et sa sanction est intérieure (le remords) ou sociale. Le droit est fait par l\'État et appliqué par les tribunaux.', 'Certaines règles juridiques sont moralement neutres, comme rouler à droite, et certains devoirs moraux ne sont pas des obligations juridiques, comme la gratitude. En conclusion, le droit doit respecter les valeurs morales fondamentales, mais il ne peut pas imposer toute la morale.'],
    'C\'est une question d\'**opinion** : donnez votre avis (*In my opinion*), nuancez (*However*), concluez (*In conclusion*). Deux exemples suffisent.'),
  ...ans('6. Tell me about the most important elements when introducing yourself.',
    ['When you introduce yourself, you should follow seven steps. **First**, you greet your audience: *Good morning, everyone.* **Second**, you thank them for the opportunity to speak.', '**Then**, you give your **identity**: your name, where you come from and where you live. **Next**, you present your **profile**: your studies and your qualities, for example: *I am a first-year law student. I\'m a motivated and hardworking person.*', 'After that, you talk about your **values** and your **hobbies**: *I believe in justice. In my free time, I enjoy reading.* You also explain your **goal**: *My goal is to become a judge.* **Finally**, you close politely: *Thank you for your attention. It is a pleasure to meet you all.*'],
    ['Quand on se présente, on suit sept étapes. D\'abord, on salue son public : « Bonjour à tous. » Ensuite, on le remercie de nous donner la parole.', 'Puis on donne son identité : son nom, son origine et son lieu de résidence. Ensuite, on présente son profil : ses études et ses qualités, par exemple : « Je suis étudiant en première année de droit. Je suis une personne motivée et travailleuse. »', 'Après cela, on parle de ses valeurs et de ses loisirs : « Je crois en la justice. Pendant mon temps libre, j\'aime lire. » On explique aussi son objectif : « Mon objectif est de devenir juge. » Enfin, on conclut poliment : « Merci de votre attention. C\'est un plaisir de faire votre connaissance à tous. »'],
    'La question porte sur les **éléments** de la présentation : nommez les sept étapes dans l\'ordre, avec une phrase d\'exemple pour chacune. Si l\'on vous demande de **vous présenter**, récitez votre propre version du modèle (première partie).'),
] };

// ---------- les unités du site, adaptées au document
const units = E.lessons.map(l => {
  let body = l.body.slice();
  if (l.id === 'welcome') { // la présentation est traitée dans la première partie
    const i = body.findIndex(b => b.h && /Se présenter/.test(b.h)), j = body.findIndex(b => b.sents === 'text');
    if (i >= 0 && j >= i) body.splice(i, j - i + 1, { box: 'La présentation de soi sur le modèle de YAO Abigail est traitée en détail dans la **première partie** de ce support : les sept étapes, leurs variantes, deux présentations d\'étudiants et les fautes à éviter.', title: 'Se présenter en public', kind: 'cle' });
  }
  if (l.id === 'prononciation') body = body.filter(b => !b.rules && b.words !== 'pres');
  if (l.id === 'whatislaw') { const k = body.findIndex(b => b.table && /Characteristic/.test(b.table.h[0])); if (k >= 0) body.splice(k, 0, { raw: CHARAC }); }
  return { id: l.id, title: l.title, body };
});

module.exports = {
  id: 'en', title: 'Anglais juridique', lessons: [AVANT, ...PRES, ...units, SUJET, CORR], cards: E.cards, words: W,
  parts: [
    ['Avant la composition', ['avant']],
    ['Première partie · Se présenter (Introducing yourself)', ['pmodel', 'petapes', 'pmodeles', 'pprono']],
    ['Deuxième partie · Les unités du cours', units.map(u => u.id)],
    ['Troisième partie · Le sujet d\'examen corrigé', ['sujet', 'corrige']],
  ],
};
