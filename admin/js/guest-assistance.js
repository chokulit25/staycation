// Guest Assistance Dashboard JavaScript
console.log('✅ Guest Assistance JS loaded');

let assistanceEntries = [];
let paymentEntries = [];
let currentUserData = null;

// Initialize the dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ DOMContentLoaded fired');

    // Update dashboard counts FIRST
    try {
        console.log('🚀 Calling updateDashboardCounts...');
        updateDashboardCounts();
    } catch (error) {
        console.error('❌ Error updating counts:', error);
    }

    // Then other initialization
    try {
        checkAuthentication();
        updateCurrentTime();
        setInterval(updateCurrentTime, 1000);
        setCurrentDate();
        loadSavedData();
    } catch (error) {
        console.error('❌ Error in init:', error);
    }

    // Update again after delay
    setTimeout(() => {
        try {
            console.log('🔄 Updating counts again...');
            updateDashboardCounts();
        } catch (error) {
            console.error('❌ Error:', error);
        }
    }, 1000);

    // File upload handler
    try {
        document.getElementById('paymentPhoto').addEventListener('change', function() {
            const fileName = this.files[0] ? this.files[0].name : 'No photo selected';
            document.getElementById('photoName').textContent = fileName;
        });
    } catch (error) {
        console.error('❌ File upload error:', error);
    }
});

// Update current time display
function updateCurrentTime() {
    const now = new Date();

    // Full time for desktop
    const options = {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    };
    const timeString = now.toLocaleDateString('en-US', options);
    const timeElement = document.getElementById('currentTime');
    if (timeElement) {
        timeElement.textContent = timeString;
    }

    // Compact time for mobile (just time, no date)
    const mobileOptions = {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    };
    const mobileTimeString = now.toLocaleTimeString('en-US', mobileOptions);
    const mobileTimeElement = document.getElementById('currentTimeMobile');
    if (mobileTimeElement) {
        mobileTimeElement.textContent = mobileTimeString;
    }
}

// Set current date
function setCurrentDate() {
    const today = new Date();
    const dateString = today.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    document.getElementById('currentDate').textContent = dateString;
}

// Guest Assistance Functions
function addAssistanceEntry() {
    const form = document.getElementById('assistanceForm');
    form.classList.remove('hidden');

    // Set current time as default for start time
    const now = new Date();
    const timeString = now.toTimeString().slice(0, 5);
    document.getElementById('assistanceStartTime').value = timeString;
}

function cancelAssistanceEntry() {
    const form = document.getElementById('assistanceForm');
    form.classList.add('hidden');
    clearAssistanceForm();
}

function clearAssistanceForm() {
    document.getElementById('assistanceStartTime').value = '';
    document.getElementById('assistanceEndTime').value = '';
    document.getElementById('assistanceTotalHours').value = '';
    document.getElementById('guestEvents').value = '';
    document.getElementById('assistanceNotes').value = '';
}

// Calculate work duration
function calculateWorkDuration() {
    const startTime = document.getElementById('assistanceStartTime').value;
    const endTime = document.getElementById('assistanceEndTime').value;

    if (!startTime || !endTime) {
        document.getElementById('assistanceTotalHours').value = '';
        return;
    }

    // Parse times
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    // Calculate duration in minutes
    let totalMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);

    // Handle overnight shifts
    if (totalMinutes < 0) {
        totalMinutes += 24 * 60;
    }

    // Convert to hours and minutes
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    // Format as "Xh Ym" or just "Xh" if no minutes
    const durationText = minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
    document.getElementById('assistanceTotalHours').value = durationText;
}

