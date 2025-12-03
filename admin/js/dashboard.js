// Dashboard Common Functions and Data Management

// Data will be loaded from database

// Utility Functions
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-PH', {
        style: 'currency',
        currency: 'PHP'
    }).format(amount);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-PH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
    return new Date(dateString).toLocaleString('en-PH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getStatusBadge(status) {
    const statusClasses = {
        'pending': 'status-pending px-3 py-1 rounded-full text-xs font-semibold',
        'approved': 'status-approved px-3 py-1 rounded-full text-xs font-semibold',
        'rejected': 'status-rejected px-3 py-1 rounded-full text-xs font-semibold',
        'available': 'bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-semibold',
        'occupied': 'bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-semibold',
        'maintenance': 'bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-semibold',
        'in_progress': 'bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-semibold',
        'completed': 'bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-semibold'
    };
    
    return `<span class="${statusClasses[status] || 'bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-xs font-semibold'}">${status.charAt(0).toUpperCase() + status.slice(1)}</span>`;
}

// Modal Functions
function openModal(modalId, retryCount = 0) {
    console.log('🔍 Attempting to open modal:', modalId, 'Retry count:', retryCount);
    console.log('🔍 Document ready state:', document.readyState);
    console.log('🔍 DOM has', document.querySelectorAll('*').length, 'total elements');

    // Find modal element with multiple strategies
    let modal = null;

    // Strategy 1: Standard getElementById
    modal = document.getElementById(modalId);
    console.log('🔍 getElementById result:', modal ? 'Found' : 'Not found');

    // Strategy 2: Check for duplicates
    const allWithId = document.querySelectorAll(`#${modalId}`);
    console.log('🔍 Elements with ID:', allWithId.length);
    if (allWithId.length > 1) {
        console.log('⚠️ Multiple elements found with same ID! Using first one.');
        modal = allWithId[0];
    } else if (allWithId.length === 1) {
        modal = allWithId[0];
    }

    // Try alternative selectors if not found
    if (!modal) {
        modal = document.querySelector(`[id="${modalId}"]`);
        console.log('🔍 querySelector with quotes result:', modal ? 'Found' : 'Not found');
    }

    if (!modal) {
        modal = document.querySelector(`[id*="${modalId}"]`);
        console.log('🔍 querySelector with contains result:', modal ? 'Found' : 'Not found');
    }

    // Search through all modals manually
    if (!modal) {
        const allModals = document.querySelectorAll('[id*="Modal"], [id*="modal"], .modal-overlay, .fixed.inset-0');
        console.log('🔍 Found', allModals.length, 'modal-like elements');

        // Debug: list all modal IDs
        allModals.forEach((element, index) => {
            console.log(`🔍 Modal ${index}:`, element.id || 'no-id', element.className);
        });

        for (const element of allModals) {
            if (element.id === modalId || element.id.includes(modalId)) {
                modal = element;
                console.log('🔍 Found matching modal:', element.id);
                break;
            }
        }

        // If still not found, try the first payment-related modal
        if (!modal && modalId.includes('payment')) {
            for (const element of allModals) {
                if (element.id.toLowerCase().includes('payment')) {
                    modal = element;
                    break;
                }
            }
        }
    }

    // Wait and try again if modal not found (DOM might not be ready)
    if (!modal && retryCount < 3) {
        setTimeout(() => {
            openModal(modalId, retryCount + 1);
        }, 100);
        return;
    }

    // Last resort - try to find element after DOM refresh
    if (!modal) {
        const bodyHTML = document.body.innerHTML;
        const hasModalInHTML = bodyHTML.includes(`id="${modalId}"`);

        if (hasModalInHTML) {
            // Force a DOM refresh and try one more time
            document.body.offsetHeight;
            modal = document.getElementById(modalId);
        }
    }

    if (modal) {
        console.log('✅ Modal found! Opening:', modalId);
        // Reset and display modal
        try {
            // Step 1: Complete reset
            modal.removeAttribute('style');
            modal.className = modal.className.replace(/\s*(hidden|animate-fade-in)\s*/g, '');

            // Step 2: Add base classes back
            const baseClasses = ['fixed', 'inset-0', 'z-50', 'flex', 'items-center', 'justify-center'];
            baseClasses.forEach(cls => {
                if (!modal.classList.contains(cls)) {
                    modal.classList.add(cls);
                }
            });

            // Step 3: Force immediate visibility with brute force CSS
            modal.style.cssText = `
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                right: 0 !important;
                bottom: 0 !important;
                width: 100vw !important;
                height: 100vh !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                background-color: rgba(0, 0, 0, 0.8) !important;
                z-index: 99999 !important;
                visibility: visible !important;
                opacity: 1 !important;
                pointer-events: auto !important;
                transform: none !important;
            `;

            console.log('✅ Applied aggressive CSS to modal:', modalId);
            console.log('✅ Modal computed style after CSS:', {
                display: window.getComputedStyle(modal).display,
                visibility: window.getComputedStyle(modal).visibility,
                opacity: window.getComputedStyle(modal).opacity,
                zIndex: window.getComputedStyle(modal).zIndex
            });

            // Step 4: Show modal content
            const modalContent = modal.querySelector('.modal-content, .bg-slate-800, div[class*="rounded"]');
            if (modalContent) {
                modalContent.style.cssText = `
                    display: block !important;
                    visibility: visible !important;
                    opacity: 1 !important;
                    transform: none !important;
                    position: relative !important;
                    z-index: 100000 !important;
                `;
                // Modal content made visible
            }

            // Step 5: Force DOM update
            modal.offsetHeight; // Trigger reflow
            setTimeout(() => modal.offsetHeight, 10); // Additional reflow

            // Modal is now visible

            // Step 6: Initialize modal content
            if (modalId === 'paymentSettingsModal') {
                if (typeof initializePaymentSettings === 'function') {
                    initializePaymentSettings();
                }
                if (typeof loadCurrentQRCode === 'function') {
                    loadCurrentQRCode();
                }
            }

            if (modalId === 'bookingSettingsModal' && typeof initializeBookingSettingsModal === 'function') {
                initializeBookingSettingsModal();
            }

            // Step 7: Setup click handlers
            setTimeout(() => {
                try {
                    modal.removeEventListener('click', modalClickOutsideHandler);
                    modal.addEventListener('click', modalClickOutsideHandler);
                } catch (e) {
                    // Event handler setup failed
                }
            }, 50);

            // Step 8: Final verification
            setTimeout(() => {
                const isVisible = window.getComputedStyle(modal).display !== 'none' &&
                                 window.getComputedStyle(modal).visibility !== 'hidden' &&
                                 window.getComputedStyle(modal).opacity !== '0';

                if (!isVisible) {
                    document.body.style.overflow = 'hidden'; // Prevent body scroll
                    modal.style.display = 'block !important';
                    modal.style.position = 'fixed !important';
                    modal.style.top = '0 !important';
                    modal.style.left = '0 !important';
                    modal.style.width = '100% !important';
                    modal.style.height = '100% !important';
                    modal.style.backgroundColor = 'rgba(0,0,0,0.5) !important';
                    modal.style.zIndex = '999999 !important';
                }
            }, 100);

            resetQuickActionButtons();

        } catch (error) {
            console.error('❌ Error opening modal:', error);
        }
    } else {
        console.error('❌ Modal not found:', modalId);
        console.log('🔍 Available modal IDs on page:',
            Array.from(document.querySelectorAll('[id*="Modal"], [id*="modal"]'))
                .map(el => el.id).filter(id => id));

        // Provide user-friendly fallback for missing modals
        if (modalId === 'addUnitModal') {
            alert('Add Unit feature is currently under development. Please use the Units section from the main navigation.');
            return;
        }

        // For other modals, try to find a close match
        const availableModalIds = Array.from(document.querySelectorAll('[id*="Modal"], [id*="modal"]'))
            .map(el => el.id).filter(id => id);

        const similarModal = availableModalIds.find(id =>
            id.toLowerCase().includes(modalId.toLowerCase().replace('Modal', ''))
        );

        if (similarModal) {
            console.log('🔄 Attempting to open similar modal:', similarModal);
            openModal(similarModal, retryCount + 1);
        }
    }
}

