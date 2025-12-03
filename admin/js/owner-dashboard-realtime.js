// Real-time synchronization and navigation for Owner Dashboard
console.log('🚀 owner-dashboard-realtime.js script loaded');

// ====== STAFF DASHBOARD NAVIGATION ======

// Navigation functions to open staff dashboards
function openCSRDashboard() {
    console.log('🔄 Opening CSR Dashboard...');
    window.open('/admin/csr-dashboard.html', '_blank');
}

function openCleanerDashboard() {
    console.log('🔄 Opening Cleaner Dashboard...');
    window.open('/admin/cleaner-dashboard.html', '_blank');
}

function openGuestAssistanceDashboard() {
    console.log('🔄 Opening Guest Assistance Dashboard...');
    window.open('/admin/guest-assistance.html', '_blank');
}

// Make navigation functions globally available
window.openCSRDashboard = openCSRDashboard;
window.openCleanerDashboard = openCleanerDashboard;
window.openGuestAssistanceDashboard = openGuestAssistanceDashboard;

// ====== REAL-TIME DATA SYNCHRONIZATION ======

let realTimePollingInterval = null;
let lastUpdateTimestamp = null;

// Start real-time polling for staff activities
function startRealTimeSync() {
    console.log('🔄 Starting real-time synchronization...');

    // Poll every 30 seconds for updates
    realTimePollingInterval = setInterval(() => {
        checkForUpdates();
    }, 30000);

    // Initial check after delay
    setTimeout(() => {
        checkForUpdates();
    }, 5000);
}

// Check for updates from all staff dashboards
async function checkForUpdates() {
    try {
        console.log('🔍 Checking for real-time updates...');

        // Get latest staff activities
        const response = await fetch('../php/api/staff_activities.php?action=get_latest');

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();

        if (result.success && result.data) {
            const newTimestamp = result.data.last_update;

            // Check if there are new updates
            if (lastUpdateTimestamp && newTimestamp > lastUpdateTimestamp) {
                console.log('✅ New updates detected, refreshing dashboard...');

                // Refresh dashboard data
                if (typeof window.loadDashboardData === 'function') {
                    await window.loadDashboardData();
                }

                // Refresh staff activity sections
                await refreshStaffActivities(result.data);

                // Show update notification
                showUpdateNotification('Dashboard updated with latest staff activities');
            }

            lastUpdateTimestamp = newTimestamp;
            console.log('📍 Last update timestamp:', lastUpdateTimestamp);
        }
    } catch (error) {
        console.error('❌ Error checking for updates:', error);
        // Fallback: refresh main dashboard data periodically anyway
        if (Math.random() < 0.1) { // 10% chance to refresh even on error
            if (typeof window.loadDashboardData === 'function') {
                await window.loadDashboardData();
            }
        }
    }
}

// Refresh staff activity sections with new data
async function refreshStaffActivities(data) {
    try {
        // Update CSR activities
        if (data.csr_activities) {
            updateCSRActivitiesDisplay(data.csr_activities);
        }

        // Update cleaner activities
        if (data.cleaner_activities) {
            updateCleanerActivitiesDisplay(data.cleaner_activities);
        }

        // Update guest assistance activities
        if (data.assistance_activities) {
            updateGuestAssistanceDisplay(data.assistance_activities);
        }

        console.log('✅ Staff activities refreshed successfully');
    } catch (error) {
        console.error('❌ Error refreshing staff activities:', error);
    }
}

