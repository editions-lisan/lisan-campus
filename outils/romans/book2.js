// Legal Stories from Abidjan, Book Two : « The Locked Door » — parcours M_LIT2 (introduction, évaluation, mini-exercice d'introduction).
// Appelé par build_site.js, qui fournit les fonctions communes aux deux livres.
module.exports = ({ typo, typoAll, loadParts, lessonsOf, cardsOf, shortTitle }) => {
  const PARTS = loadParts(2); typoAll(PARTS);
  const intro = { id: 'intro', title: 'Before you read · Avant de lire', body: [
    { illus: 'romans/door', cap: 'The Locked Door · Legal Stories from Abidjan, Book Two' },
    { p: "**The Locked Door** (*La porte fermée*) est le deuxième livre de la série **Legal Stories from Abidjan** des Éditions Lisân : un roman juridique en anglais, pour apprendre la langue du droit en suivant une véritable histoire. Il se lit seul, sans avoir lu le premier livre." },
    { p: "Cocody, saison des pluies. Le toit du studio d’**Ibrahim Cissé**, étudiant en économie venu de Korhogo, se met à fuir. Le bailleur, M. Gnagne, est parti au village ; Ibrahim cesse de payer le loyer sans rien écrire. À son retour de vacances, la clé ne tourne plus : le neveu du bailleur a changé la serrure, et le mémoire d’Ibrahim est resté à l’intérieur. Au cabinet **Kouassi & Traoré**, **Moussa Diarra**, maintenant en deuxième année de droit, découvre une affaire où le locataire a tort… et le bailleur encore plus." },
    { p: "Le roman suit l’affaire de la fuite à l’accord : obligations du bailleur et du locataire, dépôt de garantie, mise en demeure, interdiction de se faire justice à soi-même, procédure d’expulsion, assignation en référé, pièces du dossier, transaction. Les règles citées sont celles du **Code de la construction et de l’habitat** (loi n° 2019-576 du 26 juin 2019), de la **loi n° 2025-221 du 28 mars 2025** sur le contentieux du bail à usage d’habitation et l’exécution des décisions d’expulsion, et du **Code civil**. Les personnages, le cabinet et l’affaire sont **fictifs**." },
    { h: 'Les trois parties' },
    { ul: PARTS.map(p => `**${p.title} · ${p.name}** (${p.fr}) : ${p.chapters.map(c => shortTitle(c).name).join(', ')}.`) },
    { h: 'Les personnages' },
    { ul: [
      '**Ibrahim Cissé**, 22 ans, de Korhogo, étudiant en troisième année d’économie ; il rédige un mémoire sur le microcrédit.',
      '**M. Bertin Gnagne**, 64 ans, retraité de la poste, propriétaire d’un petit immeuble de six studios à Cocody ; il habite Angré avec sa femme **Odile**.',
      '**Serge Gnagne**, son neveu, chargé d’encaisser les loyers pendant l’absence de son oncle.',
      '**Mama Adjoua**, qui vend l’attiéké et le poisson frit sous son parasol jaune, au coin de la rue : elle voit tout.',
      '**Moussa Diarra**, étudiant en deuxième année de droit et stagiaire au cabinet ; il note tout dans son carnet.',
      '**Maître Aïcha Traoré** et **Maître Paul Kouassi**, avocats au cabinet Kouassi & Traoré ; **Maître Yapo**, commissaire de justice.',
      '**Mariam N’Guessan**, infirmière, à qui Serge a promis le studio ; **Bakary**, le couvreur.',
    ] },
    { h: 'Comment lire un chapitre' },
    { ol: [
      '**Écoute les mots clés** (Words to know) : touche chaque mot pour l’entendre avec sa phrase d’exemple.',
      '**Écoute le chapitre** en suivant le texte, sans t’arrêter sur chaque mot inconnu.',
      '**Relis** : touche un paragraphe pour le réentendre ; le bouton **Traduction** affiche le texte français sous chaque paragraphe.',
      '**Language corner** : les expressions juridiques du chapitre, les faux amis et les nuances.',
      '**Did you understand?** Réponds par écrit en anglais, puis ouvre le corrigé.',
      'Termine par le **mini-exercice** : trois bonnes réponses ouvrent le chapitre suivant.',
    ] },
    { box: "Le roman complet, illustré, avec le lexique, les textes cités et les questions de lecture, se lit et se télécharge dans la **Bibliothèque** de l’espace Droit (« The Locked Door », PDF).", title: 'Le livre', kind: 'cle' },
    { box: "Niveau visé : **B1** (intermédiaire). Orthographe **américaine** (*neighborhood*, *apologize*), avec les variantes britanniques signalées dans le Language corner.", title: 'Niveau', kind: 'marge' },
  ] };

  const quiz = [
    { q: 'What did Mr. Gnagne do for thirty-five years?', a: ['He worked at the post office', 'He was a roofer', 'He was a judge', 'He sold phones'], c: 0, e: 'The building is his pension.' },
    { q: 'How much is the rent of Ibrahim’s studio?', a: ['75,000 francs a month', '100,000 francs a month', '50,000 francs a month', '150,000 francs a month'], c: 0, e: 'Payable on the fifth.' },
    { q: 'Under the Code of Construction and Housing, a landlord may ask at most…', a: ['two months in advance and two months of deposit', 'six months in advance', 'ten months of deposit', 'one year of rent'], c: 0, e: 'Articles 415 et 416.' },
    { q: 'What did Ibrahim do on the day he moved in, besides signing the inspection report?', a: ['He photographed the walls, the floor and the ceiling', 'He changed the lock', 'He painted the ceiling', 'He paid one year of rent'], c: 0, e: 'Exhibit three.' },
    { q: 'Why did Mr. Gnagne leave Abidjan in June?', a: ['His elder brother was very sick, then died', 'He went on holiday', 'He sold the building', 'He moved to Korhogo'], c: 0, e: 'Near Dimbokro.' },
    { q: 'How did Ibrahim tell the landlord about the leak, when his phone was switched off?', a: ['By WhatsApp messages with photos', 'By a bailiff', 'By a letter to the court', 'He did not tell him'], c: 0, e: 'Exhibit four.' },
    { q: 'What was Ibrahim’s mistake?', a: ['He stopped paying the rent alone, without a formal notice and without a judge', 'He broke the door', 'He rented the studio to someone else', 'He insulted the landlord'], c: 0, e: 'Nemo iudex in causa sua.' },
    { q: 'Major repairs, like the roof, are the responsibility of…', a: ['the landlord', 'the tenant', 'the neighbors', 'the bailiff'], c: 0, e: 'Article 431 du Code de la construction et de l’habitat.' },
    { q: 'If the landlord does not repair after a formal notice, the tenant may…', a: ['ask a judge to authorize the repairs at the landlord’s cost', 'stop paying the rent', 'change the lock', 'sell the building'], c: 0, e: 'Article 431.' },
    { q: 'What did Serge do while Ibrahim was in Korhogo?', a: ['He changed the lock and promised the studio to someone else', 'He repaired the roof', 'He paid the rent', 'He called a judge'], c: 0, e: 'Rent not paid for two months. The studio is no longer yours.' },
    { q: 'Why was Ibrahim’s dissertation in danger?', a: ['It was on his laptop, locked in the studio', 'The rain had destroyed it', 'Serge had stolen it', 'He had forgotten it in Korhogo'], c: 0, e: 'Deadline: September 15.' },
    { q: 'What was Moussa’s first action in front of the locked door?', a: ['He photographed the door, the lock and the note', 'He broke the door', 'He called the police', 'He wrote to the judge'], c: 0, e: 'Proof first.' },
    { q: 'The deposit…', a: ['guarantees the end of the lease and is returned within one month after the keys are given back', 'can be used as rent by the tenant', 'belongs to the landlord', 'is paid every month'], c: 0, e: 'Article 416.' },
    { q: '« Nobody may take the law into his own hands » means…', a: ['nul ne peut se faire justice à soi-même', 'personne ne peut écrire la loi', 'nul n’est censé ignorer la loi', 'la loi est la même pour tous'], c: 0, e: 'The landlord needs a court decision.' },
    { q: 'Under the law of March 28, 2025, the judge for urgent matters must decide…', a: ['within fifteen days', 'within one year', 'within three months', 'the same day'], c: 0, e: 'Loi n° 2025-221 du 28 mars 2025.' },
    { q: 'The order to leave served by the bailiff must give the tenant at least…', a: ['eight days', 'one day', 'one year', 'six months'], c: 0, e: 'Commandement de libérer les lieux.' },
    { q: 'What did Maître Kouassi say about Moussa’s first draft?', a: ['Anger is not an argument', 'It was perfect', 'It was too short', 'It needed more Latin'], c: 0, e: 'Write to convince, not to win a fight.' },
    { q: 'Why did Maître Traoré write that the rent of July and August was due?', a: ['Because it was true: good faith', 'To lose the case', 'Because the judge asked her', 'To please Serge'], c: 0, e: 'Good faith is also a weapon.' },
    { q: '« Verba volant, scripta manent » means…', a: ['words fly away, writings remain', 'the law is hard, but it is the law', 'agreements must be kept', 'no one may be judge in his own case'], c: 0, e: 'What is written does not forget.' },
    { q: 'A lease for a home must be…', a: ['written', 'oral', 'signed by a judge', 'approved by the neighbors'], c: 0, e: 'Article 414.' },
    { q: 'Who is Mariam N’Guessan?', a: ['A nurse to whom Serge promised the studio', 'Ibrahim’s sister', 'The judge', 'Mr. Gnagne’s wife'], c: 0, e: 'She paid 200,000 francs without a receipt.' },
    { q: 'Why must Mr. Gnagne answer for what Serge did?', a: ['Serge acted in his name, and the landlord owes peaceful enjoyment', 'Serge is a minor', 'Mr. Gnagne changed the lock himself', 'The judge said so'], c: 0, e: 'Qui facit per alium facit per se.' },
    { q: 'How does Ibrahim change the atmosphere of the meeting on Thursday?', a: ['He apologizes first', 'He shouts', 'He leaves the room', 'He calls the police'], c: 0, e: 'I was wrong to stop paying without coming to see you.' },
    { q: 'What image does Moussa use about the roof?', a: ['The roof is the hat of the landlord’s pension', 'The roof is the door of the house', 'The roof is the judge of the building', 'The roof is a bucket'], c: 0, e: 'Without a hat, the head gets wet.' },
    { q: 'Under article 2044 of the Civil Code, a transaction…', a: ['ends or prevents a dispute and must be written', 'is a judgment of the court', 'can be oral', 'is a sale of a building'], c: 0, e: 'Une contestation née ou à naître.' },
    { q: 'How much did Ibrahim finally owe for July and August?', a: ['120,000 francs, in three installments', '150,000 francs, today', '75,000 francs', 'Nothing'], c: 0, e: '150,000 − 30,000 for the books.' },
    { q: 'What happens at four o’clock on Thursday?', a: ['The keys are handed over and the bailiff lists Ibrahim’s belongings', 'The hearing begins', 'The roof is repaired', 'Ibrahim leaves the studio'], c: 0, e: 'Nothing was missing.' },
    { q: 'After the agreement, the tenant…', a: ['withdraws his summons', 'goes to the hearing anyway', 'appeals', 'stops paying the rent'], c: 0, e: 'The hearing was cancelled.' },
    { q: 'According to Bakary, what caused the leak?', a: ['A rusty metal sheet and a gutter full of leaves', 'A broken window', 'A tap in the shower', 'The neighbor upstairs'], c: 0, e: 'The water had nowhere to go.' },
    { q: '« A summons » is…', a: ['une assignation', 'une sommation de payer', 'un jugement', 'un sommaire'], c: 0, e: 'Faux ami.' },
  ];

  const mini = { 'lit2/intro': [
    { q: 'Who is Ibrahim Cissé?', a: ['An economics student from Korhogo', 'A lawyer in the Plateau', 'The landlord’s nephew'], c: 0, e: 'Il loue un studio à Cocody.' },
    { q: 'Qui est M. Bertin Gnagne ?', a: ['Le bailleur d’Ibrahim, retraité de la poste', 'Un commissaire de justice', 'Le directeur de mémoire d’Ibrahim'], c: 0, e: 'Son immeuble, c’est sa retraite.' },
    { q: 'Quels textes ivoiriens le roman cite-t-il pour le bail ?', a: ['Le Code de la construction et de l’habitat et la loi du 28 mars 2025', 'Le Code pénal français', 'L’Acte uniforme OHADA sur les sociétés'], c: 0, e: 'Et le Code civil pour la transaction.' },
    { q: 'Le bouton « Traduction » affiche…', a: ['le texte français sous chaque paragraphe', 'un dictionnaire', 'les réponses du mini-exercice'], c: 0, e: 'Lis d’abord en anglais, puis vérifie.' },
  ] };
  PARTS.forEach(p => p.chapters.forEach(c => { mini['lit2/' + c.id] = c.mini.map(m => ({ ...m, q: typo(m.q), a: m.a.map(typo), e: typo(m.e) })); }));

  const M = { id: 'lit2', title: 'Roman juridique en anglais 2', subtitle: 'The Locked Door : un roman illustré à lire et à écouter (bail d’habitation, expulsion, transaction)', color: 'i', noLessonVoice: true,
    lessons: lessonsOf('lit2', intro, PARTS), quiz, cards: cardsOf(PARTS) };
  return { M, mini, PARTS };
};
