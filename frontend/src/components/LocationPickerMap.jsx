import { useState, useEffect, useRef } from 'react';
import L from 'leaflet';

// Create a modern custom SVG Pin icon for Leaflet
const createCustomPin = (color = '#6366f1') => {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
        <div style="position: absolute; width: 34px; height: 34px; border-radius: 50%; background: ${color}33; animation: pulse 2s infinite;"></div>
        <div style="width: 30px; height: 30px; border-radius: 50% 50% 50% 0; background: ${color}; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.3); border: 2px solid #ffffff;">
          <div style="width: 10px; height: 10px; border-radius: 50%; background: #ffffff; transform: rotate(45deg);"></div>
        </div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 34],
    popupAnchor: [0, -32]
  });
};

function LocationPickerMap({
  initialLat,
  initialLng,
  initialAddress = '',
  onLocationSelect,
  height = '320px'
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  // Default coordinate if none provided (India center / Maharashtra region)
  const defaultLat = initialLat ? Number(initialLat) : 21.3575;
  const defaultLng = initialLng ? Number(initialLng) : 74.8781;

  const [addressQuery, setAddressQuery] = useState('');
  const [selectedAddress, setSelectedAddress] = useState(initialAddress);
  const [hasMarker, setHasMarker] = useState(Boolean(initialLat && initialLng));
  const [isLocating, setIsLocating] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  // Reverse Geocode using OpenStreetMap Nominatim
  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'en'
          }
        }
      );
      if (response.ok) {
        const data = await response.json();
        const displayName = data.display_name || '';
        // Extract clean readable address
        const addrObj = data.address || {};
        const road = addrObj.road || addrObj.suburb || addrObj.neighbourhood || '';
        const village = addrObj.village || addrObj.town || addrObj.city || addrObj.county || '';
        const state = addrObj.state || '';
        
        let cleanAddress = [road, village, state].filter(Boolean).join(', ');
        if (!cleanAddress || cleanAddress.length < 5) {
          cleanAddress = displayName.split(',').slice(0, 3).join(', ');
        }
        
        const finalAddress = cleanAddress || `Community Location (${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)})`;
        setSelectedAddress(finalAddress);
        if (onLocationSelect) {
          onLocationSelect({
            address: finalAddress,
            latitude: lat,
            longitude: lng
          });
        }
      } else {
        fallbackAddress(lat, lng);
      }
    } catch {
      fallbackAddress(lat, lng);
    }
  };

  const fallbackAddress = (lat, lng) => {
    const fallback = `Ward Location near pin`;
    setSelectedAddress(prev => prev || fallback);
    if (onLocationSelect) {
      onLocationSelect({
        address: selectedAddress || fallback,
        latitude: lat,
        longitude: lng
      });
    }
  };

  // Place or move marker
  const setPinAt = (lat, lng, shouldReverseGeocode = true) => {
    if (!mapInstanceRef.current) return;

    const latNum = Number(lat);
    const lngNum = Number(lng);

    if (markerRef.current) {
      markerRef.current.setLatLng([latNum, lngNum]);
    } else {
      const marker = L.marker([latNum, lngNum], {
        icon: createCustomPin('#6366f1'),
        draggable: true
      }).addTo(mapInstanceRef.current);

      marker.on('dragend', (e) => {
        const pos = e.target.getLatLng();
        setPinAt(pos.lat, pos.lng, true);
      });

      markerRef.current = marker;
    }

    setHasMarker(true);
    mapInstanceRef.current.panTo([latNum, lngNum]);

    if (shouldReverseGeocode) {
      reverseGeocode(latNum, lngNum);
    }
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Fix possible existing Leaflet id
    const container = mapContainerRef.current;
    if (container._leaflet_id) {
      container._leaflet_id = null;
    }

    const map = L.map(container, {
      center: [defaultLat, defaultLng],
      zoom: initialLat && initialLng ? 16 : 14,
      zoomControl: true,
      attributionControl: false
    });

    // Add Tile Layer (OpenStreetMap with clean rendering)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);

    mapInstanceRef.current = map;

    // If initial coordinates exist, place initial marker
    if (initialLat && initialLng) {
      setPinAt(initialLat, initialLng, false);
      if (initialAddress) {
        setSelectedAddress(initialAddress);
      }
    }

    // Click handler to drop/move pin
    map.on('click', (e) => {
      setPinAt(e.latlng.lat, e.latlng.lng, true);
    });

    // Invalidate size to ensure map tiles fill container
    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
  }, []);

  // Auto-detect GPS Location
  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      setSearchError('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setSearchError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude, longitude } = pos.coords;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([latitude, longitude], 17);
        }
        setPinAt(latitude, longitude, true);
      },
      (err) => {
        setIsLocating(false);
        console.error(err);
        setSearchError('Could not detect GPS. Please click anywhere on the map to set location.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Search Address / Landmark on Map
  const handleSearchAddress = async (e) => {
    e.preventDefault();
    if (!addressQuery.trim()) return;

    setIsSearching(true);
    setSearchError(null);

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressQuery.trim())}&limit=1`,
        {
          headers: {
            'Accept-Language': 'en'
          }
        }
      );

      if (response.ok) {
        const results = await response.json();
        if (results && results.length > 0) {
          const item = results[0];
          const lat = parseFloat(item.lat);
          const lon = parseFloat(item.lon);
          if (mapInstanceRef.current) {
            mapInstanceRef.current.flyTo([lat, lon], 16);
          }
          setSelectedAddress(item.display_name.split(',').slice(0, 3).join(', '));
          setPinAt(lat, lon, false);
          if (onLocationSelect) {
            onLocationSelect({
              address: item.display_name.split(',').slice(0, 3).join(', '),
              latitude: lat,
              longitude: lon
            });
          }
        } else {
          setSearchError(`Could not find "${addressQuery}". Please click directly on the map.`);
        }
      }
    } catch (err) {
      console.error(err);
      setSearchError('Search failed. Please click directly on the map to pin-point.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="location-picker-map-card">
      {/* Top Search & Actions Bar */}
      <div className="map-search-bar">
        <form onSubmit={handleSearchAddress} className="map-search-form">
          <span className="search-map-icon">🔍</span>
          <input
            type="text"
            placeholder="Search village, colony, or landmark..."
            value={addressQuery}
            onChange={(e) => setAddressQuery(e.target.value)}
            className="map-search-input"
          />
          <button
            type="submit"
            className="btn-map-search"
            disabled={isSearching}
          >
            {isSearching ? '...' : 'Search'}
          </button>
        </form>

        <button
          type="button"
          onClick={handleDetectGPS}
          className={`btn-map-gps ${isLocating ? 'locating' : ''}`}
          disabled={isLocating}
          title="Detect your exact location with device GPS"
        >
          {isLocating ? '🛰️ Locating...' : '📍 My Location'}
        </button>
      </div>

      {searchError && (
        <div className="map-notice-alert alert-warning">
          <span>⚠️ {searchError}</span>
        </div>
      )}

      {/* Map Interactive Canvas */}
      <div className="map-viewport-wrapper">
        <div
          ref={mapContainerRef}
          className="map-leaflet-container"
          style={{ height, width: '100%', borderRadius: '12px' }}
        />

        <div className="map-guidance-pill">
          <span>👆 Click anywhere on the map or drag the pin 📍 to set location</span>
        </div>
      </div>

      {/* Selected Location Confirmation Bar */}
      <div className="map-status-footer">
        <div className="selected-address-badge">
          <span className="pin-symbol">📍</span>
          <span className="selected-address-text">
            {hasMarker
              ? (selectedAddress ? selectedAddress : 'Pin set on map')
              : 'No location selected yet. Click on the map to drop a pin.'
            }
          </span>
        </div>
        {hasMarker && (
          <span className="map-verified-tag">✓ Location Pin Active</span>
        )}
      </div>
    </div>
  );
}

export default LocationPickerMap;
