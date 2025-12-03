// Sign up functionality for StaycationHaven
document.addEventListener('DOMContentLoaded', function() {
    const signupForm = document.getElementById('signupForm');

    if (signupForm) {
        signupForm.addEventListener('submit', handleSignup);
    }
});

async function handleSignup(event) {
    event.preventDefault();

    const signupButton = document.getElementById('signupButton');
    const signupError = document.getElementById('signupError');
    const signupSuccess = document.getElementById('signupSuccess');

    // Hide previous messages
    hideMessage(signupError);
    hideMessage(signupSuccess);

    // Get form data
    const formData = new FormData(event.target);
    const fullName = formData.get('full_name');
    const email = formData.get('email');
    const phone = formData.get('phone');
    const role = formData.get('role');
    const password = formData.get('password');
    const confirmPassword = formData.get('confirm_password');
    const termsAccepted = document.getElementById('termsAccepted').checked;

    // Validate input
    if (!fullName || !email || !role || !password || !confirmPassword) {
        showMessage(signupError, 'Please fill in all required fields');
        return;
    }

    if (password !== confirmPassword) {
        showMessage(signupError, 'Passwords do not match');
        return;
    }

    if (password.length < 8) {
        showMessage(signupError, 'Password must be at least 8 characters long');
        return;
    }

    if (!termsAccepted) {
        showMessage(signupError, 'Please accept the Terms of Service and Privacy Policy');
        return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showMessage(signupError, 'Please enter a valid email address');
        return;
    }

    // Disable button and show loading state
    signupButton.disabled = true;
    signupButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Creating Account...';

    try {
        // Send registration request
        const response = await fetch('php/auth.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                action: 'register',
                full_name: fullName,
                email: email,
                phone: phone || '',
                role: role,
                password: password
            })
        });

        const result = await response.json();

        if (result.success) {
            // Show success message
            showMessage(signupSuccess, result.message);

            // If account is pending approval, redirect to login page
            if (result.pending) {
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 3000);
            } else {
                // Store user data for approved accounts
                localStorage.setItem('staycation_user', JSON.stringify(result.user));
                sessionStorage.setItem('staff_user', JSON.stringify(result.user));

                // Redirect to appropriate dashboard based on role
                setTimeout(() => {
                    switch (role) {
                        case 'Owner':
                            window.location.href = 'admin/owner-dashboard.html';
                            break;
                        case 'CSR':
                            window.location.href = 'admin/csr-dashboard.html';
                            break;
                        case 'Cleaner':
                            window.location.href = 'admin/cleaner-dashboard.html';
                            break;
                        case 'Guest Assistance':
                            window.location.href = 'admin/guest-assistance.html';
                            break;
                        case 'Partner':
                            window.location.href = 'admin/partner-dashboard.html';
                            break;
                        default:
                            window.location.href = 'index.html';
                            break;
                    }
                }, 2000);
            }

        } else {
            // Show error message
            showMessage(signupError, result.message);
        }

    } catch (error) {
        console.error('Signup error:', error);
        showMessage(signupError, 'Registration failed. Please check your internet connection and try again.');
    } finally {
        // Re-enable button
        signupButton.disabled = false;
        signupButton.innerHTML = 'Create Account';
    }
}

function togglePassword(fieldId) {
    const field = document.getElementById(fieldId);
    const toggle = document.getElementById(fieldId + 'Toggle');

    if (field.type === 'password') {
        field.type = 'text';
        toggle.classList.remove('fa-eye');
        toggle.classList.add('fa-eye-slash');
    } else {
        field.type = 'password';
        toggle.classList.remove('fa-eye-slash');
        toggle.classList.add('fa-eye');
    }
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