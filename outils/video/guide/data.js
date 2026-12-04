// produit par voix.py à partir de scenes.json et captures.json : ne pas modifier à la main
window.STEPS = 13;
window.T = 129.998;
window.SCENES = [
 {
  "kind": "intro",
  "caption": "Lisân Campus, le mode d’emploi : votre compte, votre inscription, vos leçons et votre certificat.",
  "t0": 0.0,
  "d": 8.592,
  "speech": 7.192
 },
 {
  "step": 1,
  "title": "Ouvrez le site",
  "caption": "Ouvrez lisan-campus.pages.dev sur téléphone ou sur ordinateur : même compte, même progression. Sur téléphone, ajoutez-le à l’écran d’accueil.",
  "shots": [
   {
    "img": "home",
    "y0": 0,
    "y1": 120,
    "at": 0
   }
  ],
  "extra": "desktop",
  "t0": 8.592,
  "d": 12.796,
  "speech": 11.996
 },
 {
  "step": 2,
  "title": "Choisissez votre espace",
  "caption": "Choisissez votre espace : l’arabe, le Coran, l’islam en famille, le droit ou l’intelligence artificielle.",
  "shots": [
   {
    "img": "home",
    "y0": 2119,
    "y1": 2499,
    "at": 0
   },
   {
    "img": "espace",
    "y0": 0,
    "y1": 160,
    "at": 0.55,
    "tap": [
     195,
     415,
     0.75
    ]
   }
  ],
  "t0": 21.388,
  "d": 6.618,
  "speech": 5.818
 },
 {
  "step": 3,
  "title": "Première leçon libre",
  "caption": "La première leçon de chaque espace est en accès libre : essayez-la avant de vous inscrire.",
  "shots": [
   {
    "img": "parcours",
    "y0": 0,
    "y1": 374,
    "at": 0,
    "tap": [
     195,
     674,
     0.8
    ]
   }
  ],
  "t0": 28.005,
  "d": 4.965,
  "speech": 4.165
 },
 {
  "step": 4,
  "title": "Connectez-vous",
  "caption": "Pour continuer, connectez-vous avec votre compte Google. C’est gratuit, sans mot de passe à retenir.",
  "shots": [
   {
    "img": "gate",
    "y0": 0,
    "y1": 0,
    "at": 0,
    "tap": [
     152,
     453,
     0.6
    ]
   }
  ],
  "t0": 32.97,
  "d": 5.719,
  "speech": 4.919
 },
 {
  "step": 5,
  "title": "Remplissez votre fiche",
  "caption": "Remplissez votre fiche : nom et adresse viennent de Google. Complétez le reste, puis vérifiez.",
  "shots": [
   {
    "img": "fiche",
    "y0": 0,
    "y1": 1500,
    "at": 0
   },
   {
    "img": "verif",
    "y0": 0,
    "y1": 866,
    "at": 0.6,
    "tap": [
     131,
     1447,
     0.9
    ]
   }
  ],
  "t0": 38.689,
  "d": 6.244,
  "speech": 5.444
 },
 {
  "step": 6,
  "title": "Inscription confirmée",
  "caption": "C’est confirmé ! Vous recevez votre numéro d’inscription, et toutes les leçons de l’espace s’ouvrent.",
  "shots": [
   {
    "img": "confirm",
    "y0": 0,
    "y1": 360,
    "at": 0
   }
  ],
  "t0": 44.932,
  "d": 5.679,
  "speech": 4.879
 },
 {
  "step": 7,
  "title": "Lisez ou écoutez",
  "caption": "Lisez chaque leçon, ou écoutez-la : la voix continue même écran éteint, et le passage lu s’affiche en couleur.",
  "shots": [
   {
    "img": "lecon",
    "y0": 0,
    "y1": 520,
    "at": 0,
    "tap": [
     135,
     357,
     0.22
    ]
   }
  ],
  "t0": 50.611,
  "d": 6.536,
  "speech": 5.736
 },
 {
  "step": 8,
  "title": "Validez la leçon",
  "caption": "À la fin, un mini-exercice de trois questions. Tout est juste ? La leçon est terminée et la suivante s’ouvre.",
  "shots": [
   {
    "img": "mini",
    "y0": 4591,
    "y1": 5383,
    "at": 0
   }
  ],
  "t0": 57.148,
  "d": 6.752,
  "speech": 5.952
 },
 {
  "step": 9,
  "title": "Révisez avec les cartes",
  "caption": "Révisez avec les cartes : touchez la carte pour voir la réponse, puis dites si vous la saviez.",
  "shots": [
   {
    "img": "cartes",
    "y0": 0,
    "y1": 120,
    "at": 0,
    "tap": [
     195,
     547,
     0.35
    ]
   }
  ],
  "t0": 63.9,
  "d": 5.311,
  "speech": 4.511
 },
 {
  "step": 10,
  "title": "Évaluation et avis",
  "caption": "Toutes les leçons terminées ? Passez l’évaluation : avec 80 %, le parcours est réussi. Donnez votre avis en quelques étoiles…",
  "shots": [
   {
    "img": "fini",
    "y0": 0,
    "y1": 220,
    "at": 0,
    "tap": [
     142,
     362,
     0.2
    ]
   },
   {
    "img": "avis",
    "y0": 0,
    "y1": 260,
    "at": 0.55,
    "tap": [
     264,
     415,
     0.7
    ]
   }
  ],
  "t0": 69.21,
  "d": 8.701,
  "speech": 7.901
 },
 {
  "step": 10,
  "title": "Votre certificat",
  "caption": "… et recevez votre certificat de réussite, vérifiable en ligne grâce à son code QR.",
  "shots": [
   {
    "img": "certificat",
    "y0": 0,
    "y1": 60,
    "at": 0
   }
  ],
  "t0": 77.912,
  "d": 5.177,
  "speech": 4.377
 },
 {
  "step": 11,
  "title": "L’actualité juridique",
  "caption": "Suivez l’actualité juridique : chaque information est expliquée pas à pas, reliée au cours, avec un petit test.",
  "shots": [
   {
    "img": "actus",
    "y0": 0,
    "y1": 420,
    "at": 0
   },
   {
    "img": "actu",
    "y0": 571,
    "y1": 1403,
    "at": 0.45
   }
  ],
  "t0": 83.088,
  "d": 7.064,
  "speech": 6.264
 },
 {
  "step": 12,
  "title": "Votre campus et vos progrès",
  "caption": "Votre campus : objectifs du jour, série et XP, puis vos progrès et vos distinctions. Comparez-vous chaque semaine et programmez un rappel.",
  "shots": [
   {
    "img": "campus",
    "y0": 0,
    "y1": 0,
    "at": 0
   },
   {
    "img": "progres",
    "y0": 212,
    "y1": 2215,
    "at": 0.25
   },
   {
    "img": "classement",
    "y0": 0,
    "y1": 508,
    "at": 0.55
   },
   {
    "img": "rappels",
    "y0": 946,
    "y1": 976,
    "at": 0.78,
    "tap": [
     195,
     1329,
     0.92
    ]
   }
  ],
  "t0": 90.153,
  "d": 14.178,
  "speech": 13.378
 },
 {
  "step": 13,
  "title": "La navigation",
  "caption": "En bas : Accueil, Apprendre (les espaces, leurs parcours, leurs leçons), Réviser, Bibliothèque et Progrès. En haut : les flèches ← → et le fil « Vous êtes ici ». Le reste est dans le menu.",
  "shots": [
   {
    "img": "apprendre",
    "y0": 0,
    "y1": 0,
    "at": 0
   },
   {
    "img": "menu",
    "y0": 0,
    "y1": 0,
    "at": 0.62
   }
  ],
  "t0": 104.33,
  "d": 21.52,
  "speech": 20.72
 },
 {
  "kind": "outro",
  "caption": "lisan-campus.pages.dev · Bonne étude !",
  "t0": 125.85,
  "d": 4.148,
  "speech": 2.148
 }
];