// Click outside handler function
function modalClickOutsideHandler(e) {
    if (e.target === e.currentTarget) {
        const modalId = e.currentTarget.id;
        closeModal(modalId);
    }
}

// Reset quick action buttons to ensure they remain clickable
function resetQuickActionButtons() {
    console.log('🔧 Resetting quick action buttons...');

    // Multiple selectors to catch all possible button variations
    const selectors = [
        '[onclick*="openModal"]',
        'button[onclick*="openModal"]',
        '.quick-action button',
        '[class*="bg-amber-500"]',
        '[class*="bg-purple-500"]',
        '[class*="bg-orange-500"]',
        '[class*="bg-green-500"]'
    ];

    selectors.forEach(selector => {
        const buttons = document.querySelectorAll(selector);
        buttons.forEach(button => {
            // Remove any disabled states
            button.disabled = false;
            button.removeAttribute('disabled');

            // Reset pointer events
            button.style.pointerEvents = 'auto';
            button.style.cursor = 'pointer';

            // Remove disabled classes
            button.classList.remove('opacity-50', 'cursor-not-allowed', 'pointer-events-none');

            // Ensure button is visible and clickable
            button.style.visibility = 'visible';
            button.style.display = '';

            // Re-enable any onclick handlers that might have been disabled
            if (button.getAttribute('onclick') && !button.onclick) {
                try {
                    const onclickCode = button.getAttribute('onclick');
                    button.onclick = new Function(onclickCode);
                    console.log('🔧 Restored onclick for button:', onclickCode);
                } catch (e) {
                    console.warn('❌ Could not restore onclick for button:', button, e);
                }
            }

            // Add click debugging
            button.addEventListener('click', function(e) {
                console.log('🔧 Button clicked:', button.getAttribute('onclick') || 'no onclick');
                console.log('🔧 Button element:', button);
            }, { once: false });
        });
    });

    console.log('✅ Quick action buttons reset completed');
}

