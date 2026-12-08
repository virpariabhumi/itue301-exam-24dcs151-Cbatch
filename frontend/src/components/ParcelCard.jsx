const STATUS_COLORS = {
  booked: "#3b6ea5",
  "in-transit": "#c9822b",
  "out-for-delivery": "#7b5ea7",
  delivered: "#3f8a5f",
  cancelled: "#7b8794",
};

function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  return (
    <div className="parcel-card">
      <div className="parcel-card-top">
        <h3>{trackingId}</h3>
        <span
          className="status-badge"
          style={{ backgroundColor: STATUS_COLORS[status] || "#7b8794" }}
        >
          {status}
        </span>
      </div>

      {serviceType === "express" && <span className="express-tag">EXPRESS</span>}

      <p>Destination: {destinationCity}</p>
      <p>Weight: {weightKg} kg</p>
      <p>Service: {serviceType}</p>
      <p>Charge: ₹{charge}</p>

      {status === "booked" && (
        <button className="btn btn-outline" onClick={() => onCancel(trackingId)}>
          Cancel
        </button>
      )}
    </div>
  );
}

export default ParcelCard;