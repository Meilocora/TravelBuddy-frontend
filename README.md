# TravelBuddy

**A full-stack mobile application for planning and managing complex multi-stage journeys.**

TravelBuddy brings itinerary planning, destinations, transportation, accommodation, activities, expenses, currencies and travel media into a single mobile workflow.

The application is built as an end-to-end full-stack project with a **React Native / Expo frontend** and a **Python / Flask backend** using SQLAlchemy and a relational data model. It integrates map and location services, Firebase-based media storage and JWT authentication.

The project focuses not only on the user-facing travel experience, but also on backend architecture, relational data modeling, resource-level authorization, automated testing and continuous integration.

---

## Screenshots

<p align="center">
  <img src="docs/images/journeys_overview.jpg" width="220" />
  <img src="docs/images/major_stage_overview.jpg" width="220" />
  <img src="docs/images/route_planning.jpg" width="220" />
</p>

<p align="center">
  <img src="docs/images/currency_calculator.jpg" width="220" />
  <img src="docs/images/media_form.jpg" width="220" />
  <img src="docs/images/expense_tracking.jpg" width="220" />
</p>

---

## Demo

See TravelBuddy in action:

[![TravelBuddy Demo](docs/images/demo_preview.png)](docs/videos/demo_compressed.mp4)

---

## Key Features

- **Stage-based journey planning**  
  Structure complex trips into journeys with an ordered list of stages. Every stage belongs to one of the journey's countries; consecutive stages in the same country are grouped in the planning view.

- **Map-based route planning**  
  Visualize destinations and routes using integrated map and location services.

- **Places & destination management**  
  Save points of interest, organize them by country and associate them with individual travel stages. On the map of a stage's country, places already in the stage are colored, and tapping a place adds it to the stage or removes it.

- **Daily briefing**  
  During a journey, "Today" shows what matters on the day: the stage (or "Travel day: Lisbon → Lagos" on the day the stage changes), today's and tomorrow's departures with countdowns, tonight's stay and whether it is booked, the money spent today and what is left per day, and the activities and places still to visit in the stage (favourites first). Reminders point at what needs doing: a stay for tonight or for a stage in the next three days that is missing or not booked, and a stage budget that is exceeded. It is put together on the phone from the journey's own data, without AI, so it also works offline. It opens from the "Current Stage" card and from "Today" in the journey's ⋮ menu; from there the journey and "Change with AI" are one tap away.

- **AI journey check**  
  "Check with AI" in the ⋮ menu of a journey's Planning tab has Claude (Claude Sonnet 5.5) review the route and schedule: the order of the stages, the days per stage, the travel between them and gaps in the dates. The report lists problems and suggestions with the stages they concern, and tapping a stage opens it; nothing in the journey is changed. Reports are saved: opening the check shows the latest one for free, and earlier ones (up to 10) can be picked by date to compare. A new check takes up to a minute, needs internet and costs a few cents, shown after every check.

- **AI place suggestions**  
  The sparkles button in a country's places list asks Claude for 8 places worth a visit, optionally guided by your wishes (e.g. "hiking, street food"). Claude checks each place in OpenStreetMap, so name, position and link are taken from OpenStreetMap rather than made up, and places the country already has are left out. The suggestions appear as a checklist: each one can be shown on the map and its website, Wikipedia article or OpenStreetMap page opened, and only the ticked places are saved. After every search the app shows what it cost (also when it failed), about a cent with the default model Claude Haiku 5.5. The stats in the user profile add up what all AI requests have cost so far (needs internet, as the costs are kept in the backend). A request takes up to a minute and needs internet; the backend must have an Anthropic API key configured. Place data © OpenStreetMap contributors (ODbL).

- **AI trip planner**  
  The sparkles button on All Journeys opens your trip plans. In a chat you describe the trip (where, when, how long, how you travel, budget); Claude researches routes, connections and accommodations on the web, asks when something is unclear and writes a draft journey with stages, transport, accommodation, activities and places, with links to its sources. The draft appears above the chat: "View" shows it in full together with any problems left (e.g. a budget that does not add up), which you can ask Claude to fix in the chat. "Create journey" turns a draft without problems into a real journey and opens it; until then nothing in your journeys changes. An answer can take a few minutes. Meanwhile the chat shows live what Claude is doing (searches, pages it reads, places it locates, draft checks) and what the answer has cost so far. The planner works on the server, so you can leave the app and find the answer when you come back; a failed answer can be sent again with one tap. Each answer shows what it cost; a full planning answer costs very roughly 10 cents (Haiku) to a few dollars (Fable), see the model choice. Chats are kept in the backend, so a plan can be continued later or deleted.

- **Changing a journey with the trip planner**  
  "Change with AI" in a journey's ⋮ menu opens a planner chat for that journey, until its last day. Tell Claude what should change, e.g. two more days, another stage, a cheaper stay or new sights. Claude changes the journey as a draft; the card above the chat shows how many changes it makes. "View" lists them: what is new, what is changed (with old and new values, e.g. "Budget: 800 € → 900 €") and what is removed, and the whole changed journey can be opened from there. "Apply changes" writes them into the journey and opens it; until then nothing in the journey changes. Spendings, photos and everything the planner does not change stay as they are, and places that are removed only leave the stage. If the journey was changed in the app meanwhile, the changes are not applied; the next message to the planner makes it read the journey again. During the journey, what already happened stays: the start date, the stages that are over (only their budget can change), the stage you are in (it stays in place and lasts at least until today) and the transportations that have already left. New stages can only follow.