// DISABLED: No more monitoring - buttons are fixed in HTML
function startQuickActionButtonMonitoring() {
    console.log('🔧 Button monitoring DISABLED - buttons fixed in HTML');
    // No monitoring needed - buttons work directly from HTML
}

// Check if buttons are actually broken before fixing them
function areButtonsBroken() {
    const buttonTexts = ['Add Unit', 'Payment Settings', 'Booking Settings'];
    let brokenCount = 0;

    buttonTexts.forEach(text => {
        const allButtons = document.querySelectorAll('button');
        let found = false;

        allButtons.forEach(btn => {
            if (btn.textContent.trim().includes(text)) {
                found = true;
                // Check if button is disabled or non-functional
                if (btn.disabled ||
                    btn.hasAttribute('disabled') ||
                    btn.style.pointerEvents === 'none' ||
                    btn.classList.contains('disabled')) {
                    brokenCount++;
                }
            }
        });

        if (!found) {
            brokenCount++;
        }
    });

    return brokenCount > 0;
}

// SIMPLE button fix - no monitoring, no replacement, just working buttons
function simpleButtonFix() {
    console.log('🔧 SIMPLE: Fixing buttons with basic approach...');

    // Find the quick actions container
    const quickActionsContainer = document.querySelector('h3:contains("Quick Actions")');
    let container = null;

    if (!quickActionsContainer) {
        // Try alternative approach - find by text content
        const headings = document.querySelectorAll('h3');
        headings.forEach(h3 => {
            if (h3.textContent.includes('Quick Actions')) {
                container = h3.parentElement;
            }
        });
    } else {
        container = quickActionsContainer.parentElement;
    }

    if (!container) {
        console.log('❌ Could not find Quick Actions container');
        return;
    }

    // Clear the container and add fresh buttons
    const buttonsContainer = container.querySelector('.space-y-2') || container.querySelector('div');
    if (buttonsContainer) {
        buttonsContainer.innerHTML = `
            <button onclick="alert('Add Unit feature is currently under development. Please use the Units section from the main navigation.')"
                    class="w-full bg-amber-500 hover:bg-amber-600 text-white py-2 px-4 rounded-lg text-sm transition">
                <i class="fas fa-plus mr-2"></i>Add Unit
            </button>
            <button onclick="window.location.href='marketing.html'"
                    class="w-full bg-amber-500 hover:bg-amber-600 text-white py-2 px-4 rounded-lg text-sm transition">
                <i class="fas fa-bullhorn mr-2"></i>Marketing
            </button>
            <button onclick="window.location.href='finance.html'"
                    class="w-full bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg text-sm transition">
                <i class="fas fa-chart-line mr-2"></i>Finance
            </button>
            <button onclick="openModal('paymentSettingsModal')"
                    class="w-full bg-purple-500 hover:bg-purple-600 text-white py-2 px-4 rounded-lg text-sm transition">
                <i class="fas fa-cog mr-2"></i>Payment Settings
            </button>
            <button onclick="openModal('bookingSettingsModal')"
                    class="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 px-4 rounded-lg text-sm transition">
                <i class="fas fa-clock mr-2"></i>Booking Settings
            </button>
        `;

        console.log('✅ SIMPLE: Fresh buttons created');
    } else {
        console.log('❌ Could not find buttons container');
    }
}