// Update CSR activities display
function updateCSRActivitiesDisplay(activities) {
    // Update CSR login sessions
    const csrLoginsEl = document.getElementById('csrLoginsToday');
    if (csrLoginsEl && activities.logins_today !== undefined) {
        csrLoginsEl.textContent = activities.logins_today;
        csrLoginsEl.classList.add('animate-pulse');
        setTimeout(() => csrLoginsEl.classList.remove('animate-pulse'), 1000);
    }

    // Update booking actions
    const csrBookingEl = document.getElementById('csrBookingActions');
    if (csrBookingEl && activities.booking_actions !== undefined) {
        csrBookingEl.textContent = activities.booking_actions;
        csrBookingEl.classList.add('animate-pulse');
        setTimeout(() => csrBookingEl.classList.remove('animate-pulse'), 1000);
    }

    // Update payment verifications
    const csrPaymentEl = document.getElementById('csrPaymentActions');
    if (csrPaymentEl && activities.payment_actions !== undefined) {
        csrPaymentEl.textContent = activities.payment_actions;
        csrPaymentEl.classList.add('animate-pulse');
        setTimeout(() => csrPaymentEl.classList.remove('animate-pulse'), 1000);
    }

    // Update total activities
    const csrTotalEl = document.getElementById('csrTotalActions');
    if (csrTotalEl && activities.total_actions !== undefined) {
        csrTotalEl.textContent = activities.total_actions;
        csrTotalEl.classList.add('animate-pulse');
        setTimeout(() => csrTotalEl.classList.remove('animate-pulse'), 1000);
    }

    console.log('📊 CSR activities updated');
}

// Update cleaner activities display
function updateCleanerActivitiesDisplay(activities) {
    // Update task counts in the cleaner tab
    console.log('📊 Cleaner activities updated:', activities);

    // Add visual indication of update
    const cleanerTab = document.getElementById('cleanersStaffTab');
    if (cleanerTab && activities) {
        cleanerTab.classList.add('animate-pulse');
        setTimeout(() => cleanerTab.classList.remove('animate-pulse'), 1000);
    }
}

// Update guest assistance display
function updateGuestAssistanceDisplay(activities) {
    // Update assistance request counts
    console.log('📊 Guest assistance activities updated:', activities);

    // Add visual indication of update
    const assistanceTab = document.getElementById('assistanceStaffTab');
    if (assistanceTab && activities) {
        assistanceTab.classList.add('animate-pulse');
        setTimeout(() => assistanceTab.classList.remove('animate-pulse'), 1000);
    }
}

// Show update notification to user
function showUpdateNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50';
    notification.style.zIndex = '9999';
    notification.innerHTML = `
        <div class="flex items-center">
            <i class="fas fa-sync-alt mr-2 animate-spin"></i>
            <span>${message}</span>
            <button onclick="this.parentNode.parentNode.remove()" class="ml-2 text-white hover:text-gray-200">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;

    document.body.appendChild(notification);

    // Remove notification after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 5000);
}

// Stop real-time sync when leaving page
function stopRealTimeSync() {
    if (realTimePollingInterval) {
        clearInterval(realTimePollingInterval);
        realTimePollingInterval = null;
        console.log('🛑 Real-time synchronization stopped');
    }
}

// Manual refresh function for testing
function manualRefresh() {
    console.log('🔄 Manual refresh triggered');
    checkForUpdates();
}

// Export functions for testing
window.manualRefresh = manualRefresh;
window.startRealTimeSync = startRealTimeSync;
window.stopRealTimeSync = stopRealTimeSync;

// Start real-time sync when page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 DOM loaded, starting real-time sync...');

    // Delay to ensure dashboard is fully loaded
    setTimeout(() => {
        startRealTimeSync();
    }, 3000);
});

// Stop sync when page unloads
window.addEventListener('beforeunload', () => {
    stopRealTimeSync();
});

// Pause sync when page is hidden and resume when visible
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        stopRealTimeSync();
        console.log('📴 Page hidden, pausing real-time sync');
    } else {
        setTimeout(() => {
            startRealTimeSync();
            console.log('👁️ Page visible, resuming real-time sync');
        }, 1000);
    }
});

console.log('✅ Real-time sync functions loaded:', {
    startRealTimeSync: typeof startRealTimeSync,
    checkForUpdates: typeof checkForUpdates,
    openCSRDashboard: typeof openCSRDashboard,
    openCleanerDashboard: typeof openCleanerDashboard,
    openGuestAssistanceDashboard: typeof openGuestAssistanceDashboard,
    manualRefresh: typeof manualRefresh
});