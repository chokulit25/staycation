// Simple CSR Dashboard - Working Version

let currentBookingId = null;
let currentPaymentId = null;

// Utility functions
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatCurrency(amount) {
    if (!amount) return '₱0.00';
    return '₱' + parseFloat(amount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function getStatusBadge(status) {
    const badges = {
        'pending': '<span class="px-2 py-1 bg-yellow-500 text-white rounded-full text-xs">Pending</span>',
        'approved': '<span class="px-2 py-1 bg-green-500 text-white rounded-full text-xs">Approved</span>',
        'rejected': '<span class="px-2 py-1 bg-red-500 text-white rounded-full text-xs">Rejected</span>',
        'checked_in': '<span class="px-2 py-1 bg-blue-500 text-white rounded-full text-xs">Checked In</span>',
        'checked_out': '<span class="px-2 py-1 bg-gray-500 text-white rounded-full text-xs">Checked Out</span>',
        'cancelled': '<span class="px-2 py-1 bg-red-700 text-white rounded-full text-xs">Cancelled</span>',
        'verified': '<span class="px-2 py-1 bg-green-500 text-white rounded-full text-xs">Verified</span>'
    };
    return badges[status] || `<span class="px-2 py-1 bg-gray-500 text-white rounded-full text-xs">${status}</span>`;
}

// Initialize CSR dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('🔍 Simple CSR Dashboard loading...');

    // Simple session check
    const sessionData = sessionStorage.getItem('staff_user');
    if (sessionData) {
        try {
            const user = JSON.parse(sessionData);
            console.log('✅ User found:', user);

            // Update navigation
            const currentUserElement = document.getElementById('currentUser');
            if (currentUserElement && user.full_name) {
                currentUserElement.textContent = user.full_name;
                console.log('✅ Updated navigation to:', user.full_name);
            }

            // Set up activity logger
            if (window.activityLogger) {
                window.activityLogger.setCurrentUser(user);
                console.log('✅ Activity logger initialized');

                // Log login activity
                window.activityLogger.logLogin();
            }

            // Load dashboard data
            loadDashboardData();
            setupEventListeners();
            showTab('bookings');

            console.log('✅ CSR Dashboard loaded successfully');

        } catch (error) {
            console.error('❌ Error parsing user data:', error);
        }
    } else {
        console.error('❌ No session found, redirecting to login');
        window.location.href = 'index.html';
    }
});

// Setup event listeners
function setupEventListeners() {
    const bookingFilter = document.getElementById('bookingStatusFilter');
    if (bookingFilter) {
        bookingFilter.addEventListener('change', function() {
            loadBookingsTable();
        });
    }
}

// Tab switching
function showTab(tabName) {
    console.log('🔍 Switching to tab:', tabName);

    // Hide all tab contents
    const contents = document.querySelectorAll('.tab-content');
    contents.forEach(content => content.classList.add('hidden'));

    // Remove active class from all tabs
    const tabs = document.querySelectorAll('.tab-button');
    tabs.forEach(tab => {
        tab.classList.remove('active', 'bg-amber-500', 'text-white');
        tab.classList.add('text-slate-300', 'hover:text-white');
    });

    // Show selected tab content
    const tabContent = document.getElementById(tabName + 'Content');
    if (tabContent) {
        tabContent.classList.remove('hidden');
    }

    // Add active class to selected tab
    const activeTab = document.getElementById(tabName + 'Tab');
    if (activeTab) {
        activeTab.classList.add('active', 'bg-amber-500', 'text-white');
        activeTab.classList.remove('text-slate-300', 'hover:text-white');
    }

    // Load content based on tab
    switch(tabName) {
        case 'bookings':
            loadBookingsTable();
            break;
        case 'payments':
            loadPaymentsTable();
            break;
        case 'cleaners':
            loadCleanersData();
            break;
    }
}

