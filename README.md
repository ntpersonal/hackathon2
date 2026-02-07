# TILI - Internal Management Platform

![TILI Logo](./tili-frontend/public/assets/logo.png)

## 📋 À propos du projet

**TILI (Tunisia Inclusive Labor Institute)** est une plateforme web de gestion interne développée pour l'association Tunisia Inclusive Labor Institute, une organisation engagée dans la promotion du travail inclusif, équitable et durable en Tunisie.

### 🎯 Objectifs

Cette application web centralise et structure la gestion interne de l'association en permettant de :
- ✅ Centraliser l'ensemble des documents et rapports
- ✅ Structurer les projets, réunions et activités
- ✅ Gérer les accès selon les rôles des membres
- ✅ Assurer un suivi clair et historique des actions
- ✅ Améliorer la collaboration, la transparence et l'efficacité interne

### 👥 Utilisateurs cibles

- **Administrateurs** : Gestion complète de la plateforme
- **Chefs de projet** : Gestion d'équipes et de projets
- **Consultants/Membres** : Accès aux ressources et tâches assignées

---

## 🚀 Fonctionnalités

### 🔐 Gestion des utilisateurs
- Authentification sécurisée (JWT)
- Gestion des rôles (Admin, Chef de Projet, Consultant)
- Profils utilisateurs personnalisables
- Gestion des invitations d'équipe

### 📁 Gestion documentaire
- Upload et téléchargement de documents
- Classement par type (rapports, comptes rendus, documents administratifs)
- Contrôle d'accès par niveau (public, équipe, privé)
- Historique des documents
- Support PDF et autres formats

### 👥 Gestion d'équipes
- Création et gestion d'équipes multiples
- Invitation de membres
- Gestion des rôles au sein des équipes
- Vue d'ensemble des membres

### 📊 Gestion de projets
- Création et suivi de projets
- Association projets-équipes
- Suivi de l'avancement
- Catégorisation des projets

### ✅ Gestion des tâches
- Création et assignation de tâches
- Tableau Scrum Board (Kanban)
- Filtrage par projet
- Statuts : À faire, En cours, Révision, Terminé
- Priorités et dates d'échéance
- Permissions basées sur les rôles

### 📅 Calendrier et événements
- Calendrier interactif
- Création d'événements liés aux équipes/projets
- Vue mensuelle
- Filtrage par équipe et projet
- Permissions de lecture/écriture selon le rôle

### 🤝 Gestion des réunions
- Planification de réunions
- Gestion des participants
- Comptes rendus
- Historique des réunions

### 🔔 Système de notifications
- Notifications en temps réel
- Alertes pour :
  - Assignation de tâches
  - Nouvelles tâches dans les projets
  - Invitations d'équipe
  - Mises à jour importantes
- Badge de compteur non lu
- Marquage comme lu/non lu

### 📈 Tableau de bord
- Vue d'ensemble des activités
- Statistiques par rôle
- Projets actifs
- Tâches en cours
- Réunions à venir

### 🌍 Internationalisation (i18n)
- Support multilingue (Français/Anglais)
- Changement de langue dynamique
- Traductions complètes de l'interface

---

## 🛠️ Technologies utilisées

### Frontend
- **React 18** avec TypeScript
- **Material-UI (MUI)** pour l'interface utilisateur
- **React Router** pour la navigation
- **React Hook Form** pour la gestion des formulaires
- **i18next** pour l'internationalisation
- **Vite** comme bundler

### Backend
- **Node.js** avec Express.js
- **Sequelize ORM** pour la base de données
- **MySQL/MariaDB** comme base de données
- **JWT** pour l'authentification
- **Multer** pour l'upload de fichiers
- **bcrypt** pour le hachage des mots de passe

### Architecture
- Architecture client-serveur
- API RESTful
- Authentification par tokens JWT
- Gestion des rôles et permissions
- Upload de fichiers sécurisé

---

## 📦 Installation

### Prérequis
- Node.js (v16 ou supérieur)
- MySQL/MariaDB
- npm ou yarn

### 1. Cloner le repository
```bash
git clone https://github.com/votre-repo/tili-platform.git
cd tili-platform
```

### 2. Configuration du Backend

```bash
cd tili-backend

# Installer les dépendances
npm install

# Créer le fichier .env
cp .env.example .env
```

Configurer le fichier `.env` :
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=votre_mot_de_passe
DB_NAME=tili_db
JWT_SECRET=votre_secret_jwt_tres_securise
NODE_ENV=development
```

Créer la base de données :
```bash
# Se connecter à MySQL
mysql -u root -p

# Créer la base de données
CREATE DATABASE tili_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

Exécuter les migrations :
```bash
# Migration pour les événements
node run-migration.js

# Migration pour les documents
node run-migration.js migrations/update_documents_table.sql

# Migration pour le statut "review" des tâches
node run-add-review-status.js
```

Démarrer le serveur :
```bash
npm start
```

Le backend sera accessible sur `http://localhost:5000`

### 3. Configuration du Frontend

```bash
cd tili-frontend

# Installer les dépendances
npm install

# Créer le fichier .env
cp .env.example .env
```

