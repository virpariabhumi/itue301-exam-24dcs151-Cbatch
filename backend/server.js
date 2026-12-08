require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const requestLogger = require("./middleware/requestLogger");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const hubRoutes = require("./routes/hubRoutes");
const parcelRoutes = require("./routes/parcelRoutes");
require("./listeners/notificationListener");

const app = express();

// Order matters: logger -> cors -> json -> routers -> 404 -> error handler
app.use(requestLogger);
app.use(cors());
app.use(express.json());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/hubs", hubRoutes);
app.use("/api/v1/parcels", parcelRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => console.error("MongoDB connection error:", err.message));