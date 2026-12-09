<div align="center">

# ✦ SpendIndex

### Personal Finance Analytics Platform

*A clearer picture of your money.*

![Java 21](https://img.shields.io/badge/Java%2021-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Railway](https://img.shields.io/badge/Railway-131415?style=for-the-badge&logo=railway&logoColor=white)

**[Live Application](https://spendindex-production.up.railway.app) · [Interactive Demo](https://spendindex-production.up.railway.app/demo)**

Explore the platform without creating an account.

</div>

---

[![SpendIndex Financial Dashboard](overview-dark.png)](https://spendindex-production.up.railway.app/demo)

<div align="center">
  <em>The Heritage financial dashboard — click to explore the interactive demo.</em>
</div>

---

## Overview

SpendIndex is a full-stack personal finance analytics platform designed to help users understand their spending patterns, manage budgets, and make more informed financial decisions.

Built with Java, Spring Boot, React, and PostgreSQL, SpendIndex combines backend engineering, interactive data visualization, account-level data isolation, and cloud deployment within a cohesive financial dashboard.

The custom Heritage interface draws inspiration from editorial financial publications, combining elegant typography, a forest-green and champagne-gold color palette, and responsive layouts.

## Core Features

| Feature | Description |
|---|---|
| Financial Dashboard | Cumulative spending, category breakdowns, and monthly financial summaries |
| Transaction Management | Create, edit, delete, search, and filter expenses |
| Budget Management | Overall and category-specific budgets with spending indicators |
| Spending Insights | Historical trends, daily activity, and month-over-month comparisons |
| CSV Import | Import transaction records in bulk |
| Authentication | Email verification, session-based authentication, and password recovery |
| Account Isolation | User-specific financial records and budgets |
| Demo Mode | Interactive sandbox with synthetic financial data |
| Adaptive Interface | Responsive layouts with light and dark themes |

## Interface Preview

All screenshots feature synthetic financial data from the interactive demonstration environment.

### Transaction Management

Search, filter, create, edit, and manage individual financial transactions through a unified interface.

![Transaction Management](transactions.png)

### Budget Management

Set monthly spending limits and track overall and category-specific budget utilization.

![Budget Management](budgets.png)

### Spending Insights

Explore historical spending trends, daily activity, monthly comparisons, and financial summaries.

![Spending Insights](insights.png)

### CSV Import

Import up to 500 transaction records at a time using a structured CSV format.

![CSV Import](import-csv.png)

### Heritage Light Theme

An alternative light theme preserves the editorial design language through warm ivory backgrounds, deep-green typography, and bronze accents.

![Heritage Light Theme](overview-light.png)

---

## Interactive Demo

SpendIndex provides a dedicated demonstration environment that requires no registration or login.

- 180 synthetic transactions
- Six months of financial history
- 48 sample budgets
- Interactive transaction and budget management
- CSV import functionality
- Resettable demonstration state

Demo Mode uses an independent browser-memory data client that reuses the application interface without writing to the production database.

This architecture allows visitors to experience the platform immediately while maintaining separation between synthetic data and authenticated user records.

**[Launch Demo Mode →](https://spendindex-production.up.railway.app/demo)**

## System Architecture

```mermaid
flowchart TD
    A[User Browser] --> B[React Frontend]
    B --> C{Application Mode}
    C -->|Authenticated| D[Spring Security]
    C -->|Demo| E[Isolated Demo Data Client]
    D --> F[Spring Boot REST API]
    F --> G[Service Layer]
    G --> H[Spring Data JPA]
    H --> I[(PostgreSQL)]
    G --> J[Brevo Transactional Email API]
    E --> K[Browser Memory]

    classDef heritage fill:#18281E,stroke:#CDB78C,color:#F2E8D5,stroke-width:1.5px;
    classDef champagne fill:#CDB78C,stroke:#A78B53,color:#142219,stroke-width:1.5px;
    classDef storage fill:#24392B,stroke:#CDB78C,color:#F2E8D5,stroke-width:2px;

    class A,B,D,E,F,G,H heritage;
    class C,J champagne;
    class I,K storage;

    linkStyle default stroke:#CDB78C,stroke-width:1.5px;
```

The production application uses a single-origin deployment in which Spring Boot serves the compiled React frontend and exposes the backend REST API.

PostgreSQL provides persistent storage, while Brevo handles transactional emails for account verification and password recovery.

## Technical Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite, CSS |
| Backend | Java 21, Spring Boot, Spring Security |
| Persistence | PostgreSQL, Spring Data JPA, Hibernate |
| Authentication | Session-based authentication, expiring email tokens |
| Email | Brevo REST API |
| Infrastructure | Docker, Railway |
| Testing | JUnit, Node.js Test Runner, Python smoke tests |
| Version Control | Git, GitHub |

## Engineering Decisions

### Layered Backend Architecture

The backend separates controllers, business logic, repositories, and persistence models to maintain a modular application structure.

### Account Security

Authentication incorporates email verification, expiring single-use tokens, password recovery, session management, and account-scoped financial records.

### Independent Demo Architecture

The demonstration environment implements a separate data client rather than relying on shared demo credentials or persistent sample accounts.

### Single-Origin Deployment

The React frontend and Spring Boot backend are packaged together using Docker, simplifying deployment and avoiding unnecessary cross-origin API configuration.

### Environment-Based Configuration

Production database connections and email credentials are supplied through environment variables rather than embedded in source code.

## Repository Structure

```text
spendindex/
├── backend/
│   ├── src/
│   ├── sql/
│   └── pom.xml
├── frontend/
│   ├── src/
│   ├── tests/
│   └── package.json
├── scripts/
├── Dockerfile
├── railway.toml
├── LAUNCH-CHECKLIST.md
├── overview-dark.png
├── overview-light.png
├── transactions.png
├── budgets.png
├── insights.png
├── import-csv.png
└── README.md
```

## Running Locally

### Prerequisites

- Java 21
- Node.js
- Docker
- PostgreSQL
- Brevo account for email-enabled authentication

### Clone the Repository

```bash
git clone https://github.com/arnav-pophale/spendindex.git
cd spendindex
```

### Frontend

```bash
cd frontend
npm ci
npm run dev
```

The local demonstration environment is available at:

```text
http://localhost:5173/demo
```

### Backend

Configure the local PostgreSQL database and required environment variables before starting Spring Boot.

From the repository root:

```bash
cd backend
./mvnw spring-boot:run
```

See [LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md) for database configuration, authentication setup, and deployment instructions.

## Testing

The project includes automated tests covering Spring Boot application initialization and the isolated demonstration data layer.

```bash
# Backend
cd backend
./mvnw clean verify

# Frontend
cd ../frontend
npm run build
node --test tests/demoClient.test.mjs
```

Verified development results:

| Check | Result |
|---|---|
| Backend application context test | 1/1 passed |
| Demo data-layer tests | 4/4 passed |
| Frontend production build | Successful |
| Backend Maven build | Successful |

The demo tests cover synthetic data consistency, transaction operations, budget operations, CSV imports, state isolation, and rejection of invalid data.

## Deployment

SpendIndex is deployed on Railway using a Docker-based application service connected to a cloud-hosted PostgreSQL database.

| Environment | URL |
|---|---|
| Live Application | [Open SpendIndex](https://spendindex-production.up.railway.app) |
| Interactive Demo | [Explore Demo Mode](https://spendindex-production.up.railway.app/demo) |

The application is hosted independently of the local development environment. Hosting availability is subject to Railway's resource limits.

## Project Status

Initial deployment completed in December 2026.

SpendIndex is an independent engineering portfolio project. Visitors should use synthetic financial data rather than sensitive personal financial information. The application is not intended for regulated financial services.

---

<div align="center">

### Developed by Arnav Pophale

Mathematics–Computer Science, B.S.  
University of California, San Diego

[GitHub](https://github.com/arnav-pophale) · [LinkedIn](https://www.linkedin.com/in/arnav-pophale/)

*Always learning. Always building.*

</div>
