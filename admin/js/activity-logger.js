// Activity Logger Utility
// Use this across all staff portals to log user actions

class ActivityLogger {
    constructor() {
        this.currentUser = this.getCurrentUser();
    }

    // Get current user from session/storage
    getCurrentUser() {
        // Check if user data is stored in session storage
        // Try multiple possible session storage keys
        let userData = sessionStorage.getItem('currentUser') ||
                      sessionStorage.getItem('staff_user') ||
                      sessionStorage.getItem('user_data');

        if (userData) {
            try {
                return JSON.parse(userData);
            } catch (e) {
                console.error('Error parsing user data:', e);
            }
        }
        return null;
    }

    // Set current user data (call this after login)
    setCurrentUser(userData) {
        this.currentUser = userData;
        sessionStorage.setItem('currentUser', JSON.stringify(userData));
    }

    // Log an activity
    async logActivity(actionType, description, targetType = null, targetId = null, oldValue = null, newValue = null) {
        if (!this.currentUser || !this.currentUser.id) {
            console.warn('No current user set for activity logging', this.currentUser);
            return false;
        }

        console.log('🔄 Logging activity:', {
            actionType,
            description,
            user: this.currentUser.full_name || this.currentUser.name,
            userId: this.currentUser.id
        });

        try {
            const response = await fetch('../php/api/activity_logger.php?action=log', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: this.currentUser.id,
                    action_type: actionType,
                    description: description,
                    target_type: targetType,
                    target_id: targetId,
                    old_value: oldValue ? JSON.stringify(oldValue) : null,
                    new_value: newValue ? JSON.stringify(newValue) : null
                })
            });

            const result = await response.json();

            if (!result.success) {
                console.error('Failed to log activity:', result.message);
            } else {
                // Sync activity displays when activity is successfully logged
                if (window.syncAllActivityDisplays) {
                    setTimeout(() => {
                        window.syncAllActivityDisplays();
                    }, 100); // Small delay to ensure database is updated
                }
            }

            return result.success;

        } catch (error) {
            console.error('Error logging activity:', error);
            return false;
        }
    }

    // Convenience methods for common actions
    async logLogin() {
        // Check if we already logged a login recently (within 5 minutes) to avoid duplicates
        const lastLoginTime = sessionStorage.getItem('lastLoginLog');
        const now = Date.now();

        if (lastLoginTime && (now - parseInt(lastLoginTime)) < 5 * 60 * 1000) {
            console.log('Login already logged recently, skipping duplicate');
            return true;
        }

        const userName = this.currentUser.full_name || this.currentUser.name || this.currentUser.username || this.currentUser.email || 'Staff User';
        const result = await this.logActivity('login', `${userName} logged in`, 'system', 'login');

        if (result) {
            sessionStorage.setItem('lastLoginLog', now.toString());
        }

        return result;
    }

    async logLogout() {
        // Check if logout already logged recently (within 10 seconds) to avoid duplicates
        const lastLogoutTime = sessionStorage.getItem('lastLogoutLog');
        const now = Date.now();

        if (lastLogoutTime && (now - parseInt(lastLogoutTime)) < 10 * 1000) {
            console.log('Logout already logged recently, skipping duplicate');
            return true;
        }

        // Clear the last login log timestamp when logging out
        sessionStorage.removeItem('lastLoginLog');
        const userName = this.currentUser.full_name || this.currentUser.name || this.currentUser.username || this.currentUser.email || 'Staff User';

        const result = await this.logActivity('logout', `${userName} logged out`, 'system', 'logout');

        if (result) {
            sessionStorage.setItem('lastLogoutLog', now.toString());
        }

        return result;
    }

    async logBookingUpdate(bookingId, action, oldStatus = null, newStatus = null) {
        const userName = this.currentUser.full_name || this.currentUser.name || this.currentUser.username || this.currentUser.email || 'Staff User';
        const description = `${userName} ${action} booking ${bookingId}`;
        return await this.logActivity('booking_update', description, 'booking', bookingId,
            oldStatus ? { status: oldStatus } : null,
            newStatus ? { status: newStatus } : null);
    }

    async logPaymentVerification(paymentId, action, oldStatus = null, newStatus = null) {
        const userName = this.currentUser.full_name || this.currentUser.name || this.currentUser.username || this.currentUser.email || 'Staff User';
        const description = `${userName} ${action} payment ${paymentId}`;
        return await this.logActivity('payment_verification', description, 'payment', paymentId,
            oldStatus ? { status: oldStatus } : null,
            newStatus ? { status: newStatus } : null);
    }

    async logUserManagement(action, targetUserId, details = null) {
        const userName = this.currentUser.full_name || this.currentUser.name || this.currentUser.username || this.currentUser.email || 'Staff User';
        const description = `${userName} ${action} user account`;
        return await this.logActivity('user_management', description, 'user', targetUserId, null, details);
    }

    async logCleaningTask(taskId, action, details = null) {
        const userName = this.currentUser.full_name || this.currentUser.name || this.currentUser.username || this.currentUser.email || 'Staff User';
        const description = `${userName} ${action} cleaning task ${taskId}`;
        return await this.logActivity('cleaning_task', description, 'task', taskId, null, details);
    }

    async logGuestAssistance(ticketId, action, details = null) {
        const userName = this.currentUser.full_name || this.currentUser.name || this.currentUser.username || this.currentUser.email || 'Staff User';
        const description = `${userName} ${action} guest assistance ticket ${ticketId}`;
        return await this.logActivity('guest_assistance', description, 'ticket', ticketId, null, details);
    }

    async logInventoryUpdate(itemId, action, oldValue = null, newValue = null) {
        const userName = this.currentUser.full_name || this.currentUser.name || this.currentUser.username || this.currentUser.email || 'Staff User';
        const description = `${userName} ${action} inventory item`;
        return await this.logActivity('inventory_update', description, 'inventory', itemId, oldValue, newValue);
    }
}