// Initialize button monitoring when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startQuickActionButtonMonitoring);
} else {
    startQuickActionButtonMonitoring();
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {

        // AGGRESSIVE modal hiding - completely reset to original state
        try {
            // Step 1: Remove all inline styles
            modal.removeAttribute('style');

            // Step 2: Reset classes to original state
            modal.className = modal.className
                .replace(/\s*(animate-fade-in|flex|items-center|justify-center)\s*/g, '')
                .trim();

            // Step 3: Add back original classes
            const originalClasses = ['fixed', 'inset-0', 'modal-overlay', 'hidden', 'z-50'];
            originalClasses.forEach(cls => {
                if (!modal.classList.contains(cls)) {
                    modal.classList.add(cls);
                }
            });

            // Step 4: Ensure it's hidden
            modal.style.display = 'none';
            modal.style.visibility = 'hidden';
            modal.style.opacity = '0';

            // Step 5: Reset modal content
            const modalContent = modal.querySelector('.modal-content, .bg-slate-800, div[class*="rounded"]');
            if (modalContent) {
                modalContent.removeAttribute('style');
                // Modal content reset
            }

            // Step 6: Restore body scroll
            document.body.style.overflow = '';

            // Modal hidden and reset

            // Remove click outside handler carefully
            try {
                modal.removeEventListener('click', modalClickOutsideHandler);
            } catch (e) {
                // Event listener removal failed
            }

            // Clear any form data in the modal (except payment settings)
            try {
                const forms = modal.querySelectorAll('form');
                forms.forEach(form => {
                    if (form.id !== 'paymentSettingsForm') {
                        form.reset();
                    }
                });
            } catch (e) {
                // Form reset failed
            }

            // Reset any error states carefully
            try {
                const errorElements = modal.querySelectorAll('.error, .text-red-500');
                errorElements.forEach(el => el.remove());
            } catch (e) {
                // Error element cleanup failed
            }

            // Ensure quick action buttons remain enabled
            setTimeout(() => {
                resetQuickActionButtons();
            }, 50);

            // Final verification
            setTimeout(() => {
                const stillExists = document.getElementById(modalId);
                const isHidden = window.getComputedStyle(modal).display === 'none' ||
                               modal.classList.contains('hidden');
                // Modal closed successfully
            }, 100);

        } catch (error) {
            console.error('Error closing modal:', error);
        }
    } else {
        console.error('Modal not found for closing:', modalId);
    }
}

// Data Management Functions
function saveData(key, data) {
    localStorage.setItem(`staycation_${key}`, JSON.stringify(data));
}

function loadData(key) {
    const stored = localStorage.getItem(`staycation_${key}`);
    return stored ? JSON.parse(stored) : null;
}

// Data initialization removed - data will come from database

// Export for use in other files and inline handlers
window.StaycationData = {
    formatCurrency,
    formatDate,
    formatDateTime,
    getStatusBadge,
    openModal,
    closeModal,
    saveData,
    loadData
};

