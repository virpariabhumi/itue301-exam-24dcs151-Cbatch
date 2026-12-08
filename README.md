# SwiftParcel

SwiftParcel is a courier platform where customers book and track parcels, and delivery agents update parcel status. Built for the ITUE301 exam (Set A) with React, Express.js and MongoDB (Mongoose).

**Roll No:** 24DCS151
**Batch:** C

## Project Structure

- `frontend/` - React app (Vite)
- `backend/` - Express REST API with Mongoose models

## MongoDB Setup

1. Install MongoDB locally and make sure it is running on the default port 27017.
2. No database needs to be created by hand. Mongoose creates the `swiftparcel` database on first use.
3. Load the sample data (3 hubs, one of them closed, and an agent account) from the `backend` folder:

```
node seed.js
```

Agent login created by the seed: `agent@swiftparcel.com` / `agent123`

## Environment Variables

Create `backend/.env` (use `.env.example` as a reference):

```
MONGO_URI=mongodb://localhost:27017/swiftparcel
JWT_SECRET=any_long_random_string
PORT=5000
```

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:5000/api/v1
```

## Backend Setup and Run

```
cd backend
npm install
node seed.js
npm start
```

The terminal should show "MongoDB connected" and "Server running on port 5000". The backend can also be started with `node server.js`.

## Frontend Setup and Run

Open a second terminal:

```
cd frontend
npm install
npm run dev
```

Open the link shown in the terminal (usually http://localhost:5173). The backend must be running.

## API Maturity (Richardson Maturity Model)

The API reaches **Level 2**. It uses resource URLs (`/api/v1/hubs`, `/api/v1/parcels`) together with proper HTTP verbs (GET, POST, PATCH) and meaningful status codes (200, 201, 400, 401, 403, 404, 409). It is not Level 3 because the responses do not contain hypermedia links.

## Bundle Size (npm run build)

The AgentPanel chunk is __ kB and is downloaded only when `/agent` is opened. The main bundle shrinks only slightly because AgentPanel is a small placeholder page, but a bigger panel would move more code out of the first download.

## Cache Timing (GET /api/v1/hubs, 60 second TTL)

A cache HIT is faster because it is answered from memory and skips the MongoDB query. The `X-Cache` response header shows MISS or HIT, and an agent toggling a hub clears the cached list.

## Scaling Analysis

If SwiftParcel runs as 3 backend instances behind a load balancer, node-cache stops working correctly because every instance keeps its own cache in its own memory. When an agent toggles a hub on instance 1, only instance 1 clears its cache, and instances 2 and 3 keep serving old hub data for up to 60 seconds. I would replace it with a shared cache like Redis, so all instances read and clear the same key. The in-process EventEmitter also breaks, because an event exists only inside the instance that raised it, and if that instance crashes the pending notifications are lost. I would replace it with a message queue such as RabbitMQ or BullMQ and a separate worker that sends the notifications. Both changes move state out of the server process, which makes the API stateless, so any instance can handle any request and instances can be added or removed freely.