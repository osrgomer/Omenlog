// Shared presence tracker for OmenLog
// Ensures real-time, accurate "Online now" detection across all pages
(function() {
    let presenceInterval = null;
    let currentUser = null;
    const HEARTBEAT_MS = 25000; // 25 seconds
    const isAdminPage = /(^|\/)admin\.html(?:$|[?#])/i.test(window.location.pathname + window.location.search + window.location.hash);

    function updatePresence(isOnline) {
        if (isAdminPage) return;
        if (!currentUser || !window.firebase || !firebase.firestore) return;
        const db = firebase.firestore();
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

    // Attach visibility listeners once
    document.addEventListener('visibilitychange', () => {
        if (!currentUser) return;
        if (document.visibilityState === 'visible') {
            updatePresence(true);
        } else {
            updatePresence(false);
        }
    });

    window.addEventListener('pagehide', () => {
        if (!currentUser) return;
        updatePresence(false);
    });

    window.addEventListener('beforeunload', () => {
        if (!currentUser) return;
        updatePresence(false);
    });

    // Auto-initialize when Firebase Auth state changes
    function initPresence() {
        if (window.firebase && firebase.auth) {
            firebase.auth().onAuthStateChanged(user => {
                currentUser = user;
                if (user) {
                    startHeartbeat();
                } else {
                    stopHeartbeat();
                }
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
