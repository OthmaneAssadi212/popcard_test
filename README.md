# Popcard Backend Test

## Description

Backend Node.js / Express pour un test technique Popcard.

Le projet expose :

- des endpoints CRUD pour `enterprises`, `clients` et `transactions`
- un endpoint `POST /api/purchases` qui valide une demande d'achat, calcule les points, puis délègue le traitement à BullMQ
- un endpoint `POST /api/receipts/extract` qui reçoit une image de ticket, lance l'OCR Google Vision, tente un parsing LLM OpenAI, puis bascule sur un parser local en cas d'échec

Tous les endpoints sous `/api` sont protégés par JWT.

## Stack réelle

- Node.js avec ESM (`"type": "module"`)
- Express
- MongoDB + Mongoose
- Redis + BullMQ
- Multer pour l'upload en mémoire
- Google Cloud Vision pour l'OCR
- OpenAI Responses API pour le parsing LLM
- `node:test` pour les tests unitaires présents

## Arborescence utile

```text
server.js
src/app.js
src/config/db.js
src/config/redis.js
src/controllers/
src/middlewares/
src/models/
src/queues/purchaseQueue.js
src/routes/
src/services/
src/workers/purchaseWorker.js
scripts/generateToken.js
tests/pointsCalculator.test.js
```

## Prérequis

- Node.js installé
- MongoDB accessible
- Redis accessible
- un secret JWT
- un compte OpenAI avec clé API si vous voulez utiliser le parsing LLM
- des credentials Google Cloud Vision si vous voulez utiliser l'OCR

Le SDK Google Cloud Vision utilise les mécanismes standard d’Application Default Credentials (ADC).
En local, vous pouvez vous authentifier avec `gcloud auth application-default login`.
Si vous utilisez un fichier de service account, `GOOGLE_APPLICATION_CREDENTIALS` peut aussi être défini.

## Variables d'environnement

Créer un fichier `.env` à la racine avec les variables suivantes :

```dotenv
MONGO_URI=...
REDIS_HOST=...
REDIS_PORT=...
JWT_SECRET=...
OPENAI_API_KEY=sk-...

```

Notes :

- `MONGO_URI` est requis pour l'API et le worker.
- `REDIS_HOST` et `REDIS_PORT` sont requis pour la queue BullMQ et le worker.
- `JWT_SECRET` est requis pour protéger `/api` et pour générer un token via le script `token`.
- `OPENAI_API_KEY` est requis pour le parsing LLM. Si l'appel LLM échoue, le contrôleur bascule sur le parser local.
- `GOOGLE_APPLICATION_CREDENTIALS` n'est pas lu directement dans le code, mais il est requis par `@google-cloud/vision`.

## Installation

```bash
npm install
```

## Lancement

### 1. Démarrer l'API

```bash
npm run dev
```

L'API écoute sur le port `3000`.

### 2. Démarrer le worker séparément

Le traitement des achats n'est pas fait dans le process HTTP. Il faut lancer le worker dans un second terminal :

```bash
npm run worker
```

Sans ce worker, `POST /api/purchases` retourne bien `202 Accepted`, mais les points du client et la transaction ne seront pas persistés.

### 3. Générer un token JWT de test

```bash
npm run token
```

Ce script signe un token avec `JWT_SECRET` et affiche un Bearer token utilisable sur tous les endpoints `/api`.

## Scripts disponibles

```json
{
  "test": "node --test tests/pointsCalculator.test.js",
  "dev": "nodemon server.js",
  "token": "node scripts/generateToken.js",
  "worker": "node src/workers/purchaseWorker.js"
}
```

## Authentification

Tous les endpoints sous `/api` exigent un header :

```http
Authorization: Bearer <token>
```

En cas d'absence de token, de format invalide ou de JWT expiré, l'API répond avec un payload d'erreur structuré.

## Format d'erreur

