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
        'pending_verification': '<span class="px-2 py-1 bg-orange-500 text-white rounded-full text-xs">Pending Verification</span>',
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
            console.log('🔍 User full_name:', user.full_name);
            console.log('🔍 User name:', user.name);

            console.log('✅ User found:', user.name || user.username);

            // Update profile dropdown safely
            try {
                updateProfileDropdown(user);
            } catch (error) {
                console.error('❌ Error updating profile dropdown:', error);
            }

            // Load custom user name from database safely
            try {
                loadCustomUserName(user);
            } catch (error) {
                console.error('❌ Error loading custom user name:', error);
            }

            // Set up activity logger safely
            try {
                if (window.activityLogger) {
                    window.activityLogger.setCurrentUser(user);
                    console.log('✅ Activity logger initialized');

                    // Log login activity
                    window.activityLogger.logLogin();
                }
            } catch (error) {
                console.error('❌ Error setting up activity logger:', error);
            }

            // Load dashboard data
            loadDashboardData();
            setupEventListeners();
            showTab('bookings');

            console.log('✅ CSR Dashboard loaded successfully');

            // Setup auto-refresh functionality
            setupAutoRefresh();

        } catch (error) {
            console.error('❌ Error parsing user data:', error);
            // Continue with fallback behavior
            useFallbackName({ name: 'CSR Staff' });
        }
    } else {
        console.error('❌ No session found, redirecting to login');
        window.location.href = 'index.html';
    }
});