// Load dashboard stats
async function loadDashboardData() {
    try {
        console.log('🔍 Loading dashboard stats...');
        const response = await fetch('../php/api/csr.php?action=stats');
        const result = await response.json();

        if (result.success) {
            const stats = result.stats;
            document.getElementById('todayCheckins').textContent = stats.todayCheckins;
            document.getElementById('todayCheckouts').textContent = stats.todayCheckouts;
            document.getElementById('pendingPayments').textContent = stats.pendingPayments;
            document.getElementById('tasksAssigned').textContent = stats.tasksAssigned;
            console.log('✅ Dashboard stats loaded');
        } else {
            console.error('❌ Failed to load stats:', result.message);
        }
    } catch (error) {
        console.error('❌ Error loading dashboard data:', error);
    }
}

// Load bookings
async function loadBookingsTable() {
    try {
        console.log('🔍 Loading bookings...');
        const statusFilter = document.getElementById('bookingStatusFilter')?.value || '';
        const url = statusFilter
            ? `../php/api/csr.php?action=bookings&status=${statusFilter}`
            : '../php/api/csr.php?action=bookings';

        const response = await fetch(url);
        const result = await response.json();

        const tableBody = document.getElementById('bookingsTable');
        if (!tableBody) return;

        tableBody.innerHTML = '';

        if (result.success && result.bookings) {
            result.bookings.forEach(booking => {
                const row = document.createElement('tr');
                row.className = 'hover:bg-slate-700/50';
                row.innerHTML = `
                    <td class="p-4 text-white font-mono">${booking.booking_id}</td>
                    <td class="p-4">
                        <div class="text-white">${booking.guest_name}</div>
                        <div class="text-xs text-slate-400">${booking.guest_email}</div>
                    </td>
                    <td class="p-4 text-slate-300">${booking.haven_name || 'N/A'}</td>
                    <td class="p-4 text-slate-300">
                        ${formatDate(booking.check_in_date)} - ${formatDate(booking.check_out_date)}
                    </td>
                    <td class="p-4 text-white">${formatCurrency(booking.total_amount)}</td>
                    <td class="p-4">${getStatusBadge(booking.status)}</td>
                    <td class="p-4">
                        <button onclick="viewBookingDetails('${booking.booking_id}')"
                                class="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition">
                            <i class="fas fa-eye mr-1"></i>View
                        </button>
                    </td>
                `;
                tableBody.appendChild(row);
            });
            console.log('✅ Loaded bookings successfully');
        } else {
            tableBody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-slate-400">No bookings found</td></tr>';
        }
    } catch (error) {
        console.error('❌ Error loading bookings:', error);
    }
}

// Load payments
async function loadPaymentsTable() {
    try {
        console.log('🔍 Loading payments...');
        const response = await fetch('../php/api/csr.php?action=payments');
        const result = await response.json();

        const tableBody = document.getElementById('paymentsTable');
        if (!tableBody) return;

        tableBody.innerHTML = '';

        if (result.success && result.payments) {
            result.payments.forEach(payment => {
                const row = document.createElement('tr');
                row.className = 'hover:bg-slate-700/50';
                row.innerHTML = `
                    <td class="p-4 text-white font-mono">${payment.booking_id}</td>
                    <td class="p-4 text-slate-300">${payment.guest_name || 'N/A'}</td>
                    <td class="p-4 text-white">${formatCurrency(payment.amount)}</td>
                    <td class="p-4">
                        ${payment.payment_proof ?
                            `<button onclick="viewPaymentProof('${payment.id}')"
                                    class="text-amber-400 hover:text-amber-300 underline">
                                View Proof
                            </button>` :
                            '<span class="text-slate-400">No proof</span>'
                        }
                    </td>
                    <td class="p-4">${getStatusBadge(payment.status)}</td>
                    <td class="p-4">
                        <div class="flex space-x-2">
                            <button onclick="verifyPayment('${payment.id}', 'rejected')"
                                    class="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm transition">
                                <i class="fas fa-times mr-1"></i>Reject
                            </button>
                            <button onclick="verifyPayment('${payment.id}', 'verified')"
                                    class="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm transition">
                                <i class="fas fa-check mr-1"></i>Approve
                            </button>
                        </div>
                    </td>
                `;
                tableBody.appendChild(row);
            });
            console.log('✅ Loaded payments successfully');
        } else {
            tableBody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-400">No payments found</td></tr>';
        }
    } catch (error) {
        console.error('❌ Error loading payments:', error);
    }
}

