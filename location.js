(function () {
    const locationKey = 'omenlog.approximate-location';
    const consentKey = 'omenlog.location-consent';
    const modalId = 'location-consent-modal';

    function savedLocation() {
        try {
            const value = JSON.parse(localStorage.getItem(locationKey) || 'null');
            if (!value || localStorage.getItem(consentKey) !== 'granted') return null;
            return ['locality', 'region', 'country'].some(key => typeof value[key] === 'string' && value[key].trim())
                ? value
                : null;
        } catch (error) {
            console.error('Unable to read saved location preference:', error);
            return null;
        }
    }

    function setStatus(message) {
        document.getElementById('location-consent-status').textContent = message;
    }

    function updateControls() {
        const hasLocation = !!savedLocation();
        document.getElementById('location-consent-accept').textContent = hasLocation ? 'Update location' : 'Allow approximate location';
        document.getElementById('location-consent-decline').classList.toggle('hidden', hasLocation);
        document.getElementById('location-consent-close').classList.toggle('hidden', !hasLocation);
        document.getElementById('location-consent-remove').classList.toggle('hidden', !hasLocation);
        setStatus(hasLocation ? `Saved area: ${OmenLocation.getContext().locality || OmenLocation.getContext().region || OmenLocation.getContext().country}.` : '');
    }

    function showModal() {
        updateControls();
        const modal = document.getElementById(modalId);
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.getElementById('location-consent-accept').focus();
    }

    function hideModal() {
        const modal = document.getElementById(modalId);
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    function captureLocation(location) {
        if (typeof posthog === 'undefined' || typeof posthog.capture !== 'function') return;
        posthog.capture('approximate_location_consent_granted', {
            country: location.country,
            region: location.region
        });
    }

    async function lookupApproximateLocation(latitude, longitude) {
        const params = new URLSearchParams({
            lat: String(latitude),
            lon: String(longitude),
            format: 'jsonv2',
            zoom: '10',
            addressdetails: '1'
        });
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
            headers: { Accept: 'application/json' }
        });
        if (!response.ok) {
            throw new Error(`Location lookup failed (${response.status}).`);
        }
        const result = await response.json();
        const address = result.address || {};
        const location = {
            locality: address.city || address.town || address.village || address.municipality || '',
            region: address.state || address.province || address.region || address.county || '',
            country: address.country || ''
        };
        if (!location.locality && !location.region && !location.country) {
            throw new Error('No approximate area could be found for your location.');
        }
        return location;
    }

    window.OmenLocation = {
        initialize() {
            if (!localStorage.getItem(consentKey)) {
                window.setTimeout(showModal, 500);
            }
        },

        getContext() {
            const location = savedLocation();
            return location ? {
                locality: location.locality || '',
                region: location.region || '',
                country: location.country || ''
            } : null;
        },

        openSettings() {
            showModal();
        },

        decline() {
            localStorage.setItem(consentKey, 'declined');
            hideModal();
        },

        closeSettings() {
            hideModal();
        },

        removeLocation() {
            localStorage.removeItem(locationKey);
            localStorage.setItem(consentKey, 'declined');
            hideModal();
            if (typeof app !== 'undefined') app.showToast('Saved location removed from this browser.');
        },

        requestLocation() {
            const button = document.getElementById('location-consent-accept');
            if (!navigator.geolocation) {
                setStatus('Location access is not available in this browser.');
                return;
            }

            button.disabled = true;
            setStatus('Looking up your approximate area…');
            navigator.geolocation.getCurrentPosition(async position => {
                try {
                    const location = await lookupApproximateLocation(position.coords.latitude, position.coords.longitude);
                    localStorage.setItem(locationKey, JSON.stringify(location));
                    localStorage.setItem(consentKey, 'granted');
                    captureLocation(location);
                    hideModal();
                    if (typeof app !== 'undefined') app.showToast(`Using nearby folklore for ${location.locality || location.region || location.country}.`);
                } catch (error) {
                    console.error('Unable to look up approximate location:', error);
                    setStatus('We could not determine your area. Please try again or choose “Not now.”');
                } finally {
                    button.disabled = false;
                }
            }, error => {
                if (error.code === error.PERMISSION_DENIED) {
                    localStorage.setItem(consentKey, 'declined');
                }
                const message = error.code === error.PERMISSION_DENIED
                    ? 'Location permission was denied. You can allow it in your browser settings and try again.'
                    : error.code === error.TIMEOUT
                        ? 'Location lookup timed out. Please try again.'
                        : 'Your location is unavailable right now. Please try again.';
                setStatus(message);
                button.disabled = false;
            }, { enableHighAccuracy: false, maximumAge: 300000, timeout: 15000 });
        }
    };
})();
