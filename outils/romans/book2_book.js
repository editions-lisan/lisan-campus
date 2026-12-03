// Livre 2 « The Locked Door » : contenus propres au livre PDF (build_book.js avec BOOK=2).
module.exports = {
  title: 'The Locked Door',
  bookNo: 'Book Two',
  // Scènes : paragraphe avant lequel on place un blanc orné
  BREAKS: { door1: [6], door2: [2, 5], door3: [3, 7], door4: [6], door5: [5, 6], door6: [4], door7: [2, 3, 6, 7], door9: [5, 6, 7], door10: [1, 4, 6], door11: [2, 5] },
  CAST: [
    ['Ibrahim Cissé', 'twenty-two, from Korhogo, a third-year economics student who is writing a dissertation on microcredit.'],
    ['Mr. Bertin Gnagne', 'a retired post office employee, the owner of a small building of six studios in Cocody. He lives in Angré.'],
    ['Mrs. Odile Gnagne', 'his wife.'],
    ['Serge Gnagne', 'his nephew, who sells phones and collects the rents while his uncle is away.'],
    ['Mama Adjoua', 'who sells attiéké and fried fish under a yellow umbrella at the corner of the street. She sees everything.'],
    ['Moussa Diarra', 'twenty, a second-year law student and an intern at Kouassi & Traoré.'],
    ['Maître Aïcha Traoré', 'a lawyer at the Abidjan bar. She believes in facts, dates and evidence.'],
    ['Maître Paul Kouassi', 'the senior partner: a white beard, a cup of tea, a Latin proverb.'],
    ['Maître Yapo', 'a bailiff (commissaire de justice) whose office is two streets away from the firm.'],
    ['Mariam N’Guessan', 'a nurse at a clinic in Cocody.'],
    ['Bakary', 'a roofer who sings while he works.'],
  ],
  LAW: [
    ['Le bail écrit, l’avance et le dépôt de garantie', 'Le bail d’habitation est réglé par le **Code de la construction et de l’habitat** (loi n° 2019-576 du 26 juin 2019). Il doit être **écrit** et enregistré (article 414). Le bailleur ne peut exiger plus de **deux mois de loyer d’avance** (article 415) ni un **dépôt de garantie** supérieur à **deux mois de loyer** ; un état des lieux est dressé à l’entrée et à la sortie, et le dépôt est restitué dans un délai d’**un mois** à compter de la remise des clés, déduction faite des sommes réellement dues (article 416). Le dépôt de garantie n’est donc pas un loyer que le locataire pourrait cesser de payer.'],
    ['Les réparations et le loyer', 'Les **grosses réparations**, notamment la toiture, sont à la charge du bailleur. S’il ne les fait pas après une mise en demeure, le locataire peut demander au juge l’autorisation de les faire exécuter aux frais du bailleur, ou faire les travaux urgents après l’en avoir informé (article 431). De son côté, le locataire doit user du logement en bon père de famille et **payer le loyer** convenu (article 435). Ibrahim a raison sur le toit, mais il a tort de garder le loyer sans mise en demeure et sans juge.'],
    ['Nul ne peut se faire justice à soi-même', 'Un bailleur impayé ne peut ni changer la serrure ni sortir les affaires du locataire. La résiliation se demande **par écrit**, de façon motivée (article 443) ; le locataire dispose de trente jours pour la contester devant le juge (article 444) ; en cas de manquement, le bailleur peut saisir le **juge des référés** pour obtenir l’expulsion (article 445), et le locataire peut demander un délai de grâce, qui ne peut dépasser trois mois (articles 446 et 447). La **loi n° 2025-221 du 28 mars 2025** fixe la procédure : le juge des référés statue dans un délai de **quinze jours** ; la décision est signifiée par un **commissaire de justice**, qui délivre un **commandement de libérer les lieux** laissant au moins **huit jours** ; l’expulsion n’a lieu qu’ensuite, par le commissaire de justice, avec le concours de la force publique si nécessaire. Changer la serrure sans décision de justice est ce que les juristes appellent une **voie de fait**, que le juge des référés peut faire cesser rapidement.'],
    ['La mise en demeure et la preuve', 'Une mise en demeure efficace expose les faits avec leurs dates, rappelle la règle, dit ce qui est demandé et fixe un délai. Elle est remise de façon que sa réception puisse être prouvée, ici par un commissaire de justice. Devant le juge, ce sont les **pièces** qui parlent : le bail, les reçus, l’état des lieux et ses photos, les messages envoyés au bailleur, les photos de la porte, l’attestation du témoin.'],
    ['Le bailleur et son neveu', 'Le bailleur doit faire jouir paisiblement le locataire du logement pendant la durée du bail (article 1719 du Code civil). Serge a agi au nom de son oncle et a signé « pour M. Gnagne » : c’est donc au bailleur de répondre de ce trouble, quitte à se retourner contre son neveu. Quant à Mariam, elle a payé sans reçu et sans bail écrit, ce que l’article 414 permet justement d’éviter.'],
    ['La transaction', 'La **transaction** est un contrat par lequel les parties terminent une contestation née, ou préviennent une contestation à naître ; elle doit être **rédigée par écrit** (article 2044 du Code civil). Entre les parties, elle a l’**autorité de la chose jugée en dernier ressort** (article 2052). Une fois l’accord signé, le locataire se **désiste** de son assignation et l’audience n’a pas lieu.'],
  ],
  copy: `<p><b>The Locked Door</b><br>Legal Stories from Abidjan, a collection of Éditions Lisân · Book Two</p>
<p>© 2026 Éditions Lisân. All rights reserved.</p>
<p>This is a work of fiction. The characters, the law firm Kouassi &amp; Traoré, the building and the case in this book are invented; any resemblance to real persons is coincidental. The legal rules mentioned in the story are those of Côte d’Ivoire, explained simply for learners; they do not replace the advice of a lawyer.</p>
<p>Cover and illustrations: Éditions Lisân.</p>
<p>Read and listen online, with a French translation of every paragraph: Lisân Campus, lisan-campus.pages.dev.</p>
<p>First edition: December 2026.</p>`,
  dedic: 'To every tenant who keeps the receipts,<br>and every landlord<br>who answers the phone.',
  reader: [
    'Ce roman est écrit en anglais simple, de niveau B1, pour les étudiants qui veulent apprendre la langue du droit en suivant une histoire. Il se déroule à Abidjan, entre Cocody, Angré et le Plateau, et suit une affaire de bail, du toit qui fuit à l’accord signé. Il se lit seul, sans avoir lu le premier livre de la série.',
    'Lisez chaque chapitre d’une traite, sans vous arrêter sur chaque mot inconnu : le sens vient souvent de la phrase suivante. Relisez ensuite le chapitre avec le lexique et les questions de lecture placés à la fin du livre ; les règles citées sont expliquées dans « Le droit derrière l’histoire ».',
    'Sur Lisân Campus, chaque chapitre s’écoute en entier, chaque paragraphe a sa traduction française, et un court exercice vérifie votre compréhension.',
  ],
  back: {
    en: [
      "Ibrahim Cissé came from Korhogo to study economics. In the rainy season, the roof of his small studio in Cocody begins to leak, the landlord is away for a funeral, and Ibrahim makes a bad decision: he stops paying the rent. When he comes back from the holidays, his key no longer turns in the lock.",
      "Who is wrong? The tenant who kept the rent, or the landlord's nephew who changed the lock? At the firm Kouassi & Traoré, Moussa Diarra discovers that nobody may take the law into his own hands, and that before the judge there is sometimes a table, a glass of water and one word: sorry.",
    ],
    fr: 'Un roman en anglais facile (niveau B1) pour découvrir la langue du droit à travers une histoire ivoirienne : bail d’habitation, dépôt de garantie, mise en demeure, expulsion, référé et transaction.',
    vig: 'door3',
  },
};
