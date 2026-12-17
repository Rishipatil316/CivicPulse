import { useEffect, useRef } from 'react';
import L from 'leaflet';

// Generate colorful pins based on status and category
const getStatusPin = (status = 'Pending', category = 'Other') => {
  let color = '#f59e0b'; // Amber for Pending
  if (status === 'In Progress') color = '#3b82f6'; // Blue for In Progress
  if (status === 'Resolved') color = '#10b981'; // Green for Resolved

  let emoji = '⚠️';
  if (category === 'Pothole') emoji = '🕳️';
  if (category === 'Garbage') emoji = '🗑️';
  if (category === 'Streetlight') emoji = '💡';
  if (category === 'Water') emoji = '🚰';

  return L.divIcon({
    className: 'custom-map-issue-pin',
    html: `
      <div style="position: relative; width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
        <div style="position: absolute; width: 36px; height: 36px; border-radius: 50%; background: ${color}40; animation: pulse 2s infinite;"></div>
        <div style="width: 32px; height: 32px; border-radius: 50% 50% 50% 0; background: ${color}; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,0.35); border: 2px solid #ffffff;">
          <span style="transform: rotate(45deg); font-size: 14px; user-select: none;">${emoji}</span>
        </div>
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 36],
    popupAnchor: [0, -32]
  });
};

// Leaflet parses popup strings as HTML. Keep report fields as plain text.
function escapePopup(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function IssuesMapView({
  issues = [],
  selectedIssue = null,
  height = '500px',
  onSelectIssue
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const container = mapContainerRef.current;
    if (container._leaflet_id) {
      container._leaflet_id = null;
    }

    // Default center
    let centerLat = 21.3575;
    let centerLng = 74.8781;
    let initialZoom = 13;

    if (selectedIssue && selectedIssue.location?.latitude && selectedIssue.location?.longitude) {
      centerLat = Number(selectedIssue.location.latitude);
      centerLng = Number(selectedIssue.location.longitude);
      initialZoom = 16;
    } else {
      const validIssues = issues.filter(i => i.location?.latitude && i.location?.longitude);
      if (validIssues.length > 0) {
        centerLat = Number(validIssues[0].location.latitude);
        centerLng = Number(validIssues[0].location.longitude);
      }
    }

    const map = L.map(container, {
      center: [centerLat, centerLng],
      zoom: initialZoom,
      zoomControl: true,
      attributionControl: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markersLayerRef.current = null;
      }
    };
  }, []);

  // Update Markers whenever issues or selectedIssue change
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    const displayIssues = selectedIssue ? [selectedIssue] : issues;
    const validIssues = displayIssues.filter(i => i.location?.latitude && i.location?.longitude);

    if (validIssues.length === 0) return;

    const bounds = [];

    validIssues.forEach((issue) => {
      const lat = Number(issue.location.latitude);
      const lng = Number(issue.location.longitude);
      bounds.push([lat, lng]);

      const pinIcon = getStatusPin(issue.status, issue.category);
      const marker = L.marker([lat, lng], { icon: pinIcon });

      const statusColor = issue.status === 'Resolved' ? '#10b981' : issue.status === 'In Progress' ? '#3b82f6' : '#f59e0b';

      const popupHtml = `
        <div style="font-family: inherit; font-size: 13px; min-width: 200px; max-width: 260px; padding: 2px;">
          ${issue.photo ? `<img src="${escapePopup(issue.photo)}" style="width: 100%; height: 110px; object-fit: cover; border-radius: 8px; margin-bottom: 8px;" />` : ''}
          <div style="display: flex; gap: 6px; align-items: center; margin-bottom: 6px;">
            <span style="background: ${statusColor}; color: #fff; padding: 2px 7px; border-radius: 999px; font-weight: 700; font-size: 11px;">
              ${escapePopup(issue.status)}
            </span>
            <span style="color: #64748b; font-size: 11px; font-weight: 600;">
              ${escapePopup(issue.category)}
            </span>
          </div>
          <h4 style="margin: 0 0 4px 0; font-size: 14px; font-weight: 700; color: #0f172a;">${escapePopup(issue.title)}</h4>
          <p style="margin: 0 0 6px 0; color: #475569; font-size: 12px; line-height: 1.4;">${escapePopup(issue.description ? issue.description.substring(0, 90) + (issue.description.length > 90 ? '...' : '') : '')}</p>
          <div style="color: #64748b; font-size: 11px; display: flex; align-items: center; gap: 4px; margin-bottom: 8px;">
            <span>📍</span>
            <span>${escapePopup(issue.location?.address || 'Community Area')}</span>
          </div>
          <a href="https://www.google.com/maps/search/?api=1&query=${lat},${lng}" target="_blank" rel="noreferrer" style="display: inline-block; background: #6366f1; color: #fff; text-decoration: none; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600;">
            🗺️ Open Directions ➔
          </a>
        </div>
      `;

      marker.bindPopup(popupHtml);

      if (onSelectIssue) {
        marker.on('click', () => {
          onSelectIssue(issue);
        });
      }

      markersLayerRef.current.addLayer(marker);

      // Auto-open if only one selected issue
      if (selectedIssue && selectedIssue._id === issue._id) {
        setTimeout(() => {
          marker.openPopup();
        }, 300);
      }
    });

    if (bounds.length > 1) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [40, 40] });
    } else if (bounds.length === 1) {
      mapInstanceRef.current.setView(bounds[0], 16);
    }
  }, [issues, selectedIssue, onSelectIssue]);

  return (
    <div className="issues-map-view-wrapper">
      <div
        ref={mapContainerRef}
        style={{ height, width: '100%', borderRadius: '16px' }}
      />
    </div>
  );
}

export default IssuesMapView;
