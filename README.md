# TeamFlow 🚀

TeamFlow is a full-stack, real-time project management and collaboration platform built to help teams organize, track, and execute their work seamlessly. 

It features instant real-time synchronization, a robust drag-and-drop Kanban interface, role-based access control, and automated Stripe subscription billing.

---

## 🏗️ Architecture & Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React, Vite, Tailwind CSS, Recharts, @dnd-kit |
| **State & API** | React Query, Axios, Socket.io-client |
| **Backend** | Node.js, Express, Socket.io |
| **Database** | MongoDB, Mongoose |
| **Testing** | Jest, Supertest, Vitest, React Testing Library, mongodb-memory-server |
| **Infrastructure** | Docker, Docker Compose |

### System Architecture
*(Imagine an architecture diagram here:)*
1. The **React Client** communicates with the backend via two channels: standard REST HTTP requests (Axios) for CRUD operations, and persistent WebSockets (Socket.io) for real-time presence and instant updates.
2. The **Express Backend** handles business logic, JWT-in-cookie authentication, and verifies role-based permissions (Admin vs Member).
3. **MongoDB** stores all persistent data, heavily utilizing Mongoose schemas for validation and native Aggregation Pipelines for high-performance analytics.
4. **Stripe Webhooks** communicate directly with the Express backend to securely manage "Free" vs "Pro" subscription limits without relying on the client browser.

---

## 🛠️ Local Development Setup

To run TeamFlow locally, you have two options:

### Option 1: Docker (Recommended)
You can spin up the entire stack (Frontend, Backend, and MongoDB) with a single command. Make sure Docker Desktop is running.

```bash
docker-compose up --build
```
- Frontend will be available at: `http://localhost:8080`
- Backend will be available at: `http://localhost:5000`

### Option 2: Manual Setup
If you prefer not to use Docker, you will need a local instance of MongoDB running on port `27017`.

**1. Start the Backend:**
```bash
cd server
npm install
npm run dev
```

**2. Start the Frontend:**
```bash
cd client
npm install
npm run dev
```

---

## 🧪 Testing

We use integration tests to verify the entire flow from route to database.

```bash
# Run backend tests
cd server
npm test

# Run frontend tests
cd client
npm run test
```

---

## 📸 Screenshots
*[Placeholder: Add screenshot of the Kanban Board]*
*[Placeholder: Add screenshot of the Admin Analytics Dashboard]*
*[Placeholder: Add screenshot of the Stripe Checkout flow]*
