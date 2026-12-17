import { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { getNearbyIssues } from '../api/issueApi';

// Center radar pin
const createRadarCenterIcon = () => {
  return L.divIcon({
    className: 'custom-radar-center-pin',
    html: `
      <div style="position: relative; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center;">
        <div style="position: absolute; width: 38px; height: 38px; border-radius: 50%; background: rgba(99, 102, 241, 0.4); animation: pulse 1.8s infinite;"></div>
        <div style="width: 28px; height: 28px; border-radius: 50%; background: #6366f1; border: 3px solid #ffffff; box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 14px;">
          📍
        </div>
      </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });
};

// Hazard pins on radar
const createHazardIcon = (status = 'Pending', category = 'Other') => {
  let color = '#f59e0b';
  if (status === 'In Progress') color = '#3b82f6';
  if (status === 'Resolved') color = '#10b981';

  let emoji = '⚠️';
  if (category === 'Pothole') emoji = '🕳️';
  if (category === 'Garbage') emoji = '🗑️';
  if (category === 'Streetlight') emoji = '💡';
  if (category === 'Water') emoji = '🚰';

  return L.divIcon({
    className: 'custom-hazard-pin',
    html: `
      <div style="position: relative; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
        <div style="width: 28px; height: 28px; border-radius: 50% 50% 50% 0; background: ${color}; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 3px 8px rgba(0,0,0,0.3); border: 2px solid #ffffff;">
          <span style="transform: rotate(45deg); font-size: 12px;">${emoji}</span>
        </div>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 30],
    popupAnchor: [0, -28]
  });
};