Format standard côté API :

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Readable error message",
    "details": null
  }
}
```

Exemples de codes présents dans le code :

- `UNAUTHORIZED`
- `VALIDATION_ERROR`
- `ENTERPRISE_NOT_FOUND`
- `CLIENT_NOT_FOUND`
- `POINTS_CALCULATION_ERROR`
- `FILE_REQUIRED`
- `INVALID_FILE_TYPE`
- `OCR_EMPTY_RESULT`
- `OCR_FAILED`
- `LLM_QUOTA_EXCEEDED`
- `LLM_PARSE_FAILED`
- `RATE_LIMIT_EXCEEDED`

## Endpoints réels

### Healthcheck

#### `GET /`

Réponse texte simple :

```text
API is running...
```

### Enterprises

#### `GET /api/enterprises`

Liste toutes les entreprises.

#### `POST /api/enterprises`

Crée une entreprise.

Body attendu selon le mode de fidélité :

```json
{
  "name": "Linear Shop",
  "loyaltyMode": "linear",
  "linearRate": 10
}
```

ou

```json
{
  "name": "Category Shop",
  "loyaltyMode": "category",
  "categories": [
    { "name": "food", "rate": 5 },
    { "name": "electronics", "rate": 20 }
  ]
}
```

ou

```json
{
  "name": "Tier Shop",
  "loyaltyMode": "tier",
  "tiers": [
    { "min": 0, "max": 100, "rate": 10 },
    { "min": 101, "max": 500, "rate": 8 }
  ]
}
```

#### `GET /api/enterprises/:id`

Retourne une entreprise par id.

#### `PUT /api/enterprises/:id`

Met à jour une entreprise.

#### `DELETE /api/enterprises/:id`

Supprime une entreprise.

### Clients

#### `GET /api/clients`

Liste tous les clients.

#### `POST /api/clients`

Crée un client.

```json
{
  "clientId": "client_001",
  "enterpriseId": "64f000000000000000000001",
  "points": 0
}
```

`points` est optionnel côté modèle et vaut `0` par défaut.

#### `GET /api/clients/:id`

Retourne un client par id Mongo.

#### `PUT /api/clients/:id`

Met à jour un client.

#### `DELETE /api/clients/:id`

Supprime un client.

### Transactions

#### `GET /api/transactions`

Liste toutes les transactions.

#### `POST /api/transactions`

Crée une transaction directement.

```json
{
  "enterpriseId": "64f000000000000000000001",
  "clientId": "client_001",
  "amount": 150,
  "pointsEarned": 15,
  "category": "food"
}
```

#### `GET /api/transactions/:id`

Retourne une transaction par id.

#### `PUT /api/transactions/:id`

Met à jour une transaction.

#### `DELETE /api/transactions/:id`

Supprime une transaction.

### Purchases

#### `POST /api/purchases`

Valide une demande d'achat, calcule les points immédiatement, crée un job BullMQ, puis répond `202`.

Body :

```json
{
  "enterpriseId": "64f000000000000000000001",
  "clientId": "client_001",
  "amount": 150,
  "category": "food"
}
```

Règles réelles :

- `enterpriseId` requis
- `clientId` requis
- `amount` doit être un nombre strictement positif
- `category` est requise uniquement si l'entreprise est en mode `category`
- le client doit exister pour l'entreprise

Réponse type :

```json
{
  "success": true,
  "message": "Purchase received and queued for processing",
  "data": {
    "enterpriseId": "64f000000000000000000001",
    "clientId": "client_001",
    "amount": 150,
    "category": "food",
    "pointsEarned": 30,
    "jobId": "123",
    "status": "queued"
  }
}
```

### Receipt extraction

#### `POST /api/receipts/extract`

Endpoint multipart pour l'extraction de données de ticket.

Contraintes réelles :

- champ fichier obligatoire : `receipt`
- formats acceptés : `image/jpeg`, `image/png`
- taille max : `5 MB`
- route protégée par JWT
- rate limit : `5` requêtes par minute

Exemple `curl` :

```bash
curl -X POST http://localhost:3000/api/receipts/extract \
  -H "Authorization: Bearer <token>" \
  -F "receipt=@/absolute/path/to/receipt.png"
