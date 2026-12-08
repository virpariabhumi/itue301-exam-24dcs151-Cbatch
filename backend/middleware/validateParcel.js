const SERVICE_TYPES = ["standard", "express"];

function validateParcel(req, res, next) {
  const body = req.body || {};
  const { originHubId, destinationCity, weightKg, serviceType } = body;
  const errors = [];

  if (!originHubId) {
    errors.push("originHubId is required");
  }

  if (typeof destinationCity !== "string" || destinationCity.trim() === "") {
    errors.push("destinationCity must not be empty");
  }

  const weight = Number(weightKg);
  if (weightKg === undefined || weightKg === null || weightKg === "" || Number.isNaN(weight)) {
    errors.push("weightKg must be a number");
  } else if (weight < 0.1 || weight > 30) {
    errors.push("weightKg must be between 0.1 and 30");
  }

  if (serviceType !== undefined && !SERVICE_TYPES.includes(serviceType)) {
    errors.push("serviceType must be standard or express");
  }

  if (errors.length > 0) {
    return res
      .status(400)
      .json({ success: false, message: "Validation failed", errors });
  }

  next();
}

module.exports = validateParcel;