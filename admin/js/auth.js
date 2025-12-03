// Authentication System for Staff Portal

// Demo credentials
const credentials = {
    'admin': { password: 'password', role: 'owner', name: 'Pia (Admin)' },
    'csr': { password: 'password', role: 'csr', name: 'CSR Team Lead' },
    'cleaner': { password: 'password', role: 'cleaner', name: 'Maria Santos' },
    'assistance': { password: 'password', role: 'guest_assistance', name: 'Guest Support' }
};
 
// Handle login form submission
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;
    
    // Validate credentials
    if (credentials[username] && 
        credentials[username].password === password && 
        credentials[username].role === role) {
        
        // Store session with correct user IDs matching database
        let userId;
        switch(username) {
            case 'admin': userId = 1; break;
            case 'csr': userId = 2; break;
            case 'cleaner': userId = 3; break;
            case 'assistance': userId = 4; break;
            default: userId = null;
        }

        sessionStorage.setItem('staff_user', JSON.stringify({
            id: userId,
            username: username,
            role: role,
            full_name: credentials[username].name,
            name: credentials[username].name,
            loginTime: new Date().toISOString()
        }));
        
        // Redirect to appropriate dashboard
        switch(role) {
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
        }
    } else {
        showError('Invalid credentials or role mismatch');
    }
    });
}

// Check if user is already logged in
function checkAuth() {
    const user = sessionStorage.getItem('staff_user');
    if (user && window.location.pathname.includes('admin/index.html')) {
        const userData = JSON.parse(user);
        // Redirect to appropriate dashboard if already logged in
        switch(userData.role) {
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
        }
    }
}

// Require authentication for dashboard pages
function requireAuth(allowedRoles = []) {
    // Check sessionStorage first
    let user = sessionStorage.getItem('staff_user');

    // Fallback to localStorage if sessionStorage is empty
    if (!user) {
        const localUser = localStorage.getItem('staycation_user');
        if (localUser) {
            // Sync from localStorage to sessionStorage
            sessionStorage.setItem('staff_user', localUser);
            user = localUser;
        }
    }

    if (!user) {
        console.log('No authentication found, redirecting to login...');
        window.location.href = '../login.html';
        return null;
    }

    const userData = JSON.parse(user);

    if (allowedRoles.length > 0 && !allowedRoles.includes(userData.role)) {
        console.log('Access denied. Required roles:', allowedRoles, 'User role:', userData.role);
        window.location.href = '../login.html';
        return null;
    }

    return userData;
}

// Logout function
function logout() {
    sessionStorage.removeItem('staff_user');
    window.location.href = 'index.html';
}

// Show error message
function showError(message) {
    // Remove existing error messages
    const existingError = document.querySelector('.error-message');
    if (existingError) {
        existingError.remove();
    }
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message fixed top-4 right-4 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-slide-in';
    errorDiv.innerHTML = `
        <div class="flex items-center">
            <i class="fas fa-exclamation-triangle mr-2"></i>
            ${message}
        </div>
    `;
    
    document.body.appendChild(errorDiv);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.remove();
        }
    }, 5000);
}

// Show success message
function showSuccess(message) {
    // Remove existing success messages
    const existingSuccess = document.querySelector('.success-message');
    if (existingSuccess) {
        existingSuccess.remove();
    }
    
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-slide-in';
    successDiv.innerHTML = `
        <div class="flex items-center">
            <i class="fas fa-check-circle mr-2"></i>
            ${message}
        </div>
    `;
    
    document.body.appendChild(successDiv);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (successDiv.parentNode) {
            successDiv.remove();
        }
    }, 3000);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    // Check if on login page
    if (window.location.pathname.includes('admin/index.html') || 
        window.location.pathname.endsWith('admin/')) {
        checkAuth();
    }
});