- **AI model choice**  
  The journey check, the place suggestions and the trip planner each have an "AI model" field: it opens a list of the Claude models the backend offers (Fable, Opus, Sonnet, Haiku), most capable first, each with a short comment and a rough cost per request for that feature (e.g. "about 16 ¢"). The list says what the estimates rest on: the last real requests of that feature (up to 100), once there are at least three, or list prices until then. The choice is kept on the phone per feature; until one is made, or if the backend no longer offers the chosen model, the backend's default is used. The real cost is still shown after every request. Without a connection to a backend that offers the choice, the field is hidden and the default applies.

- **Share as WhatsApp message or PDF**  
  "Share" in the ⋮ menu of a journey's Planning tab, or the share button in a stage's header, opens a menu: send an overview (dates, route, arrivals, accommodation, activities, places) as a WhatsApp message, save it as a PDF in a folder of your choice (e.g. Downloads), or send the PDF to another app. Costs are left out unless "Include costs" is switched on. Everything is built from the data on the phone, so sharing also works offline. Without WhatsApp installed, the system share sheet opens instead.

- **Transportation planning**  
  Plan one or more arrivals per stage (e.g. a flight into the country followed by a train to the city), including departure and arrival information.

- **Activities & accommodation**  
  Plan activities and accommodation together with dates, locations, booking information and costs. As long as a stage's accommodation is not marked as booked, "Search on Booking.com" opens the Booking.com search with the stage's place and its arrival and departure day.

- **Expense tracking**  
  Track budgets and individual spendings per stage; the journey's spendings are the sum of its stages.

- **Travel media management**  
  Store and organize photos and videos and associate media with travel stages or saved places.

- **Gallery import with locations**  
  Pick up to 30 photos and videos at once from the device gallery. Date, location, stage and the nearest saved place are filled in automatically and can be checked and changed in a review list before everything is saved. Photos keep their GPS position. Android does not provide a position for videos (or for photos taken without GPS), so the app takes the position of a photo taken within an hour of them and marks it as estimated. Without any position no place is suggested, since the phone's current location says nothing about an older photo; this also applies when a single medium is picked. This needs full access to photos and videos plus the "location in media" permission; with access to selected photos only, the gallery shows just those.

- **Currency management**  
  Maintain travel currencies and conversion rates for multi-country journeys.

- **Offline viewing**  
  The app keeps a copy of the last loaded journeys, countries, places and media entries on the device. Without internet (e.g. on a plane) it shows this copy with a banner stating when it was loaded, and you stay logged in even if your session expired meanwhile. Changes still need a connection: while offline, the buttons that add, edit, delete or mark entries are greyed out. Map tiles and photos stored in the cloud need internet; the cached copy is deleted on logout.

- **Secure user-specific data**  
  JWT authentication and resource-level authorization ensure that users can only access and modify their own data.

- **Mobile-first workflow**  
  Built with React Native and Expo for an integrated mobile travel-planning experience.

---

## Architecture

TravelBuddy uses a separated mobile-client / REST-API architecture:

```mermaid
flowchart TD
    A["React Native / Expo<br/>TypeScript App"]
    B["Flask REST API<br/>Python"]
    C["Relational Database"]
    D["Google Maps / Location Services"]
    E["Firebase Media Storage"]

    A -->|"REST / JSON"| B
    B -->|"SQLAlchemy ORM"| C
    A --> D
    A --> E
```

The mobile client and backend API are maintained as separate repositories, allowing both parts of the application to evolve independently.

