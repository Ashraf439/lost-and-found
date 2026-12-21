# Foundly — Community Lost & Found

A full-stack MERN application that helps campus and local communities report lost or found items, discover nearby listings through an interactive map, and securely verify ownership before sharing contact information.

Foundly aims to simplify the process of recovering lost belongings by providing a centralized platform with location-based discovery and a privacy-first claim verification system.

## Core Features

- **Map-Based Discovery:** Pin item locations and discover nearby listings using distance-based filtering with Leaflet and OpenStreetMap.
- **Privacy-First Claim Workflow:** Users posting found items can create verification questions. Claimants submit answers, and the finder's contact details remain hidden until the poster approves the claim.
- **User Activity Dashboard:** Manage posted items, review incoming claims, and track submitted claim statuses.
- **Optional Media Uploads:** Upload JPEG, PNG, and WebP item images up to 5 MB using Cloudinary.
- **Automated Archiving:** A scheduled daily job automatically archives open listings older than 30 days.
- **Search and Filtering:** Search listings using keywords, categories, item types, and geographical distance.
- **Authentication:** JWT-based authentication protects user-specific operations and restricted API endpoints.

## Tech Stack & Architecture

### Technologies Used

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| Maps | Leaflet, OpenStreetMap |
| Image Uploads | Multer, Cloudinary |
| Scheduled Tasks | Node-Cron |
| Testing | Automated API validation tests |

### Application Architecture

Foundly follows a client-server architecture in which the React frontend communicates with the Express backend through REST APIs.

**Frontend (`client/`)**

The frontend is developed using React and Vite. It provides the user interface for authentication, item reporting, listing discovery, and claim management. Leaflet is used to display interactive maps and support location-based discovery.

**Backend (`server/`)**

The backend uses Node.js and Express.js to handle authentication, item management, claim verification, and business logic. JWT bearer authentication protects routes that require an authenticated user.

Multer handles multipart image uploads, while Cloudinary provides optional cloud-based image storage.

**Database**

MongoDB stores user information, item listings, and claim details. Mongoose manages database schemas and interactions.

A `2dsphere` geospatial index supports location-based queries, while a text index enables keyword-based searches.

### Architecture Overview

```text
                 React Frontend
                  (Vite + React)
                        |
                        | REST API Requests
                        |
                 Express Backend
                   (Node.js)
                        |
           +------------+------------+
           |            |            |
      Authentication  Items       Claims
           |            |            |
           +------------+------------+
                        |
                  MongoDB Atlas
                        |
               +--------+--------+
               |                 |
          Geospatial Index   Text Index

        Optional Image Uploads
               |
        Multer + Cloudinary

        Scheduled Archiving
               |
            Node-Cron
```

## Installation & Execution

### Prerequisites

- Node.js 18 or later
- npm
- Local MongoDB instance or MongoDB Atlas connection string
- Cloudinary account (optional, required only for image uploads)

### 1. Clone the Repository

```bash
git clone https://github.com/Ashraf439/lost-and-found.git
cd lost-and-found
```

### 2. Install Dependencies

Run the following command from the project root:

```bash
npm install
```

### 3. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and configure the following variables:

| Variable | Description | Required |
|---|---|---|
| `MONGODB_URI` | MongoDB connection string | Yes |
| `JWT_SECRET` | Secret key used for signing JWT tokens | Yes |
| `PORT` | Backend server port (default: 5000) | No |
| `CLIENT_ORIGIN` | Allowed frontend CORS origin | No |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | No |
| `CLOUDINARY_API_KEY` | Cloudinary API key | No |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | No |

Cloudinary credentials are optional. The application supports creating listings without images.

### 4. Run in Development Mode

Open two separate terminals.

**Terminal 1 — Backend**

```bash
npm run dev
```

The Express API runs at:

`http://localhost:5000`

**Terminal 2 — Frontend**

```bash
npm run dev:client
```

The React application runs at:

`http://localhost:5173`

Vite proxies `/api` requests to the backend during development.

### 5. Production Build and Start

Build the frontend and validate the backend:

```bash
npm run build
```

Start the Express application:

```bash
npm start
```

## Main API Endpoints

All API endpoints are prefixed with `/api`.

| Module | Method | Endpoint | Access |
|---|---|---|---|
| Authentication | POST | `/auth/register` | Public |
| Authentication | POST | `/auth/login` | Public |
| Listings | GET | `/items` | Public |
| Listings | POST | `/items` | Authenticated |
| Claims | GET | `/items/:id/question` | Public |
| Claims | POST | `/items/:id/claim` | Authenticated |
| Claims | PATCH | `/items/:id/claims/:claimId` | Poster |
| Resolution | PATCH | `/items/:id/resolve` | Authenticated |
| User Activity | GET | `/items/my-activity` | Authenticated |
| Health Check | GET | `/health` | Public |

### Listing Filters

The `GET /items` endpoint supports the following query parameters:

- `type` — Filter by item type.
- `category` — Filter by item category.
- `q` — Search using keywords.
- `lat` and `lng` — Geographical coordinates.
- `dist` — Search radius in metres.
- `page` — Pagination page.
- `limit` — Number of results per page.