async function saveAssistanceEntry() {
    const startTime = document.getElementById('assistanceStartTime').value;
    const endTime = document.getElementById('assistanceEndTime').value;
    const totalHours = document.getElementById('assistanceTotalHours').value;
    const guestEvents = document.getElementById('guestEvents').value;
    const notes = document.getElementById('assistanceNotes').value;

    if (!startTime || !endTime || !guestEvents) {
        alert('Please fill in all required fields (Start Time, End Time, and Guest Events)');
        return;
    }

    try {
        // Save to database via API
        const entryData = {
            action: 'create',
            start_time: startTime,
            end_time: endTime,
            total_hours: totalHours,
            guest_events: guestEvents,
            notes: notes,
            entry_date: new Date().toISOString().split('T')[0]
        };

        const response = await fetch('../php/api/assistance_entries.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(entryData)
        });

        const result = await response.json();

        if (result.success) {
            // Add to local array for display
            const entry = {
                id: result.entry_id,
                startTime: startTime,
                endTime: endTime,
                totalHours: totalHours,
                guestEvents: guestEvents,
                notes: notes,
                timestamp: new Date().toISOString()
            };

            assistanceEntries.push(entry);

            // Log activity
            if (window.activityLogger) {
                window.activityLogger.logGuestAssistance(
                    entry.id,
                    'created guest assistance ticket',
                    { guestEvents: guestEvents, notes: notes }
                );
            }

            alert('Assistance entry recorded successfully!');
            renderAssistanceEntries();
            cancelAssistanceEntry();
            saveToLocalStorage();
            updateDashboardCounts(); // Update total hours after saving
        } else {
            alert('Failed to save assistance entry: ' + (result.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error saving assistance entry:', error);
        alert('Error saving assistance entry');
    }
}

function renderAssistanceEntries() {
    const container = document.getElementById('assistanceEntries');
    
    if (assistanceEntries.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-slate-400">
                <i class="fas fa-clipboard-list text-4xl mb-4"></i>
                <p>No assistance entries recorded today</p>
            </div>
        `;
        return;
    }
    
    // Sort entries by time
    const sortedEntries = [...assistanceEntries].sort((a, b) => {
        const timeA = a.startTime || a.time || '';
        const timeB = b.startTime || b.time || '';
        return timeA.localeCompare(timeB);
    });
    
    // Calculate total hours for the day
    const totalMinutesForDay = sortedEntries.reduce((sum, entry) => {
        if (entry.totalHours) {
            const match = entry.totalHours.match(/(\d+)h\s*(\d+)?m?/);
            if (match) {
                const hours = parseInt(match[1]) || 0;
                const mins = parseInt(match[2]) || 0;
                return sum + (hours * 60) + mins;
            }
        }
        return sum;
    }, 0);

    const totalDayHours = Math.floor(totalMinutesForDay / 60);
    const totalDayMinutes = totalMinutesForDay % 60;
    const totalDayText = totalDayMinutes > 0 ? `${totalDayHours}h ${totalDayMinutes}m` : `${totalDayHours}h`;

    container.innerHTML = `
        ${sortedEntries.length > 0 ? `
        <div class="bg-green-700/20 border border-green-500/30 rounded-lg p-4 mb-4">
            <div class="flex justify-between items-center">
                <span class="text-green-300 font-semibold">Total Work Hours Today:</span>
                <span class="text-green-400 font-bold text-xl">${totalDayText}</span>
            </div>
        </div>
        ` : ''}

        ${sortedEntries.map(entry => `
        <div class="bg-slate-700/50 rounded-lg p-4 border-l-4 border-amber-500">
            <div class="flex justify-between items-start">
                <div class="flex-1">
                    <div class="flex items-center space-x-3 mb-2">
                        <span class="bg-amber-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                            ${formatTime(entry.startTime || entry.time)} - ${entry.endTime ? formatTime(entry.endTime) : ''}
                        </span>
                        ${entry.totalHours ? `<span class="bg-green-500 text-white px-2 py-1 rounded text-xs font-semibold">${entry.totalHours}</span>` : ''}
                        <span class="text-white font-medium">${entry.guestEvents}</span>
                    </div>
                    ${entry.notes ? `
                        <p class="text-slate-300 text-sm mt-2">
                            <i class="fas fa-sticky-note mr-2"></i>${entry.notes}
                        </p>
                    ` : ''}
                </div>
                <button onclick="deleteAssistanceEntry(${entry.id})" class="text-red-400 hover:text-red-300 ml-4">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
        `).join('')}
    `;

    // Update dashboard stats
    updateDashboardStats(totalDayText, sortedEntries.length);
}

function updateDashboardStats(totalHours = '0h', pendingTasks = 0) {
    const dashboardTotalHours = document.getElementById('dashboardTotalHours');
    const dashboardPendingTasks = document.getElementById('dashboardPendingTasks');

    if (dashboardTotalHours) {
        dashboardTotalHours.textContent = totalHours;
    }

    if (dashboardPendingTasks) {
        dashboardPendingTasks.textContent = pendingTasks;
    }
}

function deleteAssistanceEntry(id) {
    if (confirm('Are you sure you want to delete this entry?')) {
        assistanceEntries = assistanceEntries.filter(entry => entry.id !== id);
        renderAssistanceEntries();
        saveToLocalStorage();
    }
}

// Payment Collection Functions
function addPaymentEntry() {
    const form = document.getElementById('paymentForm');
    form.classList.remove('hidden');
    
    // Set current time as default
    const now = new Date();
    const timeString = now.toTimeString().slice(0, 5);
    document.getElementById('paymentTime').value = timeString;
}

function cancelPaymentEntry() {
    const form = document.getElementById('paymentForm');
    form.classList.add('hidden');
    clearPaymentForm();
}

function clearPaymentForm() {
    document.getElementById('paymentTime').value = '';
    document.getElementById('paymentMode').value = 'Cash';
    document.getElementById('paymentAmount').value = '';
    document.getElementById('paymentPhoto').value = '';
    document.getElementById('photoName').textContent = 'No photo selected';
    document.getElementById('paymentNotes').value = '';
}

async function savePaymentEntry() {
    const time = document.getElementById('paymentTime').value;
    const mode = document.getElementById('paymentMode').value;
    const amount = document.getElementById('paymentAmount').value;
    const photo = document.getElementById('paymentPhoto').files[0];
    const notes = document.getElementById('paymentNotes').value;
    const guestName = document.getElementById('paymentGuestName')?.value || 'Guest';

    if (!time || !mode || !amount) {
        alert('Please fill in all required fields');
        return;
    }

    try {
        let photoPath = null;

        // Upload photo first if provided
        if (photo) {
            const formData = new FormData();
            formData.append('photo', photo);
            formData.append('type', 'payment_collection');

            const uploadResponse = await fetch('../php/api/upload.php', {
                method: 'POST',
                body: formData
            });

            const uploadResult = await uploadResponse.json();
            if (uploadResult.success) {
                photoPath = uploadResult.path;
            }
        }

        // Save to database via API
        const paymentData = {
            action: 'create',
            guest_name: guestName,
            amount: parseFloat(amount),
            payment_mode: mode,
            payment_time: time,
            payment_date: new Date().toISOString().split('T')[0],
            notes: notes,
            photo_path: photoPath
        };

        const response = await fetch('../php/api/payment_collections.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(paymentData)
        });

        const result = await response.json();

        if (result.success) {
            // Add to local array for display
            const entry = {
                id: result.collection_id,
                time: time,
                mode: mode,
                amount: parseFloat(amount),
                guestName: guestName,
                photoName: photo ? photo.name : null,
                notes: notes,
                timestamp: new Date().toISOString()
            };

            paymentEntries.push(entry);

            // Log activity
            if (window.activityLogger) {
                window.activityLogger.logActivity(
                    'payment_verification',
                    `Collected payment: ${mode} - ₱${amount} from ${guestName}`,
                    'payment',
                    result.collection_id
                );
            }

            alert('Payment collection recorded successfully!');
            renderPaymentEntries();
            cancelPaymentEntry();
            saveToLocalStorage();
        } else {
            alert('Failed to save payment: ' + (result.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error saving payment:', error);
        alert('Error saving payment collection');
    }
}

function renderPaymentEntries() {
    const container = document.getElementById('paymentEntries');
    
    if (paymentEntries.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-slate-400">
                <i class="fas fa-money-bill text-4xl mb-4"></i>
                <p>No payments collected today</p>
            </div>
        `;
        return;
    }
    
    // Sort entries by time
    const sortedEntries = [...paymentEntries].sort((a, b) => a.time.localeCompare(b.time));
    
    // Calculate total
    const total = paymentEntries.reduce((sum, entry) => sum + entry.amount, 0);
    
    container.innerHTML = `
        <!-- Total Summary -->
        <div class="bg-green-700/20 border border-green-500/30 rounded-lg p-4 mb-4">
            <div class="flex justify-between items-center">
                <span class="text-green-300 font-semibold">Total Collected Today:</span>
                <span class="text-green-400 font-bold text-xl">₱${total.toFixed(2)}</span>
            </div>
        </div>
        
        <!-- Payment Entries -->
        ${sortedEntries.map(entry => `
            <div class="bg-slate-700/50 rounded-lg p-4 border-l-4 border-green-500">
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <div class="flex items-center space-x-4 mb-2">
                            <span class="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                                ${formatTime(entry.time)}
                            </span>
                            <span class="text-white font-medium">${entry.mode}</span>
                            <span class="text-green-400 font-bold">₱${entry.amount.toFixed(2)}</span>
                        </div>
                        ${entry.photoName ? `
                            <div class="flex items-center text-slate-300 text-sm mb-2">
                                <i class="fas fa-camera mr-2"></i>
                                <span>${entry.photoName}</span>
                            </div>
                        ` : ''}
                        ${entry.notes ? `
                            <p class="text-slate-300 text-sm">
                                <i class="fas fa-sticky-note mr-2"></i>${entry.notes}
                            </p>
                        ` : ''}
                    </div>
                    <button onclick="deletePaymentEntry(${entry.id})" class="text-red-400 hover:text-red-300 ml-4">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('')}
    `;
}

function deletePaymentEntry(id) {
    if (confirm('Are you sure you want to delete this payment entry?')) {
        paymentEntries = paymentEntries.filter(entry => entry.id !== id);
        renderPaymentEntries();
        saveToLocalStorage();
    }
}

// Utility Functions
function formatTime(timeString) {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minutes} ${ampm}`;
}

function saveToLocalStorage() {
    const today = new Date().toDateString();
    const data = {
        date: today,
        assistanceEntries: assistanceEntries,
        paymentEntries: paymentEntries
    };
    localStorage.setItem(`guestAssistance_${today}`, JSON.stringify(data));
}

async function loadSavedData() {
    // Load assistance entries from database (only for current user)
    try {
        const userId = currentUserData?.id;
        if (!userId) {
            console.error('❌ No user ID for loading data');
            renderAssistanceEntries();
            renderPaymentEntries();
            return;
        }

        const today = new Date().toISOString().split('T')[0];

        // Load MY assistance entries for today
        const assistanceResponse = await fetch(`../php/api/assistance_entries.php?action=list&user_id=${userId}&date=${today}`);
        const assistanceResult = await assistanceResponse.json();

        if (assistanceResult.success && assistanceResult.data) {
            // Transform to match expected format
            assistanceEntries = assistanceResult.data.map(entry => ({
                id: entry.entry_id,
                startTime: entry.start_time,
                endTime: entry.end_time,
                totalHours: entry.total_hours,
                guestEvents: entry.guest_events,
                notes: entry.notes,
                timestamp: `${entry.entry_date}T${entry.start_time}`
            }));
            console.log(`✅ Loaded ${assistanceEntries.length} of my assistance entries`);
        }

        // Load MY payment collections for today
        const paymentsResponse = await fetch(`../php/api/payment_collections.php?action=list&collector_id=${userId}&date=${today}`);
        const paymentsResult = await paymentsResponse.json();

        if (paymentsResult.success && paymentsResult.data) {
            // Transform to match expected format
            paymentEntries = paymentsResult.data.map(payment => ({
                id: payment.collection_id,
                guestName: payment.guest_name,
                amount: parseFloat(payment.amount),
                time: payment.payment_time,
                mode: payment.payment_mode,
                notes: payment.notes,
                photoPath: payment.photo_path,
                timestamp: `${payment.payment_date}T${payment.payment_time}`
            }));
            console.log(`✅ Loaded ${paymentEntries.length} of my payment entries`);
        }

    } catch (error) {
        console.error('❌ Error loading data from database:', error);
    }

    renderAssistanceEntries();
    renderPaymentEntries();
}

// Authentication and User Management
function checkAuthentication() {
    // Check both sessionStorage and localStorage for compatibility
    let userData = sessionStorage.getItem('staff_user');

    if (!userData) {
        console.log('⚠️ sessionStorage empty, checking localStorage...');
        userData = localStorage.getItem('staycation_user');

        if (userData) {
            console.log('✓ Found user in localStorage, syncing to sessionStorage');
            sessionStorage.setItem('staff_user', userData);
        }
    }

    if (!userData) {
        console.error('❌ No session found, redirecting to login');
        window.location.href = '../login.html';
        return;
    }

    try {
        currentUserData = JSON.parse(userData);
        console.log('✅ User authenticated:', currentUserData.email, 'Role:', currentUserData.role);
        updateUserDisplay();

        // Set up activity logger
        if (window.activityLogger) {
            window.activityLogger.setCurrentUser(currentUserData);
            console.log('✅ Guest Assistance activity logger initialized');
            window.activityLogger.logLogin();
        }
    } catch (e) {
        // Invalid data, redirect to login
        sessionStorage.removeItem('staff_user');
        window.location.href = 'index.html';
    }
}

function updateUserDisplay() {
    if (currentUserData) {
        // Load custom user name from database
        loadCustomUserName(currentUserData);

        // Update profile dropdown
        updateProfileDropdown(currentUserData);

        // Adjust features based on role
        adjustFeaturesForRole(currentUserData.role);
    }
}

function adjustFeaturesForRole(role) {
    // Different roles may have different access levels
    const paymentSection = document.querySelector('#paymentEntries').closest('.bg-slate-800\\/50');
    
    switch (role) {
        case 'owner':
            // Owner has full access
            break;
        case 'csr':
            // CSR has full access to assist guests and handle payments
            break;
        case 'cleaner':
            // Cleaners may have limited payment collection access
            // You can restrict certain payment methods or require approval
            break;
        default:
            // Default access
            break;
    }
}

// Export functions for reporting
function exportDailyReport() {
    const today = new Date().toDateString();
    const data = {
        date: today,
        staffMember: currentUserData?.name || currentUserData?.username,
        role: currentUserData?.role,
        assistanceEntries: assistanceEntries,
        paymentEntries: paymentEntries,
        totalPayments: paymentEntries.reduce((sum, entry) => sum + entry.amount, 0)
    };
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], {type:'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `daily-report-${currentUserData?.username || 'staff'}-${today.replace(/\s/g, '-')}.json`;
    link.click();
}

// Load custom user name from database
async function loadCustomUserName(userData) {
    try {
        console.log('🔍 Loading custom user name for:', userData.email);

        const response = await fetch('../php/api/user_management.php?action=users');
        const result = await response.json();

        if (result.success && result.users) {
            const currentUser = result.users.find(user => user.email === userData.email);

            if (currentUser && currentUser.full_name) {
                const userRoleTitleElement = document.getElementById('userRoleTitle');
                if (userRoleTitleElement) {
                    userRoleTitleElement.textContent = currentUser.full_name;
                    console.log('✅ Updated navigation role title to:', currentUser.full_name);
                }
            } else {
                console.log('❌ User not found in database, using fallback');
                const userRoleTitleElement = document.getElementById('userRoleTitle');
                if (userRoleTitleElement) {
                    userRoleTitleElement.textContent = userData.name || 'Guest Support';
                }
            }
        } else {
            console.error('❌ Failed to load users:', result.message);
            const userRoleTitleElement = document.getElementById('userRoleTitle');
            if (userRoleTitleElement) {
                userRoleTitleElement.textContent = userData.name || 'Guest Support';
            }
        }
    } catch (error) {
        console.error('❌ Error loading custom user name:', error);
        const userRoleTitleElement = document.getElementById('userRoleTitle');
        if (userRoleTitleElement) {
            userRoleTitleElement.textContent = userData.name || 'Guest Support';
        }
    }
}

// Profile dropdown functions
function toggleProfileDropdown() {
    let dropdown = document.getElementById('profileDropdownMenu');

    if (!dropdown) {
        // Create dropdown if it doesn't exist
        dropdown = createProfileDropdown();
        document.body.appendChild(dropdown);
    }

    dropdown.classList.toggle('hidden');

    // Position dropdown near the profile button
    const profileButton = document.querySelector('#profileDropdown button');
    if (profileButton) {
        const buttonRect = profileButton.getBoundingClientRect();
        dropdown.style.top = (buttonRect.bottom + 8) + 'px';
        dropdown.style.right = (window.innerWidth - buttonRect.right) + 'px';
    }

    // Update profile information in the dropdown if it's being shown
    if (!dropdown.classList.contains('hidden')) {
        const sessionData = sessionStorage.getItem('staff_user');
        if (sessionData) {
            try {
                const user = JSON.parse(sessionData);
                updateProfileDropdownContent(user);
            } catch (e) {
                console.error('Error parsing user data:', e);
            }
        }
    }
}

function createProfileDropdown() {
    const dropdown = document.createElement('div');
    dropdown.id = 'profileDropdownMenu';
    dropdown.className = 'hidden';
    dropdown.style.cssText = `
        position: fixed !important;
        z-index: 2147483647 !important;
        width: 320px !important;
        background: white !important;
        border-radius: 12px !important;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25) !important;
        border: 1px solid #e2e8f0 !important;
    `;

    dropdown.innerHTML = `
        <!-- Backdrop -->
        <div class="fixed inset-0 bg-black bg-opacity-25" style="z-index: 2147483646 !important;" onclick="toggleProfileDropdown()"></div>
        <!-- Dropdown Content -->
        <div style="position: relative; z-index: 2147483647 !important;">
            <!-- Profile Header -->
            <div class="p-6 text-center border-b border-slate-100">
                <div class="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full flex items-center justify-center">
                    <i class="fas fa-user text-white text-2xl"></i>
                </div>
                <div class="font-semibold text-slate-800 text-lg" id="dropdownUserName">Loading...</div>
                <div class="text-sm text-slate-500 mt-1" id="dropdownUserEmail">Loading...</div>
                <div class="text-xs text-slate-400 mt-2 px-3 py-1 bg-slate-50 rounded-full inline-block" id="dropdownUserRole">Loading...</div>
            </div>

            <!-- Account Options -->
            <div class="py-2">
                <button onclick="openAccountSettings()" class="w-full text-left px-6 py-3 text-slate-700 hover:bg-slate-50 transition flex items-center space-x-3">
                    <div class="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-user-cog text-slate-600 text-sm"></i>
                    </div>
                    <div>
                        <div class="font-medium">Manage your Account</div>
                        <div class="text-xs text-slate-500">Account settings and preferences</div>
                    </div>
                </button>
                <button onclick="logout()" class="w-full text-left px-6 py-3 text-slate-700 hover:bg-slate-50 transition flex items-center space-x-3 border-t border-slate-100 mt-2">
                    <div class="w-8 h-8 bg-red-50 rounded-full flex items-center justify-center">
                        <i class="fas fa-sign-out-alt text-red-500 text-sm"></i>
                    </div>
                    <div>
                        <div class="font-medium">Sign out</div>
                        <div class="text-xs text-slate-500">Sign out of your account</div>
                    </div>
                </button>
            </div>
        </div>
    `;

    return dropdown;
}

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const dropdown = document.getElementById('profileDropdown');
    const menu = document.getElementById('profileDropdownMenu');

    if (dropdown && !dropdown.contains(event.target)) {
        menu.classList.add('hidden');
    }
});