```

Réponse type :

```json
{
  "success": true,
  "message": "Receipt processed successfully",
  "data": {
    "amount": 125.5,
    "date": "2026-04-20",
    "reference": "ABC-1234",
    "confidence": "high",
    "parserUsed": "llm",
    "rawText": "..."
  }
}
```

## Flux receipt : OCR, LLM, fallback

Le flux exact de `POST /api/receipts/extract` est le suivant :

1. validation du fichier uploadé via Multer
2. OCR Google Vision via `documentTextDetection`
3. tentative de parsing structuré via OpenAI Responses API avec schéma JSON strict
4. en cas d'échec LLM, fallback sur un parser local regex / heuristiques
5. réponse JSON incluant `amount`, `date`, `reference`, `confidence`, `parserUsed`, `rawText`

### OCR

- service : `src/services/ocrService.js`
- provider : Google Cloud Vision
- sortie attendue : texte brut OCR
- erreur dédiée si aucun texte n'est extrait : `OCR_EMPTY_RESULT`

### Parsing LLM

- service : `src/services/llmReceiptParserService.js`
- provider : OpenAI
- modèle utilisé dans le code : `gpt-4.1-mini`
- format attendu : JSON conforme à un schéma strict
- sanitation appliquée après parsing :
  - `amount` doit être un nombre positif
  - `date` doit être au format `YYYY-MM-DD`
  - `reference` trop courte ou invalide est mise à `null`

### Fallback parser

- service : `src/services/receiptParserService.js`
- activé si le parsing LLM échoue
- heuristiques locales pour :
  - montant
  - date
  - référence

### Confidence

Deux valeurs sont possibles :

- `high`
- `low`

Comportement réel :

- côté LLM, la confiance est recalculée localement à partir du texte OCR et non simplement acceptée telle quelle depuis le modèle
- côté fallback parser, la confiance passe à `high` si `amount`, `date` et `reference` sont tous présents ; sinon `low`

## Queue et worker

### Queue

- fichier : `src/queues/purchaseQueue.js`
- nom de queue : `purchase-points`
- backend : Redis
- retries : `3`
- backoff : exponentiel, délai initial `1000 ms`

### Worker

- fichier : `src/workers/purchaseWorker.js`
- process séparé de l'API HTTP
- rôle :
  - consommer les jobs de la queue
  - incrémenter les points du client
  - créer une transaction
  - logger les événements de succès / échec

Le worker doit être lancé explicitement.

## Calcul des points

Le service `src/services/pointsCalculator.js` supporte trois modes :

- `linear`
- `category`
- `tier`

Règles réelles :

- `linear` : `Math.floor(amount / linearRate)`
- `category` : `Math.floor(amount / category.rate)` après normalisation `trim().toLowerCase()`
- `tier` : `Math.floor(amount / tier.rate)` pour la tranche dont `min <= amount <= max`

## Tests présents

Commande :

```bash
npm test
```

Le script exécute :

```bash
node --test tests/pointsCalculator.test.js
```

Couverture réellement présente :

- tests unitaires du service `calculatePoints`
- cas couverts :
  - mode `linear`
  - mode `category`
  - mode `tier`
  - montants invalides
  - configurations invalides
  - catégories inconnues
  - bornes de tiers

Il n'existe pas de tests d'intégration HTTP ni de tests du worker dans l'état actuel du repo.

## Bonus présents dans le repo

- tests unitaires sur le calcul des points
- rate limiting sur `POST /api/receipts/extract`

## Limites connues

- pas d'idempotency sur `POST /api/purchases`
- pas de tests d'intégration API
- pas de tests du worker BullMQ
- le fallback parser est plus simple que le parser LLM

## Soumission / vérification minimale

Pour une vérification manuelle minimale :

1. installer les dépendances
2. renseigner `.env`
3. démarrer MongoDB
4. démarrer Redis
5. lancer l'API avec `npm run dev`
6. lancer le worker avec `npm run worker`
7. générer un token avec `npm run token`
8. tester au moins :
   - `POST /api/purchases`
   - `POST /api/receipts/extract`
   - `npm test`