The default search radius is 500 metres, with a maximum of 50,000 metres.

## Application Workflow

### 1. User Authentication

Users register and log in to access protected application features. The backend generates JWT tokens that are used to authenticate subsequent requests.

### 2. Reporting Lost and Found Items

Authenticated users can create listings by providing item details, descriptions, categories, and geographical locations. Users can optionally upload item images.

### 3. Location-Based Discovery

Users can explore listings through an interactive map and filter nearby items based on their geographical coordinates and selected search radius.

### 4. Claim Verification

When posting a found item, the user can provide a verification question. Another user can submit a claim by answering that question.

The poster can review incoming claims and approve or reject them.

Finder contact information remains private until the poster approves the claim.

### 5. Item Resolution and Archiving

Users can manage their listings and resolve items when belongings are recovered. A scheduled daily task automatically archives open listings older than 30 days.

## Screenshots & Demonstration

The following screenshots demonstrate the application interface and development workflow using Code0.

### Application UI

**Foundly — Community Lost & Found Application**

![Foundly Application UI](docs/app-image.png)

### Code0 Workflow & Task Execution

**Architecture & Planning**

![Code0 Architecture Planning](docs/planning.png)

**Phased Tasks Setup**

![Code0 Task Setup](docs/setting%20the%20tasks.png)

**Testing & Build Verification**

![Code0 Testing and Build Verification](docs/testing.png)

## Testing & Known Limitations

### Automated API Testing

Run the automated test suite using:

```bash
npm test
```

The project includes 11 validation assertions covering:

- Invalid authentication inputs.
- Protected item routes.
- Feed filtering and coordinate validation.
- Claim review validation.

These validation tests are designed to run without requiring a live database.

### Live Database Verification

The application was also tested against MongoDB Atlas.

The verification included:

- API health checks.
- Paginated item retrieval.
- Database connectivity.
- Data persistence.

### Known Limitations

- Leaflet requires an active internet connection to retrieve OpenStreetMap tiles.
- Campus email-domain verification is not currently implemented.
- Cloud deployment configurations are not included in this build.

## Code0 Usage Experience

The application was planned, implemented, and tested using the **Code0 VS Code extension by Frigga Cloud Labs**.

Code0 was used throughout the development process to organize tasks, assist with implementation, and support testing and verification.

Development was organized into four phases consisting of nine tasks.

**Development Branch:**

`code0/c-users-ashra-code0-plans-campus-lost-found-board`

### 1. Multi-Phase Architecture Planning

Converted the initial application requirements into a structured four-phase development plan.

The phases included:

- Backend Foundation
- Claim Workflow & Automation
- React Application
- Testing & Delivery

Used Code0 to organize the implementation into nine tasks with explicit command permissions for operations such as `npm install`, `npm test`, and `npm run build`.

**Outcome:** Established a structured development workflow with clearly defined implementation phases and tasks.

### 2. Repository Checkout & Workspace Setup

During the Code0 pre-flight checks, identified that the local repository checkout was missing.

Cloned the repository locally and connected the feature branch to the development workspace so that implementation tasks could be completed and committed properly.

**Outcome:** Resolved the workspace setup issue and established the repository environment for development.

### 3. Backend Development & Privacy Implementation

Used Code0 tasks to implement Express routes, Mongoose schemas, geospatial indexes, and claim approval endpoints.

Independently reviewed the authorization middleware to verify that finder contact information remained hidden until the poster approved a claim.

**Outcome:** Implemented the backend functionality and verified the privacy-related authorization logic.

### 4. React Application & Map Integration

Used Code0 during the development of the React and Vite frontend, including the application interface and Leaflet-based location selection and filtering.

Verified the frontend-to-backend communication and `/api` proxy configuration to ensure requests were routed to the Express server running on port 5000.

**Outcome:** Integrated the frontend with the backend and verified API communication and map functionality.

### 5. Testing & Build Verification

Used Code0 to create targeted API validation tests covering authentication, protected routes, listing filters, coordinate validation, and claim review.

Independently executed the test suite and production build using:

```bash
npm test
npm run build
```

Also verified live database connectivity and persistence using MongoDB Atlas.

**Outcome:** Verified the major application workflows through automated validation, build execution, and database connectivity checks.

## Future Improvements

- Campus email-domain verification.
- Real-time notifications for claim updates.
- Enhanced map-based discovery and filtering.
- Cloud deployment and production monitoring.
- Additional automated integration and end-to-end testing.

## Conclusion

Foundly provides a centralized platform for reporting and discovering lost and found items within campus and local communities.

By combining location-based discovery, secure claim verification, authentication, and automated listing management, the application aims to make recovering lost belongings easier and more reliable.

The project provided practical experience in full-stack MERN development, REST API design, database integration, authentication, geospatial queries, testing, and AI-assisted development workflows using Code0.

---

**Developed by Shaik Ashraf**

**GitHub Repository:** [Ashraf439/lost-and-found](https://github.com/Ashraf439/lost-and-found)
