#!/usr/bin/env python3
"""Registre chiffré de la Distinction Darajât (3T, S26) -> site/verification/data.js

Usage : python3 build.py <registre-prive.json>
Le registre privé (jamais dans le dépôt, qui est public) est une liste d'objets :
  {"n": "3T-S26-13", "code": "AB7K", "nom": "Rayane TRAORÉ", "dist": "Prix de la rigueur",
   "type": "parcours|or|argent|bronze", "date": "" }
Chaque fiche est chiffrée (AES-GCM, clé = PBKDF2-SHA256 du code de contrôle, sel aléatoire, numéro en
données authentifiées) : sans le bon code, le dépôt public ne révèle ni le nom ni la distinction.
La page /verification/ déchiffre avec le numéro et le code lus dans le lien du QR code.
"""
import sys, json, os, base64, secrets
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
ITER = 200000
b64 = lambda b: base64.b64encode(b).decode()
reg = json.load(open(sys.argv[1], encoding='utf8'))
items = {}
for r in reg:
    salt, iv = secrets.token_bytes(16), secrets.token_bytes(12)
    key = PBKDF2HMAC(hashes.SHA256(), 32, salt, ITER).derive(r['code'].strip().upper().encode())
    plain = json.dumps({'nom': r['nom'], 'dist': r['dist'], 'type': r['type'], 'date': r.get('date', '')}, ensure_ascii=False).encode()
    items[r['n']] = {'s': b64(salt), 'i': b64(iv), 'c': b64(AESGCM(key).encrypt(iv, plain, r['n'].encode()))}
out = os.path.join(os.path.dirname(__file__), '..', '..', 'site', 'verification', 'data.js')
open(out, 'w', encoding='utf8').write('// Produit par outils/distinctions/build.py : fiches chiffrées, illisibles sans le code de contrôle.\nwindow.DARAJAT = ' + json.dumps({'iter': ITER, 'items': items}, indent=1) + ';\n')
print(len(items), 'fiches ->', out)