function NearbyIssues() {
  const [radiusKm, setRadiusKm] = useState(5);
  const [centerCoords, setCenterCoords] = useState({ lat: 21.3575, lng: 74.8781 });
  const [centerAddress, setCenterAddress] = useState('Ward Center (Click map to relocate)');
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const centerMarkerRef = useRef(null);
  const circleLayerRef = useRef(null);
  const hazardMarkersLayerRef = useRef(null);

  const radiusOptions = [1, 3, 5, 10, 25];

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const container = mapContainerRef.current;
    if (container._leaflet_id) {
      container._leaflet_id = null;
    }

    const map = L.map(container, {
      center: [centerCoords.lat, centerCoords.lng],
      zoom: 14,
      zoomControl: true,
      attributionControl: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);

    hazardMarkersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Center pin
    centerMarkerRef.current = L.marker([centerCoords.lat, centerCoords.lng], {
      icon: createRadarCenterIcon(),
      draggable: true
    }).addTo(map);

    centerMarkerRef.current.on('dragend', (e) => {
      const pos = e.target.getLatLng();
      updateRadarCenter(pos.lat, pos.lng, radiusKm);
    });

    // Radar radius circle
    circleLayerRef.current = L.circle([centerCoords.lat, centerCoords.lng], {
      radius: radiusKm * 1000,
      color: '#6366f1',
      fillColor: '#6366f1',
      fillOpacity: 0.12,
      weight: 2,
      dashArray: '6, 6'
    }).addTo(map);

    // Click map to reposition radar
    map.on('click', (e) => {
      updateRadarCenter(e.latlng.lat, e.latlng.lng, radiusKm);
    });

    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    // Perform initial scan
    performScan(centerCoords.lat, centerCoords.lng, radiusKm);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Radar Center
  const updateRadarCenter = (lat, lng, radius) => {
    setCenterCoords({ lat, lng });

    if (centerMarkerRef.current) {
      centerMarkerRef.current.setLatLng([lat, lng]);
    }

    if (circleLayerRef.current) {
      circleLayerRef.current.setLatLng([lat, lng]);
      circleLayerRef.current.setRadius(radius * 1000);
    }

    if (mapInstanceRef.current) {
      mapInstanceRef.current.panTo([lat, lng]);
    }

    performScan(lat, lng, radius);
  };

  // Perform Scan API
  const performScan = async (lat, lng, radius) => {
    setLoading(true);
    setError(null);
    setSearched(true);

    try {
      const response = await getNearbyIssues({
        lat: Number(lat),
        lng: Number(lng),
        radiusKm: Number(radius)
      });
      const data = response.data || [];
      setIssues(data);
      updateHazardMarkers(data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to scan nearby issues.');
    } finally {
      setLoading(false);
    }
  };

  // Plot Hazard Markers
  const updateHazardMarkers = (issueList) => {
    if (!hazardMarkersLayerRef.current) return;
    hazardMarkersLayerRef.current.clearLayers();

    issueList.forEach((issue) => {
      if (!issue.location?.latitude || !issue.location?.longitude) return;

      const lat = Number(issue.location.latitude);
      const lng = Number(issue.location.longitude);
      const icon = createHazardIcon(issue.status, issue.category);

      const marker = L.marker([lat, lng], { icon });

      const statusColor = issue.status === 'Resolved' ? '#10b981' : issue.status === 'In Progress' ? '#3b82f6' : '#f59e0b';

      const popup = `
        <div style="font-family: inherit; font-size: 13px; max-width: 220px; padding: 2px;">
          <div style="display: flex; gap: 6px; align-items: center; margin-bottom: 4px;">
            <span style="background: ${statusColor}; color: #fff; padding: 2px 6px; border-radius: 999px; font-weight: 700; font-size: 10px;">
              ${issue.status}
            </span>
            <span style="color: #64748b; font-size: 11px; font-weight: 600;">${issue.category}</span>
          </div>
          <h4 style="margin: 0 0 4px 0; font-size: 13px; font-weight: 700; color: #0f172a;">${issue.title}</h4>
          <p style="margin: 0 0 4px 0; color: #64748b; font-size: 11px;">📍 ${issue.location?.address || 'Near Ward'}</p>
        </div>
      `;

      marker.bindPopup(popup);
      hazardMarkersLayerRef.current.addLayer(marker);
    });
  };

  // Change Radius
  const handleRadiusSelect = (r) => {
    setRadiusKm(r);
    if (circleLayerRef.current) {
      circleLayerRef.current.setRadius(r * 1000);
    }
    performScan(centerCoords.lat, centerCoords.lng, r);
  };

  // Auto-Scan GPS Location
  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }

    setDetecting(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDetecting(false);
        const { latitude, longitude } = position.coords;
        setCenterAddress('Your Current GPS Location');
        updateRadarCenter(latitude, longitude, radiusKm);
      },
      (err) => {
        setDetecting(false);
        console.error(err);
        setError('Could not access device GPS. Click anywhere directly on the map to scan that zone.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="nearby-radar-container animated-fade-in">
      {/* Radar Header */}
      <div className="nearby-radar-hero">
        <div className="radar-hero-text">
          <span className="radar-badge-tag">🛰️ Interactive Geo-Radar Map</span>
          <h2>Scan Nearby Community Hazards</h2>
          <p>
            Click anywhere on the map or use your GPS location to inspect hazards within your selected radius.
          </p>
        </div>

        <div className="radar-gps-cta">
          <button
            type="button"
            onClick={handleDetectGPS}
            className={`btn btn-primary btn-radar-gps ${detecting ? 'loading' : ''}`}
            disabled={detecting}
          >
            {detecting ? '🛰️ Scanning Satellites...' : '📍 Auto-Scan My Location'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger animate-slide-down">{error}</div>}

      {/* Radius Controls Strip */}
      <div className="radar-controls-card">
        <div className="radar-radius-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <label className="control-label" style={{ fontWeight: 600, color: 'var(--text-heading)' }}>
              Scan Radius:
            </label>
            <div className="radius-pills-group">
              {radiusOptions.map(r => (
                <button
                  key={r}
                  type="button"
                  className={`radius-pill ${radiusKm === r ? 'active' : ''}`}
                  onClick={() => handleRadiusSelect(r)}
                >
                  {r} km
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            <span>📍 Center: <strong>{centerAddress}</strong></span>
          </div>
        </div>
      </div>

      {/* Interactive Radar Map Viewport */}
      <div className="radar-map-card" style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-heading)' }}>
            🗺️ Live Hazard Radar (Radius: {radiusKm} km)
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            👆 Click anywhere on the map to move radar scanner
          </span>
        </div>

        <div
          ref={mapContainerRef}
          style={{ height: '380px', width: '100%', borderRadius: '12px' }}
        />
      </div>

      {/* Results Section */}
      <div className="nearby-results-section">
        {loading ? (
          <div className="stats-loading">
            <span className="spinner-large"></span>
            <p>Scanning community reports within {radiusKm} km radius...</p>
          </div>
        ) : searched ? (
          <div className="results-container">
            <div className="results-header-row">
              <div className="results-title-group">
                <h3>Detected Issues in Range</h3>
                <span className="results-count-badge">
                  {issues.length} {issues.length === 1 ? 'issue' : 'issues'} within {radiusKm} km
                </span>
              </div>
            </div>

            {issues.length > 0 ? (
              <div className="issues-cards-masonry">
                {issues.map((issue) => (
                  <article key={issue._id} className={`civic-issue-card status-border-${issue.status.replace(' ', '-')}`}>
                    <div className="card-body-content">
                      <div className="card-meta-top">
                        <span className={`status-pill status-pill-${issue.status === 'Pending' ? 'pending' : issue.status === 'In Progress' ? 'progress' : 'resolved'}`}>
                          <span className="status-dot"></span>
                          {issue.status}
                        </span>
                        <span className="category-pill cat-pill-other">
                          {issue.category}
                        </span>
                        <span className="card-timestamp">
                          🕒 {new Date(issue.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      </div>

                      {issue.photo && (
                        <div 
                          className="card-photo-wrapper"
                          onClick={() => setSelectedPhoto(issue.photo)}
                          title="Click to zoom photo"
                        >
                          <img src={issue.photo} alt={issue.title} className="card-issue-img" loading="lazy" />
                        </div>
                      )}

                      <h4 className="card-issue-title">{issue.title}</h4>
                      <p className="card-issue-description">{issue.description}</p>

                      <div className="card-location-row">
                        <span className="loc-pin">📍</span>
                        <span className="loc-address">{issue.location?.address}</span>
                      </div>

                      <div className="card-author-row">
                        <span>Reported by: <strong>{issue.createdBy?.name || 'Resident'}</strong></span>
                        <span>👍 {issue.supporters?.length || 0} Supporters</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="civic-empty-state-card">
                <div className="empty-state-icon-circle">🍃</div>
                <h4>No Issues Detected Within {radiusKm} km</h4>
                <p>Your neighborhood area is clean and clear of reported hazards!</p>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Photo Lightbox */}
      {selectedPhoto && (
        <div className="photo-lightbox animated-fade-in" onClick={() => setSelectedPhoto(null)}>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <button 
              type="button" 
              className="lightbox-close" 
              onClick={() => setSelectedPhoto(null)}
            >
              ✕
            </button>
            <img src={selectedPhoto} alt="Zoomed preview" className="lightbox-img" />
          </div>
        </div>
      )}
    </div>
  );
}

export default NearbyIssues;
