// BD du mini-roman 1 (niveau A1) · A New Life in Yopougon
// Une case : { h (hauteur, pour 600 de large : 900 ou 800), half, b: [bulles] } ; dessins manga dans site/img/bd/ (images.json).
// Bulle : { who (personnage, absent pour la narration), t (anglais), fr, x, y | yb, w (en % de la case), tail : bl | br | b | tl | tr | l | r, k : say | think | shout | phone | cap }
// Langue : celle du niveau 1 (présent simple, there is / there are, can, phrases courtes), les mots du chapitre réemployés.
const c = (h, ...b) => ({ w: 600, h, half: 1, bg: 'street', b });
const T = 900, S = 800;                                       // case haute (2:3) ou case 3:4
const cap = (t, fr, o) => Object.assign({ t, fr, x: 3, y: 2.5, w: 94 }, o || {});
const say = (who, t, fr, o) => Object.assign({ who, t, fr }, o);
module.exports = {
  r1c1: {
    level: 'A1 · Niveau 1', no: 'Épisode 1', title: 'The Bus from Bouaké', tag: 'Awa leaves Bouaké for a new life in Abidjan…',
    names: { awa: 'Awa', yao: 'Uncle Yao', boy: 'The young man', adjo: 'Aunt Adjo', ama: 'Ama' },
    panels: [
      c(T, cap('Awa is nineteen years old. She is from Bouaké. She is a new law student in Abidjan.', 'Awa a dix-neuf ans. Elle vient de Bouaké. C’est une nouvelle étudiante en droit à Abidjan.'),
        say('awa', 'Abidjan… a new life!', 'Abidjan… une nouvelle vie !', { k: 'think', x: 56, y: 23, w: 41 })),
      c(T, cap('Her mother Fatou, her father Seydou and her little brother Issa are at home.', 'Sa mère Fatou, son père Seydou et son petit frère Issa sont à la maison.')),
      c(S, cap('At three o’clock, the bus arrives at the bus station in Adjamé.', 'À trois heures, le car arrive à la gare routière d’Adjamé.'),
        say('awa', 'Wow! There are people everywhere!', 'Waouh ! Il y a des gens partout !', { x: 45, y: 19, w: 52, tail: 'bl' })),
      c(S, cap('It is very hot and very noisy. Her suitcase is very heavy.', 'Il fait très chaud et c’est très bruyant. Sa valise est très lourde.'),
        say('awa', 'Where is Uncle Yao?', 'Où est tonton Yao ?', { k: 'think', x: 2, y: 20, w: 36 })),
      c(T, say('awa', 'Hello? Uncle Yao? Hello?', 'Allô ? Tonton Yao ? Allô ?', { k: 'phone', x: 4, y: 5, w: 58, tail: 'br' }),
        cap('She calls her uncle, but he doesn’t answer.', 'Elle appelle son oncle, mais il ne répond pas.', { y: null, yb: 2.5 })),
      c(T, say('boy', 'Taxi? Taxi? Where do you go?', 'Taxi ? Taxi ? Vous allez où ?', { k: 'shout', x: 2.5, y: 2.5, w: 45, tail: 'b' }),
        say('awa', 'No, thank you. My uncle is a taxi driver. He comes for me.', 'Non, merci. Mon oncle est chauffeur de taxi. Il vient me chercher.', { x: 51, y: 2, w: 47, tail: 'b' })),
      c(S, cap('But she is not sure…', 'Mais elle n’en est pas sûre…', { w: 62 })),
      c(S, cap('Ten minutes later, her phone rings.', 'Dix minutes plus tard, son téléphone sonne.', { y: null, yb: 3 })),
      c(T, say('yao', 'Awa! It’s Uncle Yao. I’m sorry, there are a lot of cars on the bridge.', 'Awa ! C’est tonton Yao. Pardon, il y a beaucoup de voitures sur le pont.', { k: 'phone', x: 32, y: 21, w: 66, tail: 'bl' }),
        say('yao', 'I’m near the big pharmacy. Can you see a yellow taxi?', 'Je suis près de la grande pharmacie. Tu vois un taxi jaune ?', { k: 'phone', x: 4, yb: 3, w: 92 })),
      c(T, cap('Awa looks around. There is a big pharmacy, and next to it there is a yellow taxi.', 'Awa regarde autour d’elle. Il y a une grande pharmacie, et à côté, un taxi jaune.'),
        say('awa', 'Uncle Yao!', 'Tonton Yao !', { k: 'shout', x: 40, y: 20, w: 42, tail: 'bl' })),
      c(S, say('yao', 'Welcome to Abidjan, my daughter!', 'Bienvenue à Abidjan, ma fille !', { x: 2, y: 3, w: 39, tail: 'br' })),
      c(S, cap('Uncle Yao puts the heavy suitcase in the taxi.', 'Tonton Yao met la lourde valise dans le taxi.', { y: null, yb: 2 })),
      c(T, say('awa', 'I am not worried now. I am happy!', 'Je ne suis plus inquiète. Je suis heureuse !', { k: 'think', x: 10, y: 3, w: 80 })),
      c(T, cap('In Yopougon, Aunt Adjo and Ama are at home. Dinner is ready.', 'À Yopougon, tata Adjo et Ama sont à la maison. Le dîner est prêt.'),
        say('ama', 'Is Awa here? Is she here?', 'Awa est là ? Elle est là ?', { k: 'shout', x: 51, y: 18, w: 46, tail: 'b' })),
    ],
    next: '**Épisode 2 · The Blue House** — La petite maison bleue de Yopougon… et une chambre à partager avec Ama !',
  },
  r1c2: {
    level: 'A1 · Niveau 1', no: 'Épisode 2', title: 'The Blue House', tag: 'A small blue house, a big family…',
    names: { awa: 'Awa', adjo: 'Aunt Adjo', ama: 'Ama' },
    panels: [
      c(T, cap('Uncle Yao’s house is in Yopougon. It is a small blue house next to a mosque.', 'La maison de tonton Yao est à Yopougon. C’est une petite maison bleue à côté d’une mosquée.')),
      c(T, say('ama', 'Awa! Awa is here!', 'Awa ! Awa est là !', { k: 'shout', x: 14, y: 6, w: 72, tail: 'b' })),
      c(T, cap('Ama is ten years old. She is Awa’s cousin.', 'Ama a dix ans. C’est la cousine d’Awa.')),
      c(T, say('adjo', 'My daughter! You are so tall now! Come in, come in!', 'Ma fille ! Tu es si grande maintenant ! Entre, entre !', { x: 4, y: 2.5, w: 92, tail: 'b' })),
      c(T, say('awa', 'Thank you, Aunt Adjo!', 'Merci, tata Adjo !', { x: 5, y: 7, w: 70, tail: 'br' })),
      c(T, say('adjo', 'You can share a bedroom with Ama.', 'Tu peux partager une chambre avec Ama.', { x: 38, y: 2.5, w: 60, tail: 'br' }),
        say('ama', 'Yes! I love it!', 'Oui ! J’adore !', { k: 'shout', x: 31, y: 28, w: 44, tail: 'b' })),
      c(T, say('awa', 'It’s delicious, Aunt Adjo!', 'C’est délicieux, tata Adjo !', { x: 55, y: 6, w: 43, tail: 'bl' })),
      c(T, say('adjo', 'Can you cook?', 'Tu sais cuisiner ?', { x: 2, y: 10, w: 42, tail: 'b' }),
        say('awa', 'Yes, I can. I can make garba!', 'Oui. Je sais faire le garba !', { x: 47, y: 10, w: 51, tail: 'b' })),
      c(T, say('ama', 'English is difficult!', 'L’anglais, c’est difficile !', { x: 2, y: 2, w: 35, tail: 'bl' }),
        say('awa', 'It isn’t difficult. Listen and repeat: hello, thank you, goodbye.', 'Ce n’est pas difficile. Écoute et répète : hello, thank you, goodbye.', { x: 39, y: 2, w: 59, tail: 'br' })),
      c(T, cap('Ama teaches Awa some words in Baoulé.', 'Ama apprend à Awa quelques mots en baoulé.'),
        say('ama', 'Now, listen to me!', 'Maintenant, écoute-moi !', { x: 24, yb: 4, w: 66 })),
      c(T, cap('They laugh a lot.', 'Elles rient beaucoup.', { w: 56 })),
      c(T, cap('At ten o’clock, Awa is very tired.', 'À dix heures, Awa est très fatiguée.', { w: 68 }),
        say('awa', 'Tomorrow is market day!', 'Demain, c’est jour de marché !', { k: 'think', x: 60, y: 22, w: 38 })),
    ],
    next: '**Épisode 3 · Market Day** — Le grand marché, la foule… et Awa se perd !',
  },
};
