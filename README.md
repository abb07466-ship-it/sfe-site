# SFE — Site e-commerce

Site complet pour ta boutique **SFE** : catalogue, fiche produit, panier, commande avec
paiement à la livraison, et un panneau d'administration pour gérer toi-même les produits,
les catégories et les commandes. Base de données SQLite intégrée (fichier `data/sfe.db`),
100% chez toi — tu es le seul propriétaire des données.

## Structure du projet

```
sfe/
├── server/              → Backend (Node.js + Express + SQLite)
│   ├── index.js          → point d'entrée du serveur
│   ├── db.js             → connexion + schéma de la base de données
│   ├── seed.js           → produits/catégories d'exemple
│   ├── middleware/auth.js
│   ├── utils/password.js  → hashage sécurisé des mots de passe clients
│   └── routes/            (products, orders, auth, customer, stats)
├── public/               → Frontend (HTML/CSS/JS, aucun framework requis)
│   ├── index.html         → page d'accueil + catalogue
│   ├── product.html        → fiche produit
│   ├── cart.html           → panier
│   ├── checkout.html       → commande
│   ├── account.html        → connexion / création de compte / mes commandes
│   ├── invoice.html        → facture et reçu imprimables
│   ├── admin.html          → espace admin (tableau de bord / produits / commandes / catégories)
│   ├── css/
│   └── js/
├── .env.example          → copier en ".env" et configurer
└── package.json
```

## 1. Installation en local (pour tester avant de mettre en ligne)

