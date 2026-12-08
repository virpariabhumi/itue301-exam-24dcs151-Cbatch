const parcelEvents = require("../events/parcelEvents");

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

parcelEvents.on("parcel-booked", async (data) => {
  try {
    console.log(
      `[NOTIFY] start ${new Date().toISOString()} - SMS for ${data.trackingId} (${data.destinationCity}) to ${data.email}`
    );

    // Pretend sending an SMS takes 2 seconds
    await wait(2000);

    console.log(
      `[NOTIFY] done ${new Date().toISOString()} - SMS sent for ${data.trackingId}`
    );
  } catch (err) {
    // A failed notification must never crash the server
    console.error("[NOTIFY] failed:", err.message);
  }
});