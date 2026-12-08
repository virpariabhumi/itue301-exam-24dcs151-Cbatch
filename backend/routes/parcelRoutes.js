const express = require("express");
const Parcel = require("../models/Parcel");
const Hub = require("../models/Hub");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const validateParcel = require("../middleware/validateParcel");
const Customer = require("../models/Customer");
const parcelEvents = require("../events/parcelEvents");

const router = express.Router();

// Allowed order of statuses
const FLOW = ["booked", "in-transit", "out-for-delivery", "delivered"];

// charge = 50 + 20 x weight, express x 1.5, rounded to nearest rupee
function calculateCharge(weightKg, serviceType) {
  let charge = 50 + 20 * weightKg;
  if (serviceType === "express") {
    charge = charge * 1.5;
  }
  return Math.round(charge);
}

function generateTrackingId() {
  const random = Math.floor(100 + Math.random() * 900);
  return "SP" + Date.now() + random;
}

// POST /api/v1/parcels  (customer) - book a parcel
// POST /api/v1/parcels  (customer) - book a parcel
router.post("/", authGuard, authorize("customer"), validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity } = req.body;
    const serviceType = req.body.serviceType || "standard";
    const weight = Number(req.body.weightKg);

    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: "Origin hub does not exist or is not operational",
      });
    }

    // charge is calculated on the server - any charge sent by the client is ignored
    const parcel = await Parcel.create({
      trackingId: generateTrackingId(),
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity: destinationCity.trim(),
      weightKg: weight,
      serviceType,
      charge: calculateCharge(weight, serviceType),
    });

    // Fire the event. The listener works in the background,
    // so the response below does not wait for it.
    try {
      const customer = await Customer.findById(req.user.id);
      parcelEvents.emit("parcel-booked", {
        trackingId: parcel.trackingId,
        destinationCity: parcel.destinationCity,
        email: customer ? customer.email : "unknown",
      });
    } catch (eventErr) {
      console.error("Could not emit parcel-booked:", eventErr.message);
    }

    res.status(201).json({ success: true, parcel });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/parcels/my  (customer) - own parcels, newest first
router.get("/my", authGuard, authorize("customer"), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate("originHubId", "name city");

    res.status(200).json({ success: true, count: parcels.length, parcels });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/parcels/:id/cancel  (owner only)
router.patch("/:id/cancel", authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({ success: false, message: "Parcel not found" });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ success: false, message: "You can cancel only your own parcels" });
    }

    if (parcel.status !== "booked") {
      return res.status(400).json({
        success: false,
        message: "Only a booked parcel can be cancelled",
      });
    }

    parcel.status = "cancelled";
    await parcel.save();

    res.status(200).json({ success: true, parcel });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/parcels/:id/status  (agent) - move forward one step only
router.patch("/:id/status", authGuard, authorize("agent"), async (req, res, next) => {
  try {
    const { status } = req.body || {};

    if (!status) {
      return res
        .status(400)
        .json({ success: false, message: "New status is required" });
    }

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: "Parcel not found" });
    }

    const currentIndex = FLOW.indexOf(parcel.status);
    const newIndex = FLOW.indexOf(status);

    if (currentIndex === -1) {
      return res.status(400).json({
        success: false,
        message: `A ${parcel.status} parcel cannot be updated`,
      });
    }

    if (currentIndex === FLOW.length - 1) {
      return res
        .status(400)
        .json({ success: false, message: "Parcel is already delivered" });
    }

    if (newIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status change. Next allowed status is ${FLOW[currentIndex + 1]}`,
      });
    }

    // Only update if the status is still what we just read.
    // This stops two agents from overwriting each other's update.
    const updated = await Parcel.findOneAndUpdate(
      { _id: parcel._id, status: parcel.status },
      { status },
      { returnDocument: "after" }
    );

    if (!updated) {
      return res.status(409).json({
        success: false,
        message: "Parcel status was changed by someone else. Please refresh.",
      });
    }

    res.status(200).json({ success: true, parcel: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;