// Account settings function
function openAccountSettings() {
    alert('Account settings feature will be implemented soon. For now, role names are managed by the system administrator.');
    toggleProfileDropdown();
}

// Update profile information in dropdown (for initially loaded elements)
function updateProfileDropdown(userData) {
    console.log('🔍 Guest Assistance - Updating profile dropdown with userData:', userData);

    const profileName = document.getElementById('profileName');
    const dropdownUserName = document.getElementById('dropdownUserName');
    const dropdownUserEmail = document.getElementById('dropdownUserEmail');
    const dropdownUserRole = document.getElementById('dropdownUserRole');

    const roleDisplayNames = {
        'guest_assistance': 'Guest Support',
        'csr': 'Customer Service Representative',
        'cleaner': 'Cleaner',
        'owner': 'Owner'
    };

    const displayName = userData.full_name || userData.name || userData.username || 'Staff';
    const displayEmail = userData.email || 'No email provided';
    const displayRole = roleDisplayNames[userData.role] || userData.role || 'Staff';

    console.log('🔍 Guest Assistance - Display values:', { displayName, displayEmail, displayRole });

    if (profileName) {
        profileName.textContent = displayName;
        console.log('✅ Guest Assistance - Updated profileName to:', displayName);
    }
    if (dropdownUserName) {
        dropdownUserName.textContent = displayName;
        console.log('✅ Guest Assistance - Updated dropdownUserName to:', displayName);
    }
    if (dropdownUserEmail) {
        dropdownUserEmail.textContent = displayEmail;
        console.log('✅ Guest Assistance - Updated dropdownUserEmail to:', displayEmail);
    }
    if (dropdownUserRole) {
        dropdownUserRole.textContent = displayRole;
        console.log('✅ Guest Assistance - Updated dropdownUserRole to:', displayRole);
    }
}