Configurer le fichier `.env` :
```env
VITE_API_URL=http://localhost:5000/api
```

Démarrer l'application :
```bash
npm run dev
```

L'application sera accessible sur `http://localhost:5173`

---

## 👤 Comptes par défaut

Après l'installation, vous pouvez créer des comptes de test ou utiliser les comptes suivants (si seedés) :

### Administrateur
- Email : `admin@tili.tn`
- Mot de passe : `Admin123!`

### Chef de Projet
- Email : `chef@tili.tn`
- Mot de passe : `Chef123!`

### Consultant
- Email : `consultant@tili.tn`
- Mot de passe : `Consultant123!`

---

## 📖 Guide d'utilisation

### Pour les Administrateurs
1. **Gestion des utilisateurs** : Créer, modifier, désactiver des comptes
2. **Vue globale** : Accès à tous les projets, équipes et documents
3. **Configuration** : Paramètres de la plateforme
4. **Tableau de bord** : Statistiques complètes

### Pour les Chefs de Projet
1. **Créer une équipe** : Inviter des consultants
2. **Créer des projets** : Associer à votre équipe
3. **Gérer les tâches** : Créer et assigner des tâches
4. **Planifier des réunions** : Organiser et documenter
5. **Valider le travail** : Approuver les tâches en révision

### Pour les Consultants
1. **Rejoindre une équipe** : Accepter les invitations
2. **Consulter les documents** : Accéder aux ressources
3. **Gérer vos tâches** : Mettre à jour le statut (À faire → En cours → Révision)
4. **Participer aux réunions** : Consulter le calendrier
5. **Consulter le calendrier** : Vue des événements (lecture seule)

---

## 🔒 Sécurité

- ✅ Authentification JWT avec expiration
- ✅ Hachage des mots de passe avec bcrypt
- ✅ Validation des entrées côté serveur
- ✅ Protection CORS configurée
- ✅ Gestion des permissions par rôle
- ✅ Upload de fichiers sécurisé avec validation
- ✅ Protection contre les injections SQL (Sequelize ORM)

---

## 📱 Responsive Design

L'application est entièrement responsive et s'adapte à tous les écrans :
- 💻 Desktop
- 📱 Tablette
- 📱 Mobile

---

## 🌐 API Endpoints

### Authentification
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `GET /api/auth/me` - Profil utilisateur

### Utilisateurs
- `GET /api/users` - Liste des utilisateurs (Admin)
- `GET /api/users/:id` - Détails utilisateur
- `PUT /api/users/:id` - Modifier utilisateur
- `DELETE /api/users/:id` - Supprimer utilisateur

### Équipes
- `GET /api/teams` - Liste des équipes
- `POST /api/teams` - Créer une équipe
- `GET /api/teams/:id` - Détails équipe
- `PUT /api/teams/:id` - Modifier équipe
- `POST /api/teams/:id/invite` - Inviter un membre

### Projets
- `GET /api/projects` - Liste des projets
- `POST /api/projects` - Créer un projet
- `GET /api/projects/:id` - Détails projet
- `PUT /api/projects/:id` - Modifier projet

### Tâches
- `GET /api/tasks` - Liste des tâches
- `POST /api/tasks` - Créer une tâche
- `PUT /api/tasks/:id` - Modifier une tâche
- `DELETE /api/tasks/:id` - Supprimer une tâche

### Documents
- `GET /api/documents` - Liste des documents
- `POST /api/documents` - Upload document
- `GET /api/documents/:id/download` - Télécharger
- `DELETE /api/documents/:id` - Supprimer

### Réunions
- `GET /api/meetings` - Liste des réunions
- `POST /api/meetings` - Créer une réunion
- `PUT /api/meetings/:id` - Modifier réunion

### Événements
- `GET /api/events` - Liste des événements
- `POST /api/events` - Créer un événement
- `PUT /api/events/:id` - Modifier événement
- `DELETE /api/events/:id` - Supprimer événement

### Notifications
- `GET /api/notifications` - Liste des notifications
- `PUT /api/notifications/:id/read` - Marquer comme lu
- `PUT /api/notifications/read-all` - Tout marquer comme lu

---

## 🤝 Contribution

Ce projet a été développé dans le cadre d'un hackathon de 42h pour l'association TILI.

### Équipe de développement
- **Chef de Projet** : Mohamed Aziz Awadhi
- **Développeurs** : [Noms des développeurs]

---

## 📄 Licence

Ce projet est développé pour l'association Tunisia Inclusive Labor Institute (TILI).

---

## 📞 Contact

**Tunisia Inclusive Labor Institute (TILI)**
- 📍 Adresse : 02 Rue Des Omeyyades, Menzah 5, 2091 – Tunisie
- 📧 Email : awadhiaziz2@gmail.com
- 📱 Téléphone : +216 51 467 308
- 🌐 Site web : [À compléter]

---

## 🙏 Remerciements

Merci à l'association TILI pour sa confiance et à tous les participants du hackathon qui ont contribué à ce projet.

---

**Développé avec ❤️ pour TILI - Tunisia Inclusive Labor Institute**
