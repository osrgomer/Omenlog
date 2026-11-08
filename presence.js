// Shared presence tracker for OmenLog
// Ensures real-time, accurate "Online now" detection across all pages
(function() {
    let presenceInterval = null;
    let currentUser = null;
    let guestSessionId = null;
    const HEARTBEAT_MS = 25000; // 25 seconds
    const isAdminPage = /(^|\/)admin\.html(?:$|[?#])/i.test(window.location.pathname + window.location.search + window.location.hash);

    function updatePresence(isOnline) {
        if (isAdminPage) return;
        if (!window.firebase || !firebase.firestore) return;
        const db = firebase.firestore();
        if (!currentUser) {
            if (!guestSessionId) return;
            db.collection('guestPresence').doc(guestSessionId).set({
                isOnline: Boolean(isOnline),
                lastSeen: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true }).catch(() => {});
            return;
        }
        db.collection('users').doc(currentUser.uid).update({
            isOnline: Boolean(isOnline),
            lastSeen: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(() => {
            // Document might not exist yet if just registered, set with merge
            db.collection('users').doc(currentUser.uid).set({
                isOnline: Boolean(isOnline),
                lastSeen: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true }).catch(() => {});
        });
    }

    function startHeartbeat() {
        stopHeartbeat();
        if (isAdminPage) return;
        if (!currentUser && !guestSessionId) {
            guestSessionId = sessionStorage.getItem('omenlog_guest_presence_id') || crypto.randomUUID();
            sessionStorage.setItem('omenlog_guest_presence_id', guestSessionId);
        }
        updatePresence(document.visibilityState === 'visible');
        presenceInterval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                updatePresence(true);
            }
        }, HEARTBEAT_MS);
    }

    function stopHeartbeat() {
        if (presenceInterval) {
            clearInterval(presenceInterval);
            presenceInterval = null;
        }
    }

    function markGuestOffline() {
        if (!guestSessionId || !window.firebase || !firebase.firestore) return;
        firebase.firestore().collection('guestPresence').doc(guestSessionId).set({
            isOnline: false,
            lastSeen: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch(() => {});
    }

    // Attach visibility listeners once
    document.addEventListener('visibilitychange', () => {
        if (!currentUser && !guestSessionId) return;
        if (document.visibilityState === 'visible') {
            updatePresence(true);
        } else {
            updatePresence(false);
        }
    });

    window.addEventListener('pagehide', () => {
        if (currentUser) updatePresence(false);
        else markGuestOffline();
    });

    window.addEventListener('beforeunload', () => {
        if (currentUser) updatePresence(false);
        else markGuestOffline();
    });

    // Auto-initialize when Firebase Auth state changes
    function initPresence() {
        if (window.firebase && firebase.auth) {
            firebase.auth().onAuthStateChanged(user => {
                if (!user && currentUser) updatePresence(false);
                if (user && !currentUser && guestSessionId) {
                    markGuestOffline();
                    guestSessionId = null;
                }
                currentUser = user;
                startHeartbeat();
            });
        } else {
            setTimeout(initPresence, 200);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initPresence);
    } else {
        initPresence();
    }
})();
