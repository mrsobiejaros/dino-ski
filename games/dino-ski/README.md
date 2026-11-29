# Dino Ski

![Dino Ski](src/assets/logo.png)

Un dino à skis dévale la montagne. Il avance tout seul : à toi de sauter au bon moment.

## Règles
- Le dino avance tout seul vers la droite.
- Appuie sur **A** pour sauter, **la croix** (gauche/droite) pour te décaler.
- Le jeu a son propre menu : Solo, Multijoueur, Options solo, Options multi, Records, Quitter.
- Solo : va le plus loin possible en 3:00 (pas de ligne d'arrivée). Options solo : de 3:00 à 5:00, par pas de 30 s.
- À deux : le premier à 600 M gagne, sans limite de temps (pas de chrono à l'écran). Options multi : la distance (4 chiffres, de 600 à 9999 M), réglée chiffre par chiffre comme un code de salle ; c'est celle de l'hôte qui compte.
- Obstacles au sol (tas de neige, bonhomme de neige, et un banc quand le dino va assez vite) : saute par-dessus. Parfois, 2 ou 3 tas et bonhommes arrivent en lot : rapprochés au début (un saut chacun, vite), puis collés quand le dino va vite (un seul saut). Jamais deux lots à la suite, et le banc arrive toujours seul. Oiseaux : ils volent juste au-dessus de ta tête, ne saute pas dessous ! Chaque choc te ralentit.
- Tous les 100 M, le dino accélère. Solo : +20 %, puis +19 %, +18 %... (x3 à 700 M), et la vitesse ne bouge plus après 1500 M. À deux : +10 % à chaque palier, sans jamais dépasser 3 fois la vitesse de départ (atteint vers 1200 M).

## Pièges (à deux seulement)
- Toutes les 15 secondes, tu reçois un piège au hasard dans le cercle en haut à droite de ton écran.
- Appuie sur **B** pour le lancer sur l'autre joueur : il arrive par la droite de son écran.
- **Projectile bleu** : paralyse le dino touché pendant 2 secondes.
- **Boule de neige** : fait sauter le dino touché : lance-la quand un oiseau arrive sur lui !
- Saute par-dessus un projectile pour l'esquiver.
- Écran de fin : pour chaque joueur, les pièges jetés, esquivés et pris.

## Équipe
- À compléter (noms et rôles).

## Crédits
- `src/assets/dino-rouge.png`, `src/assets/dino-bleu.png` : les deux dinos (bonnet rouge, bonnet bleu), dessinés par l'équipe.
- `src/assets/obstacles/Oiseau.png` : oiseau volant, dessiné par l'équipe.
- `src/assets/obstacles/banc.png` : banc (obstacle au sol), dessiné par l'équipe.
- `src/assets/biomes/village-loin.png`, `src/assets/biomes/village-mur.png` : le village (maisons, statue, mur, lampadaires), assemblés à partir des dessins de l'équipe.
- `src/assets/pieges/glace.png` : piège de glace (paralyse), dessiné par l'équipe.
- `src/assets/pieges/boule-neige.png` : piège boule de neige, dessiné par l'équipe.
- `src/assets/logo.png` : logo du jeu (dino au bonnet de Noël), dessiné par l'équipe.
- `src/assets/sons/musique.mp3` : musique de fond, fournie par l'équipe.
- `src/assets/dino.svg` : dino provisoire, dessiné pour le projet.
