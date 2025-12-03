// Simple Admin Login for StaycationHaven Demo - Version 2.0
console.log('=== ADMIN LOGIN SCRIPT LOADED - VERSION 2.0 ===');

// Demo credentials
const DEMO_CREDENTIALS = {
    'admin@staycationhaven.com': { password: 'admin123', role: 'owner', name: 'Admin User' },
    'csr@staycationhaven.com': { password: 'admin123', role: 'csr', name: 'CSR Staff' },
    'cleaner@staycationhaven.com': { password: 'admin123', role: 'cleaner', name: 'Cleaner Staff' },
    'support@staycationhaven.com': { password: 'admin123', role: 'guest_assistance', name: 'Guest Assistance Staff' }
};

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing login');

    const loginForm = document.getElementById('loginForm');
    const loginButton = document.getElementById('loginButton');

    if (!loginForm) {
        console.error('Login form not found');
        return;
    }

    // Add form submit handler
    loginForm.addEventListener('submit', handleLogin);

    // Check if user is already logged in
    checkExistingLogin();
});

function handleLogin(event) {
    event.preventDefault();
    console.log('Login form submitted');

    const formData = new FormData(event.target);
    const email = formData.get('email');
    const password = formData.get('password');

    console.log('Email:', email);

    // Hide any existing messages
    hideAllMessages();

    // Validate input
    if (!email || !password) {
        showError('Please fill in all fields');
        return;
    }

    // Check demo credentials
    if (DEMO_CREDENTIALS[email] && DEMO_CREDENTIALS[email].password === password) {
        console.log('Demo login successful');

        // Show success message
        showSuccess('Login successful! Redirecting...');

        // Store user data
        const userData = {
            id: 1,
            email: email,
            name: DEMO_CREDENTIALS[email].name,
            role: DEMO_CREDENTIALS[email].role,
            loginTime: new Date().toISOString()
        };

        localStorage.setItem('staycation_user', JSON.stringify(userData));

        // Redirect after short delay
        setTimeout(() => {
            redirectToRoleDashboard(DEMO_CREDENTIALS[email].role);
        }, 1500);

    } else {
        console.log('Invalid credentials');
        showError('Invalid email or password. Please use the demo credentials shown below.');
    }
}

function redirectToRoleDashboard(role) {
    console.log('Redirecting to dashboard for role:', role);

    switch (role) {
        case 'owner':
            window.location.href = 'owner-dashboard.html';
            break;
        case 'csr':
            window.location.href = 'csr-dashboard.html';
            break;
        case 'cleaner':
            window.location.href = 'cleaner-dashboard.html';
            break;
        case 'guest_assistance':
            window.location.href = 'guest-assistance.html';
            break;
        default:
            window.location.href = '../index.html';
            break;
    }
}

function checkExistingLogin() {
    const userData = localStorage.getItem('staycation_user');
    if (userData) {
        try {
            const user = JSON.parse(userData);
            console.log('Found existing session for:', user.email);
            // Redirect to appropriate dashboard
            redirectToRoleDashboard(user.role);
        } catch (e) {
            console.error('Invalid user data in localStorage');
            localStorage.removeItem('staycation_user');
        }
    }
}

function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.classList.remove('hidden');
    }
}

function showSuccess(message) {
    const successDiv = document.getElementById('successMessage');
    if (successDiv) {
        successDiv.textContent = message;
        successDiv.classList.remove('hidden');
    }
}

function hideAllMessages() {
    const errorDiv = document.getElementById('errorMessage');
    const successDiv = document.getElementById('successMessage');

    if (errorDiv) errorDiv.classList.add('hidden');
    if (successDiv) successDiv.classList.add('hidden');
}

// Global logout function for other pages
function logout() {
    localStorage.removeItem('staycation_user');
    window.location.href = 'index.html';
}

// Global auth check function for other pages
function requireAuth(allowedRoles = []) {
    const userData = localStorage.getItem('staycation_user');

    if (!userData) {
        window.location.href = 'index.html';
        return null;
    }

    try {
        const user = JSON.parse(userData);

        // Check role if specified
        if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
            console.log('Access denied. You do not have permission to access this page.');
            window.location.href = 'index.html';
            return null;
        }

        return user;
    } catch (e) {
        localStorage.removeItem('staycation_user');
        window.location.href = 'index.html';
        return null;
    }
}

// Make functions globally available
window.logout = logout;
window.requireAuth = requireAuth;

console.log('Admin login script fully loaded');