// Update profile information in dynamically created dropdown
function updateProfileDropdownContent(userData) {
    console.log('🔍 Guest Assistance - Updating dynamic dropdown content with userData:', userData);

    // Use querySelector to find elements within the dynamically created dropdown
    const dropdownUserName = document.querySelector('#profileDropdownMenu #dropdownUserName');
    const dropdownUserEmail = document.querySelector('#profileDropdownMenu #dropdownUserEmail');
    const dropdownUserRole = document.querySelector('#profileDropdownMenu #dropdownUserRole');

    const roleDisplayNames = {
        'guest_assistance': 'Guest Support',
        'csr': 'Customer Service Representative',
        'cleaner': 'Cleaner',
        'owner': 'Owner'
    };

    const displayName = userData.full_name || userData.name || userData.username || 'Staff';
    const displayEmail = userData.email || 'No email provided';
    const displayRole = roleDisplayNames[userData.role] || userData.role || 'Staff';

    console.log('🔍 Guest Assistance - Dynamic dropdown display values:', { displayName, displayEmail, displayRole });

    if (dropdownUserName) {
        dropdownUserName.textContent = displayName;
        console.log('✅ Guest Assistance - Updated dynamic dropdownUserName to:', displayName);
    }
    if (dropdownUserEmail) {
        dropdownUserEmail.textContent = displayEmail;
        console.log('✅ Guest Assistance - Updated dynamic dropdownUserEmail to:', displayEmail);
    }
    if (dropdownUserRole) {
        dropdownUserRole.textContent = displayRole;
        console.log('✅ Guest Assistance - Updated dynamic dropdownUserRole to:', displayRole);
    }
}

