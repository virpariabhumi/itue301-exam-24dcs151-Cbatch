const express = require("express");
const NodeCache = require("node-cache");
const Hub = require("../models/Hub");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");

const router = express.Router();

// In-memory cache, entries live for 60 seconds
const cache = new NodeCache({ stdTTL: 60 });
const CACHE_KEY = "hubs:all";

// GET /api/v1/hubs  (public, cached)
router.get("/", async (req, res, next) => {
  try {
    const cachedHubs = cache.get(CACHE_KEY);

    if (cachedHubs) {
      res.set("X-Cache", "HIT");
      return res.status(200).json({ success: true, hubs: cachedHubs });
    }

    const hubs = await Hub.find().lean();
    cache.set(CACHE_KEY, hubs);

    res.set("X-Cache", "MISS");
    res.status(200).json({ success: true, hubs });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/hubs/:id  (agent only) - toggle isOperational
router.patch("/:id", authGuard, authorize("agent"), async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);

    if (!hub) {
      return res.status(404).json({ success: false, message: "Hub not found" });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    // Remove the old cached list so the next GET is a MISS with fresh data
    cache.del(CACHE_KEY);

    res.status(200).json({ success: true, hub });
  } catch (err) {
    next(err);
  }
});

module.exports = router;