**Backend Repository:**  
[TravelBuddy Backend](https://github.com/Meilocora/TravelBuddy-backend)

---

## Tech Stack

| Area                  | Technologies                                                                    |
| --------------------- | ------------------------------------------------------------------------------- |
| **Mobile**            | Expo SDK 58, React Native 0.88 (New Architecture), TypeScript, React Navigation |
| **Maps & Location**   | Google Maps / location services                                                 |
| **Media**             | Expo Camera, Expo Media Library, Firebase Storage                               |
| **Sharing**           | Expo Print (HTML to PDF), Expo Sharing, Expo File System                        |
| **Backend**           | Python, Flask, SQLAlchemy, REST / JSON                                          |
| **Authentication**    | JWT access & refresh tokens                                                     |
| **Database**          | Relational data model via SQLAlchemy                                            |
| **Testing**           | pytest, pytest-cov                                                              |
| **Code Quality & CI** | Ruff, GitHub Actions                                                            |
| **Version Control**   | Git, GitHub                                                                     |

---

## Data Model

TravelBuddy uses a relational model designed around multi-stage journeys: a journey holds one ordered list of stages, and each stage is located in one of the journey's countries.

```mermaid
erDiagram
    USER ||--o{ JOURNEY : owns
    USER ||--o{ CUSTOM_COUNTRY : owns
    USER ||--o{ PLACE_TO_VISIT : owns
    USER ||--o{ MEDIUM : owns
    USER ||--o{ CURRENCY : owns

    JOURNEY }o--o{ CUSTOM_COUNTRY : includes
    CUSTOM_COUNTRY ||--o{ PLACE_TO_VISIT : contains

    JOURNEY ||--o{ STAGE : contains
    CUSTOM_COUNTRY ||--o{ STAGE : locates

    STAGE ||--o{ TRANSPORTATION : has
    STAGE ||--o{ ACTIVITY : contains
    STAGE ||--o| ACCOMMODATION : has

    STAGE }o--o{ PLACE_TO_VISIT : includes

    JOURNEY ||--o| COSTS : tracks
    STAGE ||--o| COSTS : tracks
    COSTS ||--o{ SPENDING : contains

    STAGE ||--o{ MEDIUM : groups
    PLACE_TO_VISIT ||--o{ MEDIUM : associates
```

This structure allows TravelBuddy to represent both high-level trip planning and detailed information for individual destinations while keeping costs, transportation and media connected to the relevant part of a journey.

---

## Authentication & Security

The backend uses JWT-based authentication with separate access and refresh tokens.

Protected API routes derive the authenticated user from the token instead of trusting user IDs supplied by the client.

Resource-level authorization ensures that users can only access or modify resources belonging to their own account.

Ownership checks also cover nested and related resources, including:

- journeys and travel stages
- activities and transportation
- places and custom countries
- media
- currencies
- expenses and spendings
- bulk and reorder operations

Authorization behavior is covered by automated regression tests.

---

## Testing & Code Quality

The backend includes automated tests with `pytest`, focusing particularly on authentication, authorization and ownership boundaries.

Security regression tests verify scenarios such as:

- users cannot access or delete resources owned by another user
- foreign stages cannot be modified through reorder operations
- media cannot be linked to resources owned by another user
- child resources cannot be modified through unrelated parent resources
- updates to one journey cannot unintentionally modify another journey

Tests run against an isolated test database.

Code quality is checked using **Ruff**, while **GitHub Actions** automatically runs linting and tests on pushes and pull requests.

Run the test suite locally:

```bash
python -m pytest -v
```

Run tests with coverage:

```bash
python -m pytest --cov=app --cov-report=term-missing
```

Run the linter:

```bash
ruff check .
```

The frontend has its own test suite with **Jest** and React Native Testing Library. A pre-commit hook runs it, and **GitHub Actions** runs the TypeScript type check and the tests on pushes and pull requests:

```bash
npm test               # run the tests
npm run typecheck      # check the types of the app and the tests (tsc)
```

## Getting Started

TravelBuddy consists of a mobile frontend and a separate Flask backend.

### Prerequisites

- Node.js 22.13 or newer and npm (required by Expo SDK 58)
- An Expo development build or EAS preview build (the app uses native modules that Expo Go does not include)
  - Release builds (preview, production) run without R8 code shrinking (`enableMinifyInReleaseBuilds: false` in `app.json`). With it, R8 removes constructors that WorkManager (used by `react-native-maps`) needs, and the app crashes on launch.
- Python 3.12+
- pip
- A configured relational database
- Firebase project for media storage
- Google Maps API key

### Frontend

Clone the frontend repository and install the dependencies:

```bash
git clone https://github.com/Meilocora/TravelBuddy-frontend.git
cd TravelBuddy-frontend
npm install
```

Create a local environment configuration based on the provided example:

```bash
cp .env.example .env
```

Add the required values, including the backend URL and Google Maps API key.

Start the Expo development server:

```bash
npx expo start
```

### Backend

Clone the backend repository:

```bash
git clone https://github.com/Meilocora/TravelBuddy-backend.git
cd TravelBuddy-backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

Windows:

```bash
venv\Scripts\activate
```

macOS / Linux:

```bash
source venv/bin/activate
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

Create the backend environment file:

```bash
cp .env.example .env
```

Configure the required values, including:

- **GOOGLE_API_KEY**
- **HOST**
- **SECRET_KEY**
- **SQLALCHEMY_DATABASE_URI**
- **FLASK_DEBUG**

Start the backend:

```bash
python server.py
```

For development dependencies such as pytest and Ruff:

```bash
pip install -r requirements-dev.txt
```

Run the automated tests:

```bash
python -m pytest -v
```

API keys, credentials and other secrets are not included in the repository and must be configured locally.

---

## Project Status

TravelBuddy is an actively developed personal full-stack project.

The core application already includes:

- multi-stage journey planning
- route and place management
- activities, accommodation and transportation
- expense and currency tracking
- photo and video management
- Google Maps and location-based functionality
- Firebase-based media storage
- JWT authentication and resource-level authorization
- automated backend tests
- static code analysis with Ruff
- continuous integration with GitHub Actions

The project is currently focused on refinement, code quality, usability and documentation rather than adding large amounts of new functionality.

TravelBuddy is primarily developed as a portfolio project and is not currently intended as a production-ready commercial service.