// Load cleaners data
async function loadCleanersData() {
    try {
        console.log('🔍 Loading cleaning tasks...');
        const response = await fetch('../php/api/csr.php?action=cleaning');
        const result = await response.json();

        const tableBody = document.getElementById('cleanersTable');
        if (!tableBody) return;

        tableBody.innerHTML = '';

        if (result.success && result.tasks) {
            result.tasks.forEach(task => {
                const row = document.createElement('tr');
                row.className = 'hover:bg-slate-700/50';
                row.innerHTML = `
                    <td class="p-4 text-white font-mono">${task.booking_id}</td>
                    <td class="p-4 text-slate-300">${task.haven_name}</td>
                    <td class="p-4 text-slate-300">${task.guest_name}</td>
                    <td class="p-4 text-slate-300">${formatDate(task.check_out_date)}</td>
                    <td class="p-4">${getStatusBadge(task.status)}</td>
                    <td class="p-4">
                        <button onclick="assignCleaner('${task.booking_id}')"
                                class="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1 rounded text-sm transition">
                            <i class="fas fa-user-plus mr-1"></i>Assign
                        </button>
                    </td>
                `;
                tableBody.appendChild(row);
            });
            console.log('✅ Loaded cleaning tasks successfully');
        } else {
            tableBody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-400">No cleaning tasks found</td></tr>';
        }
    } catch (error) {
        console.error('❌ Error loading cleaning tasks:', error);
    }
}

// Update booking status
async function updateBookingStatus(status) {
    if (!currentBookingId) return;

    try {
        const response = await fetch('../php/api/csr.php?action=update_booking', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                booking_id: currentBookingId,
                status: status
            })
        });

        const result = await response.json();

        if (result.success) {
            // Log the activity
            if (window.activityLogger) {
                await window.activityLogger.logBookingUpdate(currentBookingId, `${status} booking`, null, status);
            }

            console.log('✅ Booking ' + status + ' successfully');
            loadBookingsTable();
            loadDashboardData();
        } else {
            console.log('❌ ' + result.message);
        }
    } catch (error) {
        console.error('Error updating booking status:', error);
        console.log('❌ Failed to update booking status');
    }
}

// Verify payment
async function verifyPayment(paymentId, status) {
    try {
        const response = await fetch('../php/api/csr.php?action=update_payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                payment_id: paymentId,
                status: status
            })
        });

        const result = await response.json();

        if (result.success) {
            // Log the activity
            if (window.activityLogger) {
                await window.activityLogger.logPaymentVerification(paymentId, `${status} payment`, null, status);
            }

            console.log('✅ Payment ' + status + ' successfully');
            loadPaymentsTable();
            loadDashboardData();
        } else {
            console.log('❌ ' + result.message);
        }
    } catch (error) {
        console.error('Error verifying payment:', error);
        console.log('❌ Failed to verify payment');
    }
}

// Simple placeholder functions
function viewBookingDetails(bookingId) {
    currentBookingId = bookingId;
    console.log('Viewing booking details for:', bookingId);
    console.log('Booking details for: ' + bookingId);
}

function viewPaymentProof(paymentId) {
    console.log('Viewing payment proof for:', paymentId);
    console.log('Payment proof for: ' + paymentId);
}

function assignCleaner(taskId) {
    console.log('Assigning cleaner to task:', taskId);
    console.log('Cleaner assigned to task: ' + taskId);
    loadCleanersData();
}

// Make functions globally accessible
window.showTab = showTab;
window.updateBookingStatus = updateBookingStatus;
window.verifyPayment = verifyPayment;
window.viewBookingDetails = viewBookingDetails;
window.viewPaymentProof = viewPaymentProof;
window.assignCleaner = assignCleaner;