// Make openModal globally available for inline onclick handlers
window.openModal = openModal;
window.closeModal = closeModal;

// Manual test functions for debugging
window.testModal = function(modalId) {
    console.log('🧪 Manual test of modal:', modalId);
    openModal(modalId || 'paymentSettingsModal');
};

// Manual simple fix function
window.fixButtons = function() {
    console.log('🔧 Manual button fix triggered');
    simpleButtonFix();
};

// Toggle expandable sections for Quick Actions
window.toggleSection = function(sectionId) {
    // Hide all sections first
    const allSections = ['addUnitSection', 'paymentSettingsSection', 'bookingSettingsSection'];
    allSections.forEach(id => {
        const section = document.getElementById(id);
        if (section && id !== sectionId) {
            section.classList.add('hidden');
        }
    });

    // Toggle the target section
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        const isCurrentlyHidden = targetSection.classList.contains('hidden');
        targetSection.classList.toggle('hidden');

        // If we're opening the section (was hidden, now visible), initialize it
        if (isCurrentlyHidden) {
            if (sectionId === 'paymentSettingsSection') {
                // Initialize payment settings - load current data
                if (typeof initializePaymentSettings === 'function') {
                    initializePaymentSettings();
                }
                if (typeof loadCurrentQRCode === 'function') {
                    loadCurrentQRCode();
                }
            } else if (sectionId === 'bookingSettingsSection') {
                // Initialize booking settings if function exists
                if (typeof initializeBookingSettingsModal === 'function') {
                    initializeBookingSettingsModal();
                }
            }
        }
    }
};

window.listModals = function() {
    const allModals = document.querySelectorAll('[id*="Modal"], [id*="modal"]');
    console.log('📋 All modal-like elements:');
    allModals.forEach((modal, index) => {
        console.log(`${index + 1}. ID: ${modal.id}, Classes: ${modal.className}`);
    });
};

// Controlled button fix - only fix when needed
window.forceFixButtons = function() {
    console.log('🚀 Force fixing quick action buttons...');

    // Prevent over-fixing by checking if we recently fixed
    if (window.lastButtonFix && (Date.now() - window.lastButtonFix) < 5000) {
        console.log('🚀 Skipping fix - recently fixed buttons');
        return;
    }
    window.lastButtonFix = Date.now();

    const buttons = [
        {
            text: 'Add Unit',
            selector: 'button[onclick*="addUnitModal"], button:contains("Add Unit")',
            action: () => {
                console.log('🚀 Add Unit button action triggered');
                alert('Add Unit feature is currently under development. Please use the Units section from the main navigation.');
            }
        },
        {
            text: 'Payment Settings',
            selector: 'button[onclick*="paymentSettingsModal"], button:contains("Payment Settings")',
            action: () => {
                console.log('🚀 Payment Settings button action triggered');
                openModal('paymentSettingsModal');
            }
        },
        {
            text: 'Booking Settings',
            selector: 'button[onclick*="bookingSettingsModal"], button:contains("Booking Settings")',
            action: () => {
                console.log('🚀 Booking Settings button action triggered');
                openModal('bookingSettingsModal');
            }
        }
    ];

    // Also find buttons by text content
    const allButtons = document.querySelectorAll('button');

    buttons.forEach((buttonConfig, index) => {
        let button = null;

        // Try to find by onclick attribute first
        button = document.querySelector(`button[onclick*="${buttonConfig.text.replace(' ', '')}Modal"]`);

        // If not found, try by text content
        if (!button) {
            allButtons.forEach(btn => {
                if (btn.textContent.trim().includes(buttonConfig.text)) {
                    button = btn;
                }
            });
        }

        if (button) {
            // Check if button is disabled or has problems
            const isDisabled = button.disabled || button.hasAttribute('disabled') ||
                             button.classList.contains('disabled') ||
                             button.style.pointerEvents === 'none';

            if (isDisabled) {
                console.log(`🔧 Button ${index + 1} was disabled, re-enabling...`);
            }

            // AGGRESSIVELY fix the button
            button.disabled = false;
            button.removeAttribute('disabled');
            button.style.pointerEvents = 'auto';
            button.style.cursor = 'pointer';
            button.classList.remove('disabled', 'opacity-50', 'cursor-not-allowed');

            // Check if button is already fixed
            if (button.getAttribute('data-force-fixed') === 'true') {
                console.log(`✅ Button "${buttonConfig.text}" already fixed, skipping`);
                return;
            }

            // Remove existing onclick and add new event listener
            button.removeAttribute('onclick');
            button.onclick = null;

            // Add our event listener
            button.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log(`🚀 FIXED button "${buttonConfig.text}" clicked`);
                buttonConfig.action();
            });

            // Mark the button as fixed
            button.setAttribute('data-force-fixed', 'true');

            console.log(`✅ FIXED button "${buttonConfig.text}"`);
        } else {
            console.log(`❌ Button not found: "${buttonConfig.text}"`);
        }
    });
};

