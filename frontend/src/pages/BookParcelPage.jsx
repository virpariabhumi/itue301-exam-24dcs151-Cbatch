import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL;

function BookParcelPage() {
  const [hubs, setHubs] = useState([]);
  const [originHub, setOriginHub] = useState("");
  const [destinationCity, setDestinationCity] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [serviceType, setServiceType] = useState("standard");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [bookedTrackingId, setBookedTrackingId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function loadHubs() {
      try {
        const res = await fetch(`${API_URL}/hubs`);
        if (!res.ok) throw new Error("Request failed");
        const data = await res.json();
        setHubs(data.hubs);
      } catch (err) {
        setIsError(true);
        setMessage("Unable to load hubs. Please try again.");
      }
    }
    loadHubs();
  }, []);

  // Only operational hubs can be used as origin
  const operationalHubs = hubs.filter((hub) => hub.isOperational);

  // Derived value: calculated on every render, not stored in state
  const weight = Number(weightKg);
  const baseCharge = weight > 0 ? 50 + 20 * weight : 0;
  const estimate = Math.round(serviceType === "express" ? baseCharge * 1.5 : baseCharge);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setBookedTrackingId("");
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/parcels`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId: originHub,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate("/");
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        setIsError(true);
        setMessage(data.errors ? data.errors.join(", ") : data.message);
        return;
      }

      setIsError(false);
      setMessage("Parcel booked successfully!");
      setBookedTrackingId(data.parcel.trackingId);
      setOriginHub("");
      setDestinationCity("");
      setWeightKg("");
      setServiceType("standard");
    } catch (err) {
      setIsError(true);
      setMessage("Cannot reach the server. Is the backend running?");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h2 className="page-title">Book a Parcel</h2>
      <p className="page-subtitle">Fill in the details to book your parcel</p>

      <div className="card form-card">
        {message && (
          <div className={isError ? "message error" : "message success"}>
            {message}
            {bookedTrackingId && (
              <div>
                Your tracking ID: <strong>{bookedTrackingId}</strong>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Origin Hub</label>
            <select value={originHub} onChange={(e) => setOriginHub(e.target.value)}>
              <option value="">Select origin hub</option>
              {operationalHubs.map((hub) => (
                <option key={hub._id} value={hub._id}>
                  {hub.name} ({hub.city})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Destination City</label>
            <input
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Weight (kg)</label>
            <input
              type="number"
              min="0.1"
              max="30"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Service Type</label>
            <select value={serviceType} onChange={(e) => setServiceType(e.target.value)}>
              <option value="standard">Standard</option>
              <option value="express">Express</option>
            </select>
          </div>

          <div className="estimate-box">Estimated charge: ₹{estimate}</div>

          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? "Booking..." : "Book Parcel"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default BookParcelPage;