Il te faut [Node.js](https://nodejs.org) (version 18 ou plus) installé sur ton ordinateur.

```bash
cd sfe
npm install                     # installe les dépendances
cp .env.example .env            # crée ton fichier de configuration
```

Ouvre le fichier `.env` et change au minimum :
- `ADMIN_USER` et `ADMIN_PASS` → tes identifiants pour l'espace admin
- `SESSION_SECRET` → une longue chaîne aléatoire (n'importe quel texte, plus c'est long mieux c'est)

Ensuite :

```bash
npm run seed     # ajoute des catégories/produits d'exemple (à faire une seule fois)
npm start        # démarre le site
```

Le site est accessible sur **http://localhost:3000**
L'espace admin est sur **http://localhost:3000/admin.html**

Tu peux supprimer les produits d'exemple depuis l'admin une fois que tu as ajouté les tiens.

## 2. Personnaliser le site

- **Nom / logo** : dans `public/index.html`, `product.html`, `cart.html`, `checkout.html`,
  `admin.html` → cherche `SF<span>E</span>` et remplace par ton nom.
- **Couleurs et polices** : tout est centralisé en haut du fichier `public/css/style.css`
  dans la section `:root { ... }` (variables `--bone`, `--ink`, `--ochre`, `--teal`...).
  Change les codes couleur là, tout le site suit automatiquement.
- **Produits / catégories / commandes** : tout se gère depuis `/admin.html`, pas besoin de toucher au code.
- **Images produits** : tu peux mettre n'importe quelle URL d'image dans le champ "URL de l'image"
  de l'admin. Pour héberger tes propres photos, tu peux utiliser un service gratuit comme
  Cloudinary ou simplement héberger les images sur ton propre hébergement et coller le lien.

## 3. Mettre le site en ligne (déploiement)

Ce projet est un serveur Node.js classique — il peut être hébergé sur n'importe quel service
qui supporte Node.js. Voici les options les plus simples, de la plus facile à la plus flexible.

### Option A — Render.com (le plus simple, gratuit pour démarrer)

1. Crée un compte sur [render.com](https://render.com)
2. Mets ton projet sur GitHub (crée un dépôt et pousse le dossier `sfe`)
3. Sur Render : **New → Web Service** → connecte ton dépôt GitHub
4. Configure :
   - Build command : `npm install`
   - Start command : `npm start`
5. Dans l'onglet **Environment**, ajoute les variables `ADMIN_USER`, `ADMIN_PASS`, `SESSION_SECRET`
6. Important : ajoute un **disque persistant** (Render → Disks) monté sur `/opt/render/project/src/data`
   pour que ta base de données ne soit pas effacée à chaque redéploiement.
7. Une fois déployé, connecte ton propre nom de domaine depuis l'onglet **Settings → Custom Domains**
   (tu achètes le domaine chez un registrar comme OVH, Namecheap ou GoDaddy, puis tu pointes le DNS
   vers Render en suivant leurs instructions).

### Option B — Railway.app

Même principe que Render : connecte ton dépôt GitHub, Railway détecte automatiquement Node.js,
ajoute les mêmes variables d'environnement, et active un volume persistant pour le dossier `data/`.

### Option C — VPS (Hostinger, OVH, DigitalOcean...) — plus de contrôle

1. Loue un petit VPS (Ubuntu recommandé)
2. Installe Node.js et [PM2](https://pm2.keymetrics.io/) (`npm install -g pm2`)
3. Copie ton projet sur le serveur (`git clone` ou `scp`)
4. `npm install --production` puis `pm2 start server/index.js --name sfe`
5. Installe Nginx comme reverse proxy pour rediriger le port 80/443 vers le port 3000,
   et [Certbot](https://certbot.eff.org/) pour activer le HTTPS gratuitement
6. Pointe ton nom de domaine (acheté séparément) vers l'IP du VPS

> Je ne peux pas acheter un nom de domaine ou déployer directement à ta place — ce sont des
> actions qui nécessitent tes propres comptes et paiements. Mais toutes les étapes ci-dessus
> sont directes à suivre, et je peux t'aider à débugger si tu bloques sur une étape précise.

## 4. Sécurité avant la mise en ligne

- [ ] Change `ADMIN_USER` / `ADMIN_PASS` (ne garde jamais `admin` / `changeme123`)
- [ ] Change `SESSION_SECRET` par une valeur unique et longue
- [ ] Ne mets jamais le fichier `.env` sur GitHub (déjà exclu via `.gitignore`)
- [ ] Fais des sauvegardes régulières du fichier `data/sfe.db` (c'est toute ta base de données)

## 5. Nouvelles fonctionnalités

### Comptes clients
Les clients peuvent créer un compte (email + mot de passe) depuis `/account.html`. Une fois
connectés :
- leurs informations de livraison sont pré-remplies automatiquement à la commande ;
- ils retrouvent l'historique de leurs commandes dans "Mes commandes" ;
- ils peuvent télécharger la facture ou le reçu de chaque commande (bouton "Imprimer /
  Enregistrer en PDF").

Le mot de passe est stocké de façon sécurisée (haché, jamais en clair). La commande en tant
qu'invité (sans compte) reste toujours possible.

**Connexion avec Google (à activer plus tard) :** la base de données est déjà prête à recevoir
un compte Google (colonnes `auth_provider` et `google_id`). Pour l'activer, il faudra :
1. Créer un projet sur [Google Cloud Console](https://console.cloud.google.com/) et générer un
   **Client ID** et un **Client Secret** OAuth 2.0.
2. Ajouter ces identifiants dans le fichier `.env`.
3. Demander l'ajout du bouton "Se connecter avec Google" — dites-le-moi quand vous êtes prêt,
   je m'occupe du code.

### Facture et reçu
Chaque commande peut être exportée en facture ou en reçu depuis :
- `/admin.html` → onglet **Commandes** → colonne "Documents" (accessible à l'admin pour
  toutes les commandes) ;
- `/account.html` → "Mes commandes" (accessible au client pour ses propres commandes
  uniquement).

Le document s'ouvre dans une page imprimable ; le bouton "Imprimer / Enregistrer en PDF"
utilise l'impression du navigateur (choisir "Enregistrer en PDF" comme imprimante pour obtenir
un fichier PDF).

### Tableau de bord admin
Un nouvel onglet **Tableau de bord**, séparé dans le menu de l'admin, affiche :
- le total des ventes, le nombre de commandes, le panier moyen, le nombre de clients inscrits ;
- les produits les plus vendus (quantité et revenu) ;
- les commandes récentes ;
- les produits en stock faible.

### Ordre d'affichage des produits
Dans `/admin.html` → onglet **Produits**, chaque ligne a des flèches ▲▼ qui permettent de
faire monter ou descendre un produit dans la liste. L'ordre choisi ici est exactement l'ordre
dans lequel les produits apparaissent sur le site pour les clients.

## 6. Évolutions possibles (si tu veux aller plus loin plus tard)

- Paiement en ligne (carte bancaire) via un fournisseur comme Konnect, ClicToPay, ou Stripe
- Envoi automatique de SMS/email de confirmation de commande
- Upload d'images directement depuis l'admin (au lieu de coller une URL)
- Multi-comptes admin avec rôles différents