// Load user profile information from sessionStorage
function loadUserProfile() {
    const userData = sessionStorage.getItem('staff_user');

    if (userData) {
        try {
            const user = JSON.parse(userData);

            // Update profile name in dropdown
            const profileNameElement = document.getElementById('profileName');
            if (profileNameElement) {
                profileNameElement.textContent = user.name || user.full_name || 'User';
            }

            // Update current user display in header
            const currentUserElement = document.getElementById('currentUser');
            if (currentUserElement) {
                currentUserElement.textContent = user.name || user.full_name || 'User';
            }

        } catch (error) {
            console.error('Error parsing user data:', error);
            // Keep default "Loading..." text if there's an error
        }
    } else {
        // If no user data, redirect to login
        console.warn('No user session found, redirecting to login');
        window.location.href = 'index.html';
    }
}

// Debug: Test modal existence on page load
document.addEventListener('DOMContentLoaded', function() {
    // Load user profile information
    loadUserProfile();

    // Auto-load recent activities when page loads
    setTimeout(() => {
        if (window.loadRecentActivities) {
            loadRecentActivities();
        }
    }, 1000); // Small delay to ensure all scripts are loaded

    console.log('🔍 DOM Content Loaded - Testing modal existence');

    // Test if buttons are calling openModal
    setTimeout(() => {
        const quickActionButtons = document.querySelectorAll('[onclick*="openModal"]');
        console.log('🔍 Found', quickActionButtons.length, 'buttons with openModal onclick');

        quickActionButtons.forEach((button, index) => {
            console.log(`🔍 Button ${index}:`, button.getAttribute('onclick'));

            // Add a test click handler to verify button functionality
            button.addEventListener('click', function(e) {
                console.log('🔍 BUTTON CLICKED! onclick:', this.getAttribute('onclick'));
            }, true); // Use capture phase to catch it first
        });
    }, 500);

    const modalIds = ['addUnitModal', 'paymentSettingsModal', 'bookingSettingsModal'];

    modalIds.forEach(modalId => {
        const modal = document.getElementById(modalId);
        console.log(`🔍 Modal ${modalId}:`, modal ? '✅ Found' : '❌ Not found');

        if (modal) {
            console.log(`🔍 ${modalId} classes:`, modal.className);
            console.log(`🔍 ${modalId} computed display:`, window.getComputedStyle(modal).display);
        } else {
            // Try to find it with alternative methods
            const altModal = document.querySelector(`[id="${modalId}"]`);
            console.log(`🔍 ${modalId} via querySelector:`, altModal ? '✅ Found' : '❌ Not found');

            // Check if it exists in the HTML source
            const htmlContent = document.documentElement.outerHTML;
            const existsInHTML = htmlContent.includes(`id="${modalId}"`);
            console.log(`🔍 ${modalId} exists in HTML source:`, existsInHTML ? '✅ Yes' : '❌ No');
        }
    });

    // Also test if openModal function works immediately
    setTimeout(() => {
        console.log('🔍 Testing openModal function after 1 second...');
        console.log('🔍 openModal function exists:', typeof window.openModal);
        console.log('🔧 Button fixes disabled - using HTML-only approach');
    }, 1000);
});