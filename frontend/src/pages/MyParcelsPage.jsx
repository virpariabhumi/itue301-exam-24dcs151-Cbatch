import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ParcelCard from "../components/ParcelCard";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL;

const STATUS_OPTIONS = [
  "all",
  "booked",
  "in-transit",
  "out-for-delivery",
  "delivered",
  "cancelled",
];

function MyParcelsPage() {
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [actionMessage, setActionMessage] = useState("");

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function loadParcels() {
      try {
        const res = await fetch(`${API_URL}/parcels/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          logout();
          navigate("/");
          return;
        }

        if (!res.ok) throw new Error("Request failed");

        const data = await res.json();
        setParcels(data.parcels);
      } catch (err) {
        setError("Unable to load your parcels. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadParcels();
  }, [token]);

  async function handleCancel(trackingId) {
    setActionMessage("");

    // ParcelCard gives us the trackingId; the API needs the parcel _id
    const parcel = parcels.find((p) => p.trackingId === trackingId);
    if (!parcel) return;

    try {
      const res = await fetch(`${API_URL}/parcels/${parcel._id}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate("/");
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        setActionMessage(data.message || "Could not cancel the parcel");
        return;
      }

      // Update only this parcel in state - no full re-fetch
      setParcels((prev) =>
        prev.map((p) =>
          p._id === parcel._id ? { ...p, status: data.parcel.status } : p
        )
      );
    } catch (err) {
      setActionMessage("Cannot reach the server. Is the backend running?");
    }
  }

  // Filter at render time; the full list stays in state
  const visibleParcels =
    statusFilter === "all"
      ? parcels
      : parcels.filter((p) => p.status === statusFilter);

  return (
    <div>
      <h2 className="page-title">My Parcels</h2>
      <p className="page-subtitle">Track all your booked parcels</p>

      {loading && <div className="status-message">Loading your parcels...</div>}

      {!loading && error && <div className="message error">{error}</div>}

      {!loading && !error && (
        <>
          <div className="filter-bar">
            <label htmlFor="statusFilter">Filter by status:</label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status === "all" ? "All" : status}
                </option>
              ))}
            </select>
          </div>

          {actionMessage && <div className="message error">{actionMessage}</div>}

          {visibleParcels.length === 0 ? (
            <div className="status-message">No parcels found.</div>
          ) : (
            <div className="parcel-grid">
              {visibleParcels.map((p) => (
                <ParcelCard
                  key={p._id}
                  trackingId={p.trackingId}
                  destinationCity={p.destinationCity}
                  weightKg={p.weightKg}
                  serviceType={p.serviceType}
                  status={p.status}
                  charge={p.charge}
                  onCancel={handleCancel}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default MyParcelsPage;