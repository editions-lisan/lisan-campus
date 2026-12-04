// produit par voix.py à partir de scenes.json et captures.json : ne pas modifier à la main
window.STEPS = 13;
window.T = 125.949;
window.SCENES = [
 {
  "kind": "intro",
  "caption": "Lisân Campus, le mode d’emploi : votre compte, votre inscription, vos leçons et votre certificat.",
  "t0": 0.0,
  "d": 8.542,
  "speech": 7.142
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
  "t0": 8.542,
  "d": 13.013,
  "speech": 12.213
 },
 {
  "step": 2,
  "title": "Choisissez votre espace",
  "caption": "Choisissez votre espace : l’arabe, le Coran, l’islam en famille, le droit ou l’intelligence artificielle.",
  "shots": [
   {
    "img": "home",
    "y0": 3764,
    "y1": 4144,
    "at": 0
   },
   {
    "img": "espace",
    "y0": 0,
    "y1": 160,
    "at": 0.55,
    "tap": [
     195,
     323,
     0.75
    ]
   }
  ],
  "t0": 21.555,
  "d": 6.494,
  "speech": 5.694
 },
 {
  "step": 3,
  "title": "Première leçon libre",
  "caption": "La première leçon de chaque espace est en accès libre : essayez-la avant de vous inscrire.",
  "shots": [
   {
    "img": "parcours",
    "y0": 0,
    "y1": 384,
    "at": 0,
    "tap": [
     195,
     684,
     0.8
    ]
   }
  ],
  "t0": 28.049,
  "d": 5.066,
  "speech": 4.266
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
     482,
     0.6
    ]
   }
  ],
  "t0": 33.115,
  "d": 6.338,
  "speech": 5.538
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
    "y1": 862,
    "at": 0.6,
    "tap": [
     131,
     1443,
     0.9
    ]
   }
  ],
  "t0": 39.453,
  "d": 6.206,
  "speech": 5.406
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
  "t0": 45.659,
  "d": 5.557,
  "speech": 4.757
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
     386,
     0.22
    ]
   }
  ],
  "t0": 51.216,
  "d": 6.584,
  "speech": 5.784
 },
 {
  "step": 8,
  "title": "Validez la leçon",
  "caption": "À la fin, un mini-exercice de trois questions. Tout est juste ? La leçon est terminée et la suivante s’ouvre.",
  "shots": [
   {
    "img": "mini",
    "y0": 4620,
    "y1": 5424,
    "at": 0
   }
  ],
  "t0": 57.8,
  "d": 7.004,
  "speech": 6.204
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
     575,
     0.35
    ]
   }
  ],
  "t0": 64.804,
  "d": 5.241,
  "speech": 4.441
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
     372,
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
     411,
     0.7
    ]
   }
  ],
  "t0": 70.045,
  "d": 8.343,
  "speech": 7.543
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
  "t0": 78.388,
  "d": 5.386,
  "speech": 4.586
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
    "y0": 614,
    "y1": 1446,
    "at": 0.45
   }
  ],
  "t0": 83.774,
  "d": 6.718,
  "speech": 5.918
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
    "y0": 221,
    "y1": 2224,
    "at": 0.25
   },
   {
    "img": "classement",
    "y0": 0,
    "y1": 517,
    "at": 0.55
   },
   {
    "img": "rappels",
    "y0": 955,
    "y1": 985,
    "at": 0.78,
    "tap": [
     195,
     1338,
     0.92
    ]
   }
  ],
  "t0": 90.493,
  "d": 14.305,
  "speech": 13.505
 },
 {
  "step": 13,
  "title": "La navigation",
  "caption": "En haut : les flèches ← → pour revenir où vous étiez, ou y repartir. En bas : Accueil, Apprendre, Réviser, Bibliothèque et Progrès. Tout le reste est dans le menu.",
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
  "t0": 104.798,
  "d": 16.899,
  "speech": 16.099
 },
 {
  "kind": "outro",
  "caption": "lisan-campus.pages.dev · Bonne étude !",
  "t0": 121.697,
  "d": 4.252,
  "speech": 2.252
 }
];
