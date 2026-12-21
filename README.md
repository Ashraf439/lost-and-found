# Foundly — Community Lost & Found

A campus and neighborhood board for posting lost and found items, browsing nearby listings, and securely coordinating claims.

## Requirements

- Node.js 18 or newer and npm
- MongoDB locally or a MongoDB Atlas connection string
- Optional Cloudinary account to enable image uploads

## Getting started

1. Install dependencies from the repository root:

   ```sh
   npm install
   ```

2. Copy `server/.env.example` to `server/.env`, then set `MONGODB_URI` and a long, random `JWT_SECRET`. Cloudinary values are optional; without all three Cloudinary settings, creating posts without an image still works, while image upload returns an explicit service-unavailable error.

3. Start the API and frontend in separate terminals:

   ```sh
   npm run dev
   npm run dev:client
   ```

   The API listens on port 5000 and the Vite client on port 5173. Vite forwards `/api` requests to the local API. Open the Vite URL shown in the client terminal.

4. Create an account in the app. Add found items with a verification question. Claimants answer that question; only the poster can approve or decline claims. A claimant sees the finder’s contact information only when their claim has been approved.

To run only the API in production mode, use `npm start` after setting the server environment variables. Build the client and validate server syntax with `npm run build`.

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | No | API port; defaults to `5000` |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret used to sign access tokens |
| `CLIENT_ORIGIN` | No | Restricts browser CORS to this origin |
| `CLOUDINARY_CLOUD_NAME` | For image uploads | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | For image uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | For image uploads | Cloudinary API secret |

Never commit `.env` files or real credentials. The example database URI uses local MongoDB; replace it with an Atlas URI when using Atlas.

## Main API routes

All routes are prefixed with `/api`.

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Create an account and return a JWT |
| `POST` | `/auth/login` | Public | Authenticate and return a JWT |
| `GET` | `/items` | Public | Browse open items; supports `type`, `category`, `q`, `lat`, `lng`, `dist`, `page`, and `limit` |
| `POST` | `/items` | Bearer token | Create an item; accepts multipart fields and an optional `image` file |
| `GET` | `/items/:id/question` | Bearer token | Retrieve the verification question for an open found item |
| `POST` | `/items/:id/claim` | Bearer token | Submit a claim answer |
| `PATCH` | `/items/:id/claims/:claimId` | Poster only | Approve or reject a pending claim |
| `PATCH` | `/items/:id/resolve` | Poster only | Mark an open or claimed item resolved |
| `GET` | `/items/my-activity` | Bearer token | View posts, submitted claims, and approved-claim contact details |
| `GET` | `/health` | Public | Check API availability |

Send private requests with `Authorization: Bearer <token>`. Locations are GeoJSON points with coordinates in `[longitude, latitude]` order. `dist` is measured in meters and defaults to 500 when a location filter is provided; the API caps it at 50,000 meters.

## Verification

```sh
npm test
npm run build
```

The API tests cover invalid authentication inputs, protected item creation, feed filter and location validation, and claim/review input validation. The tests do not require a running MongoDB instance. Full database-backed posting, geospatial queries, claim review, and archiving should be checked against a configured MongoDB instance. The daily archive job runs at midnight in the server’s local timezone and archives open items older than 30 days.

## Notes

- Leaflet maps use OpenStreetMap tiles; an internet connection is required to load tiles.
- The backend creates a `2dsphere` index for proximity queries and a text index for item fields.
- Image uploads accept JPEG, PNG, and WebP files up to 5 MB.
- API and UI email-domain restrictions and deployment configuration are not included.