// Deliverables Modal Functions
async function openTotalHoursModal() {
    const currentUserData = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUserData) return;

    const userId = currentUserData.id;
    const today = new Date().toISOString().split('T')[0];

    try {
        const response = await fetch(`../php/api/assistance_entries.php?action=list&user_id=${userId}&date=${today}`);
        const result = await response.json();

        if (!result.success) {
            showError('Failed to load work entries');
            return;
        }

        const entries = result.data || [];

        let modalContent = `
            <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onclick="closeTotalHoursModal(event)">
                <div class="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto" onclick="event.stopPropagation()">
                    <div class="p-6 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
                        <h3 class="text-2xl font-bold" style="color: #B8860B;">My Work Entries Today</h3>
                        <button onclick="closeTotalHoursModal(event)" class="text-gray-500 hover:text-gray-700 text-2xl">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="p-6">
        `;

        if (entries.length === 0) {
            modalContent += `
                <div class="text-center py-12 text-gray-400">
                    <i class="fas fa-clock text-5xl mb-4"></i>
                    <p>No work entries for today</p>
                </div>
            `;
        } else {
            modalContent += '<div class="space-y-4">';
            entries.forEach(entry => {
                modalContent += `
                    <div class="bg-gray-50 rounded-lg p-4 border-2" style="border-color: #B8860B;">
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div>
                                <div class="text-sm text-gray-500">Start Time</div>
                                <div class="font-semibold" style="color: #B8860B;">${entry.start_time || 'N/A'}</div>
                            </div>
                            <div>
                                <div class="text-sm text-gray-500">End Time</div>
                                <div class="font-semibold" style="color: #B8860B;">${entry.end_time || 'N/A'}</div>
                            </div>
                            <div>
                                <div class="text-sm text-gray-500">Work Hours</div>
                                <div class="font-semibold text-xl" style="color: #B8860B;">${entry.total_hours || '0'} hrs</div>
                            </div>
                            <div>
                                <div class="text-sm text-gray-500">Notes</div>
                                <div class="text-gray-700">${entry.notes || 'No notes'}</div>
                            </div>
                        </div>
                    </div>
                `;
            });
            modalContent += '</div>';
        }

        modalContent += `
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalContent);
    } catch (error) {
        console.error('Error loading work entries:', error);
        showError('Failed to load work entries');
    }
}

function closeTotalHoursModal(event) {
    if (event && event.target !== event.currentTarget && !event.target.closest('.fa-times')) return;
    const modal = event.target.closest('.fixed');
    if (modal) {
        modal.remove();
    }
}

async function openDeliverablesModal() {
    const modal = document.getElementById('deliverablesModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');

    // Fetch today's bookings with check-in
    await loadDeliverables();
}

function closeDeliverablesModal(event) {
    if (event && event.target !== event.currentTarget) return;
    const modal = document.getElementById('deliverablesModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// Store all completed deliverables for filtering
let allCompletedBookings = [];

async function loadDeliverables() {
    const pendingGrid = document.getElementById('pendingGrid');
    const completedResultsGrid = document.getElementById('completedResultsGrid');

    try {
        // Fetch all deliverables (not just today's) from the deliverables API
        const response = await fetch('../php/api/deliverables.php?action=all');
        const result = await response.json();

        if (!result.success || !result.data) {
            pendingGrid.innerHTML = '<div class="text-center py-12 col-span-3 text-gray-400"><i class="fas fa-box-open text-5xl mb-4"></i><p>No deliverables for today</p></div>';
            completedResultsGrid.innerHTML = '<div class="text-center py-12 col-span-3 text-gray-400"><i class="fas fa-check-circle text-5xl mb-4"></i><p>No completed deliverables</p></div>';
            updateDashboardCounts(0);
            return;
        }

        // Separate pending (today only) and completed (all dates) deliverables
        const pendingBookings = [];
        allCompletedBookings = [];
        const today = new Date().toISOString().split('T')[0];

        result.data.forEach(booking => {
            const pendingItems = booking.items.filter(item => item.status === 'pending');
            const completedItems = booking.items.filter(item => item.status === 'completed');

            // Only show today's pending items
            if (pendingItems.length > 0 && booking.check_in_date.split(' ')[0] === today) {
                pendingBookings.push({...booking, items: pendingItems});
            }

            // Store all completed items for filtering
            if (completedItems.length > 0) {
                allCompletedBookings.push({...booking, items: completedItems});
            }
        });

        // Update dashboard count (only pending)
        updateDashboardCounts(pendingBookings.length);

        // Render function for deliverable boxes
        const renderBookings = (bookings, showCheckbox = true) => bookings.map(booking => {
            const items = booking.items;
            if (items.length === 0) return '';

            const totalItems = items.length;
            const totalValue = items.reduce((sum, item) => sum + (parseFloat(item.price) * parseInt(item.quantity)), 0);

            return `
                <div class="border-2 rounded-lg p-4" style="border-color: #B8860B; background-color: rgba(184, 134, 11, 0.05);">
                    <div class="text-center mb-3">
                        <h4 class="font-bold text-lg" style="color: #B8860B;">${booking.haven_name || 'Haven #' + booking.haven_id}</h4>
                        <p class="text-sm text-gray-600">${booking.guest_name}</p>
                    </div>
                    <div class="border-t-2 pt-3" style="border-color: #B8860B;">
                        <div class="text-sm mb-2">
                            <i class="fas fa-calendar-check mr-2" style="color: #B8860B;"></i>
                            <strong>Check-in:</strong> ${formatDate(booking.check_in_date)} ${booking.check_in_time}
                        </div>
                        <div class="text-sm mb-3">
                            <i class="fas fa-calendar-times mr-2" style="color: #B8860B;"></i>
                            <strong>Check-out:</strong> ${formatDate(booking.check_out_date)} ${booking.check_out_time}
                        </div>
                        <div class="border-t pt-3" style="border-color: #DAA520;">
                            <p class="text-xs font-semibold mb-2" style="color: #92400e;">
                                <i class="fas fa-box mr-1"></i>Deliverables (${totalItems} items - ₱${totalValue.toFixed(2)}):
                            </p>
                            <div class="space-y-2">
                                ${items.map(item => `
                                    <div class="flex items-center justify-between text-sm bg-white p-3 rounded ${showCheckbox ? 'hover:bg-gray-50' : ''}">
                                        ${showCheckbox ? `
                                            <label class="flex items-center cursor-pointer flex-1">
                                                <input type="checkbox"
                                                       class="mr-3 h-5 w-5 rounded"
                                                       style="accent-color: #B8860B;"
                                                       onchange="completeDeliverable(${item.id}, this)">
                                                <span class="text-gray-700">
                                                    ${item.name} ${item.quantity > 1 ? `(x${item.quantity})` : ''}
                                                </span>
                                            </label>
                                        ` : `
                                            <span class="text-gray-700 flex-1">
                                                <i class="fas fa-check text-green-600 mr-2"></i>
                                                ${item.name} ${item.quantity > 1 ? `(x${item.quantity})` : ''}
                                            </span>
                                        `}
                                        <span class="font-semibold ml-3" style="color: #B8860B;">₱${(parseFloat(item.price) * parseInt(item.quantity)).toFixed(2)}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).filter(html => html !== '').join('');

        // Render pending deliverables
        pendingGrid.innerHTML = pendingBookings.length > 0
            ? renderBookings(pendingBookings, true)
            : '<div class="text-center py-12 col-span-3 text-gray-400"><i class="fas fa-box-open text-5xl mb-4"></i><p>No pending deliverables</p></div>';

        // Render completed deliverables (show today's by default)
        renderCompletedDeliverables();

    } catch (error) {
        console.error('Error loading deliverables:', error);
        pendingGrid.innerHTML = '<div class="text-center py-12 col-span-3 text-red-400"><p>Error loading deliverables</p></div>';
    }
}

// Render completed deliverables based on filter
function renderCompletedDeliverables(filterDate = null) {
    const completedResultsGrid = document.getElementById('completedResultsGrid');

    let bookingsToShow = allCompletedBookings;

    // Apply date filter if specified
    if (filterDate) {
        bookingsToShow = allCompletedBookings.filter(booking => {
            return booking.check_in_date.split(' ')[0] === filterDate;
        });
    } else {
        // Default: show today's completed deliverables
        const today = new Date().toISOString().split('T')[0];
        bookingsToShow = allCompletedBookings.filter(booking => {
            return booking.check_in_date.split(' ')[0] === today;
        });
        // Set date filter to today
        const dateInput = document.getElementById('completedDateFilter');
        if (dateInput) {
            dateInput.value = today;
        }
    }

    const renderBookings = (bookings, showCheckbox = false) => bookings.map(booking => {
        const items = booking.items;
        if (items.length === 0) return '';

        const totalItems = items.length;
        const totalValue = items.reduce((sum, item) => sum + (parseFloat(item.price) * parseInt(item.quantity)), 0);

        return `
            <div class="border-2 rounded-lg p-4" style="border-color: #B8860B; background-color: rgba(184, 134, 11, 0.05);">
                <div class="text-center mb-3">
                    <h4 class="font-bold text-lg" style="color: #B8860B;">${booking.haven_name || 'Haven #' + booking.haven_id}</h4>
                    <p class="text-sm text-gray-600">${booking.guest_name}</p>
                </div>
                <div class="border-t-2 pt-3" style="border-color: #B8860B;">
                    <div class="text-sm mb-2">
                        <i class="fas fa-calendar-check mr-2" style="color: #B8860B;"></i>
                        <strong>Check-in:</strong> ${formatDate(booking.check_in_date)} ${booking.check_in_time}
                    </div>
                    <div class="text-sm mb-3">
                        <i class="fas fa-calendar-times mr-2" style="color: #B8860B;"></i>
                        <strong>Check-out:</strong> ${formatDate(booking.check_out_date)} ${booking.check_out_time}
                    </div>
                    <div class="border-t pt-3" style="border-color: #DAA520;">
                        <p class="text-xs font-semibold mb-2" style="color: #92400e;">
                            <i class="fas fa-box mr-1"></i>Deliverables (${totalItems} items - ₱${totalValue.toFixed(2)}):
                        </p>
                        <div class="space-y-2">
                            ${items.map(item => `
                                <div class="flex items-center justify-between text-sm bg-white p-3 rounded">
                                    <span class="text-gray-700 flex-1">
                                        <i class="fas fa-check text-green-600 mr-2"></i>
                                        ${item.name} ${item.quantity > 1 ? `(x${item.quantity})` : ''}
                                    </span>
                                    <span class="font-semibold ml-3" style="color: #B8860B;">₱${(parseFloat(item.price) * parseInt(item.quantity)).toFixed(2)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).filter(html => html !== '').join('');

    completedResultsGrid.innerHTML = bookingsToShow.length > 0
        ? renderBookings(bookingsToShow, false)
        : '<div class="text-center py-12 col-span-3 text-gray-400"><i class="fas fa-check-circle text-5xl mb-4"></i><p>No completed deliverables for this date</p></div>';
}

// Filter completed deliverables by date
function filterCompletedByDate() {
    const dateInput = document.getElementById('completedDateFilter');
    const selectedDate = dateInput.value;

    if (selectedDate) {
        renderCompletedDeliverables(selectedDate);
    }
}

// Clear date filter and show today's completed deliverables
function clearCompletedDateFilter() {
    const dateInput = document.getElementById('completedDateFilter');
    dateInput.value = '';
    renderCompletedDeliverables();
}

window.filterCompletedByDate = filterCompletedByDate;
window.clearCompletedDateFilter = clearCompletedDateFilter;

// Switch between Pending and Completed tabs
function switchDeliverableTab(tab) {
    const pendingTab = document.getElementById('pendingTab');
    const completedTab = document.getElementById('completedTab');
    const pendingGrid = document.getElementById('pendingGrid');
    const completedGrid = document.getElementById('completedGrid');

    if (tab === 'pending') {
        pendingTab.className = 'px-6 py-3 rounded-t-lg font-semibold transition bg-white text-amber-600 border-b-2 border-amber-600';
        completedTab.className = 'px-6 py-3 rounded-t-lg font-semibold transition bg-gray-200 text-gray-600';
        pendingGrid.classList.remove('hidden');
        completedGrid.classList.add('hidden');
    } else {
        completedTab.className = 'px-6 py-3 rounded-t-lg font-semibold transition bg-white text-amber-600 border-b-2 border-amber-600';
        pendingTab.className = 'px-6 py-3 rounded-t-lg font-semibold transition bg-gray-200 text-gray-600';
        completedGrid.classList.remove('hidden');
        pendingGrid.classList.add('hidden');
    }
}

window.switchDeliverableTab = switchDeliverableTab;

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Complete a deliverable item
async function completeDeliverable(itemId, checkbox) {
    try {
        const response = await fetch('../php/api/deliverables.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'complete',
                id: itemId
            })
        });

        const result = await response.json();

        if (result.success) {
            // Remove the item from display with animation
            const itemDiv = checkbox.closest('div.flex');
            itemDiv.style.transition = 'all 0.3s';
            itemDiv.style.opacity = '0';
            itemDiv.style.transform = 'translateX(20px)';

            setTimeout(() => {
                itemDiv.remove();

                // Reload deliverables to update the list and count
                loadDeliverables();

                // Show success message
                console.log('✅ Deliverable completed!');
            }, 300);
        } else {
            alert('Failed to complete deliverable: ' + result.message);
            checkbox.checked = false;
        }
    } catch (error) {
        console.error('Error completing deliverable:', error);
        alert('Error completing deliverable');
        checkbox.checked = false;
    }
}

window.completeDeliverable = completeDeliverable;

// Update dashboard counts
async function updateDashboardCounts(pendingCount = null) {
    console.log('📊 Updating dashboard counts...');

    // Update pending deliverables count
    if (pendingCount !== null) {
        console.log('Setting pending count from parameter:', pendingCount);
        const pendingElement = document.getElementById('dashboardPendingTasks');
        if (pendingElement) {
            pendingElement.textContent = pendingCount;
        }
    } else {
        // Fetch deliverables count from API
        try {
            console.log('Fetching deliverables from API...');
            const response = await fetch('../php/api/deliverables.php?action=today');
            const result = await response.json();
            console.log('Deliverables API response:', result);

            if (result.success && result.data) {
                const count = result.data.length;
                console.log('Found', count, 'bookings with deliverables');
                const pendingElement = document.getElementById('dashboardPendingTasks');
                if (pendingElement) {
                    pendingElement.textContent = count;
                    console.log('✅ Updated pending deliverables count to:', count);
                } else {
                    console.error('❌ Could not find dashboardPendingTasks element');
                }
            } else {
                console.log('No deliverables data in response');
            }
        } catch (error) {
            console.error('❌ Error fetching deliverables count:', error);
        }
    }

    // Update total hours from today's assistance entries (only for current user)
    try {
        // Get current user ID
        const userId = currentUserData?.id;
        if (!userId) {
            console.error('❌ No user ID available');
            return;
        }

        // Fetch only the current user's entries with today's date
        const today = new Date().toISOString().split('T')[0];
        const response = await fetch(`../php/api/assistance_entries.php?action=list&user_id=${userId}&date=${today}`);
        const result = await response.json();

        console.log('📊 My assistance entries response:', result);
        console.log('👤 Current user ID:', userId);
        console.log('📅 Date filter:', today);

        if (result.success && result.data) {
            console.log(`📝 My entries today: ${result.data.length}`);

            // Calculate total minutes from MY entries only (handling "Xh Ym" format)
            const totalMinutes = result.data.reduce((sum, entry) => {
                if (entry.total_hours) {
                    const match = entry.total_hours.match(/(\d+)h\s*(\d+)?m?/);
                    if (match) {
                        const hours = parseInt(match[1]) || 0;
                        const mins = parseInt(match[2]) || 0;
                        console.log(`⏱️ My entry: ${entry.total_hours} = ${hours}h ${mins}m`);
                        return sum + (hours * 60) + mins;
                    }
                }
                return sum;
            }, 0);

            const totalHours = Math.floor(totalMinutes / 60);
            const totalMins = totalMinutes % 60;
            const totalText = totalMins > 0 ? `${totalHours}h ${totalMins}m` : `${totalHours}h`;

            console.log('✅ My total hours today:', totalText);

            const hoursElement = document.getElementById('dashboardTotalHours');
            if (hoursElement) {
                hoursElement.textContent = totalText;
                console.log('✅ Updated dashboardTotalHours to MY hours:', totalText);
            } else {
                console.error('❌ dashboardTotalHours element not found');
            }
        } else {
            console.log('⚠️ No entries found for me today');
            const hoursElement = document.getElementById('dashboardTotalHours');
            if (hoursElement) {
                hoursElement.textContent = '0h';
            }
        }
    } catch (error) {
        console.error('❌ Error updating dashboard counts:', error);
    }
}

// Logout function
async function logout() {
    if (confirm('Are you sure you want to logout?')) {
        // Log logout activity before clearing session
        try {
            if (window.activityLogger && window.activityLogger.currentUser) {
                console.log('📝 Logging logout activity...');
                await window.activityLogger.logLogout();
            }
        } catch (error) {
            console.error('❌ Error logging logout activity:', error);
        }

        // Small delay to ensure logout is logged
        setTimeout(() => {
            sessionStorage.removeItem('staff_user');
            window.location.href = 'index.html';
        }, 500);
    }
}