// Create global instance
window.activityLogger = new ActivityLogger();

// Auto-log login when the script loads (if user is already authenticated)
document.addEventListener('DOMContentLoaded', function() {
    // Only auto-log if we're on a dashboard page and have user data
    if (window.location.pathname.includes('dashboard') && window.activityLogger.currentUser) {
        // Don't log on every page load, only on actual login
        // This will be called explicitly after authentication
    }
});

// Log logout when page is about to unload (user closing browser/tab)
window.addEventListener('beforeunload', function() {
    // Check if we have valid user data and haven't logged logout recently
    if (window.activityLogger &&
        window.activityLogger.currentUser &&
        window.activityLogger.currentUser.id) {

        // Check if logout already logged recently (within 10 seconds) to avoid duplicates
        const lastLogoutTime = sessionStorage.getItem('lastLogoutLog');
        const now = Date.now();

        if (lastLogoutTime && (now - parseInt(lastLogoutTime)) < 10 * 1000) {
            console.log('Logout already logged recently via beforeunload, skipping duplicate');
            return;
        }

        // Use proper fallback for user name
        const userName = window.activityLogger.currentUser.full_name ||
                        window.activityLogger.currentUser.name ||
                        window.activityLogger.currentUser.username ||
                        window.activityLogger.currentUser.email ||
                        'Staff User';

        // Only log if we have a valid user name (not undefined)
        if (userName && userName !== 'undefined') {
            // Use sendBeacon for reliable logging on page unload
            const data = JSON.stringify({
                user_id: window.activityLogger.currentUser.id,
                action_type: 'logout',
                description: `${userName} logged out`,
                target_type: 'system',
                target_id: 'logout'
            });

            navigator.sendBeacon('../php/api/activity_logger.php?action=log', data);

            // Mark as logged
            sessionStorage.setItem('lastLogoutLog', now.toString());
        }
    }
});