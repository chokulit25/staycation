// Login functionality for StaycationHaven
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const loginButton = document.getElementById('loginButton');
    const loginError = document.getElementById('loginError');
    const loginSuccess = document.getElementById('loginSuccess');

    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Check if user is already logged in
    checkExistingSession();
});

async function handleLogin(event) {
    event.preventDefault();

    const loginButton = document.getElementById('loginButton');
    const loginError = document.getElementById('loginError');
    const loginSuccess = document.getElementById('loginSuccess');

    // Hide previous messages
    hideMessage(loginError);
    hideMessage(loginSuccess);

    // Get form data
    const formData = new FormData(event.target);
    const email = formData.get('email');
    const password = formData.get('password');

    // Validate input
    if (!email || !password) {
        showMessage(loginError, 'Please fill in all fields');
        return;
    }

    // Disable button and show loading state
    loginButton.disabled = true;
    loginButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Signing In...';

    try {
        // Send login request
        const response = await fetch('php/auth.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                action: 'login',
                email: email,
                password: password
            })
        });

        const result = await response.json();

        if (result.success) {
            // Store user data in both localStorage and sessionStorage for compatibility
            localStorage.setItem('staycation_user', JSON.stringify(result.user));
            sessionStorage.setItem('staff_user', JSON.stringify(result.user));

            // Redirect immediately based on role
            if (result.redirect) {
                window.location.href = result.redirect;
            } else {
                // Default redirect based on role
                switch (result.user.role) {
                    case 'owner':
                        window.location.href = 'admin/owner-dashboard.html';
                        break;
                    case 'csr':
                        window.location.href = 'admin/csr-dashboard.html';
                        break;
                    case 'cleaner':
                        window.location.href = 'admin/cleaner-dashboard.html';
                        break;
                    case 'guest_assistance':
                        window.location.href = 'admin/guest-assistance.html';
                        break;
                    default:
                        window.location.href = 'index.html';
                        break;
                }
            }

        } else {
            // Show error message
            showMessage(loginError, result.message);
        }

    } catch (error) {
        console.error('Login error:', error);
        showMessage(loginError, 'Connection error. Please check your internet connection and try again.');
    } finally {
        // Re-enable button
        loginButton.disabled = false;
        loginButton.innerHTML = 'Sign In';
    }
}

async function checkExistingSession() {
    // Skip session check to prevent redirect loops
    console.log('Skipping session check on login page');
    return;
}

function showMessage(element, message) {
    if (element) {
        element.textContent = message;
        element.classList.remove('hidden');
    }
}

function hideMessage(element) {
    if (element) {
        element.classList.add('hidden');
    }
}

// Logout function for use in other pages
async function logout() {
    try {
        const response = await fetch('php/auth.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                action: 'logout'
            })
        });

        const result = await response.json();

        // Clear both storage locations
        localStorage.removeItem('staycation_user');
        sessionStorage.removeItem('staff_user');

        // Redirect to login
        window.location.href = 'login.html';

    } catch (error) {
        console.error('Logout error:', error);
        // Force logout anyway
        localStorage.removeItem('staycation_user');
        sessionStorage.removeItem('staff_user');
        window.location.href = 'login.html';
    }
}

// Function to require authentication
async function requireAuth(allowedRoles = []) {
    try {
        const response = await fetch('php/auth.php?action=check');
        const result = await response.json();

        if (!result.success) {
            // Not logged in
            window.location.href = 'login.html';
            return null;
        }

        // Check role if specified
        if (allowedRoles.length > 0 && !allowedRoles.includes(result.user.role)) {
            console.log('Access denied. You do not have permission to access this page.');
            window.location.href = 'login.html';
            return null;
        }

        return result.user;

    } catch (error) {
        console.error('Auth check error:', error);
        window.location.href = 'login.html';
        return null;
    }
}

// Make functions globally accessible
window.logout = logout;
window.requireAuth = requireAuth;