// Setup event listeners
function setupEventListeners() {
    const bookingStatusFilter = document.getElementById('bookingStatusFilter');
    const bookingUnitFilter = document.getElementById('bookingUnitFilter');
    const bookingDateFilter = document.getElementById('bookingDateFilter');
    const bookingGuestFilter = document.getElementById('bookingGuestFilter');

    if (bookingStatusFilter) {
        bookingStatusFilter.addEventListener('change', function() {
            loadBookingsTable();
        });
    }

    if (bookingUnitFilter) {
        bookingUnitFilter.addEventListener('change', function() {
            loadBookingsTable();
        });
    }

    if (bookingDateFilter) {
        bookingDateFilter.addEventListener('change', function() {
            loadBookingsTable();
        });
    }

    if (bookingGuestFilter) {
        bookingGuestFilter.addEventListener('input', function() {
            // Add debounce to prevent too many API calls while typing
            clearTimeout(this.debounceTimer);
            this.debounceTimer = setTimeout(() => {
                loadBookingsTable();
            }, 500);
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
        // Maintain small responsive sizing
        tab.className = tab.className.replace(/\s*(px-\d+|py-\d+|text-\w+)\s*/g, ' ').trim();
        tab.className += ' flex-1 px-3 md:px-6 py-2 md:py-3 rounded-lg font-semibold transition tab-button text-xs md:text-base whitespace-nowrap text-slate-300 hover:text-white';
    });

    // Show selected tab content
    const tabContent = document.getElementById(tabName + 'Content');
    if (tabContent) {
        tabContent.classList.remove('hidden');
    }

    // Add active class to selected tab
    const activeTab = document.getElementById(tabName + 'Tab');
    if (activeTab) {
        activeTab.classList.remove('text-slate-300', 'hover:text-white');
        activeTab.className = activeTab.className.replace(/\s*(px-\d+|py-\d+|text-\w+|bg-\S+)\s*/g, ' ').trim();
        activeTab.className += ' flex-1 px-3 md:px-6 py-2 md:py-3 rounded-lg font-semibold transition tab-button active bg-amber-500 text-white text-xs md:text-base whitespace-nowrap';
    }

    // Load content based on tab
    switch(tabName) {
        case 'bookings':
            loadBookingsTable();
            break;
        case 'payments':
            loadPaymentsTable();
            break;
        case 'deliverables':
            loadDeliverablesData();
            break;
        case 'cleaners':
            loadCleanerTasks();
            break;
        case 'havens':
            loadHavenManagement();
            break;
        case 'inventory':
            loadInventory();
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

        // Collect all filter values
        const statusFilter = document.getElementById('bookingStatusFilter')?.value || '';
        const unitFilter = document.getElementById('bookingUnitFilter')?.value || '';
        const dateFilter = document.getElementById('bookingDateFilter')?.value || '';
        const guestFilter = document.getElementById('bookingGuestFilter')?.value || '';

        // Build query parameters
        const params = new URLSearchParams();
        params.append('action', 'bookings');

        if (statusFilter) params.append('status', statusFilter);
        if (unitFilter) params.append('unit', unitFilter);
        if (dateFilter) params.append('date', dateFilter);
        if (guestFilter) params.append('guest', guestFilter);

        const url = `../php/api/csr.php?${params.toString()}`;
        console.log('🔍 API URL with filters:', url);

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
                        ${booking.guest_facebook ? `<div class="text-xs text-blue-400"><i class="fab fa-facebook mr-1"></i>${booking.guest_facebook}</div>` : ''}
                    </td>
                    <td class="p-4">
                        <div class="flex items-center space-x-2">
                            ${booking.haven_color ? `<div class="w-3 h-3 rounded-full border border-white" style="background-color: ${booking.haven_color}"></div>` : ''}
                            <span class="text-slate-300">${booking.haven_name || 'N/A'}</span>
                        </div>
                    </td>
                    <td class="p-4 text-slate-300">
                        ${formatDate(booking.check_in_date)} - ${formatDate(booking.check_out_date)}
                    </td>
                    <td class="p-4 text-white">${formatCurrency(booking.total_amount)}</td>
                    <td class="p-4">${getStatusBadge(booking.status)}</td>
                    <td class="p-4">
                        <div class="flex space-x-2">
                            <button onclick="viewBookingDetails('${booking.booking_id}')"
                                    class="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition">
                                <i class="fas fa-eye mr-1"></i>View
                            </button>
                            ${booking.status === 'pending' || booking.status === 'pending_verification' ? `
                                <button onclick="viewPaymentProof('${booking.booking_id}')"
                                        class="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1 rounded text-sm transition">
                                    <i class="fas fa-receipt mr-1"></i>Payment
                                </button>
                            ` : ''}
                            <button onclick="deleteBooking('${booking.booking_id}')"
                                    class="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm transition">
                                <i class="fas fa-trash mr-1"></i>Delete
                            </button>
                        </div>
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

// Load cleaner tasks for CSR cleaner management tab
async function loadCleanerTasks() {
    try {
        console.log('🔍 Loading cleaner management tasks...');
        const response = await fetch('../php/api/csr.php?action=cleaner_tasks');
        const result = await response.json();

        if (result.success && result.tasks) {
            const tasks = result.tasks;

            // Update summary cards
            const pendingCount = tasks.filter(t => t.cleaning_status === 'pending').length;
            const inProgressCount = tasks.filter(t => t.cleaning_status === 'in_progress').length;

            // Filter completed tasks for today only
            const today = new Date().toISOString().split('T')[0];
            const completedCount = tasks.filter(t => {
                if (t.cleaning_status !== 'completed') return false;
                if (!t.completed_at) return false;
                const completedDate = t.completed_at.split(' ')[0]; // Get date part only
                return completedDate === today;
            }).length;

            document.getElementById('csrPendingTasksCount').textContent = pendingCount;
            document.getElementById('csrInProgressTasksCount').textContent = inProgressCount;
            document.getElementById('csrCompletedTasksCount').textContent = completedCount;

            // Display tasks in each tab (completed tab uses separate function)
            displayCleanerTasksByStatus('pending', tasks);
            displayCleanerTasksByStatus('in_progress', tasks);

            console.log('✅ Loaded cleaner tasks successfully');
        } else {
            console.error('❌ Failed to load cleaner tasks:', result.message);
        }
    } catch (error) {
        console.error('❌ Error loading cleaner tasks:', error);
    }
}

// Display cleaner tasks by status
function displayCleanerTasksByStatus(status, allTasks) {
    const tasks = allTasks.filter(t => t.cleaning_status === status);
    const gridId = `csrCleaner${status.charAt(0).toUpperCase() + status.slice(1).replace('_', '')}Grid`;
    const grid = document.getElementById(gridId);

    if (!grid) return;

    if (tasks.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full text-center py-12 text-slate-400">
                <i class="fas fa-broom text-5xl mb-4"></i>
                <p>No ${status.replace('_', ' ')} cleaning tasks</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = tasks.map(task => {
        const statusColors = {
            'pending': 'bg-yellow-500',
            'in_progress': 'bg-blue-500',
            'completed': 'bg-green-500'
        };

        const statusLabels = {
            'pending': 'Pending',
            'in_progress': 'In Progress',
            'completed': 'Completed'
        };

        return `
            <div class="bg-slate-700/50 border-2 border-slate-600 rounded-lg p-6">
                <div class="flex justify-between items-start mb-4">
                    <div class="flex-1">
                        <h4 class="font-bold text-xl text-white">${task.haven_name || 'Haven #' + task.haven_id}</h4>
                        <p class="text-slate-300 text-sm mt-1">
                            <i class="fas fa-map-marker-alt mr-1"></i>Tower ${task.tower || 'N/A'}, Floor ${task.floor || 'N/A'}
                        </p>
                        <p class="text-slate-400 text-xs mt-1">
                            <i class="fas fa-hashtag mr-1"></i>Booking: ${task.booking_id}
                        </p>
                    </div>
                    <div class="flex items-center space-x-2">
                        ${task.haven_color ? `<div class="w-4 h-4 rounded-full border-2 border-white" style="background-color: ${task.haven_color}"></div>` : ''}
                    </div>
                </div>

                <div class="border-t border-slate-600 pt-3 mb-4">
                    <p class="text-slate-300 text-sm">
                        <i class="fas fa-user mr-2 text-amber-400"></i>
                        <strong>Guest:</strong> ${task.guest_name || 'N/A'}
                    </p>
                    <p class="text-slate-300 text-sm mt-2">
                        <i class="fas fa-calendar-check mr-2 text-amber-400"></i>
                        <strong>Check-out:</strong> ${formatDate(task.check_out_date)} ${task.check_out_time || ''}
                    </p>
                    ${task.assigned_cleaner ? `
                        <p class="text-slate-300 text-sm mt-2">
                            <i class="fas fa-user-check mr-2 text-green-400"></i>
                            <strong>Assigned to:</strong> ${task.assigned_cleaner}
                        </p>
                    ` : ''}
                </div>

                <div class="flex justify-between items-center">
                    <span class="${statusColors[status]} text-white px-3 py-1 rounded-full text-xs font-semibold">
                        ${statusLabels[status]}
                    </span>
                    <div class="space-x-2">
                        ${status === 'pending' ? `
                            <button onclick="assignCleanerToTask('${task.booking_id}')"
                                    class="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-sm transition">
                                <i class="fas fa-user-plus mr-1"></i>Assign
                            </button>
                        ` : ''}
                        ${status === 'in_progress' ? `
                            <button onclick="markTaskCompleted('${task.booking_id}')"
                                    class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm transition">
                                <i class="fas fa-check mr-1"></i>Complete
                            </button>
                        ` : ''}
                        <button onclick="viewCleaningTaskDetails('${task.booking_id}')"
                                class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm transition">
                            <i class="fas fa-eye mr-1"></i>View
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Switch between cleaner task tabs
function switchCSRCleanerTab(tab) {
    const tabs = ['pending', 'inprogress', 'completed', 'havens', 'history'];

    tabs.forEach(t => {
        const tabName = t === 'inprogress' ? 'InProgress' : t.charAt(0).toUpperCase() + t.slice(1);
        const tabButton = document.getElementById(`csrCleaner${tabName}Tab`);
        const tabGrid = document.getElementById(`csrCleaner${tabName}Grid`);

        if (t === tab) {
            if (tabButton) {
                tabButton.className = 'px-3 md:px-6 py-2 md:py-3 rounded-t-lg font-semibold transition bg-white text-red-600 border-b-2 border-red-600 text-xs md:text-base whitespace-nowrap';
                if (t === 'pending') {
                    tabButton.className = 'px-3 md:px-6 py-2 md:py-3 rounded-t-lg font-semibold transition bg-white text-red-600 border-b-2 border-red-600 text-xs md:text-base whitespace-nowrap';
                } else {
                    tabButton.className = 'px-3 md:px-6 py-2 md:py-3 rounded-t-lg font-semibold transition bg-white text-amber-600 border-b-2 border-amber-600 text-xs md:text-base whitespace-nowrap';
                }
            }
            if (tabGrid) {
                tabGrid.classList.remove('hidden');
            }
        } else {
            if (tabButton) {
                tabButton.className = 'px-3 md:px-6 py-2 md:py-3 rounded-t-lg font-semibold transition bg-gray-200 text-gray-600 text-xs md:text-base whitespace-nowrap';
            }
            if (tabGrid) {
                tabGrid.classList.add('hidden');
            }
        }
    });

    // Load specific data when tabs are clicked
    if (tab === 'havens') {
        loadHavenManagement();
    } else if (tab === 'completed') {
        loadAllCompletedCleanings();
    } else if (tab === 'history') {
        loadCleaningHistory();
    } else {
        // Load pending and in-progress tabs from booking data
        loadCleanerTasks();
    }
}

// Load all completed cleanings from all cleaners
async function loadAllCompletedCleanings() {
    try {
        console.log('🔍 Loading all completed cleanings...');
        // Get today's date in YYYY-MM-DD format
        const today = new Date().toISOString().split('T')[0];
        // Fetch completed tasks for today only
        const response = await fetch(`../php/api/cleaner.php?action=get_completed_tasks&date=${today}`);
        const result = await response.json();

        const grid = document.getElementById('csrCleanerCompletedGrid');
        if (!grid) return;

        if (result.success && result.tasks && result.tasks.length > 0) {
            grid.innerHTML = result.tasks.map(task => {
                const taskTypeLabel = task.task_type === 'haven' ? 'CSR Cleaning' : 'Checkout Cleaning';
                const taskTypeColor = task.task_type === 'haven' ? 'bg-purple-500' : 'bg-blue-500';

                return `
                    <div class="bg-slate-700/50 border-2 border-green-500 rounded-lg p-6">
                        <div class="flex justify-between items-start mb-4">
                            <div class="flex items-center space-x-3">
                                ${task.haven_color ? `<div class="w-12 h-12 rounded-full border-4 border-white shadow-lg" style="background-color: ${task.haven_color}"></div>` : ''}
                                <div>
                                    <h4 class="text-xl font-bold text-white">${task.haven_name}</h4>
                                    <p class="text-sm text-slate-300">Tower ${task.tower} - Floor ${task.floor}</p>
                                    <p class="text-xs text-slate-400 mt-1">
                                        <i class="fas fa-user mr-1"></i>Cleaned by: ${task.cleaner_name || 'Unknown'}
                                    </p>
                                </div>
                            </div>
                            <div class="flex flex-col items-end gap-2">
                                <span class="px-3 py-1 bg-green-500 text-white rounded-full text-sm">
                                    <i class="fas fa-check mr-1"></i>Completed
                                </span>
                                <span class="px-3 py-1 ${taskTypeColor} text-white rounded-full text-xs">
                                    ${taskTypeLabel}
                                </span>
                            </div>
                        </div>
                        <div class="text-slate-300 text-sm space-y-1">
                            <p><i class="fas fa-calendar mr-2 text-amber-400"></i><strong>Completed:</strong> ${formatDateTime(task.completed_at)}</p>
                            <p><i class="fas fa-user-friends mr-2 text-amber-400"></i><strong>Guest:</strong> ${task.guest_name || 'N/A'}</p>
                            <p><i class="fas fa-broom mr-2 text-green-400"></i><strong>Cleaned by:</strong> ${task.cleaner_name || 'N/A'}</p>
                            ${task.assigned_by_csr_name
                                ? `<p><i class="fas fa-user-tie mr-2 text-purple-400"></i><strong>Assigned by:</strong> ${task.assigned_by_csr_name}</p>`
                                : ''}
                        </div>
                    </div>
                `;
            }).join('');

            // Update count
            document.getElementById('csrCompletedTasksCount').textContent = result.tasks.length;
        } else {
            grid.innerHTML = `
                <div class="col-span-full text-center py-12 text-slate-400">
                    <i class="fas fa-check-circle text-5xl mb-4"></i>
                    <p>No completed cleaning tasks</p>
                </div>
            `;
            document.getElementById('csrCompletedTasksCount').textContent = '0';
        }
    } catch (error) {
        console.error('❌ Error loading completed cleanings:', error);
    }
}

// Assign cleaner to task
async function assignCleanerToTask(bookingId) {
    try {
        // Get list of available cleaners
        const response = await fetch('../php/api/csr.php?action=get_cleaners');
        const result = await response.json();

        if (!result.success || !result.cleaners || result.cleaners.length === 0) {
            alert('No cleaners available. Please add cleaner accounts first.');
            return;
        }

        // Show selection dialog
        const cleanerOptions = result.cleaners.map(c =>
            `<option value="${c.id}">${c.full_name} (${c.email})</option>`
        ).join('');

        const cleanerId = prompt(`Select cleaner for booking ${bookingId}:\n\n${result.cleaners.map((c, i) => `${i+1}. ${c.full_name}`).join('\n')}\n\nEnter cleaner number:`);

        if (!cleanerId) return;

        const selectedCleaner = result.cleaners[parseInt(cleanerId) - 1];
        if (!selectedCleaner) {
            alert('Invalid selection');
            return;
        }

        // Get current CSR user ID from session
        const sessionData = sessionStorage.getItem('staff_user');
        let csrId = null;
        if (sessionData) {
            try {
                const user = JSON.parse(sessionData);
                csrId = user.id;
                console.log('🔍 CSR assigning task - User:', user.name || user.username, 'ID:', csrId);
            } catch (e) {
                console.error('Error parsing user data:', e);
            }
        }

        // Assign cleaner
        const assignResponse = await fetch('../php/api/csr.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'assign_cleaner',
                booking_id: bookingId,
                cleaner_id: selectedCleaner.id,
                csr_id: csrId
            })
        });

        const assignResult = await assignResponse.json();

        if (assignResult.success) {
            alert(`Successfully assigned ${selectedCleaner.full_name} to this cleaning task`);
            loadCleanerTasks(); // Refresh
        } else {
            alert('Failed to assign cleaner: ' + assignResult.message);
        }
    } catch (error) {
        console.error('Error assigning cleaner:', error);
        alert('Error assigning cleaner');
    }
}

// Mark task as completed
async function markTaskCompleted(bookingId) {
    if (!confirm('Mark this cleaning task as completed?')) return;

    try {
        const response = await fetch('../php/api/csr.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'update_cleaning_status',
                booking_id: bookingId,
                status: 'completed'
            })
        });

        const result = await response.json();

        if (result.success) {
            alert('Cleaning task marked as completed');
            loadCleanerTasks(); // Refresh
        } else {
            alert('Failed to update status: ' + result.message);
        }
    } catch (error) {
        console.error('Error updating cleaning status:', error);
        alert('Error updating cleaning status');
    }
}

// View cleaning task details
function viewCleaningTaskDetails(bookingId) {
    // Reuse the existing booking details modal
    viewBookingDetails(bookingId);
}

// Refresh cleaner tasks
function refreshCleanerTasks() {
    loadCleanerTasks();
}

// Haven Management Functions
async function loadHavenManagement() {
    try {
        console.log('🔍 Loading haven management...');
        const response = await fetch('../php/api/csr.php?action=get_all_havens');
        const result = await response.json();

        const havenGrid = document.getElementById('csrHavenGrid');
        if (!havenGrid) return;

        if (result.success && result.havens && result.havens.length > 0) {
            havenGrid.innerHTML = result.havens.map(haven => {
                const needsCleaning = haven.needs_cleaning === '1' || haven.needs_cleaning === 1;
                const statusClass = needsCleaning ? 'border-red-500 bg-red-500/10' : 'border-slate-600 bg-slate-700/50';
                const statusIcon = needsCleaning ? 'fa-exclamation-circle text-red-500' : 'fa-check-circle text-green-500';
                const statusText = needsCleaning ? 'Needs Cleaning' : 'Clean';

                return `
                    <div class="border-2 ${statusClass} rounded-lg p-6 transition hover:shadow-lg cursor-pointer"
                         onclick="toggleHavenCleaning('${haven.id}', ${needsCleaning})">
                        <div class="flex justify-between items-start mb-4">
                            <div class="flex items-center space-x-3">
                                ${haven.color ? `<div class="w-6 h-6 rounded-full border-2 border-white shadow" style="background-color: ${haven.color}"></div>` : ''}
                                <h4 class="font-bold text-xl text-white">${haven.name}</h4>
                            </div>
                            <i class="fas ${statusIcon} text-2xl"></i>
                        </div>

                        <div class="space-y-2 text-slate-300 text-sm mb-4">
                            <p><i class="fas fa-building mr-2 text-amber-400"></i>Tower ${haven.tower}</p>
                            <p><i class="fas fa-layer-group mr-2 text-amber-400"></i>Floor ${haven.floor}</p>
                            <p><i class="fas fa-eye mr-2 text-amber-400"></i>${haven.view_type || 'Standard View'}</p>
                        </div>

                        <div class="border-t border-slate-600 pt-4">
                            <div class="flex justify-between items-center">
                                <span class="text-sm font-semibold ${needsCleaning ? 'text-red-400' : 'text-green-400'}">
                                    ${statusText}
                                </span>
                                <button class="px-4 py-2 rounded-lg transition ${needsCleaning ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'} text-white text-sm">
                                    ${needsCleaning ? 'Mark as Clean' : 'Mark for Cleaning'}
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            havenGrid.innerHTML = `
                <div class="col-span-full text-center py-12 text-slate-400">
                    <i class="fas fa-home text-5xl mb-4"></i>
                    <p>No havens found</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('❌ Error loading haven management:', error);
    }
}

// Toggle haven cleaning status
async function toggleHavenCleaning(havenId, currentStatus) {
    try {
        const newStatus = currentStatus ? 0 : 1;
        const action = newStatus ? 'mark for cleaning' : 'mark as clean';

        if (!confirm(`Are you sure you want to ${action} this haven?`)) {
            return;
        }

        // Get current CSR user ID from session
        const sessionData = sessionStorage.getItem('staff_user');
        let csrId = null;
        if (sessionData) {
            try {
                const user = JSON.parse(sessionData);
                csrId = user.id;
            } catch (e) {
                console.error('Error parsing user data:', e);
            }
        }

        const response = await fetch('../php/api/csr.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'toggle_haven_cleaning',
                haven_id: havenId,
                needs_cleaning: newStatus,
                csr_id: csrId
            })
        });

        const result = await response.json();

        if (result.success) {
            alert(newStatus ? 'Haven marked for cleaning. It will appear in the Cleaner Dashboard.' : 'Haven marked as clean.');
            loadHavenManagement(); // Refresh
        } else {
            alert('Failed to update haven status: ' + result.message);
        }
    } catch (error) {
        console.error('Error toggling haven cleaning:', error);
        alert('Error updating haven status');
    }
}

// Refresh havens
function refreshHavens() {
    loadHavenManagement();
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
async function verifyPayment(approve) {
    if (!currentBookingId) {
        alert('No booking selected');
        return;
    }

    // If rejecting, close both modals and open rejection modal
    if (!approve) {
        closeModal('paymentModal');
        closeModal('bookingModal');
        // Small delay to ensure modals close before opening rejection modal
        setTimeout(() => {
            openModal('rejectionModal');
        }, 100);
        return;
    }

    // Approve payment
    const status = 'approved';
    const statusText = 'approved';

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
                await window.activityLogger.logPaymentVerification(currentBookingId, statusText, 'pending', status);
            }

            alert(`Payment ${statusText} successfully`);
            closeModal('paymentModal');
            closeModal('bookingModal');
            loadBookingsTable();
            loadPaymentsTable();
            loadDashboardData();
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error verifying payment:', error);
        alert('❌ Failed to verify payment');
    }
}

// Cancel rejection
function cancelRejection() {
    closeModal('rejectionModal');
    document.getElementById('rejectionNotes').value = ''; // Clear the notes
}

// Confirm rejection with notes
async function confirmRejection() {
    const rejectionNotes = document.getElementById('rejectionNotes').value.trim();

    if (!rejectionNotes) {
        alert('Please provide a reason for rejection');
        return;
    }

    if (!currentBookingId) {
        alert('No booking selected');
        return;
    }

    try {
        const response = await fetch('../php/api/csr.php?action=update_booking', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                booking_id: currentBookingId,
                status: 'rejected',
                rejection_notes: rejectionNotes
            })
        });

        const result = await response.json();

        if (result.success) {
            // Log the activity
            if (window.activityLogger) {
                await window.activityLogger.logPaymentVerification(currentBookingId, 'rejected', 'pending', 'rejected');
            }

            alert('Payment rejected successfully');
            closeModal('rejectionModal'); // Close rejection modal
            document.getElementById('rejectionNotes').value = ''; // Clear the notes
            loadBookingsTable();
            loadPaymentsTable();
            loadDashboardData();
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error rejecting payment:', error);
        alert('❌ Failed to reject payment');
    }
}

// View booking details function
// Delete booking
async function deleteBooking(bookingId) {
    if (!confirm(`Are you sure you want to delete booking ${bookingId}? This action cannot be undone.`)) {
        return;
    }

    try {
        const response = await fetch('../php/api/csr.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'delete_booking',
                booking_id: bookingId
            })
        });

        const result = await response.json();

        if (result.success) {
            alert('Booking deleted successfully');
            loadBookingsTable(); // Reload the table
        } else {
            alert('Failed to delete booking: ' + (result.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error deleting booking:', error);
        alert('Error deleting booking: ' + error.message);
    }
}

function viewBookingDetails(bookingId) {
    console.log('🔍 Viewing booking details for:', bookingId);
    currentBookingId = bookingId;

    try {
        // Get booking data from the API
        fetch(`../php/api/csr.php?action=booking_detail&booking_id=${bookingId}`)
            .then(response => {
                console.log('🔍 Response status:', response.status);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                return response.json();
            })
            .then(result => {
                console.log('✅ API Response:', result);

                if (result.success && result.booking) {
                    const booking = result.booking;
                    console.log('✅ Booking data:', booking);

                    // Update booking details modal content
                    const bookingDetailsContainer = document.getElementById('bookingDetails');
                    if (!bookingDetailsContainer) {
                        console.error('❌ Booking details container not found');
                        alert('Error: Booking details modal not found. Please refresh the page.');
                        return;
                    }

                    // Format the booking details
                    console.log('📦 FULL BOOKING OBJECT:', booking);
                    console.log('📘 Facebook data check:', {
                        has_facebook: !!booking.guest_facebook,
                        facebook_value: booking.guest_facebook,
                        facebook_type: typeof booking.guest_facebook
                    });

                    bookingDetailsContainer.innerHTML = `
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div class="space-y-4">
                                <div class="bg-slate-700/30 p-4 rounded-lg">
                                    <h3 class="text-amber-400 font-semibold mb-2">Booking Information</h3>
                                    <p class="text-white"><strong>Booking ID:</strong> ${booking.booking_id}</p>
                                    <p class="text-slate-300"><strong>Guest Name:</strong> ${booking.guest_name || 'N/A'}</p>
                                    <p class="text-slate-300"><strong>Email:</strong> ${booking.guest_email || 'N/A'}</p>
                                    <p class="text-slate-300"><strong>Phone:</strong> ${booking.guest_phone || 'N/A'}</p>
                                    <p class="text-slate-300">
                                        <strong><i class="fab fa-facebook text-blue-400 mr-1"></i>Facebook:</strong>
                                        ${booking.guest_facebook || 'N/A'}
                                    </p>
                                    <p class="text-slate-300"><strong>Guest Count:</strong> ${booking.guest_count || 'N/A'}</p>
                                </div>

                                <div class="bg-slate-700/30 p-4 rounded-lg">
                                    <h3 class="text-amber-400 font-semibold mb-2">Stay Details</h3>
                                    <p class="text-white"><strong>Haven:</strong> ${booking.haven_name || 'N/A'}</p>
                                    <p class="text-slate-300"><strong>Check-in:</strong> ${formatDate(booking.check_in_date)} at ${booking.check_in_time || 'N/A'}</p>
                                    <p class="text-slate-300"><strong>Check-out:</strong> ${formatDate(booking.check_out_date)} at ${booking.check_out_time || 'N/A'}</p>
                                    <p class="text-slate-300"><strong>Duration:</strong> ${booking.duration_type || 'N/A'}</p>
                                    <p class="text-slate-300"><strong>Status:</strong> ${getStatusBadge(booking.status)}</p>
                                    ${booking.status === 'rejected' && booking.rejection_notes ? `
                                        <div class="mt-3 p-3 bg-red-900/30 border border-red-500 rounded-lg">
                                            <p class="text-red-400 font-semibold text-sm mb-1">
                                                <i class="fas fa-exclamation-circle mr-1"></i>Rejection Reason:
                                            </p>
                                            <p class="text-slate-300 text-sm">${booking.rejection_notes}</p>
                                        </div>
                                    ` : ''}
                                </div>
                            </div>

                            <div class="space-y-4">
                                <div class="bg-slate-700/30 p-4 rounded-lg">
                                    <h3 class="text-amber-400 font-semibold mb-2">Payment Details</h3>
                                    <p class="text-white"><strong>Base Amount:</strong> ${formatCurrency(booking.base_amount)}</p>
                                    <p class="text-slate-300"><strong>Extra Guest Fee:</strong> ${formatCurrency(booking.extra_guest_fee)}</p>
                                    <p class="text-slate-300"><strong>Security Deposit:</strong> ${formatCurrency(booking.security_deposit)}</p>
                                    <p class="text-white text-lg"><strong>Total Amount:</strong> ${formatCurrency(booking.total_amount)}</p>
                                    <p class="text-slate-300"><strong>Downpayment:</strong> ${formatCurrency(booking.downpayment)}</p>
                                    <p class="text-slate-300"><strong>Remaining Balance:</strong> ${formatCurrency(booking.remaining_balance)}</p>
                                </div>

                                ${booking.add_ons && booking.add_ons.length > 0 ? `
                                <div class="bg-amber-50 border-2 border-amber-500 p-4 rounded-lg">
                                    <h3 class="font-semibold mb-3" style="color: #B8860B;">
                                        <i class="fas fa-box-open mr-2"></i>Add-ons Selected (Use for Deliverables)
                                    </h3>
                                    <div class="space-y-2">
                                        ${booking.add_ons.map(addon => `
                                            <div class="flex items-center justify-between bg-white p-3 rounded border border-amber-300">
                                                <span class="font-medium" style="color: #92400e;">
                                                    <i class="fas fa-check-circle text-amber-600 mr-2"></i>${addon.name}
                                                </span>
                                                <span class="font-semibold" style="color: #B8860B;">₱${parseFloat(addon.price).toFixed(2)}</span>
                                            </div>
                                        `).join('')}
                                    </div>
                                    <div class="mt-3 p-2 bg-amber-100 rounded text-sm" style="color: #92400e;">
                                        <i class="fas fa-info-circle mr-2"></i>
                                        <strong>Note:</strong> Add these items to Deliverables tab for Guest Assistance to prepare.
                                    </div>
                                </div>
                                ` : ''}

                                ${booking.special_requests ? `
                                <div class="bg-slate-700/30 p-4 rounded-lg">
                                    <h3 class="text-amber-400 font-semibold mb-2">Special Requests</h3>
                                    <p class="text-slate-300">${booking.special_requests}</p>
                                </div>
                                ` : ''}

                                ${booking.payment_proof ? `
                                <div class="bg-slate-700/30 p-4 rounded-lg">
                                    <h3 class="text-amber-400 font-semibold mb-2">Payment Proof</h3>
                                    <button onclick="viewPaymentProof('${booking.booking_id}')"
                                            class="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg">
                                        <i class="fas fa-receipt mr-2"></i>View Payment Proof
                                    </button>
                                </div>
                                ` : ''}

                                ${booking.guest_ids ? (() => {
                                    try {
                                        const guestIds = JSON.parse(booking.guest_ids);
                                        if (Object.keys(guestIds).length > 0) {
                                            return `
                                            <div class="bg-blue-900/30 border-2 border-blue-500 p-4 rounded-lg">
                                                <h3 class="text-blue-400 font-semibold mb-3">
                                                    <i class="fas fa-id-card mr-2"></i>Guest IDs (Verification)
                                                </h3>
                                                <div class="space-y-3">
                                                    ${Object.keys(guestIds).map(index => `
                                                        <div class="bg-slate-700/50 p-3 rounded border border-blue-600">
                                                            <div class="flex items-center justify-between">
                                                                <span class="text-slate-200 font-medium">
                                                                    <i class="fas fa-user text-blue-400 mr-2"></i>
                                                                    Guest ${parseInt(index) + 1} ID
                                                                </span>
                                                                <button onclick="viewGuestId('${booking.booking_id}', '${guestIds[index].path}')"
                                                                        class="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm">
                                                                    <i class="fas fa-eye mr-1"></i>View ID
                                                                </button>
                                                            </div>
                                                            <p class="text-xs text-slate-400 mt-1">
                                                                <i class="fas fa-clock mr-1"></i>
                                                                Uploaded: ${guestIds[index].uploaded_at || 'N/A'}
                                                            </p>
                                                        </div>
                                                    `).join('')}
                                                </div>
                                                <div class="mt-3 p-2 bg-blue-800/30 rounded text-xs text-blue-300">
                                                    <i class="fas fa-info-circle mr-1"></i>
                                                    <strong>Note:</strong> Verify all guest IDs match the booking information before approval.
                                                </div>
                                            </div>
                                            `;
                                        }
                                    } catch (e) {
                                        console.error('Error parsing guest IDs:', e);
                                    }
                                    return '';
                                })() : ''}
                            </div>
                        </div>

                        ${booking.status === 'pending_verification' || booking.status === 'rejected' ? `
                        <div class="mt-6 flex justify-center space-x-4 border-t border-slate-600 pt-6">
                            <button onclick="verifyPayment(false)" class="bg-red-500 hover:bg-red-600 px-6 py-3 text-white rounded-xl transition font-semibold">
                                <i class="fas fa-times mr-2"></i>Reject
                            </button>
                            <button onclick="verifyPayment(true)" class="bg-green-500 hover:bg-green-600 px-6 py-3 text-white rounded-xl transition font-semibold">
                                <i class="fas fa-check mr-2"></i>Approve
                            </button>
                        </div>
                        ` : ''}
                    `;

                    // Show booking modal
                    openModal('bookingModal');
                    console.log('✅ Booking details modal opened successfully');
                } else {
                    console.error('❌ API Error:', result.message || 'Unknown error');
                    alert('Failed to load booking details: ' + (result.message || 'Unknown error'));
                }
            })
            .catch(error => {
                console.error('❌ Error loading booking details:', error);
                alert('Error loading booking details: ' + error.message);
            });
    } catch (error) {
        console.error('❌ Unexpected error in viewBookingDetails:', error);
        alert('Unexpected error occurred: ' + error.message);
    }
}

function viewPaymentProof(bookingId) {
    console.log('🔍 Viewing payment proof for booking:', bookingId);

    try {
        // Get booking data from the API and show payment proof
        fetch(`../php/api/csr.php?action=booking_detail&booking_id=${bookingId}`)
            .then(response => {
                console.log('🔍 Response status:', response.status);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                return response.json();
            })
            .then(result => {
                console.log('✅ API Response:', result);

                if (result.success && result.booking) {
                    const booking = result.booking;
                    console.log('✅ Booking data:', booking);

                    // Update modal content
                    const modal = document.getElementById('paymentModal');
                    if (!modal) {
                        console.error('❌ Payment modal not found');
                        alert('Error: Payment modal not found. Please refresh the page.');
                        return;
                    }

                    const imageContainer = modal.querySelector('.bg-slate-700');
                    const fileName = modal.querySelector('#paymentFileName');

                    if (!imageContainer) {
                        console.error('❌ Image container not found in modal');
                        alert('Error: Modal structure issue. Please refresh the page.');
                        return;
                    }

                    if (booking.payment_proof && booking.payment_proof.trim() !== '') {
                        console.log('✅ Payment proof found, updating modal...');
                        console.log('🔍 Payment proof URL:', booking.payment_proof);

                        // Fix the path - prepend ../ if it starts with uploads/
                        let imagePath = booking.payment_proof;
                        if (imagePath.startsWith('uploads/')) {
                            imagePath = '../' + imagePath;
                        }
                        console.log('🔍 Corrected image path:', imagePath);

                        // Display the payment proof image
                        imageContainer.innerHTML = `
                            <img src="${imagePath}" alt="Payment Proof"
                                 class="max-w-full h-auto rounded border shadow-lg mx-auto"
                                 style="max-height: 60vh; object-fit: contain;"
                                 onload="console.log('✅ Payment proof image loaded successfully')"
                                 onerror="this.style.display='none'; this.parentNode.innerHTML='<div class=&quot;text-center py-8&quot;><i class=&quot;fas fa-exclamation-triangle text-6xl text-red-500 mb-4&quot;></i><p class=&quot;text-red-400&quot;>Failed to load payment proof image</p></div>';">
                        `;
                        if (fileName) {
                            fileName.textContent = `Booking ${booking.booking_id} - Payment Proof`;
                        }
                    } else {
                        console.log('⚠️ No payment proof found');
                        // Show placeholder if no payment proof
                        imageContainer.innerHTML = `
                            <div class="text-center py-8">
                                <i class="fas fa-image text-6xl text-slate-500 mb-4"></i>
                                <p class="text-slate-400">No payment proof uploaded</p>
                            </div>
                        `;
                        if (fileName) {
                            fileName.textContent = 'No payment proof available';
                        }
                    }

                    // Store current booking ID for verification actions
                    currentBookingId = bookingId;
                    console.log('✅ Current booking ID set to:', currentBookingId);

                    // Show rejection notes only if booking status is rejected
                    const rejectionNotesDisplay = document.getElementById('rejectionNotesDisplay');
                    const rejectionNotesText = document.getElementById('rejectionNotesText');

                    if (booking.status === 'rejected' && booking.rejection_notes && booking.rejection_notes.trim() !== '') {
                        if (rejectionNotesDisplay && rejectionNotesText) {
                            rejectionNotesText.textContent = booking.rejection_notes;
                            rejectionNotesDisplay.classList.remove('hidden');
                        }
                    } else {
                        if (rejectionNotesDisplay) {
                            rejectionNotesDisplay.classList.add('hidden');
                        }
                    }

                    // Show modal
                    openModal('paymentModal');
                    console.log('✅ Payment modal opened successfully');
                } else {
                    console.error('❌ API Error:', result.message || 'Unknown error');
                    alert('Failed to load booking details: ' + (result.message || 'Unknown error'));
                }
            })
            .catch(error => {
                console.error('❌ Error loading payment proof:', error);
                alert('Error loading payment proof: ' + error.message);
            });
    } catch (error) {
        console.error('❌ Unexpected error in viewPaymentProof:', error);
        alert('Unexpected error occurred: ' + error.message);
    }
}

function viewGuestId(bookingId, guestIdPath) {
    console.log('🔍 Viewing guest ID for booking:', bookingId);
    console.log('🔍 Guest ID path:', guestIdPath);

    try {
        // Get booking data from the API and show guest ID
        fetch(`../php/api/csr.php?action=booking_detail&booking_id=${bookingId}`)
            .then(response => {
                console.log('🔍 Response status:', response.status);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                return response.json();
            })
            .then(result => {
                console.log('✅ API Response:', result);

                if (result.success && result.booking) {
                    const booking = result.booking;
                    console.log('✅ Booking data:', booking);

                    // Update modal content
                    const modal = document.getElementById('guestIdModal');
                    if (!modal) {
                        console.error('❌ Guest ID modal not found');
                        alert('Error: Guest ID modal not found. Please refresh the page.');
                        return;
                    }

                    const imageContainer = document.getElementById('guestIdContent');
                    const infoText = document.getElementById('guestIdInfo');

                    if (!imageContainer) {
                        console.error('❌ Image container not found in modal');
                        alert('Error: Modal structure issue. Please refresh the page.');
                        return;
                    }

                    if (guestIdPath && guestIdPath.trim() !== '') {
                        console.log('✅ Guest ID found, updating modal...');
                        console.log('🔍 Guest ID URL:', guestIdPath);

                        // Fix the path - prepend ../ if it starts with uploads/
                        let imagePath = guestIdPath;
                        if (imagePath.startsWith('uploads/')) {
                            imagePath = '../' + imagePath;
                        }
                        console.log('🔍 Corrected image path:', imagePath);

                        // Extract guest number from path (guest_0_id, guest_1_id, etc.)
                        const guestMatch = guestIdPath.match(/guest_(\d+)_id/);
                        const guestNumber = guestMatch ? parseInt(guestMatch[1]) + 1 : '?';

                        // Display the guest ID image
                        imageContainer.innerHTML = `
                            <img src="${imagePath}" alt="Guest ID"
                                 class="max-w-full h-auto rounded border shadow-lg mx-auto"
                                 style="max-height: 60vh; object-fit: contain;"
                                 onload="console.log('✅ Guest ID image loaded successfully')"
                                 onerror="this.style.display='none'; this.parentNode.innerHTML='<div class=&quot;text-center py-8&quot;><i class=&quot;fas fa-exclamation-triangle text-6xl text-red-500 mb-4&quot;></i><p class=&quot;text-red-400&quot;>Failed to load guest ID image</p></div>';">
                        `;
                        if (infoText) {
                            infoText.textContent = `Booking ${booking.booking_id} - Guest ${guestNumber} ID`;
                        }
                    } else {
                        console.log('⚠️ No guest ID found');
                        // Show placeholder if no guest ID
                        imageContainer.innerHTML = `
                            <div class="text-center py-8">
                                <i class="fas fa-id-card text-6xl text-slate-500 mb-4"></i>
                                <p class="text-slate-400">No guest ID uploaded</p>
                            </div>
                        `;
                        if (infoText) {
                            infoText.textContent = 'No guest ID available';
                        }
                    }

                    // Show modal
                    openModal('guestIdModal');
                    console.log('✅ Guest ID modal opened successfully');
                } else {
                    console.error('❌ API Error:', result.message || 'Unknown error');
                    alert('Failed to load booking details: ' + (result.message || 'Unknown error'));
                }
            })
            .catch(error => {
                console.error('❌ Error loading guest ID:', error);
                alert('Error loading guest ID: ' + error.message);
            });
    } catch (error) {
        console.error('❌ Unexpected error in viewGuestId:', error);
        alert('Unexpected error occurred: ' + error.message);
    }
}

function assignCleaner(taskId) {
    console.log('Assigning cleaner to task:', taskId);
    console.log('Cleaner assigned to task: ' + taskId);
    loadCleanerTasks(); // Refresh the cleaner tasks list
}

// Load custom user name from database
async function loadCustomUserName(userData) {
    try {
        console.log('🔍 Loading custom user name for user ID:', userData.id);

        const response = await fetch('../php/api/user_management.php?action=users');

        // Check if response is ok
        if (!response.ok) {
            console.error('❌ API response not ok:', response.status, response.statusText);
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const responseText = await response.text();
        console.log('🔍 API response text:', responseText);

        // Try to parse JSON
        let result;
        try {
            result = JSON.parse(responseText);
        } catch (parseError) {
            console.error('❌ JSON parse error:', parseError);
            console.error('❌ Response was:', responseText);
            throw new Error('Invalid JSON response from API');
        }

        if (result.success && result.users) {
            // Try to find user by ID first, then by email as fallback
            const currentUser = result.users.find(user =>
                user.id == userData.id || user.email === userData.email
            );

            if (currentUser && currentUser.full_name && currentUser.full_name !== 'NULL') {
                const userRoleTitleElement = document.getElementById('userRoleTitle');
                if (userRoleTitleElement) {
                    userRoleTitleElement.textContent = currentUser.full_name;
                    console.log('✅ Updated navigation role title to:', currentUser.full_name);
                }
            } else {
                console.log('❌ User not found in database or no full_name, using fallback');
                useFallbackName(userData);
            }
        } else {
            console.error('❌ API returned error:', result.message || 'Unknown error');
            useFallbackName(userData);
        }
    } catch (error) {
        console.error('❌ Error loading custom user name:', error);
        useFallbackName(userData);
    }
}

function useFallbackName(userData) {
    const userRoleTitleElement = document.getElementById('userRoleTitle');
    if (userRoleTitleElement) {
        userRoleTitleElement.textContent = userData.name || 'CSR Staff';
        console.log('✅ Using fallback name:', userData.name || 'CSR Staff');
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

    if (dropdown && menu && !dropdown.contains(event.target)) {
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
    console.log('🔍 CSR Dashboard - Updating profile dropdown with userData:', userData);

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

    console.log('🔍 CSR Dashboard - Display values:', { displayName, displayEmail, displayRole });

    if (profileName) {
        profileName.textContent = displayName;
        console.log('✅ CSR Dashboard - Updated profileName to:', displayName);
    }
    if (dropdownUserName) {
        dropdownUserName.textContent = displayName;
        console.log('✅ CSR Dashboard - Updated dropdownUserName to:', displayName);
    }
    if (dropdownUserEmail) {
        dropdownUserEmail.textContent = displayEmail;
        console.log('✅ CSR Dashboard - Updated dropdownUserEmail to:', displayEmail);
    }
    if (dropdownUserRole) {
        dropdownUserRole.textContent = displayRole;
        console.log('✅ CSR Dashboard - Updated dropdownUserRole to:', displayRole);
    }
}

// Update profile information in dynamically created dropdown
function updateProfileDropdownContent(userData) {
    console.log('🔍 CSR Dashboard - Updating dynamic dropdown content with userData:', userData);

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

    console.log('🔍 CSR Dashboard - Dynamic dropdown display values:', { displayName, displayEmail, displayRole });

    if (dropdownUserName) {
        dropdownUserName.textContent = displayName;
        console.log('✅ CSR Dashboard - Updated dynamic dropdownUserName to:', displayName);
    }
    if (dropdownUserEmail) {
        dropdownUserEmail.textContent = displayEmail;
        console.log('✅ CSR Dashboard - Updated dynamic dropdownUserEmail to:', displayEmail);
    }
    if (dropdownUserRole) {
        dropdownUserRole.textContent = displayRole;
        console.log('✅ CSR Dashboard - Updated dynamic dropdownUserRole to:', displayRole);
    }
}

// Logout function
async function logout() {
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

// Real-time clock function
function startRealTimeClock() {
    function updateClock() {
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

    // Update immediately
    updateClock();

    // Update every second
    setInterval(updateClock, 1000);
}

// Initialize real-time clock when page loads
document.addEventListener('DOMContentLoaded', function() {
    startRealTimeClock();
});

// Auto-refresh setup
let autoRefreshInterval = null;
let isAutoRefreshEnabled = true;

function setupAutoRefresh() {
    // Refresh every 30 seconds
    const REFRESH_INTERVAL = 30000; // 30 seconds

    console.log('✅ Setting up auto-refresh every 30 seconds');

    // Start auto-refresh
    startAutoRefresh(REFRESH_INTERVAL);

    // Also refresh when tab becomes visible (when user returns to the tab)
    document.addEventListener('visibilitychange', function() {
        if (!document.hidden && isAutoRefreshEnabled) {
            console.log('🔄 Tab visible - refreshing dashboard...');
            refreshDashboard();
        }
    });

    // Add keyboard shortcut for manual refresh (F5 or Ctrl+R)
    document.addEventListener('keydown', function(e) {
        if (e.key === 'F5' || (e.ctrlKey && e.key === 'r')) {
            e.preventDefault();
            console.log('🔄 Manual refresh triggered by keyboard');
            refreshDashboard();
        }
    });
}

function startAutoRefresh(interval) {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
    }

    autoRefreshInterval = setInterval(() => {
        if (isAutoRefreshEnabled) {
            console.log('🔄 Auto-refreshing CSR dashboard...');
            refreshDashboard();
        }
    }, interval);
}

function toggleAutoRefresh() {
    isAutoRefreshEnabled = !isAutoRefreshEnabled;
    const statusElement = document.getElementById('autoRefreshStatus');

    if (isAutoRefreshEnabled) {
        statusElement.textContent = '(Auto-refresh: ON)';
        statusElement.className = 'text-xs text-green-400 ml-2';
        console.log('✅ Auto-refresh enabled');
    } else {
        statusElement.textContent = '(Auto-refresh: OFF)';
        statusElement.className = 'text-xs text-red-400 ml-2';
        console.log('⏸️ Auto-refresh disabled');
    }
}

// Clear all filters
function clearAllFilters() {
    console.log('🔄 Clearing all filters...');

    // Clear all filter values
    const statusFilter = document.getElementById('bookingStatusFilter');
    const unitFilter = document.getElementById('bookingUnitFilter');
    const dateFilter = document.getElementById('bookingDateFilter');
    const guestFilter = document.getElementById('bookingGuestFilter');

    if (statusFilter) statusFilter.value = '';
    if (unitFilter) unitFilter.value = '';
    if (dateFilter) dateFilter.value = '';
    if (guestFilter) guestFilter.value = '';

    // Reload bookings table
    loadBookingsTable();

    console.log('✅ All filters cleared');
}

// Refresh dashboard data
function refreshDashboard() {
    try {
        // Show subtle refresh indicator
        showRefreshIndicator();

        // Reload stats and bookings
        loadDashboardData();

        // Also reload current tab content
        const activeTab = document.querySelector('.tab-button.active');
        if (activeTab) {
            const tabName = activeTab.id.replace('Tab', '');
            if (tabName === 'bookings') {
                loadBookingsTable();
            } else if (tabName === 'payments') {
                loadPaymentsTable();
            } else if (tabName === 'cleaners') {
                loadCleanerTasks(); // Refresh cleaner tasks
            }
        }

        // Hide refresh indicator after a short delay
        setTimeout(hideRefreshIndicator, 1000);
    } catch (error) {
        console.error('❌ Error during auto-refresh:', error);
    }
}

// Show subtle refresh indicator
function showRefreshIndicator() {
    // Create or update refresh indicator
    let indicator = document.getElementById('refreshIndicator');
    if (!indicator) {
        indicator = document.createElement('div');
        indicator.id = 'refreshIndicator';
        indicator.className = 'fixed top-4 right-4 bg-blue-500 text-white px-3 py-1 rounded-full text-sm z-50 transition-opacity duration-300';
        document.body.appendChild(indicator);
    }
    indicator.innerHTML = '<i class="fas fa-sync-alt fa-spin mr-1"></i>Refreshing...';
    indicator.style.opacity = '1';
}

// Hide refresh indicator and show last refresh time
function hideRefreshIndicator() {
    const indicator = document.getElementById('refreshIndicator');
    if (indicator) {
        const now = new Date();
        const timeString = now.toLocaleTimeString();

        // Show success message briefly
        indicator.innerHTML = '<i class="fas fa-check mr-1"></i>Updated';
        indicator.className = 'fixed top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm z-50 transition-opacity duration-300';

        // Update last refresh time in the status
        updateLastRefreshTime(timeString);

        // Hide after 2 seconds
        setTimeout(() => {
            indicator.style.opacity = '0';
        }, 2000);
    }
}

// Update last refresh time display
function updateLastRefreshTime(timeString) {
    // Add last refresh time to the booking management header
    let lastRefreshElement = document.getElementById('lastRefreshTime');
    if (!lastRefreshElement) {
        lastRefreshElement = document.createElement('span');
        lastRefreshElement.id = 'lastRefreshTime';
        lastRefreshElement.className = 'text-xs text-slate-400 ml-4';

        const statusElement = document.getElementById('autoRefreshStatus');
        if (statusElement && statusElement.parentNode) {
            statusElement.parentNode.appendChild(lastRefreshElement);
        }
    }
    lastRefreshElement.textContent = `Last updated: ${timeString}`;
}

// Modal functions
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
    }
}

// Utility function to get current user ID
function getCurrentUserId() {
    const userData = sessionStorage.getItem('staff_user');
    if (userData) {
        const user = JSON.parse(userData);
        return user.id || 1;
    }
    return 1;
}

// Make functions globally accessible
// ==================== INVENTORY MANAGEMENT ====================

// Load inventory from database
async function loadInventory() {
    try {
        const response = await fetch('../php/api/inventory.php?action=list');
        const text = await response.text();
        console.log('API Response:', text);

        const result = JSON.parse(text);

        if (result.success && result.inventory) {
            displayInventory(result.inventory);
        } else {
            console.error('Failed to load inventory:', result.message);
            const container = document.getElementById('stockItemsList');
            container.innerHTML = `
                <div class="text-center py-8 text-red-400">
                    <i class="fas fa-exclamation-triangle text-5xl mb-4"></i>
                    <p>${result.message || 'Failed to load inventory'}</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading inventory:', error);
        const container = document.getElementById('stockItemsList');
        container.innerHTML = `
            <div class="text-center py-8 text-red-400">
                <i class="fas fa-exclamation-triangle text-5xl mb-4"></i>
                <p>Error loading inventory. Check console for details.</p>
            </div>
        `;
    }
}

// Display inventory items
function displayInventory(items) {
    const container = document.getElementById('stockItemsList');
    if (!items || items.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-slate-400">
                <i class="fas fa-boxes text-5xl mb-4"></i>
                <p>No inventory items yet. Click "Add Item" to get started.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = items.map(item => {
        const statusColors = {
            'good': { bg: 'bg-green-100', text: 'text-green-800', label: 'In Stock' },
            'low': { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Low Stock' },
            'critical': { bg: 'bg-red-100', text: 'text-red-800', label: 'Critical' },
            'out_of_stock': { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Out of Stock' }
        };

        const status = statusColors[item.status] || statusColors['good'];

        const iconColors = {
            'Amenity Kits': { bg: 'bg-yellow-100', icon: 'fas fa-gift', color: 'text-yellow-600' }
        };

        const iconStyle = iconColors[item.item_name] || { bg: 'bg-blue-100', icon: 'fas fa-box', color: 'text-blue-600' };

        return `
            <div class="stock-item flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 md:p-4 bg-slate-700/30 rounded-lg border border-slate-600/50 gap-3" data-id="${item.id}">
                <div class="flex items-center space-x-2 md:space-x-3 flex-1 min-w-0">
                    <div class="${iconStyle.bg} p-1.5 md:p-2 rounded-full flex-shrink-0">
                        <i class="${iconStyle.icon} ${iconStyle.color} text-sm md:text-base"></i>
                    </div>
                    <div class="min-w-0 flex-1">
                        <p class="text-white font-medium text-sm md:text-base truncate">${item.item_name}</p>
                        <p class="text-slate-400 text-xs md:text-sm truncate">${item.category || 'amenities'}</p>
                    </div>
                </div>
                <div class="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-3 md:gap-4">
                    <div class="text-left sm:text-right">
                        <p class="text-lg md:text-xl font-bold text-white">${item.current_stock}</p>
                        <p class="text-xs text-slate-400">${item.unit_type || 'pcs'}</p>
                        <span class="${status.bg} ${status.text} px-2 py-0.5 md:py-1 rounded-full text-xs font-semibold inline-block mt-1">${status.label}</span>
                    </div>
                    <div class="flex space-x-1 md:space-x-2 flex-shrink-0">
                        <button onclick="openRestockModal(${item.id})" class="bg-green-500 hover:bg-green-600 text-white px-2 py-1.5 md:py-1 rounded text-xs transition" title="Quick Restock">
                            <i class="fas fa-plus"></i>
                        </button>
                        <button onclick="editStockItem(${item.id})" class="bg-amber-500 hover:bg-amber-600 text-white px-2 py-1.5 md:py-1 rounded text-xs transition" title="Edit Item">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="deleteStockItem(${item.id})" class="bg-red-500 hover:bg-red-600 text-white px-2 py-1.5 md:py-1 rounded text-xs transition" title="Delete Item">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Open add stock modal
function openAddStockModal() {
    document.getElementById('addStockForm').reset();
    openModal('addStockModal');
}

// Add new inventory item
async function addInventoryItem(event) {
    event.preventDefault();
    const form = event.target;
    const data = {
        item_name: form.item_name.value,
        category: form.category.value,
        current_stock: parseInt(form.current_stock.value),
        minimum_stock: parseInt(form.minimum_stock.value),
        unit_type: form.unit_type.value
    };

    try {
        const response = await fetch('../php/api/inventory.php?action=add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            alert('Inventory item added successfully!');
            closeModal('addStockModal');
            loadInventory();
        } else {
            alert('Failed to add item: ' + result.message);
        }
    } catch (error) {
        console.error('Error adding inventory item:', error);
        alert('An error occurred while adding the item');
    }
}

// Edit stock item
async function editStockItem(itemId) {
    try {
        // Get item details
        const response = await fetch(`../php/api/inventory.php?action=list`);
        const result = await response.json();

        if (result.success) {
            const item = result.inventory.find(i => i.id == itemId);
            if (!item) {
                alert('Item not found');
                return;
            }

            // Populate edit form
            const form = document.getElementById('editStockForm');
            form.elements.item_id.value = item.id;
            form.elements.edit_item_name.value = item.item_name;
            form.elements.edit_category.value = item.category;
            form.elements.edit_current_stock.value = item.current_stock;
            form.elements.edit_minimum_stock.value = item.minimum_stock;
            form.elements.edit_unit_type.value = item.unit_type;

            openModal('editStockModal');
        }
    } catch (error) {
        console.error('Error loading item details:', error);
        alert('Failed to load item details');
    }
}

// Update inventory item
async function updateInventoryItem(event) {
    event.preventDefault();
    const form = event.target;
    const itemId = form.elements.item_id.value;
    const data = {
        item_id: itemId,
        item_name: form.elements.edit_item_name.value,
        category: form.elements.edit_category.value,
        current_stock: parseInt(form.elements.edit_current_stock.value),
        minimum_stock: parseInt(form.elements.edit_minimum_stock.value),
        unit_type: form.elements.edit_unit_type.value
    };

    try {
        const response = await fetch('../php/api/inventory.php?action=update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            alert('Inventory item updated successfully!');
            closeModal('editStockModal');
            loadInventory();
        } else {
            alert('Failed to update item: ' + result.message);
        }
    } catch (error) {
        console.error('Error updating inventory item:', error);
        alert('An error occurred while updating the item');
    }
}

// Delete stock item
async function deleteStockItem(itemId) {
    if (!confirm('Are you sure you want to delete this inventory item? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await fetch(`../php/api/inventory.php?action=delete&item_id=${itemId}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        if (result.success) {
            alert('Inventory item deleted successfully!');
            loadInventory();
        } else {
            alert('Failed to delete item: ' + result.message);
        }
    } catch (error) {
        console.error('Error deleting inventory item:', error);
        alert('An error occurred while deleting the item');
    }
}

// Open restock modal
async function openRestockModal(itemId) {
    try {
        const response = await fetch(`../php/api/inventory.php?action=list`);
        const result = await response.json();

        if (result.success) {
            const item = result.inventory.find(i => i.id == itemId);
            if (!item) {
                alert('Item not found');
                return;
            }

            const quantity = prompt(`Enter quantity to add for ${item.item_name}:`, '10');
            if (quantity && !isNaN(quantity) && parseInt(quantity) > 0) {
                await restockItem(itemId, parseInt(quantity));
            }
        }
    } catch (error) {
        console.error('Error loading item details:', error);
        alert('Failed to load item details');
    }
}

// Restock item
async function restockItem(itemId, quantity) {
    try {
        const response = await fetch('../php/api/inventory.php?action=restock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                item_id: itemId,
                quantity: quantity,
                notes: 'Manual restock'
            })
        });

        const result = await response.json();

        if (result.success) {
            alert(`Item restocked successfully! New stock: ${result.new_stock}`);
            loadInventory();
        } else {
            alert('Failed to restock item: ' + result.message);
        }
    } catch (error) {
        console.error('Error restocking item:', error);
        alert('An error occurred while restocking the item');
    }
}

// Generate stock report
async function generateStockReport() {
    try {
        const response = await fetch('../php/api/inventory.php?action=report');
        const result = await response.json();

        if (result.success) {
            // Create a simple report popup
            const report = result.report;
            alert(`Inventory Report

Total Items: ${report.summary.total_items}
Low Stock Items: ${report.summary.low_stock_items}

Report generated at: ${report.summary.report_generated_at}`);
        } else {
            alert('Failed to generate report: ' + result.message);
        }
    } catch (error) {
        console.error('Error generating report:', error);
        alert('An error occurred while generating the report');
    }
}

window.showTab = showTab;
window.updateBookingStatus = updateBookingStatus;
window.verifyPayment = verifyPayment;
window.viewBookingDetails = viewBookingDetails;
window.viewPaymentProof = viewPaymentProof;
window.assignCleaner = assignCleaner;
window.toggleProfileDropdown = toggleProfileDropdown;
window.openAccountSettings = openAccountSettings;
window.openModal = openModal;
window.closeModal = closeModal;
window.logout = logout;
window.clearAllFilters = clearAllFilters;
window.refreshDashboard = refreshDashboard;
window.toggleAutoRefresh = toggleAutoRefresh;
window.refreshDeliverables = refreshDeliverables;
window.switchCSRCleanerTab = switchCSRCleanerTab;
window.assignCleanerToTask = assignCleanerToTask;
window.markTaskCompleted = markTaskCompleted;
window.viewCleaningTaskDetails = viewCleaningTaskDetails;
window.refreshCleanerTasks = refreshCleanerTasks;
window.loadHavenManagement = loadHavenManagement;
window.toggleHavenCleaning = toggleHavenCleaning;
window.refreshHavens = refreshHavens;
window.loadInventory = loadInventory;
window.openAddStockModal = openAddStockModal;
window.addInventoryItem = addInventoryItem;
window.editStockItem = editStockItem;
window.updateInventoryItem = updateInventoryItem;
window.deleteStockItem = deleteStockItem;
window.openRestockModal = openRestockModal;
window.generateStockReport = generateStockReport;

// Switch between Pending and Completed tabs
function switchCSRDeliverableTab(tab) {
    const pendingTab = document.getElementById('csrPendingTab');
    const completedTab = document.getElementById('csrCompletedTab');
    const pendingGrid = document.getElementById('csrPendingGrid');
    const completedGrid = document.getElementById('csrCompletedGrid');

    if (tab === 'pending') {
        pendingTab.className = 'px-3 md:px-6 py-2 md:py-3 rounded-t-lg font-semibold transition bg-white text-amber-600 border-b-2 border-amber-600 text-xs md:text-base whitespace-nowrap';
        completedTab.className = 'px-3 md:px-6 py-2 md:py-3 rounded-t-lg font-semibold transition bg-gray-200 text-gray-600 text-xs md:text-base whitespace-nowrap';
        pendingGrid.classList.remove('hidden');
        completedGrid.classList.add('hidden');
    } else {
        completedTab.className = 'px-3 md:px-6 py-2 md:py-3 rounded-t-lg font-semibold transition bg-white text-amber-600 border-b-2 border-amber-600 text-xs md:text-base whitespace-nowrap';
        pendingTab.className = 'px-3 md:px-6 py-2 md:py-3 rounded-t-lg font-semibold transition bg-gray-200 text-gray-600 text-xs md:text-base whitespace-nowrap';
        completedGrid.classList.remove('hidden');
        pendingGrid.classList.add('hidden');
    }
}

window.switchCSRDeliverableTab = switchCSRDeliverableTab;

// Deliverables Functions
async function loadDeliverablesData() {
    const pendingGrid = document.getElementById('csrPendingGrid');
    const completedGrid = document.getElementById('csrCompletedGrid');

    try {
        // Fetch approved bookings for pending tab
        const bookingsResponse = await fetch('../php/api/bookings.php?action=list');
        const bookingsResult = await bookingsResponse.json();

        // Fetch existing deliverables
        const deliverablesResponse = await fetch('../php/api/deliverables.php?action=all_today');
        const deliverablesResult = await deliverablesResponse.json();

        const pendingBookings = [];
        const completedBookings = [];

        // Get booking IDs that already have deliverables
        const bookingsWithDeliverables = new Set();
        if (deliverablesResult.success && deliverablesResult.data) {
            deliverablesResult.data.forEach(booking => {
                bookingsWithDeliverables.add(booking.booking_id);
            });
        }

        // Get approved bookings for today/upcoming
        if (bookingsResult.success && bookingsResult.bookings) {
            const approvedBookings = bookingsResult.bookings.filter(booking =>
                booking.status === 'approved' && !bookingsWithDeliverables.has(booking.booking_id)
            );

            // Add approved bookings WITHOUT deliverables to pending (for CSR to select deliverables)
            approvedBookings.forEach(booking => {
                pendingBookings.push({
                    ...booking,
                    items: [] // No items yet, CSR will add them
                });
            });
        }

        // Process existing deliverables - only completed ones go to completed tab
        if (deliverablesResult.success && deliverablesResult.data) {
            deliverablesResult.data.forEach(booking => {
                const completedItems = booking.items.filter(item => item.status === 'completed');

                if (completedItems.length > 0) {
                    completedBookings.push({...booking, items: completedItems});
                }
            });
        }

        // Render pending deliverables
        if (pendingBookings.length > 0) {
            pendingGrid.innerHTML = pendingBookings.map(booking => `
            <div class="bg-slate-700/50 border-2 border-amber-500 rounded-lg p-6 mb-4">
                <div class="flex justify-between items-start mb-4">
                    <div>
                        <h4 class="font-bold text-xl text-amber-400">${booking.haven_name || 'Haven #' + booking.haven_id}</h4>
                        <p class="text-slate-300 mt-1"><i class="fas fa-user mr-2"></i>${booking.guest_name}</p>
                        <p class="text-sm text-slate-400 mt-1">
                            <i class="fas fa-calendar mr-2"></i>${formatDate(booking.check_in_date)} ${booking.check_in_time || ''}
                        </p>
                    </div>
                    <span class="bg-blue-500 text-white px-3 py-1 rounded-full text-xs font-semibold">${booking.status === 'approved' ? 'Approved' : 'Pending'}</span>
                </div>

                <div class="border-t border-slate-600 pt-4">
                    <h5 class="text-white font-semibold mb-3">
                        <i class="fas fa-box-open mr-2 text-amber-400"></i>Select Deliverables
                    </h5>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                        <div class="bg-slate-800/50 p-3 rounded-lg">
                            <label class="flex items-center space-x-2 cursor-pointer">
                                <input type="checkbox" class="deliverable-item form-checkbox h-5 w-5 text-amber-500 rounded"
                                       data-booking="${booking.booking_id}" data-item="Pool Pass" data-price="150" value="Pool Pass"
                                       onchange="toggleQuantityControls(this)">
                                <div class="flex-1">
                                    <span class="text-white font-medium block">Pool Pass</span>
                                    <span class="text-amber-400 text-sm">₱150</span>
                                </div>
                            </label>
                            <div class="quantity-controls hidden mt-2 flex items-center justify-center space-x-3">
                                <button onclick="decrementQty(this)" class="bg-red-500 hover:bg-red-600 text-white w-8 h-8 rounded-lg transition">-</button>
                                <input type="number" class="qty-input w-16 px-2 py-1 rounded text-center bg-slate-600 text-white" value="1" min="1" readonly>
                                <button onclick="incrementQty(this)" class="bg-green-500 hover:bg-green-600 text-white w-8 h-8 rounded-lg transition">+</button>
                            </div>
                        </div>
                        <div class="bg-slate-800/50 p-3 rounded-lg">
                            <label class="flex items-center space-x-2 cursor-pointer">
                                <input type="checkbox" class="deliverable-item form-checkbox h-5 w-5 text-amber-500 rounded"
                                       data-booking="${booking.booking_id}" data-item="Towels" data-price="50" value="Towels"
                                       onchange="toggleQuantityControls(this)">
                                <div class="flex-1">
                                    <span class="text-white font-medium block">Towels</span>
                                    <span class="text-amber-400 text-sm">₱50</span>
                                </div>
                            </label>
                            <div class="quantity-controls hidden mt-2 flex items-center justify-center space-x-3">
                                <button onclick="decrementQty(this)" class="bg-red-500 hover:bg-red-600 text-white w-8 h-8 rounded-lg transition">-</button>
                                <input type="number" class="qty-input w-16 px-2 py-1 rounded text-center bg-slate-600 text-white" value="1" min="1" readonly>
                                <button onclick="incrementQty(this)" class="bg-green-500 hover:bg-green-600 text-white w-8 h-8 rounded-lg transition">+</button>
                            </div>
                        </div>
                        <div class="bg-slate-800/50 p-3 rounded-lg">
                            <label class="flex items-center space-x-2 cursor-pointer">
                                <input type="checkbox" class="deliverable-item form-checkbox h-5 w-5 text-amber-500 rounded"
                                       data-booking="${booking.booking_id}" data-item="Bath Robe" data-price="100" value="Bath Robe"
                                       onchange="toggleQuantityControls(this)">
                                <div class="flex-1">
                                    <span class="text-white font-medium block">Bath Robe</span>
                                    <span class="text-amber-400 text-sm">₱100</span>
                                </div>
                            </label>
                            <div class="quantity-controls hidden mt-2 flex items-center justify-center space-x-3">
                                <button onclick="decrementQty(this)" class="bg-red-500 hover:bg-red-600 text-white w-8 h-8 rounded-lg transition">-</button>
                                <input type="number" class="qty-input w-16 px-2 py-1 rounded text-center bg-slate-600 text-white" value="1" min="1" readonly>
                                <button onclick="incrementQty(this)" class="bg-green-500 hover:bg-green-600 text-white w-8 h-8 rounded-lg transition">+</button>
                            </div>
                        </div>
                        <div class="bg-slate-800/50 p-3 rounded-lg">
                            <label class="flex items-center space-x-2 cursor-pointer">
                                <input type="checkbox" class="deliverable-item form-checkbox h-5 w-5 text-amber-500 rounded"
                                       data-booking="${booking.booking_id}" data-item="Extra Comforter" data-price="100" value="Extra Comforter"
                                       onchange="toggleQuantityControls(this)">
                                <div class="flex-1">
                                    <span class="text-white font-medium block">Extra Comforter</span>
                                    <span class="text-amber-400 text-sm">₱100</span>
                                </div>
                            </label>
                            <div class="quantity-controls hidden mt-2 flex items-center justify-center space-x-3">
                                <button onclick="decrementQty(this)" class="bg-red-500 hover:bg-red-600 text-white w-8 h-8 rounded-lg transition">-</button>
                                <input type="number" class="qty-input w-16 px-2 py-1 rounded text-center bg-slate-600 text-white" value="1" min="1" readonly>
                                <button onclick="incrementQty(this)" class="bg-green-500 hover:bg-green-600 text-white w-8 h-8 rounded-lg transition">+</button>
                            </div>
                        </div>
                        <div class="bg-slate-800/50 p-3 rounded-lg">
                            <label class="flex items-center space-x-2 cursor-pointer">
                                <input type="checkbox" class="deliverable-item form-checkbox h-5 w-5 text-amber-500 rounded"
                                       data-booking="${booking.booking_id}" data-item="Guest Kit" data-price="50" value="Guest Kit"
                                       onchange="toggleQuantityControls(this)">
                                <div class="flex-1">
                                    <span class="text-white font-medium block">Guest Kit</span>
                                    <span class="text-amber-400 text-sm">₱50</span>
                                </div>
                            </label>
                            <div class="quantity-controls hidden mt-2 flex items-center justify-center space-x-3">
                                <button onclick="decrementQty(this)" class="bg-red-500 hover:bg-red-600 text-white w-8 h-8 rounded-lg transition">-</button>
                                <input type="number" class="qty-input w-16 px-2 py-1 rounded text-center bg-slate-600 text-white" value="1" min="1" readonly>
                                <button onclick="incrementQty(this)" class="bg-green-500 hover:bg-green-600 text-white w-8 h-8 rounded-lg transition">+</button>
                            </div>
                        </div>
                        <div class="bg-slate-800/50 p-3 rounded-lg">
                            <label class="flex items-center space-x-2 cursor-pointer">
                                <input type="checkbox" class="deliverable-item form-checkbox h-5 w-5 text-amber-500 rounded"
                                       data-booking="${booking.booking_id}" data-item="Extra Slippers" data-price="50" value="Extra Slippers"
                                       onchange="toggleQuantityControls(this)">
                                <div class="flex-1">
                                    <span class="text-white font-medium block">Extra Slippers</span>
                                    <span class="text-amber-400 text-sm">₱50</span>
                                </div>
                            </label>
                            <div class="quantity-controls hidden mt-2 flex items-center justify-center space-x-3">
                                <button onclick="decrementQty(this)" class="bg-red-500 hover:bg-red-600 text-white w-8 h-8 rounded-lg transition">-</button>
                                <input type="number" class="qty-input w-16 px-2 py-1 rounded text-center bg-slate-600 text-white" value="1" min="1" readonly>
                                <button onclick="incrementQty(this)" class="bg-green-500 hover:bg-green-600 text-white w-8 h-8 rounded-lg transition">+</button>
                            </div>
                        </div>
                    </div>
                    <div class="flex justify-end">
                        <button onclick="saveDeliverables('${booking.booking_id}')"
                                class="bg-amber-500 hover:bg-amber-600 text-white px-6 py-2 rounded-lg transition font-semibold">
                            <i class="fas fa-save mr-2"></i>Save Deliverables
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
        } else {
            pendingGrid.innerHTML = '<div class="text-center py-12 text-slate-400"><i class="fas fa-box-open text-5xl mb-4"></i><p>No pending deliverables</p></div>';
        }

        // Render completed deliverables
        if (completedBookings.length > 0) {
            completedGrid.innerHTML = completedBookings.map(booking => {
                const totalValue = booking.items.reduce((sum, item) => sum + (parseFloat(item.price) * parseInt(item.quantity)), 0);
                return `
                <div class="bg-green-50 border-2 border-green-500 rounded-lg p-6 mb-4">
                    <div class="flex justify-between items-start mb-4">
                        <div>
                            <h4 class="font-bold text-xl" style="color: #B8860B;">${booking.haven_name || 'Haven #' + booking.haven_id}</h4>
                            <p class="text-gray-600 mt-1"><i class="fas fa-user mr-2"></i>${booking.guest_name}</p>
                            <p class="text-sm text-gray-500 mt-1">
                                <i class="fas fa-calendar mr-2"></i>${formatDate(booking.check_in_date)} ${booking.check_in_time || ''}
                            </p>
                        </div>
                        <span class="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-semibold">
                            <i class="fas fa-check-circle mr-1"></i>Completed
                        </span>
                    </div>
                    <div class="border-t-2 border-green-300 pt-4">
                        <p class="text-sm font-semibold mb-3" style="color: #92400e;">
                            <i class="fas fa-box mr-1"></i>Completed Deliverables (${booking.items.length} items - ₱${totalValue.toFixed(2)}):
                        </p>
                        <div class="space-y-2">
                            ${booking.items.map(item => `
                                <div class="flex items-center justify-between bg-white p-3 rounded">
                                    <span class="text-gray-700">
                                        <i class="fas fa-check text-green-600 mr-2"></i>
                                        ${item.name} ${item.quantity > 1 ? `(x${item.quantity})` : ''}
                                    </span>
                                    <span class="font-semibold" style="color: #B8860B;">₱${(parseFloat(item.price) * parseInt(item.quantity)).toFixed(2)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            `}).join('');
        } else {
            completedGrid.innerHTML = '<div class="text-center py-12 text-slate-400"><i class="fas fa-check-circle text-5xl mb-4"></i><p>No completed deliverables</p></div>';
        }

    } catch (error) {
        console.error('Error loading deliverables:', error);
        pendingGrid.innerHTML = `<div class="text-center py-12 text-red-400">
            <p>Error loading deliverables</p>
            <p class="text-sm mt-2">${error.message}</p>
        </div>`;
    }
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function refreshDeliverables() {
    loadDeliverablesData();
}

// Toggle quantity controls visibility
function toggleQuantityControls(checkbox) {
    const container = checkbox.closest('.bg-slate-800\\/50');
    const quantityControls = container.querySelector('.quantity-controls');

    if (checkbox.checked) {
        quantityControls.classList.remove('hidden');
    } else {
        quantityControls.classList.add('hidden');
        // Reset quantity to 1
        quantityControls.querySelector('.qty-input').value = 1;
    }
}

// Increment quantity
function incrementQty(button) {
    const input = button.parentElement.querySelector('.qty-input');
    input.value = parseInt(input.value) + 1;
}

// Decrement quantity
function decrementQty(button) {
    const input = button.parentElement.querySelector('.qty-input');
    if (parseInt(input.value) > 1) {
        input.value = parseInt(input.value) - 1;
    }
}

window.toggleQuantityControls = toggleQuantityControls;
window.incrementQty = incrementQty;
window.decrementQty = decrementQty;

// Save deliverables for a booking
async function saveDeliverables(bookingId) {
    try {
        // Get all checked deliverables for this booking
        const checkboxes = document.querySelectorAll(`input.deliverable-item[data-booking="${bookingId}"]:checked`);

        if (checkboxes.length === 0) {
            alert('Please select at least one deliverable item');
            return;
        }

        const items = Array.from(checkboxes).map(cb => {
            const container = cb.closest('.bg-slate-800\\/50');
            const qtyInput = container.querySelector('.qty-input');
            return {
                name: cb.dataset.item,
                price: parseFloat(cb.dataset.price),
                quantity: parseInt(qtyInput.value)
            };
        });

        const response = await fetch('../php/api/deliverables.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'set',
                booking_id: bookingId,
                items: items
            })
        });

        const result = await response.json();

        if (result.success) {
            alert('Deliverables saved successfully! Guest Assistance will be notified.');
            loadDeliverablesData(); // Refresh the list
        } else {
            alert('Error saving deliverables: ' + result.message);
        }
    } catch (error) {
        console.error('Error saving deliverables:', error);
        alert('Failed to save deliverables. Please try again.');
    }
}

window.saveDeliverables = saveDeliverables;

// ========================
// Cleaning History Functions
// ========================

async function loadCleaningHistory(filters = {}) {
    try {
        const params = new URLSearchParams({
            action: 'get_cleaning_history',
            ...filters
        });

        const response = await fetch(`../php/api/csr.php?${params}`);
        const result = await response.json();

        const historyContent = document.getElementById('cleaningHistoryContent');

        if (result.success && result.history && result.history.length > 0) {
            // Populate cleaner and haven filters only if no filters are applied (initial load)
            if (Object.keys(filters).length === 0) {
                populateHistoryFilters(result.history);
            }

            // Display history
            historyContent.innerHTML = result.history.map(item => {
                const completedDate = new Date(item.completed_at);
                const taskTypeLabel = item.task_type === 'checkout' ? 'Check-out Cleaning' : 'General Cleaning';
                const taskTypeColor = item.task_type === 'checkout' ? 'bg-blue-500' : 'bg-purple-500';

                return `
                    <div class="bg-slate-700/30 rounded-lg p-6 border border-slate-600/50">
                        <div class="flex justify-between items-start mb-4">
                            <div class="flex items-center space-x-3">
                                <div class="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold" style="background-color: ${item.haven_color || '#666'}">
                                    ${item.haven_name ? item.haven_name.split(' ')[1] : '?'}
                                </div>
                                <div>
                                    <h3 class="text-xl font-bold text-white">${item.haven_name || 'Unknown Haven'}</h3>
                                    <p class="text-slate-400 text-sm">
                                        <i class="fas fa-building mr-1"></i>${item.tower || 'N/A'} - Floor ${item.floor || 'N/A'}
                                    </p>
                                </div>
                            </div>
                            <span class="px-3 py-1 ${taskTypeColor} text-white rounded-full text-xs font-semibold">
                                ${taskTypeLabel}
                            </span>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-300 text-sm">
                            <div>
                                <p><i class="fas fa-calendar mr-2 text-amber-400"></i><strong>Completed:</strong> ${formatDateTime(item.completed_at)}</p>
                                <p><i class="fas fa-broom mr-2 text-green-400"></i><strong>Cleaned by:</strong> ${item.cleaner_name || 'Unknown'}</p>
                            </div>
                            <div>
                                ${item.guest_name ? `<p><i class="fas fa-user mr-2 text-blue-400"></i><strong>Guest:</strong> ${item.guest_name}</p>` : ''}
                                ${item.assigned_by_csr_name ? `<p><i class="fas fa-user-tie mr-2 text-purple-400"></i><strong>Assigned by:</strong> ${item.assigned_by_csr_name}</p>` : ''}
                                ${item.check_out_date ? `<p><i class="fas fa-sign-out-alt mr-2 text-red-400"></i><strong>Check-out:</strong> ${formatDate(item.check_out_date)} ${item.check_out_time || ''}</p>` : ''}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            historyContent.innerHTML = `
                <div class="text-center py-12 text-slate-400">
                    <i class="fas fa-history text-5xl mb-4"></i>
                    <p>No cleaning history found</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading cleaning history:', error);
        document.getElementById('cleaningHistoryContent').innerHTML = `
            <div class="text-center py-12 text-red-400">
                <i class="fas fa-exclamation-triangle text-5xl mb-4"></i>
                <p>Error loading cleaning history</p>
            </div>
        `;
    }
}

async function populateHistoryFilters(history) {
    // Get unique cleaners (filter out null/undefined values)
    const cleaners = [...new Set(history.map(h => h.cleaner_name).filter(name => name && name !== 'NULL' && name.trim() !== ''))];
    const cleanerFilter = document.getElementById('historyCleanerFilter');
    if (cleanerFilter) {
        cleanerFilter.innerHTML = '<option value="">All Cleaners</option>' +
            cleaners.sort().map(name => `<option value="${name}">${name}</option>`).join('');
    }

    // Load all havens from database instead of just from history
    await loadAllHavensForHistoryFilter();
}

async function loadAllHavensForHistoryFilter() {
    try {
        // Fetch all havens from the database
        const response = await fetch('../php/api/csr.php?action=get_all_havens');
        const result = await response.json();

        const havenFilter = document.getElementById('historyHavenFilter');
        if (havenFilter && result.success && result.havens) {
            const sortedHavens = result.havens.sort((a, b) => a.name.localeCompare(b.name));
            havenFilter.innerHTML = '<option value="">All Havens</option>' +
                sortedHavens.map(haven => `<option value="${haven.name}">${haven.name}</option>`).join('');
        }
    } catch (error) {
        console.error('Error loading havens filter:', error);
    }
}

function filterCleaningHistory() {
    const filters = {};

    const dateFilter = document.getElementById('historyDateFilter');
    if (dateFilter && dateFilter.value) {
        filters.date = dateFilter.value;
    }

    const cleanerFilter = document.getElementById('historyCleanerFilter');
    if (cleanerFilter && cleanerFilter.value) {
        filters.cleaner = cleanerFilter.value;
    }

    const havenFilter = document.getElementById('historyHavenFilter');
    if (havenFilter && havenFilter.value) {
        filters.haven = havenFilter.value;
    }

    loadCleaningHistory(filters);
}

function clearHistoryFilters() {
    const dateFilter = document.getElementById('historyDateFilter');
    if (dateFilter) dateFilter.value = '';

    const cleanerFilter = document.getElementById('historyCleanerFilter');
    if (cleanerFilter) cleanerFilter.value = '';

    const havenFilter = document.getElementById('historyHavenFilter');
    if (havenFilter) havenFilter.value = '';

    loadCleaningHistory();
}

// Export functions
window.loadCleaningHistory = loadCleaningHistory;
window.filterCleaningHistory = filterCleaningHistory;
window.clearHistoryFilters = clearHistoryFilters;