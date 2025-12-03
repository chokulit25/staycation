// Owner Dashboard Specific Functions
console.log('🚀 owner-dashboard.js script loaded');
console.log('🔧 Script timestamp: 2025-10-09 14:30:00');

// Disable Chart.js global resize observer to prevent loops
if (typeof Chart !== 'undefined' && Chart.defaults) {
    Chart.defaults.responsive = false;
    Chart.defaults.maintainAspectRatio = false;
    Chart.defaults.animation = false;
}

// Initialize owner dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('📋 DOMContentLoaded event fired!');

    // Simple session check - check both sessionStorage and localStorage
    let sessionData = sessionStorage.getItem('staff_user');

    if (!sessionData) {
        console.log('⚠️ sessionStorage empty, checking localStorage...');
        sessionData = localStorage.getItem('staycation_user');

        if (sessionData) {
            console.log('✓ Found user in localStorage, syncing to sessionStorage');
            sessionStorage.setItem('staff_user', sessionData);
        }
    }

    if (!sessionData) {
        console.error('❌ No session found, redirecting to login');
        window.location.href = '../login.html';
        return;
    }

    let user;
    try {
        user = JSON.parse(sessionData);
        console.log('✅ User found:', user);
        console.log('👤 User after auth:', user);

        // Check if user is Owner
        if (user.role !== 'Owner') {
            console.error('❌ Access denied - not an Owner. Role:', user.role);
            alert('Access denied. Owner role required.');
            window.location.href = '../login.html';
            return;
        }
    } catch (error) {
        console.error('❌ Error parsing user data:', error);
        window.location.href = '../login.html';
        return;
    }

    // Set current user for activity logging and update navigation
    if (window.activityLogger && user) {
        window.activityLogger.setCurrentUser(user);
        // Log login activity
        window.activityLogger.logLogin();

        // Update navigation with user name
        const currentUserElement = document.getElementById('currentUser');
        const profileNameElement = document.getElementById('profileName');
        if (currentUserElement && user.full_name) {
            currentUserElement.textContent = user.full_name.split(' ')[0]; // First name only
        }
        if (profileNameElement && user.full_name) {
            profileNameElement.textContent = user.full_name.split(' ')[0]; // First name only
        }
    }

    // Add delay to ensure DOM is fully ready
    setTimeout(() => {
        // Initialize dashboard
        initializeCharts();

        // Wait for charts to be fully initialized before loading data
        setTimeout(() => {
            loadDashboardData();
        }, 100);

        setupEventListeners();

        // Setup YouTube video URL input listener
        const videoUrlInput = document.getElementById('havenVideoUrl');
        if (videoUrlInput) {
            videoUrlInput.addEventListener('input', function() {
                const url = this.value.trim();
                if (url) {
                    updateVideoPreview(url);
                } else {
                    document.getElementById('videoPreview').classList.add('hidden');
                }
            });
        }

        // Initialize booking settings modal
        initializeBookingSettingsModal();

        // Initialize guest assistance reports
        console.log('🎯 About to call initializeGuestReports()...');
        initializeGuestReports();
        console.log('✅ initializeGuestReports() call completed');

        // Initialize theme
        initializeTheme();

        // Load user profile data
        loadUserProfile();

        // Initialize profile dropdown
        initializeProfileDropdown();

        // Initialize default staff tab (inventory since CSR/Cleaners/Assistance are now direct links)
        setTimeout(() => {
            showStaffTab('inventory');
        }, 200);

        // Load real activity data and sync with activity logs
        setTimeout(() => {
            loadRecentActivities();
            // Also refresh activity logs data to keep in sync
            if (window.loadActivityLogs) {
                loadActivityLogs();
            }
            // Load pending approvals count for badge
            loadPendingApprovalsCount();
        }, 500);

        // Note: QR code will be loaded when Payment Settings modal opens
    }, 100);

    // Start real-time clock
    console.log('🕐 Starting real-time clock...');
    startRealTimeClock();
    console.log('✓ Real-time clock started');

    // Start auto-refresh for activities to keep them in sync
    startActivityAutoRefresh();
});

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

// Cleanup charts on page unload
window.addEventListener('beforeunload', function() {
    destroyCharts();
});

// Function to destroy charts and reset flags
function destroyCharts() {
    if (revenueChart) {
        revenueChart.destroy();
        revenueChart = null;
    }
    if (occupancyChart) {
        occupancyChart.destroy();
        occupancyChart = null;
    }
    chartsInitialized = false;
    console.log('Charts destroyed');
}

// Chart instances storage
let revenueChart = null;
let occupancyChart = null;
let chartsInitialized = false;

// Initialize charts
function initializeCharts() {
    console.log('🎨 initializeCharts() called');

    // Prevent multiple initializations
    if (chartsInitialized) {
        console.log('Charts already initialized, skipping...');
        return;
    }

    try {
        // Destroy existing charts if they exist
        if (revenueChart) {
            revenueChart.destroy();
            revenueChart = null;
        }
        if (occupancyChart) {
            occupancyChart.destroy();
            occupancyChart = null;
        }

        console.log('Initializing charts...');

        // Check if revenue canvas exists
        const revenueCanvas = document.getElementById('revenueChart');

        if (!revenueCanvas) {
            console.error('⚠️ Revenue chart canvas element not found - but continuing with Haven Calendar');
            // Don't return - continue to initialize Haven Calendar
        } else {

        // Set explicit canvas sizes to prevent resize loops
        revenueCanvas.style.width = '100%';
        revenueCanvas.style.height = '200px';
    
    // Revenue Chart
    const revenueCtx = revenueCanvas.getContext('2d');
    window.revenueChart = new Chart(revenueCtx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
            datasets: [{
                label: 'Revenue (₱)',
                data: [0, 0, 0, 0, 0, 0, 0], // Start with zeros - will be populated from database
                borderColor: '#f59e0b',
                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: false,
            maintainAspectRatio: false,
            animation: false,
            events: [],
            plugins: {
                legend: {
                    labels: {
                        color: '#e2e8f0'
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#94a3b8'
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                },
                y: {
                    ticks: {
                        color: '#94a3b8',
                        callback: function(value) {
                            return '₱' + value.toLocaleString();
                        }
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                }
            }
        }
    });
        } // End of revenue canvas else block

        // Initialize Haven Booking Calendar (Always run this regardless of revenue chart)
        console.log('📅 About to initialize Haven Calendar...');
        initializeHavenCalendar();

        // Mark charts as initialized
        chartsInitialized = true;
        console.log('✅ Charts initialization completed');
        console.log('Revenue chart:', !!window.revenueChart);

    } catch (error) {
        console.error('❌ Error initializing charts:', error);
        console.error('Error stack:', error.stack);
        chartsInitialized = false;

        // Still try to initialize Haven Calendar even if charts fail
        console.log('🔄 Attempting Haven Calendar initialization despite chart error...');
        try {
            initializeHavenCalendar();
        } catch (calendarError) {
            console.error('❌ Haven Calendar also failed:', calendarError);
        }
    }
}

// Load dashboard data from database
async function loadDashboardData() {
    try {
        console.log('🔄 Loading dashboard data from database...');

        // Fetch dashboard stats from API
        const response = await fetch('../php/api/owner_dashboard.php?action=stats');
        const result = await response.json();

        if (result.success) {
            const data = result.data;
            console.log('📊 Dashboard data received:', data);

            // Update Today's Revenue
            const todayRevenueEl = document.getElementById('todayRevenue');
            if (todayRevenueEl) {
                todayRevenueEl.textContent = '₱' + data.todayRevenue.toLocaleString('en-US', {minimumFractionDigits: 2});
            }

            // Update Occupancy Rate
            const occupancyRateEl = document.getElementById('occupancyRate');
            if (occupancyRateEl) {
                occupancyRateEl.textContent = data.occupancyRate + '%';
            }

            // Update Pending Approvals
            const pendingApprovalsEl = document.getElementById('pendingApprovals');
            if (pendingApprovalsEl) {
                pendingApprovalsEl.textContent = data.pendingApprovals;
            }

            // Update Monthly Target
            const monthlyTargetEl = document.getElementById('monthlyTarget');
            const monthlyProgressEl = document.getElementById('monthlyProgress');
            if (monthlyTargetEl && data.monthlyTarget) {
                monthlyTargetEl.textContent = data.monthlyTarget.percentage + '%';
            }
            if (monthlyProgressEl && data.monthlyTarget) {
                const currentFormatted = '₱' + (data.monthlyTarget.current / 1000).toFixed(0) + 'k';
                const targetFormatted = '₱' + (data.monthlyTarget.target / 1000).toFixed(0) + 'k';
                monthlyProgressEl.textContent = `${currentFormatted} / ${targetFormatted}`;
            }

            // Update AI Payment Approval count (pending payments)
            const pendingPaymentsEl = document.querySelector('[data-stat="pending-payments"]');
            if (pendingPaymentsEl && data.pendingPayments) {
                pendingPaymentsEl.textContent = data.pendingPayments;
            }

            // Store chart data globally for chart functions
            window.dashboardData = data;

            console.log('✅ Dashboard data loaded successfully');
            console.log('📊 Chart data stored:', {
                revenueOverview: data.revenueOverview,
                unitOccupancy: data.unitOccupancy
            });
        } else {
            console.error('❌ Failed to load dashboard data:', result.message);
            // Fallback to demo data
            loadFallbackDashboardData();
        }

        // Load charts data with real data
        await loadRevenueChart();
        await loadOccupancyChart();

    } catch (error) {
        console.error('❌ Error loading dashboard data:', error);
        console.error('Error details:', error.stack);
        // Fallback to demo data
        loadFallbackDashboardData();
    }
}

// Fallback function to show zero data when API fails
function loadFallbackDashboardData() {
    console.log('🔄 Loading fallback data (zeros)...');

    // Update stats with zero values - no mock data
    document.getElementById('todayRevenue').textContent = '₱0.00';
    document.getElementById('occupancyRate').textContent = '0%';
    document.getElementById('pendingApprovals').textContent = '0';

    // Update monthly target
    const monthlyTargetEl = document.getElementById('monthlyTarget');
    const monthlyProgressEl = document.getElementById('monthlyProgress');
    if (monthlyTargetEl) {
        monthlyTargetEl.textContent = '0%';
    }
    if (monthlyProgressEl) {
        monthlyProgressEl.textContent = '₱0k / ₱125k';
    }

    // Update pending payments
    const pendingPaymentsEl = document.querySelector('[data-stat="pending-payments"]');
    if (pendingPaymentsEl) {
        pendingPaymentsEl.textContent = '0';
    }

    console.log('✅ Fallback data loaded (all zeros)');
}

// Load revenue chart data from database
async function loadRevenueChart() {
    try {
        // Check if chart is initialized
        if (!window.revenueChart) {
            console.log('⚠️ Revenue chart not initialized yet, skipping update');
            return;
        }

        // Use data already fetched in loadDashboardData
        if (window.dashboardData && window.dashboardData.revenueOverview) {
            const chartData = window.dashboardData.revenueOverview;

            // Check if we have the new format with months and data arrays
            if (chartData.months && chartData.data) {
                // New format from API
                if (window.revenueChart.data && window.revenueChart.data.datasets && window.revenueChart.data.datasets[0]) {
                    window.revenueChart.data.labels = chartData.months;
                    window.revenueChart.data.datasets[0].data = chartData.data;
                    console.log('✅ Revenue chart updated with real data (new format):', chartData);
                }
            } else {
                // Fallback for old format (object with month keys)
                const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
                const data = months.map(month => chartData[month] || 0);
                if (window.revenueChart.data && window.revenueChart.data.datasets && window.revenueChart.data.datasets[0]) {
                    window.revenueChart.data.labels = months;
                    window.revenueChart.data.datasets[0].data = data;
                    console.log('✅ Revenue chart updated with real data (old format):', chartData);
                }
            }

            if (window.revenueChart.update) {
                window.revenueChart.update();
            }
        } else {
            console.log('⚠️ No revenue data available for chart, showing empty chart');
            // Show empty chart data - no mock data
            if (window.revenueChart && window.revenueChart.data && window.revenueChart.data.datasets && window.revenueChart.data.datasets[0]) {
                // Get current month and previous 6 months for labels
                const currentMonths = [];
                for (let i = 6; i >= 0; i--) {
                    const monthDate = new Date();
                    monthDate.setMonth(monthDate.getMonth() - i);
                    currentMonths.push(monthDate.toLocaleDateString('en-US', { month: 'short' }));
                }

                window.revenueChart.data.labels = currentMonths;
                window.revenueChart.data.datasets[0].data = [0, 0, 0, 0, 0, 0, 0];
                window.revenueChart.update();
                console.log('📊 Revenue chart showing empty data with current month labels:', currentMonths);
            }
        }
    } catch (error) {
        console.error('❌ Error loading revenue chart:', error);
    }
}

// ====== HAVEN BOOKING CALENDAR ======

let currentHavenId = null;
let currentCalendarMonth = new Date().getMonth();
let currentCalendarYear = new Date().getFullYear();
let havenBookings = {};
let havenBlockedDates = {};

// Initialize Haven Calendar
function initializeHavenCalendar() {
    console.log('🏠 Initializing Haven Calendar...');
    loadHavensToDropdown();

    const havenSelector = document.getElementById('havenSelector');
    if (havenSelector) {
        console.log('✅ Haven selector element found');
        havenSelector.addEventListener('change', function() {
            console.log('🔄 Haven selected:', this.value);
            currentHavenId = this.value;
            if (currentHavenId) {
                renderHavenCalendar(currentCalendarMonth, currentCalendarYear);
            } else {
                showEmptyCalendarMessage();
            }
        });
    } else {
        console.error('❌ Haven selector element not found!');
    }
}

// Load Havens to Dropdown
async function loadHavensToDropdown() {
    console.log('🔄 Loading havens to dropdown...');
    try {
        // Only show active havens (soft delete - data retained but not displayed)
        const cacheBuster = Date.now() + '_' + Math.random();
        const response = await fetch('../php/api/havens.php?action=list&include_deleted=false&nocache=' + cacheBuster, {
            headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache'
            }
        });
        console.log('📡 Response status:', response.status);
        const data = await response.json();
        console.log('📦 Data received:', data);

        const havenSelector = document.getElementById('havenSelector');
        if (!havenSelector) {
            console.error('❌ Haven selector not found!');
            return;
        }

        havenSelector.innerHTML = '<option value="">Select a Haven...</option>';

        if (data.success && data.havens) {
            // Filter out deleted havens
            const activeHavens = data.havens.filter(haven => haven.status !== 'deleted');
            console.log(`✅ Found ${activeHavens.length} active havens (filtered from ${data.havens.length} total)`);
            activeHavens.forEach(haven => {
                const option = document.createElement('option');
                option.value = haven.id;
                option.textContent = haven.name || `Haven ${haven.id}`;
                // Store color as data attribute for later use
                option.setAttribute('data-color', haven.color || '#6B7280');
                havenSelector.appendChild(option);
                console.log(`  ➕ Added: ${haven.name} (ID: ${haven.id})`);
            });
        } else {
            console.warn('⚠️ No havens data in response');
        }
    } catch (error) {
        console.error('❌ Error loading havens:', error);
    }
}

// Show empty message
function showEmptyCalendarMessage() {
    const calendarContainer = document.getElementById('havenCalendar');
    if (calendarContainer) {
        calendarContainer.innerHTML = `
            <div class="text-center text-slate-400 py-8">
                <i class="fas fa-calendar-alt text-4xl mb-2"></i>
                <p>Select a Haven to view booking calendar</p>
            </div>
        `;
    }
}

// Render Haven Calendar
async function renderHavenCalendar(month, year) {
    if (!currentHavenId) return;

    const calendarContainer = document.getElementById('havenCalendar');
    if (!calendarContainer) return;

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Fetch bookings for this Haven and month
    await loadHavenBookings(currentHavenId, month, year);

    // Fetch blocked dates for this Haven
    await loadHavenBlockedDatesForCalendar(currentHavenId);

    let calendarHTML = `
        <!-- Month Navigation -->
        <div class="mb-4 flex justify-between items-center">
            <button onclick="changeHavenMonth(-1)" class="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1 rounded transition">
                <i class="fas fa-chevron-left"></i>
            </button>
            <h4 class="text-xl font-bold text-white">${monthNames[month]} ${year}</h4>
            <button onclick="changeHavenMonth(1)" class="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1 rounded transition">
                <i class="fas fa-chevron-right"></i>
            </button>
        </div>

        <!-- Legend -->
        <div class="mb-3 flex flex-wrap gap-3 justify-center text-xs">
            <div class="flex items-center gap-1">
                <div class="w-4 h-4 bg-green-500 rounded"></div>
                <span class="text-slate-300">Available</span>
            </div>
            <div class="flex items-center gap-1">
                <div class="w-4 h-4 bg-red-500 rounded"></div>
                <span class="text-slate-300">Booked</span>
            </div>
            <div class="flex items-center gap-1">
                <div class="w-4 h-4 bg-orange-500 rounded"></div>
                <span class="text-slate-300">Blocked</span>
            </div>
            <div class="flex items-center gap-1">
                <div class="w-4 h-4 bg-slate-600 rounded"></div>
                <span class="text-slate-300">Past Date</span>
            </div>
        </div>

        <!-- Calendar Grid -->
        <div class="grid grid-cols-7 gap-2">
    `;

    // Days of week header
    daysOfWeek.forEach(day => {
        calendarHTML += `<div class="text-center text-amber-400 font-semibold text-sm py-2">${day}</div>`;
    });

    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) {
        calendarHTML += `<div class="text-center p-3"></div>`;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const currentDate = new Date(year, month, day);
        currentDate.setHours(0, 0, 0, 0);

        const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isPast = currentDate < today;
        const isToday = currentDate.getTime() === today.getTime();
        const isBooked = havenBookings[dateString] || false;
        const isBlocked = havenBlockedDates[dateString] || false;

        let bgColor, statusText, cursorClass;

        if (isPast) {
            bgColor = 'bg-slate-600/50';
            statusText = '';
            cursorClass = 'cursor-not-allowed';
        } else if (isBlocked) {
            bgColor = 'bg-orange-500/80';
            statusText = '<div class="hidden md:block text-[10px] mt-1">BLOCKED</div>';
            cursorClass = 'cursor-pointer hover:bg-orange-600/80';
        } else if (isBooked) {
            bgColor = 'bg-red-500/80';
            statusText = '<div class="hidden md:block text-[10px] mt-1">BOOKED</div>';
            cursorClass = 'cursor-pointer hover:bg-red-600/80';
        } else {
            bgColor = 'bg-green-500/80';
            statusText = '<div class="hidden md:block text-[10px] mt-1">Available</div>';
            cursorClass = 'cursor-pointer hover:bg-green-600/80';
        }

        const borderClass = isToday ? 'border-2 border-amber-400' : '';

        calendarHTML += `
            <div class="${bgColor} ${cursorClass} text-white text-center p-1 md:p-2 rounded transition ${borderClass}"
                 onclick="viewHavenDayDetails('${dateString}', ${isBooked}, ${isPast})">
                <div class="font-bold text-sm md:text-lg">${day}</div>
                ${statusText}
            </div>
        `;
    }

    calendarHTML += `</div>`;
    calendarContainer.innerHTML = calendarHTML;
}

// Load Haven Bookings for Month
async function loadHavenBookings(havenId, month, year) {
    try {
        const response = await fetch(`../php/api/bookings.php?action=haven_bookings&haven_id=${havenId}&month=${month + 1}&year=${year}`);
        const data = await response.json();

        havenBookings = {};

        if (data.success && data.bookings) {
            data.bookings.forEach(booking => {
                const checkIn = new Date(booking.check_in);
                const checkOut = new Date(booking.check_out);

                // Mark all dates in the booking range as booked
                for (let d = new Date(checkIn); d <= checkOut; d.setDate(d.getDate() + 1)) {
                    const dateString = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    havenBookings[dateString] = booking;
                }
            });
        }
    } catch (error) {
        console.error('Error loading haven bookings:', error);
        havenBookings = {};
    }
}

// Load Haven Blocked Dates for Calendar
async function loadHavenBlockedDatesForCalendar(havenId) {
    try {
        const response = await fetch(`../php/api/havens.php?action=blocked_dates&haven_id=${havenId}`);
        const data = await response.json();

        havenBlockedDates = {};

        if (data.success && data.blocked_dates) {
            data.blocked_dates.forEach(block => {
                const startDate = new Date(block.start_date);
                const endDate = new Date(block.end_date);

                // Mark all dates in the blocked range as blocked
                for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
                    const dateString = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    havenBlockedDates[dateString] = block;
                }
            });
        }
    } catch (error) {
        console.error('Error loading blocked dates:', error);
        havenBlockedDates = {};
    }
}

// Change Haven Calendar Month
function changeHavenMonth(direction) {
    currentCalendarMonth += direction;

    if (currentCalendarMonth < 0) {
        currentCalendarMonth = 11;
        currentCalendarYear--;
    } else if (currentCalendarMonth > 11) {
        currentCalendarMonth = 0;
        currentCalendarYear++;
    }

    renderHavenCalendar(currentCalendarMonth, currentCalendarYear);
}

// View Haven Day Details
function viewHavenDayDetails(dateString, isBooked, isPast) {
    if (isPast) return;

    if (isBooked && havenBookings[dateString]) {
        const booking = havenBookings[dateString];
        showBookingDetailsModal(booking, dateString);
    } else {
        showAvailabilityInfo(dateString);
    }
}

// Show Booking Details Modal
function showBookingDetailsModal(booking, dateString) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 md:p-4';
    modal.innerHTML = `
        <div class="bg-slate-800 rounded-lg md:rounded-xl p-4 md:p-6 max-w-md w-full">
            <div class="flex justify-between items-center mb-3 md:mb-4">
                <h3 class="text-base md:text-xl font-bold text-white">
                    <i class="fas fa-calendar-check text-amber-500 mr-1 md:mr-2 text-sm md:text-base"></i>Booking Details
                </h3>
                <button onclick="this.closest('.fixed').remove()" class="text-slate-400 hover:text-white">
                    <i class="fas fa-times text-base md:text-xl"></i>
                </button>
            </div>

            <div class="space-y-2 md:space-y-3 text-slate-300 text-xs md:text-sm">
                <div class="bg-slate-700/50 p-2 md:p-3 rounded">
                    <div class="text-[10px] md:text-xs text-slate-400 mb-1">Guest Name</div>
                    <div class="font-semibold">${booking.guest_name || 'N/A'}</div>
                </div>

                <div class="bg-slate-700/50 p-2 md:p-3 rounded">
                    <div class="text-[10px] md:text-xs text-slate-400 mb-1">Check-in Date</div>
                    <div class="font-semibold">${new Date(booking.check_in).toLocaleDateString()}</div>
                </div>

                <div class="bg-slate-700/50 p-2 md:p-3 rounded">
                    <div class="text-[10px] md:text-xs text-slate-400 mb-1">Check-out Date</div>
                    <div class="font-semibold">${new Date(booking.check_out).toLocaleDateString()}</div>
                </div>

                <div class="bg-slate-700/50 p-2 md:p-3 rounded">
                    <div class="text-[10px] md:text-xs text-slate-400 mb-1">Booking Status</div>
                    <div class="font-semibold text-amber-400">${booking.status || 'Confirmed'}</div>
                </div>

                ${booking.total_price ? `
                <div class="bg-slate-700/50 p-2 md:p-3 rounded">
                    <div class="text-[10px] md:text-xs text-slate-400 mb-1">Total Price</div>
                    <div class="font-semibold text-green-400">₱${parseFloat(booking.total_price).toLocaleString()}</div>
                </div>
                ` : ''}
            </div>

            <button onclick="this.closest('.fixed').remove()"
                    class="w-full mt-3 md:mt-4 bg-amber-500 hover:bg-amber-600 text-white py-2 rounded-lg transition text-sm md:text-base">
                Close
            </button>
        </div>
    `;
    document.body.appendChild(modal);
}

// Show Availability Info
function showAvailabilityInfo(dateString) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 md:p-4';
    modal.innerHTML = `
        <div class="bg-slate-800 rounded-lg md:rounded-xl p-4 md:p-6 max-w-md w-full">
            <div class="flex justify-between items-center mb-3 md:mb-4">
                <h3 class="text-base md:text-xl font-bold text-white">
                    <i class="fas fa-calendar-check text-green-500 mr-1 md:mr-2 text-sm md:text-base"></i>Date Available
                </h3>
                <button onclick="this.closest('.fixed').remove()" class="text-slate-400 hover:text-white">
                    <i class="fas fa-times text-base md:text-xl"></i>
                </button>
            </div>

            <div class="text-center py-3 md:py-4">
                <div class="text-4xl md:text-6xl mb-2 md:mb-3">
                    <i class="fas fa-check-circle text-green-500"></i>
                </div>
                <p class="text-slate-300 mb-2 text-xs md:text-sm">This Haven is available on</p>
                <p class="text-base md:text-xl font-bold text-white">${new Date(dateString).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                })}</p>
            </div>

            <div class="flex gap-2 md:gap-3">
                <button onclick="this.closest('.fixed').remove()"
                        class="flex-1 mt-3 md:mt-4 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg transition text-sm md:text-base">
                    Close
                </button>
                <button onclick="openBookingModalForDate('${dateString}'); this.closest('.fixed').remove();"
                        class="flex-1 mt-3 md:mt-4 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg transition text-sm md:text-base">
                    <i class="fas fa-plus mr-1 md:mr-2"></i>Book Now
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// Open booking modal with pre-filled date
function openBookingModalForDate(dateString) {
    const modal = document.getElementById('newBookingModal');
    if (!modal) {
        console.error('Booking modal not found');
        return;
    }

    // Show the modal
    modal.classList.remove('hidden');

    // Set the check-in date
    const checkInDateInput = document.getElementById('adminCheckInDate');
    if (checkInDateInput) {
        checkInDateInput.value = dateString;
    }

    // Set the check-out date (next day by default)
    const checkInDate = new Date(dateString);
    const checkOutDate = new Date(checkInDate);
    checkOutDate.setDate(checkOutDate.getDate() + 1);
    const checkOutDateInput = document.getElementById('adminCheckOutDate');
    if (checkOutDateInput) {
        checkOutDateInput.value = checkOutDate.toISOString().split('T')[0];
    }

    // Update modal title
    const titleEl = document.getElementById('newBookingModalTitle');
    if (titleEl) {
        const formattedDate = new Date(dateString).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        titleEl.textContent = `Create Booking for ${formattedDate}`;
    }

    // Set default check-in time
    const checkInTimeInput = document.getElementById('adminCheckInTime');
    if (checkInTimeInput && !checkInTimeInput.value) {
        checkInTimeInput.value = '14:00';
    }

    console.log('✅ Booking modal opened for date:', dateString);
}

// Close new booking modal
function closeNewBookingModal() {
    const modal = document.getElementById('newBookingModal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

// Make functions and variables globally accessible IMMEDIATELY
(function() {
    window.currentHavenId = currentHavenId;
    window.currentCalendarMonth = currentCalendarMonth;
    window.currentCalendarYear = currentCalendarYear;
    window.havenBookings = havenBookings;
    window.renderHavenCalendar = renderHavenCalendar;
    window.loadHavenBookings = loadHavenBookings;
    window.changeHavenMonth = changeHavenMonth;
    window.viewHavenDayDetails = viewHavenDayDetails;
    window.openBookingModalForDate = openBookingModalForDate;
    window.closeNewBookingModal = closeNewBookingModal;
    console.log('✅ Haven calendar functions exposed globally');
    console.log('  - renderHavenCalendar:', typeof window.renderHavenCalendar);
    console.log('  - loadHavenBookings:', typeof window.loadHavenBookings);
    console.log('  - openBookingModalForDate:', typeof window.openBookingModalForDate);
})();

// View day occupancy details
function viewDayOccupancy(year, month, day) {
    alert(`Viewing occupancy for ${month + 1}/${day}/${year}`);
    // TODO: Show modal with detailed occupancy information
}

// Load occupancy chart data from database
async function loadOccupancyChart() {
    try {
        // Check if chart is initialized
        if (!window.occupancyChart) {
            console.log('⚠️ Occupancy chart not initialized yet, skipping update');
            return;
        }

        // Use data already fetched in loadDashboardData
        if (window.dashboardData && window.dashboardData.unitOccupancy) {
            const occupancyData = window.dashboardData.unitOccupancy;

            // Check if we have the new format with data array
            if (occupancyData.data) {
                // New format from API
                if (window.occupancyChart.data && window.occupancyChart.data.datasets && window.occupancyChart.data.datasets[0]) {
                    window.occupancyChart.data.datasets[0].data = occupancyData.data;
                    console.log('✅ Occupancy chart updated with real data (new format):', occupancyData);
                }
            } else {
                // Fallback for old format (object with status keys)
                const chartData = [
                    occupancyData.occupied || 0,
                    occupancyData.available || 0,
                    occupancyData.maintenance || 0
                ];
                if (window.occupancyChart.data && window.occupancyChart.data.datasets && window.occupancyChart.data.datasets[0]) {
                    window.occupancyChart.data.datasets[0].data = chartData;
                    console.log('✅ Occupancy chart updated with real data (old format):', occupancyData);
                }
            }

            if (window.occupancyChart.update) {
                window.occupancyChart.update();
            }

            // If no havens are occupied or available, show at least available count
            const totalCount = occupancyData.data ?
                occupancyData.data.reduce((a, b) => a + b, 0) :
                (occupancyData.occupied || 0) + (occupancyData.available || 0) + (occupancyData.maintenance || 0);

            if (totalCount === 0) {
                console.log('ℹ️ No havens found in database - chart will show zeros');
            }

        } else {
            console.log('⚠️ No occupancy data available for chart, showing empty chart');
            // Show empty chart data - no mock data
            if (window.occupancyChart && window.occupancyChart.data && window.occupancyChart.data.datasets && window.occupancyChart.data.datasets[0]) {
                window.occupancyChart.data.datasets[0].data = [0, 0, 0];
                window.occupancyChart.update();
                console.log('📊 Occupancy chart showing empty data');
            }
        }
    } catch (error) {
        console.error('❌ Error loading occupancy chart:', error);
    }
}

// Setup event listeners
function setupEventListeners() {
    // AI Approval toggle
    const aiToggle = document.getElementById('aiApprovalToggle');
    if (aiToggle) {
        aiToggle.addEventListener('change', function() {
            const isEnabled = this.checked;
            localStorage.setItem('aiApprovalEnabled', isEnabled);
            showSuccess(isEnabled ? 'AI approval enabled' : 'AI approval disabled');
        });

        // Load saved toggle state
        const savedState = localStorage.getItem('aiApprovalEnabled');
        if (savedState === 'true') {
            aiToggle.checked = true;
        }
    }

    // Add unit form
    const addUnitForm = document.getElementById('addUnitForm');
    if (addUnitForm) {
        addUnitForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addNewUnit(this);
        });
    }
}

// Add new unit
function addNewUnit(form) {
    const formData = new FormData(form);
    const amenities = formData.getAll('amenities');
    
    const newUnit = {
        id: 'H' + String(Date.now()).slice(-3),
        name: formData.get('name'),
        tower: formData.get('tower'),
        floor: formData.get('floor'),
        view: formData.get('view'),
        weekdayRate: parseInt(formData.get('weekdayRate')),
        weekendRate: parseInt(formData.get('weekendRate')),
        amenities: amenities,
        status: 'available',
        images: [],
        video: ''
    };
    
    // Load existing units
    let units = StaycationData.loadData('units') || [];
    units.push(newUnit);
    
    // Save updated units
    StaycationData.saveData('units', units);
    
    // Close modal and show success
    StaycationData.closeModal('addUnitModal');
    showSuccess('Unit added successfully!');
    
    // Reset form
    form.reset();
    
    // Refresh dashboard data without full page reload
    setTimeout(() => {
        loadDashboardData();
    }, 1500);
}

// Quick action functions
function viewFinances() {
    window.location.href = 'finance.html';
}

function viewMarketing() {
    window.location.href = 'marketing.html';
}

function viewUnits() {
    window.location.href = 'units.html';
}

// Function to force reinitialize charts (useful for debugging)
function forceReinitializeCharts() {
    console.log('Force reinitializing charts...');
    destroyCharts();
    initializeCharts();
}

// Debug function to check chart status
function debugChartStatus() {
    console.log('=== Chart Debug Info ===');
    console.log('Charts initialized:', chartsInitialized);
    console.log('Revenue chart:', revenueChart ? 'exists' : 'null');
    console.log('Occupancy chart:', occupancyChart ? 'exists' : 'null');
    console.log('Chart.js instances:', Chart.instances ? Chart.instances.length : 'unknown');
    console.log('========================');
}

// Payment Settings Functions
function handleQRUpload(input) {
    console.log('🔄 handleQRUpload called');

    try {
        const file = input.files[0];
        if (!file) {
            console.log('No file selected');
            return;
        }

        // Validate file size (10MB limit)
        if (file.size > 10 * 1024 * 1024) {
            console.log('File size too large. Please upload an image under 10MB.');
            input.value = '';
            return;
        }

        // Validate file type
        if (!file.type.startsWith('image/')) {
            console.log('Please upload an image file (PNG, JPG, JPEG).');
            input.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = async function(e) {
            try {
                const preview = document.getElementById('qrUploadPreview');
                const image = document.getElementById('qrPreviewImage');

                image.src = e.target.result;
                preview.classList.remove('hidden');

                // Save to database immediately
                await saveQRCodeToDatabase(e.target.result);

                // Update the current QR display
                await loadCurrentQRCode();

                console.log('✅ QR code upload completed');
                console.log('GCash QR code uploaded and saved successfully!');
            } catch (error) {
                console.error('❌ Error in reader.onload:', error);
            }
        };

        reader.onerror = function(error) {
            console.error('❌ FileReader error:', error);
        };

        reader.readAsDataURL(file);
    } catch (error) {
        console.error('❌ Error in handleQRUpload:', error);
    }
}

// Make function immediately available globally (will be reassigned at end of file)
if (typeof window !== 'undefined') {
    window.handleQRUpload = handleQRUpload;
    console.log('✅ handleQRUpload assigned to window:', typeof window.handleQRUpload);
}

function removeQRUpload() {
    const input = document.getElementById('gcashQRUpload');
    const preview = document.getElementById('qrUploadPreview');
    
    input.value = '';
    preview.classList.add('hidden');
}

async function deleteCurrentQR() {
    if (confirm('Are you sure you want to delete the current QR code? This action cannot be undone.')) {
        // Remove the QR code from database
        await saveQRCodeToDatabase('');
        
        // Update the display
        const currentQR = document.getElementById('currentGCashQR');
        const placeholder = document.getElementById('noQRPlaceholder');
        const deleteButton = document.getElementById('deleteQRButton');
        
        currentQR.style.display = 'none';
        placeholder.style.display = 'flex';
        if (deleteButton) deleteButton.style.display = 'none';
        
        // Show success message
        console.log('QR code deleted successfully!');
    }
}

function deleteBankDetails() {
    if (confirm('Are you sure you want to clear all bank details? This action cannot be undone.')) {
        // Get current settings
        const settings = JSON.parse(localStorage.getItem('staycation_admin_settings') || '{}');
        
        // Remove bank details
        delete settings.bankDetails;
        
        // Save updated settings
        localStorage.setItem('staycation_admin_settings', JSON.stringify(settings));
        
        // Clear all input fields
        document.getElementById('bankName').value = '';
        document.getElementById('accountName').value = '';
        document.getElementById('accountNumber').value = '';
        document.getElementById('bankBranch').value = '';
        
        // Hide delete button
        const deleteBankButton = document.getElementById('deleteBankDetailsButton');
        if (deleteBankButton) deleteBankButton.style.display = 'none';
        
        // Show success message
        console.log('Bank details cleared successfully!');
    }
}

// Load current QR code on page load
// Save QR code to database
async function saveQRCodeToDatabase(qrCodeData) {
    try {
        const response = await fetch('../php/api/settings.php?action=payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                gcashQRCode: qrCodeData
            })
        });

        const result = await response.json();

        if (result.success) {
            console.log('✅ QR code saved to database successfully');
        } else {
            console.log('❌ Failed to save QR code to database:', result.message);
        }
    } catch (error) {
        console.log('❌ Error saving QR code to database:', error);
    }
}

// Load payment settings from database
async function loadPaymentSettingsFromDatabase() {
    try {
        const response = await fetch('../php/api/settings.php?action=payment');
        const result = await response.json();

        if (result.success) {
            return result.settings;
        } else {
            console.log('❌ Failed to load payment settings from database:', result.message);
            return null;
        }
    } catch (error) {
        console.log('❌ Error loading payment settings from database:', error);
        return null;
    }
}

async function loadCurrentQRCode() {
    console.log('🔄 loadCurrentQRCode() called');

    try {
        // Load from database instead of localStorage
        const settings = await loadPaymentSettingsFromDatabase();
        const currentQR = document.getElementById('currentGCashQR');
        const noQRPlaceholder = document.getElementById('noQRPlaceholder');
        const deleteQRButton = document.getElementById('deleteQRButton');

        console.log('🔍 Elements found:', {
            currentQR: !!currentQR,
            noQRPlaceholder: !!noQRPlaceholder,
            deleteQRButton: !!deleteQRButton,
            hasQRCode: !!(settings && settings.gcashQRCode)
        });

        if (settings && settings.gcashQRCode) {
            console.log('✅ QR code found in database');

            if (currentQR) {
                currentQR.src = settings.gcashQRCode;
                currentQR.style.display = 'block';
            }
            if (noQRPlaceholder) noQRPlaceholder.style.display = 'none';
            if (deleteQRButton) deleteQRButton.style.display = 'block';

            console.log('✅ QR code loaded successfully');
        } else {
            console.log('❌ No QR code found in settings');

            if (currentQR) currentQR.style.display = 'none';
            if (noQRPlaceholder) noQRPlaceholder.style.display = 'block';
            if (deleteQRButton) deleteQRButton.style.display = 'none';
        }
    } catch (error) {
        console.error('❌ Error loading QR code:', error);
    }
}

async function loadPaymentSettings() {
    // Load from database instead of localStorage
    const settings = await loadPaymentSettingsFromDatabase();

    // Load current QR code with null checks
    const currentQR = document.getElementById('currentGCashQR');
    const placeholder = document.getElementById('noQRPlaceholder');
    const deleteButton = document.getElementById('deleteQRButton');

    console.log('🔍 Payment Settings Elements:', {
        currentQR: !!currentQR,
        placeholder: !!placeholder,
        deleteButton: !!deleteButton,
        hasQRCode: !!(settings && settings.gcashQRCode)
    });

    if (settings && settings.gcashQRCode && currentQR) {
        currentQR.src = settings.gcashQRCode;
        currentQR.style.display = 'block';
        placeholder.style.display = 'none';
        if (deleteButton) deleteButton.style.display = 'flex';
    } else {
        if (currentQR) currentQR.style.display = 'none';
        if (placeholder) placeholder.style.display = 'flex';
        if (deleteButton) deleteButton.style.display = 'none';
    }

    // Load bank details with null checks
    const deleteBankButton = document.getElementById('deleteBankDetailsButton');
    const bankNameEl = document.getElementById('bankName');
    const accountNameEl = document.getElementById('accountName');
    const accountNumberEl = document.getElementById('accountNumber');
    const bankBranchEl = document.getElementById('bankBranch');

    if (settings && settings.bankDetails) {
        if (bankNameEl) bankNameEl.value = settings.bankDetails.bankName || '';
        if (accountNameEl) accountNameEl.value = settings.bankDetails.accountName || '';
        if (accountNumberEl) accountNumberEl.value = settings.bankDetails.accountNumber || '';
        if (bankBranchEl) bankBranchEl.value = settings.bankDetails.branch || '';

        // Show delete button if any bank detail exists
        const hasAnyBankDetail = settings.bankDetails.bankName ||
                                settings.bankDetails.accountName ||
                                settings.bankDetails.accountNumber ||
                                settings.bankDetails.branch;
        if (deleteBankButton) {
            deleteBankButton.style.display = hasAnyBankDetail ? 'block' : 'none';
        }
    } else {
        // Clear all bank fields with null checks
        if (bankNameEl) bankNameEl.value = '';
        if (accountNameEl) accountNameEl.value = '';
        if (accountNumberEl) accountNumberEl.value = '';
        if (bankBranchEl) bankBranchEl.value = '';
        
        // Hide delete button
        if (deleteBankButton) deleteBankButton.style.display = 'none';
    }
}

async function savePaymentSettings(e) {
    e.preventDefault();

    const bankDetails = {
        bankName: document.getElementById('bankName').value,
        accountName: document.getElementById('accountName').value,
        accountNumber: document.getElementById('accountNumber').value,
        branch: document.getElementById('bankBranch').value
    };

    // Save QR code if uploaded
    const qrUpload = document.getElementById('gcashQRUpload');
    if (qrUpload.files && qrUpload.files[0]) {
        const reader = new FileReader();
        reader.onload = async function(e) {
            // Save both QR code and bank details to database
            await savePaymentSettingsToDatabase({
                gcashQRCode: e.target.result,
                bankDetails: bankDetails
            });

            console.log('Payment settings saved successfully!');
            closeModal('paymentSettingsModal');
            loadPaymentSettings(); // Reload to show updated settings
        };
        reader.readAsDataURL(qrUpload.files[0]);
    } else {
        // Save bank details only to database
        await savePaymentSettingsToDatabase({
            bankDetails: bankDetails
        });

        console.log('Payment settings saved successfully!');
        closeModal('paymentSettingsModal');
        loadPaymentSettings(); // Reload to show updated settings
    }
}

// Save payment settings to database
async function savePaymentSettingsToDatabase(data) {
    try {
        const response = await fetch('../php/api/settings.php?action=payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            console.log('✅ Payment settings saved to database successfully');
        } else {
            console.log('❌ Failed to save payment settings to database:', result.message);
        }
    } catch (error) {
        console.log('❌ Error saving payment settings to database:', error);
    }
}

// Initialize payment settings when modal opens
function initializePaymentSettings() {
    loadPaymentSettings();
    
    // Add form submit handler
    const form = document.getElementById('paymentSettingsForm');
    if (form) {
        form.removeEventListener('submit', savePaymentSettings); // Remove existing listener
        form.addEventListener('submit', savePaymentSettings);
    }
}

// Export functions for global access
window.OwnerDashboard = {
    addNewUnit,
    viewFinances,
    viewMarketing,
    viewUnits,
    forceReinitializeCharts,
    destroyCharts,
    debugChartStatus,
    handleQRUpload,
    removeQRUpload,
    deleteCurrentQR,
    deleteBankDetails,
    loadPaymentSettings,
    savePaymentSettings,
    initializePaymentSettings
};

// Make payment functions globally accessible
window.handleQRUpload = handleQRUpload;
window.removeQRUpload = removeQRUpload;
window.deleteCurrentQR = deleteCurrentQR;
window.loadCurrentQRCode = loadCurrentQRCode;
window.deleteBankDetails = deleteBankDetails;
window.initializePaymentSettings = initializePaymentSettings;

// Debug: Log function availability
console.log('🔧 Payment functions exported to window:');
console.log('- handleQRUpload:', typeof window.handleQRUpload);
console.log('- removeQRUpload:', typeof window.removeQRUpload);
console.log('- deleteCurrentQR:', typeof window.deleteCurrentQR);
console.log('- loadCurrentQRCode:', typeof window.loadCurrentQRCode);
console.log('- deleteBankDetails:', typeof window.deleteBankDetails);

// Fallback function assignment (in case of loading issues)
setTimeout(() => {
    if (typeof window.handleQRUpload !== 'function') {
        console.log('🔄 Reassigning handleQRUpload as fallback...');
        window.handleQRUpload = handleQRUpload;
    }
}, 100);

// Make debug functions globally accessible
window.debugChartStatus = debugChartStatus;

// ====== BOOKING SETTINGS MODAL FUNCTIONALITY ======

// Booking settings storage (similar to the standalone version)
let modalBookingSettings = {
    timeSchedules: {
        '6h': {
            checkin: '09:00',
            checkout: '15:00'
        },
        '10h': {
            checkin: '10:00',
            checkout: '20:00'
        },
        '21h': {
            havens123: { checkin: '12:00', checkout: '09:00' },
            havens457: { checkin: '15:00', checkout: '12:00' },
            havens89: { checkin: '18:00', checkout: '15:00' }
        },
        'multiday': {
            checkin: '15:00',
            checkout: '11:00'
        }
    },
    pricing: {
        '6h': 999,
        '10h': 1599,
        '21h': {
            weekday: 1799,
            weekend: 1999
        },
        'multiday': {
            weekday: 1799,
            weekend: 1999
        },
        extraGuestFee: 300,
        securityDeposit: 1000,
        downpaymentPerNight: 500
    },
    availability: {
        maxAdvanceDays: 60,
        minNoticeHours: 2,
        allowedDays: {
            monday: true,
            tuesday: true,
            wednesday: true,
            thursday: true,
            friday: true,
            saturday: true,
            sunday: true
        }
    },
    blockedDates: [
        {
            id: 'demo-block-1',
            haven: '1',
            from: '2024-12-22',
            to: '2024-12-25',
            reason: 'Christmas Period - High Demand'
        }
    ]
};

// Initialize booking settings modal
function initializeBookingSettingsModal() {
    loadModalSettings();
    setupModalEventListeners();
}

// Load settings from localStorage
function loadModalSettings() {
    const saved = localStorage.getItem('staycation_booking_settings');
    if (saved) {
        modalBookingSettings = { ...modalBookingSettings, ...JSON.parse(saved) };
    }
    updateModalUI();
}

// Update modal UI with current settings
function updateModalUI() {
    // Time Schedules
    if (document.getElementById('modal-checkin-6h')) {
        document.getElementById('modal-checkin-6h').value = modalBookingSettings.timeSchedules['6h'].checkin;
        document.getElementById('modal-checkout-6h').value = modalBookingSettings.timeSchedules['6h'].checkout;
        document.getElementById('modal-display-checkin-6h').textContent = formatModalTime(modalBookingSettings.timeSchedules['6h'].checkin);
        document.getElementById('modal-display-checkout-6h').textContent = formatModalTime(modalBookingSettings.timeSchedules['6h'].checkout);
        
        document.getElementById('modal-checkin-10h').value = modalBookingSettings.timeSchedules['10h'].checkin;
        document.getElementById('modal-checkout-10h').value = modalBookingSettings.timeSchedules['10h'].checkout;
        document.getElementById('modal-display-checkin-10h').textContent = formatModalTime(modalBookingSettings.timeSchedules['10h'].checkin);
        document.getElementById('modal-display-checkout-10h').textContent = formatModalTime(modalBookingSettings.timeSchedules['10h'].checkout);
        
        // 21h schedules
        document.getElementById('modal-checkin-21h-123').value = modalBookingSettings.timeSchedules['21h'].havens123.checkin;
        document.getElementById('modal-checkout-21h-123').value = modalBookingSettings.timeSchedules['21h'].havens123.checkout;
        document.getElementById('modal-checkin-21h-457').value = modalBookingSettings.timeSchedules['21h'].havens457.checkin;
        document.getElementById('modal-checkout-21h-457').value = modalBookingSettings.timeSchedules['21h'].havens457.checkout;
        document.getElementById('modal-checkin-21h-89').value = modalBookingSettings.timeSchedules['21h'].havens89.checkin;
        document.getElementById('modal-checkout-21h-89').value = modalBookingSettings.timeSchedules['21h'].havens89.checkout;
    }
    
    // Pricing
    if (document.getElementById('modal-price-6h')) {
        document.getElementById('modal-price-6h').value = modalBookingSettings.pricing['6h'];
        document.getElementById('modal-price-10h').value = modalBookingSettings.pricing['10h'];
        document.getElementById('modal-price-21h-weekday').value = modalBookingSettings.pricing['21h'].weekday;
        document.getElementById('modal-price-21h-weekend').value = modalBookingSettings.pricing['21h'].weekend;
        document.getElementById('modal-extra-guest-fee').value = modalBookingSettings.pricing.extraGuestFee;
        document.getElementById('modal-security-deposit').value = modalBookingSettings.pricing.securityDeposit;
        document.getElementById('modal-downpayment-per-night').value = modalBookingSettings.pricing.downpaymentPerNight;
    }
    
    // Availability
    if (document.getElementById('modal-max-advance-days')) {
        document.getElementById('modal-max-advance-days').value = modalBookingSettings.availability.maxAdvanceDays;
        document.getElementById('modal-min-notice-hours').value = modalBookingSettings.availability.minNoticeHours;
        
        Object.keys(modalBookingSettings.availability.allowedDays).forEach(day => {
            const checkbox = document.getElementById(`modal-allow-${day}`);
            if (checkbox) {
                checkbox.checked = modalBookingSettings.availability.allowedDays[day];
            }
        });
    }
    
    // Update blocked dates list
    updateModalBlockedDatesList();
}

// Convert 24h time to 12h format
function formatModalTime(time24) {
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours);
    const period = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${hour12}:${minutes} ${period}`;
}

// Tab switching for booking modal
function showBookingTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.booking-tab-content').forEach(content => {
        content.classList.add('hidden');
    });
    
    // Remove active class from all tabs
    document.querySelectorAll('.booking-tab-button').forEach(btn => {
        btn.classList.remove('border-amber-500', 'text-amber-400');
        btn.classList.add('border-transparent', 'text-slate-400');
    });
    
    // Show selected tab content
    document.getElementById(`booking-content-${tabName}`).classList.remove('hidden');
    
    // Activate selected tab button
    const activeTab = document.getElementById(`booking-tab-${tabName}`);
    activeTab.classList.add('border-amber-500', 'text-amber-400');
    activeTab.classList.remove('border-transparent', 'text-slate-400');
}

// Save modal settings to localStorage and sync with main site
function saveModalSettings() {
    localStorage.setItem('staycation_booking_settings', JSON.stringify(modalBookingSettings));
    
    // Create settings for main website
    const settingsForWebsite = {
        rates: {
            '6h': { price: modalBookingSettings.pricing['6h'] },
            '10h': { price: modalBookingSettings.pricing['10h'] },
            '21h': {
                weekday: modalBookingSettings.pricing['21h'].weekday,
                weekend: modalBookingSettings.pricing['21h'].weekend
            },
            'multiday': {
                weekday: modalBookingSettings.pricing.multiday.weekday,
                weekend: modalBookingSettings.pricing.multiday.weekend
            }
        },
        schedule21h: {
            '1': { 
                checkin: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens123.checkin), 
                checkout: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens123.checkout)
            },
            '2': { 
                checkin: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens123.checkin), 
                checkout: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens123.checkout)
            },
            '3': { 
                checkin: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens123.checkin), 
                checkout: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens123.checkout)
            },
            '4': { 
                checkin: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens457.checkin), 
                checkout: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens457.checkout)
            },
            '5': { 
                checkin: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens457.checkin), 
                checkout: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens457.checkout)
            },
            '7': { 
                checkin: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens457.checkin), 
                checkout: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens457.checkout)
            },
            '8': { 
                checkin: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens89.checkin), 
                checkout: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens89.checkout)
            },
            '9': { 
                checkin: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens89.checkin), 
                checkout: formatModalTime(modalBookingSettings.timeSchedules['21h'].havens89.checkout)
            }
        },
        extraGuestFee: modalBookingSettings.pricing.extraGuestFee,
        securityDeposit: modalBookingSettings.pricing.securityDeposit,
        downpaymentPerNight: modalBookingSettings.pricing.downpaymentPerNight
    };
    
    localStorage.setItem('staycation_website_settings', JSON.stringify(settingsForWebsite));
}

// Save time schedules
function saveModalTimeSchedules() {
    // Update 6h settings
    modalBookingSettings.timeSchedules['6h'].checkin = document.getElementById('modal-checkin-6h').value;
    modalBookingSettings.timeSchedules['6h'].checkout = document.getElementById('modal-checkout-6h').value;
    
    // Update 10h settings
    modalBookingSettings.timeSchedules['10h'].checkin = document.getElementById('modal-checkin-10h').value;
    modalBookingSettings.timeSchedules['10h'].checkout = document.getElementById('modal-checkout-10h').value;
    
    // Update 21h settings
    modalBookingSettings.timeSchedules['21h'].havens123.checkin = document.getElementById('modal-checkin-21h-123').value;
    modalBookingSettings.timeSchedules['21h'].havens123.checkout = document.getElementById('modal-checkout-21h-123').value;
    modalBookingSettings.timeSchedules['21h'].havens457.checkin = document.getElementById('modal-checkin-21h-457').value;
    modalBookingSettings.timeSchedules['21h'].havens457.checkout = document.getElementById('modal-checkout-21h-457').value;
    modalBookingSettings.timeSchedules['21h'].havens89.checkin = document.getElementById('modal-checkin-21h-89').value;
    modalBookingSettings.timeSchedules['21h'].havens89.checkout = document.getElementById('modal-checkout-21h-89').value;
    
    saveModalSettings();
    updateModalUI();
    showModalSuccessMessage('Time schedules have been updated and will be reflected on the main booking website.');
}

// Save pricing settings
function saveModalPricingSettings() {
    modalBookingSettings.pricing['6h'] = parseFloat(document.getElementById('modal-price-6h').value);
    modalBookingSettings.pricing['10h'] = parseFloat(document.getElementById('modal-price-10h').value);
    modalBookingSettings.pricing['21h'].weekday = parseFloat(document.getElementById('modal-price-21h-weekday').value);
    modalBookingSettings.pricing['21h'].weekend = parseFloat(document.getElementById('modal-price-21h-weekend').value);
    modalBookingSettings.pricing.extraGuestFee = parseFloat(document.getElementById('modal-extra-guest-fee').value);
    modalBookingSettings.pricing.securityDeposit = parseFloat(document.getElementById('modal-security-deposit').value);
    modalBookingSettings.pricing.downpaymentPerNight = parseFloat(document.getElementById('modal-downpayment-per-night').value);
    
    saveModalSettings();
    showModalSuccessMessage('Pricing settings have been updated. New rates will apply to all future bookings.');
}

// Save availability settings
function saveModalAvailabilitySettings() {
    modalBookingSettings.availability.maxAdvanceDays = parseInt(document.getElementById('modal-max-advance-days').value);
    modalBookingSettings.availability.minNoticeHours = parseInt(document.getElementById('modal-min-notice-hours').value);
    
    Object.keys(modalBookingSettings.availability.allowedDays).forEach(day => {
        const checkbox = document.getElementById(`modal-allow-${day}`);
        if (checkbox) {
            modalBookingSettings.availability.allowedDays[day] = checkbox.checked;
        }
    });
    
    saveModalSettings();
    showModalSuccessMessage('Availability settings have been updated. Changes will affect the booking calendar.');
}

// Add blocked date
function addModalBlockedDate() {
    const haven = document.getElementById('modal-block-haven').value;
    const fromDate = document.getElementById('modal-block-from').value;
    const toDate = document.getElementById('modal-block-to').value;
    const reason = document.getElementById('modal-block-reason').value;
    
    if (!fromDate || !toDate || !reason) {
        console.log('Please fill in all fields');
        return;
    }
    
    if (new Date(fromDate) > new Date(toDate)) {
        console.log('From date cannot be later than To date');
        return;
    }
    
    const blockedDate = {
        id: `${haven}-${fromDate}-${Date.now()}`,
        haven: haven,
        from: fromDate,
        to: toDate,
        reason: reason
    };
    
    modalBookingSettings.blockedDates.push(blockedDate);
    saveModalSettings();
    updateModalBlockedDatesList();
    
    // Clear form
    document.getElementById('modal-block-from').value = '';
    document.getElementById('modal-block-to').value = '';
    document.getElementById('modal-block-reason').value = '';
    
    showModalSuccessMessage(`Dates have been blocked for ${haven === 'all' ? 'all havens' : 'Haven ' + haven}.`);
}

// Remove blocked date
function removeModalBlockedDate(id) {
    modalBookingSettings.blockedDates = modalBookingSettings.blockedDates.filter(date => date.id !== id);
    saveModalSettings();
    updateModalBlockedDatesList();
    showModalSuccessMessage('Blocked date has been removed.');
}

// Update blocked dates list
function updateModalBlockedDatesList() {
    const list = document.getElementById('modal-blocked-dates-list');
    if (!list) return;
    
    if (modalBookingSettings.blockedDates.length === 0) {
        list.innerHTML = '<div class="text-slate-400 text-center py-8">No blocked dates</div>';
        return;
    }
    
    list.innerHTML = modalBookingSettings.blockedDates.map(date => {
        const havenName = date.haven === 'all' ? 'All Havens' : `Haven ${date.haven}`;
        const dateRange = date.from === date.to ? 
            new Date(date.from).toLocaleDateString() : 
            `${new Date(date.from).toLocaleDateString()} - ${new Date(date.to).toLocaleDateString()}`;
            
        return `
            <div class="bg-red-500/20 border border-red-500/30 rounded-lg p-3">
                <div class="flex justify-between items-center">
                    <div>
                        <div class="text-white font-medium">${havenName} - ${dateRange}</div>
                        <div class="text-red-400 text-sm">${date.reason}</div>
                    </div>
                    <button onclick="removeModalBlockedDate('${date.id}')" class="text-red-400 hover:text-red-300 transition">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Setup modal event listeners
function setupModalEventListeners() {
    // Time input listeners to update display
    const timeInputs = [
        'modal-checkin-6h', 'modal-checkout-6h',
        'modal-checkin-10h', 'modal-checkout-10h'
    ];
    
    timeInputs.forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('change', function() {
                const displayId = id.replace('modal-', 'modal-display-');
                const displayElement = document.getElementById(displayId);
                if (displayElement) {
                    displayElement.textContent = formatModalTime(this.value);
                }
            });
        }
    });
    
    // Date input constraints
    const today = new Date().toISOString().split('T')[0];
    const fromInput = document.getElementById('modal-block-from');
    const toInput = document.getElementById('modal-block-to');
    
    if (fromInput && toInput) {
        fromInput.min = today;
        toInput.min = today;
        
        fromInput.addEventListener('change', function() {
            toInput.min = this.value;
        });
    }
}

// Show success message
function showModalSuccessMessage(message) {
    // Create or update success message
    let successDiv = document.getElementById('modal-success-message');
    if (!successDiv) {
        successDiv = document.createElement('div');
        successDiv.id = 'modal-success-message';
        successDiv.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 transition-opacity duration-300';
        document.body.appendChild(successDiv);
    }
    
    successDiv.innerHTML = `<i class="fas fa-check-circle mr-2"></i>${message}`;
    successDiv.style.opacity = '1';
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
        successDiv.style.opacity = '0';
        setTimeout(() => {
            if (successDiv.parentNode) {
                successDiv.parentNode.removeChild(successDiv);
            }
        }, 300);
    }, 3000);
}

// Make booking settings functions globally accessible
window.showBookingTab = showBookingTab;
window.saveModalTimeSchedules = saveModalTimeSchedules;
window.saveModalPricingSettings = saveModalPricingSettings;
window.saveModalAvailabilitySettings = saveModalAvailabilitySettings;
window.addModalBlockedDate = addModalBlockedDate;
window.removeModalBlockedDate = removeModalBlockedDate;
window.forceReinitializeCharts = forceReinitializeCharts;

// ====== GUEST ASSISTANCE REPORTS FUNCTIONALITY ======

let currentReportFilter = null;

// Initialize guest assistance reports
function initializeGuestReports() {
    console.log('🎬 initializeGuestReports() CALLED');
    // Set date filter to today by default
    const dateFilter = document.getElementById('reportDateFilter');
    if (dateFilter) {
        const today = new Date().toISOString().split('T')[0];
        dateFilter.value = today;
        console.log('📅 Date filter set to today:', today);
    }

    // Small delay to ensure DOM is ready
    setTimeout(() => {
        console.log('⏰ setTimeout fired - about to call populateStaffFilter');
        loadGuestReports();
        // Setup filter event listeners after DOM is ready
        setupReportFilterListeners();
        // Populate staff filter dropdown after DOM is ready
        populateStaffFilter();
        console.log('✅ populateStaffFilter should have been called');
    }, 100);

    setInterval(loadGuestReports, 30000); // Refresh every 30 seconds
}

// Load all guest assistance reports from localStorage and database
async function loadGuestReports() {
    const allReports = await getAllGuestAssistanceReports();

    // Update summary stats
    updateReportSummary(allReports);

    // Ensure date filter is set to today if not already set
    const dateFilter = document.getElementById('reportDateFilter');
    if (dateFilter && !dateFilter.value) {
        const today = new Date().toISOString().split('T')[0];
        dateFilter.value = today;
    }

    // Render reports based on current filter
    renderFilteredReports(allReports);
}

// Get all guest assistance reports from all dates
async function getAllGuestAssistanceReports() {
    const reports = {
        assistance: [],
        payments: []
    };

    // Fetch assistance entries from database
    try {
        const response = await fetch('../php/api/assistance_entries.php?action=list');
        const text = await response.text();
        console.log('📥 Assistance entries raw response:', text);

        const result = JSON.parse(text);

        if (result.success && result.data) {
            // Transform database records to match the expected format
            result.data.forEach(entry => {
                const timestampStr = `${entry.entry_date}T${entry.start_time}`;
                reports.assistance.push({
                    id: entry.entry_id,
                    startTime: entry.start_time,
                    endTime: entry.end_time,
                    totalHours: entry.total_hours,
                    guestEvents: entry.guest_events,
                    notes: entry.notes || '',
                    timestamp: timestampStr,
                    staff: entry.staff_name || 'Unknown Staff'
                });
                console.log('📋 Assistance entry loaded:', {
                    timestamp: timestampStr,
                    dateString: new Date(timestampStr).toDateString(),
                    events: entry.guest_events
                });
            });
        }
    } catch (e) {
        console.error('Failed to fetch assistance entries:', e);
    }

    // Fetch payment collections from database
    try {
        const response = await fetch('../php/api/payment_collections.php?action=list');
        const text = await response.text();
        console.log('📥 Payment collections raw response:', text);

        const result = JSON.parse(text);

        if (result.success && result.data) {
            // Transform database records to match the expected format
            result.data.forEach(payment => {
                // Create proper timestamp
                const timestampStr = `${payment.payment_date}T${payment.payment_time}`;
                reports.payments.push({
                    amount: parseFloat(payment.amount),
                    mode: payment.payment_mode,
                    time: payment.payment_time,
                    timestamp: timestampStr,
                    notes: payment.notes || '',
                    guestName: payment.guest_name,
                    staff: payment.collector_name || 'Unknown Staff', // Staff who collected the payment
                    photoName: payment.photo_path ? payment.photo_path.split('/').pop() : null,
                    photoPath: payment.photo_path || null
                });
                console.log('💰 Payment loaded:', {
                    timestamp: timestampStr,
                    dateString: new Date(timestampStr).toDateString(),
                    amount: payment.amount,
                    collector: payment.collector_name
                });
            });
        }
    } catch (e) {
        console.error('Failed to fetch payment collections:', e);
    }

    return reports;
}

// Update summary statistics
function updateReportSummary(reports) {
    const today = new Date().toDateString();

    console.log('📊 Owner Dashboard - All assistance entries:', reports.assistance);
    console.log('📅 Today string:', today);

    // Filter today's reports
    const todayAssistance = reports.assistance.filter(entry => {
        const entryDate = new Date(entry.timestamp).toDateString();
        console.log(`Entry timestamp: ${entry.timestamp} -> ${entryDate}, matches today: ${entryDate === today}`);
        return entryDate === today;
    });
    const todayPayments = reports.payments.filter(entry =>
        new Date(entry.timestamp).toDateString() === today
    );

    console.log('📝 Today assistance entries:', todayAssistance);

    // Update stats
    document.getElementById('totalAssistanceToday').textContent = todayAssistance.length;

    const totalPaymentAmount = todayPayments.reduce((sum, payment) => sum + payment.amount, 0);
    document.getElementById('totalPaymentsToday').textContent = `₱${totalPaymentAmount.toFixed(2)}`;

    // Count unique staff members who were active today
    const activeStaff = new Set();
    todayAssistance.forEach(entry => activeStaff.add(entry.staff));
    todayPayments.forEach(entry => activeStaff.add(entry.staff));
    document.getElementById('activeStaffToday').textContent = activeStaff.size;

    // Update dashboard header stats
    // Calculate total hours from assistance entries
    const totalMinutes = todayAssistance.reduce((sum, entry) => {
        console.log(`📋 Processing entry:`, entry);
        if (entry.totalHours) {
            const match = entry.totalHours.match(/(\d+)h\s*(\d+)?m?/);
            if (match) {
                const hours = parseInt(match[1]) || 0;
                const mins = parseInt(match[2]) || 0;
                console.log(`⏱️ Entry: ${entry.totalHours} = ${hours}h ${mins}m, adding ${hours * 60 + mins} minutes`);
                return sum + (hours * 60) + mins;
            } else {
                console.log(`❌ No match for totalHours: ${entry.totalHours}`);
            }
        } else {
            console.log(`❌ Entry has no totalHours field`);
        }
        return sum;
    }, 0);

    console.log('✅ Total minutes:', totalMinutes);
    console.log('✅ Total hours:', Math.floor(totalMinutes / 60) + 'h ' + (totalMinutes % 60) + 'm');

    const totalHours = Math.floor(totalMinutes / 60);
    const totalMins = totalMinutes % 60;
    const totalHoursText = totalMins > 0 ? `${totalHours}h ${totalMins}m` : `${totalHours}h`;

    const dashboardTotalHours = document.getElementById('dashboardTotalHours');
    if (dashboardTotalHours) {
        dashboardTotalHours.textContent = totalHoursText;
    }

    // Pending deliverables (count of assistance entries today)
    const dashboardPendingDeliverables = document.getElementById('dashboardPendingDeliverables');
    if (dashboardPendingDeliverables) {
        dashboardPendingDeliverables.textContent = todayAssistance.length;
    }
}

// Render reports based on current filters
function renderFilteredReports(reports) {
    let filteredReports = { ...reports };

    // Get filter values
    const dateFilter = document.getElementById('reportDateFilter')?.value;
    const typeFilter = document.getElementById('reportTypeFilter')?.value;
    const priorityFilter = document.getElementById('reportPriorityFilter')?.value;
    const staffFilter = document.getElementById('reportStaffFilter')?.value;

    console.log('🔍 Report Filters:', { dateFilter, typeFilter, priorityFilter, staffFilter });
    console.log('📊 Total reports before filtering:', {
        assistance: filteredReports.assistance.length,
        payments: filteredReports.payments.length
    });

    // Apply date filter - always filter to today by default
    const filterDateValue = dateFilter && dateFilter.trim() !== '' ? dateFilter : new Date().toISOString().split('T')[0];
    const filterDate = new Date(filterDateValue).toDateString();
    console.log('🗓️ Filtering by date:', filterDate);

    filteredReports.assistance = filteredReports.assistance.filter(entry => {
        const entryDate = new Date(entry.timestamp).toDateString();
        console.log('  Assistance entry:', entryDate, 'vs', filterDate, '=', entryDate === filterDate);
        return entryDate === filterDate;
    });
    filteredReports.payments = filteredReports.payments.filter(entry => {
        const entryDate = new Date(entry.timestamp).toDateString();
        console.log('  Payment entry:', entryDate, 'vs', filterDate, '=', entryDate === filterDate);
        return entryDate === filterDate;
    });

    console.log('✅ Filtered results:', {
        assistance: filteredReports.assistance.length,
        payments: filteredReports.payments.length
    });

    // Apply type filter
    if (typeFilter && typeFilter.trim() !== '') {
        if (typeFilter === 'assistance') {
            filteredReports.payments = [];
        } else if (typeFilter === 'payments') {
            filteredReports.assistance = [];
        }
    }

    // Apply priority filter
    if (priorityFilter && priorityFilter.trim() !== '') {
        filteredReports.assistance = filteredReports.assistance.filter(entry =>
            entry.priority === priorityFilter
        );
        // Note: payments don't have priority, so this only affects assistance
    }

    // Apply staff filter
    if (staffFilter && staffFilter.trim() !== '') {
        filteredReports.assistance = filteredReports.assistance.filter(entry =>
            entry.staff === staffFilter
        );
        filteredReports.payments = filteredReports.payments.filter(entry =>
            entry.staff === staffFilter
        );
    }
    
    renderAssistanceReports(filteredReports.assistance);
    renderPaymentReports(filteredReports.payments);
}

// Render assistance reports
function renderAssistanceReports(assistanceReports) {
    const container = document.getElementById('assistanceReportsList');
    
    if (assistanceReports.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-slate-400">
                <i class="fas fa-clipboard-list text-4xl mb-4"></i>
                <p>No assistance reports available</p>
                <p class="text-sm">Reports will appear here when staff log assistance activities</p>
            </div>
        `;
        return;
    }
    
    // Sort by timestamp (newest first)
    const sortedReports = assistanceReports.sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
    );
    
    container.innerHTML = sortedReports.map(entry => {
        const date = new Date(entry.timestamp).toLocaleDateString();
        const startTime = formatTime(entry.startTime || entry.time);
        const endTime = entry.endTime ? formatTime(entry.endTime) : '';

        return `
            <div class="bg-slate-700/50 rounded-lg p-4 border-l-4 border-amber-500 mb-4">
                <div class="flex justify-between items-start mb-2">
                    <div class="flex-1">
                        <div class="flex items-center space-x-3 mb-2">
                            <span class="bg-amber-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                                ${startTime}${endTime ? ' - ' + endTime : ''}
                            </span>
                            ${entry.totalHours ? `<span class="bg-green-500 text-white px-2 py-1 rounded text-xs font-semibold">${entry.totalHours}</span>` : ''}
                            <span class="text-white font-medium">${entry.guestEvents}</span>
                        </div>
                        <div class="flex items-center space-x-4 text-sm text-slate-300">
                            <span><i class="fas fa-calendar mr-1"></i>${date}</span>
                            <span><i class="fas fa-user-tie mr-1 text-amber-400"></i><strong>Reported by:</strong> ${entry.staff}</span>
                        </div>
                        ${entry.notes ? `
                            <p class="text-slate-300 text-sm mt-2 bg-slate-600/50 rounded p-2">
                                <i class="fas fa-sticky-note mr-2"></i>${entry.notes}
                            </p>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Render payment reports
function renderPaymentReports(paymentReports) {
    const container = document.getElementById('paymentsReportsList');
    
    if (paymentReports.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-slate-400">
                <i class="fas fa-money-bill text-4xl mb-4"></i>
                <p>No payment reports available</p>
                <p class="text-sm">Payment records will appear here when staff collect payments</p>
            </div>
        `;
        return;
    }
    
    // Sort by timestamp (newest first)
    const sortedReports = paymentReports.sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
    );
    
    // Calculate total
    const total = paymentReports.reduce((sum, entry) => sum + entry.amount, 0);
    
    container.innerHTML = `
        <!-- Total Summary -->
        <div class="bg-green-700/20 border border-green-500/30 rounded-lg p-4 mb-4">
            <div class="flex justify-between items-center">
                <span class="text-green-300 font-semibold">Total for Selected Period:</span>
                <span class="text-green-400 font-bold text-xl">₱${total.toFixed(2)}</span>
            </div>
        </div>
        
        <!-- Payment Entries -->
        ${sortedReports.map(entry => {
            const date = new Date(entry.timestamp).toLocaleDateString();
            const time = formatTime(entry.time);
            
            return `
                <div class="bg-slate-700/50 rounded-lg p-4 border-l-4 border-green-500 mb-4">
                    <div class="flex flex-col md:flex-row gap-4">
                        <div class="flex-1">
                            <div class="flex items-center space-x-3 mb-2">
                                <span class="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                                    ${time}
                                </span>
                                <span class="text-white font-medium">${entry.mode}</span>
                                <span class="text-green-400 font-bold">₱${entry.amount.toFixed(2)}</span>
                            </div>
                            <div class="flex items-center space-x-4 text-sm text-slate-300 mb-2">
                                <span><i class="fas fa-calendar mr-1"></i>${date}</span>
                                <span><i class="fas fa-user-tie mr-1 text-amber-400"></i><strong>Collected by:</strong> ${entry.staff}</span>
                                ${entry.guestName ? `<span><i class="fas fa-user mr-1 text-blue-400"></i><strong>Guest:</strong> ${entry.guestName}</span>` : ''}
                            </div>
                            ${entry.notes ? `
                                <p class="text-slate-300 text-sm bg-slate-600/50 rounded p-2 mt-2">
                                    <i class="fas fa-sticky-note mr-2"></i>${entry.notes}
                                </p>
                            ` : ''}
                        </div>
                        ${entry.photoPath ? `
                            <div class="md:w-64">
                                <div class="bg-slate-600/30 rounded-lg p-2">
                                    <p class="text-xs text-slate-400 mb-2">
                                        <i class="fas fa-camera mr-1"></i>Payment Proof
                                    </p>
                                    <img src="../${entry.photoPath}"
                                         alt="Payment Receipt"
                                         class="w-full h-auto rounded border border-slate-500 cursor-pointer hover:border-amber-400 transition-colors"
                                         onclick="viewPaymentProofImage('../${entry.photoPath}', '${entry.photoName || 'Payment Receipt'}')"
                                    />
                                    <p class="text-xs text-slate-400 mt-1 truncate">${entry.photoName || 'receipt.jpg'}</p>
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('')}
    `;
}

// Tab switching for reports
function showReportTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.report-tab-content').forEach(content => {
        content.classList.add('hidden');
    });
    
    // Remove active class from all tabs
    document.querySelectorAll('.report-tab-button').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab content
    document.getElementById(`${tabName}ReportsContent`).classList.remove('hidden');
    
    // Activate selected tab button
    document.getElementById(`${tabName}ReportTab`).classList.add('active');
}

// Populate staff filter dropdown with Guest Assistance staff from database
async function populateStaffFilter() {
    const staffFilter = document.getElementById('reportStaffFilter');
    if (!staffFilter) return;

    try {
        const response = await fetch('../php/api/users.php?path=all');
        const text = await response.text();

        // Extract the last valid JSON object
        const jsonMatch = text.match(/\{"success":true[^}]*"data":\[[^\]]*\]\}/);
        if (!jsonMatch) return;

        const result = JSON.parse(jsonMatch[0]);
        const users = result.data || [];

        // Filter active guest_assistance staff
        const gaStaff = users.filter(u => u.role === 'guest_assistance' && u.status === 'active');

        // Populate dropdown
        staffFilter.innerHTML = '<option value="">All Staff</option>';
        gaStaff.sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''))
            .forEach(staff => {
                const option = document.createElement('option');
                option.value = staff.full_name || staff.email;
                option.textContent = staff.full_name || staff.email;
                staffFilter.appendChild(option);
            });
    } catch (error) {
        console.error('❌ Error loading staff filter:', error);
    }
}

// Setup filter event listeners
function setupReportFilterListeners() {
    console.log('🎯 Setting up report filter listeners...');
    const filterIds = ['reportDateFilter', 'reportTypeFilter', 'reportPriorityFilter', 'reportStaffFilter'];

    filterIds.forEach(filterId => {
        const filterElement = document.getElementById(filterId);
        if (filterElement) {
            console.log(`✅ Adding listener to ${filterId}`);
            filterElement.addEventListener('change', function() {
                console.log(`🔄 Filter changed: ${filterId} = ${this.value}`);
                loadGuestReports(); // Reload with current filters
            });
        } else {
            console.error(`❌ Filter element not found: ${filterId}`);
        }
    });
    console.log('✅ Report filter listeners setup complete');
}

// Apply all current filters (called by Filter button)
function applyReportFilters() {
    console.log('🔍 Applying report filters...');
    loadGuestReports();
}

// Clear all report filters
function clearAllReportFilters() {
    console.log('🧹 Clearing all report filters...');

    const filterIds = ['reportDateFilter', 'reportTypeFilter', 'reportPriorityFilter', 'reportStaffFilter'];

    filterIds.forEach(filterId => {
        const filterElement = document.getElementById(filterId);
        if (filterElement) {
            if (filterElement.type === 'date') {
                filterElement.value = '';
            } else {
                filterElement.selectedIndex = 0;
            }
        }
    });

    // Reload reports with cleared filters
    loadGuestReports();
}

// Legacy functions for backward compatibility
function filterReportsByDate() {
    applyReportFilters();
}

function clearDateFilter() {
    clearAllReportFilters();
}

// Refresh reports manually
function refreshGuestReports() {
    loadGuestReports();
    showSuccess('Guest assistance reports refreshed');
}

// View payment proof image in modal
function viewPaymentProofImage(imagePath, fileName) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4';
    modal.onclick = function(e) {
        if (e.target === modal) {
            document.body.removeChild(modal);
        }
    };

    modal.innerHTML = `
        <div class="bg-slate-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto">
            <div class="sticky top-0 bg-slate-800 border-b border-slate-700 p-4 flex justify-between items-center">
                <h3 class="text-white font-semibold">
                    <i class="fas fa-image mr-2"></i>${fileName}
                </h3>
                <button onclick="this.closest('.fixed').remove()"
                        class="text-slate-400 hover:text-white transition-colors">
                    <i class="fas fa-times text-xl"></i>
                </button>
            </div>
            <div class="p-6">
                <img src="${imagePath}"
                     alt="${fileName}"
                     class="w-full h-auto rounded-lg border border-slate-600"
                     onerror="this.parentElement.innerHTML='<div class=\\'text-center py-8 text-slate-400\\'><i class=\\'fas fa-exclamation-triangle text-4xl mb-4\\'></i><p>Failed to load image</p></div>'"
                />
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

// Export all reports
function exportAllReports() {
    const allReports = getAllGuestAssistanceReports();
    const exportData = {
        exportDate: new Date().toISOString(),
        summary: {
            totalAssistanceEntries: allReports.assistance.length,
            totalPaymentEntries: allReports.payments.length,
            totalPaymentAmount: allReports.payments.reduce((sum, p) => sum + p.amount, 0)
        },
        assistanceReports: allReports.assistance,
        paymentReports: allReports.payments
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], {type:'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `guest-assistance-reports-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    showSuccess('Reports exported successfully');
}

// Utility function to format time (reused from guest-assistance.js)
function formatTime(timeString) {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minutes} ${ampm}`;
}

// Make guest report functions globally accessible
window.showReportTab = showReportTab;
window.applyReportFilters = applyReportFilters;
window.clearAllReportFilters = clearAllReportFilters;
window.filterReportsByDate = filterReportsByDate;
window.clearDateFilter = clearDateFilter;
window.refreshGuestReports = refreshGuestReports;
window.exportAllReports = exportAllReports;

// ====== THEME MANAGEMENT SYSTEM ======

// Initialize theme on page load
function initializeTheme() {
    const savedTheme = localStorage.getItem('staycation_theme') || 'night';
    applyTheme(savedTheme);
    updateThemeIcon(savedTheme);
}

// Toggle between day and night themes
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'night';
    const newTheme = currentTheme === 'day' ? 'night' : 'day';
    
    applyTheme(newTheme);
    updateThemeIcon(newTheme);
    
    // Save theme preference
    localStorage.setItem('staycation_theme', newTheme);
    
    // Show success message
    showSuccess(`Switched to ${newTheme} mode`);
}

// Apply theme to document
function applyTheme(theme) {
    if (theme === 'day') {
        document.documentElement.setAttribute('data-theme', 'day');
    } else {
        document.documentElement.removeAttribute('data-theme');
    }
}

// Update theme toggle icon
function updateThemeIcon(theme) {
    const themeIcon = document.getElementById('themeIcon');
    const themeToggle = document.getElementById('themeToggle');
    
    if (themeIcon && themeToggle) {
        if (theme === 'day') {
            themeIcon.className = 'fas fa-sun';
            themeToggle.title = 'Switch to Night Mode';
        } else {
            themeIcon.className = 'fas fa-moon';
            themeToggle.title = 'Switch to Day Mode';
        }
    }
}

// Make theme functions globally accessible
window.toggleTheme = toggleTheme;
window.initializeTheme = initializeTheme;

// ====== STAFF ACTIVITY TAB MANAGEMENT ======

// Function to show staff tabs
function showStaffTab(tabName) {
    // Hide all staff tab content sections
    document.querySelectorAll('.staff-tab-content').forEach(content => {
        content.classList.add('hidden');
    });

    // Remove active class from all staff tab buttons (except CSR, Cleaners, and Assistance which are direct links)
    document.querySelectorAll('.staff-tab-button').forEach(btn => {
        if (btn.id !== 'csrStaffTab' && btn.id !== 'cleanersStaffTab' && btn.id !== 'assistanceStaffTab') {
            btn.classList.remove('active', 'bg-amber-500', 'text-white');
            btn.classList.add('bg-slate-600', 'text-slate-300');
        }
    });

    // Show selected tab content - fix the ID mapping
    let contentId;
    if (tabName === 'inventory') {
        contentId = 'inventoryStaffContent';
        loadOwnerInventoryData(); // Load real inventory data
    } else if (tabName === 'accounts') {
        contentId = 'accountsStaffContent';
    } else if (tabName === 'activity') {
        contentId = 'activityStaffContent';
    } else if (tabName === 'approvals') {
        contentId = 'approvalsStaffContent';
        loadPendingApprovals(); // Load pending approvals
    }

    const selectedContent = document.getElementById(contentId);
    if (selectedContent) {
        selectedContent.classList.remove('hidden');
    }

    // Set active style for selected tab button
    const tabButtonMap = {
        'inventory': 'inventoryStaffTab',
        'accounts': 'accountsStaffTab',
        'activity': 'activityStaffTab',
        'approvals': 'approvalsStaffTab'
    };

    const activeButtonId = tabButtonMap[tabName];
    if (activeButtonId) {
        const activeButton = document.getElementById(activeButtonId);
        if (activeButton) {
            activeButton.classList.add('active', 'bg-amber-500', 'text-white');
            activeButton.classList.remove('bg-slate-600', 'text-slate-300');
        }
    }

    // Load specific tab data
    if (tabName === 'accounts') {
        // Use setTimeout to ensure the function is available
        setTimeout(() => {
            if (window.loadOwnerUsersTable) {
                window.loadOwnerUsersTable();
                // Setup filters after loading the table
                setupOwnerUserFilters();
            }
        }, 100);
    } else if (tabName === 'activity') {
        // Use setTimeout to ensure the function is available
        setTimeout(() => {
            if (window.loadActivityLogs) {
                // Load activity logs first
                console.log('🔄 Loading activity tab...');
                loadActivityLogs();

                // Setup activity filters
                setupActivityFilters();
            }
        }, 100);
    } else if (tabName === 'csr') {
        // Load CSR real-time data
        setTimeout(() => {
            loadCSRActivityData();
        }, 100);
    }

    // Activate selected tab button
    const selectedButton = document.getElementById(`${tabName}StaffTab`);
    if (selectedButton) {
        selectedButton.classList.add('active', 'bg-amber-500', 'text-white');
        selectedButton.classList.remove('bg-slate-600', 'text-slate-300');
    }
}

// Functions for owner operational controls
function approveBooking(bookingId) {
    console.log('Approving booking:', bookingId);
    showSuccess(`Booking ${bookingId} approved successfully`);
}

function rejectBooking(bookingId) {
    console.log('Rejecting booking:', bookingId);
    showSuccess(`Booking ${bookingId} rejected`);
}

function viewPaymentProof(bookingId) {
    console.log('Viewing payment proof for booking:', bookingId);
    console.log(`Viewing payment proof for booking ${bookingId}`);
}

function verifyPayment(bookingId, isApproved) {
    const action = isApproved ? 'verified' : 'rejected';
    console.log(`Payment ${action} for booking:`, bookingId);
    showSuccess(`Payment ${action} for booking ${bookingId}`);
}

function processOwnerDepositReturn(bookingId) {
    console.log('Processing deposit return for booking:', bookingId);
    showSuccess(`₱1,000 deposit return processed for booking ${bookingId}`);
}

function quickRestock(itemId) {
    console.log('🔄 Quick restocking item:', itemId);

    // Simulate restocking process
    const button = event.target;
    const originalText = button.innerHTML;

    // Show processing state
    button.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i>Processing...';
    button.disabled = true;

    // Simulate API call delay
    setTimeout(() => {
        // Reset button
        button.innerHTML = originalText;
        button.disabled = false;

        // Show success
        showSuccess(`✅ ${itemId.replace('-', ' ')} restocked successfully`);

        console.log('✅ Restock completed for:', itemId);
    }, 1000);
}

function editOwnerStock(itemId) {
    console.log('Editing stock for item:', itemId);
    console.log(`Edit stock modal would open for ${itemId}`);
}

function generateOwnerInventoryReport() {
    console.log('Generating inventory report');
    showSuccess('Inventory report generated successfully');
}

// Make staff tab functions globally accessible
window.showStaffTab = showStaffTab;
window.approveBooking = approveBooking;
window.rejectBooking = rejectBooking;
window.viewPaymentProof = viewPaymentProof;
window.verifyPayment = verifyPayment;
window.processOwnerDepositReturn = processOwnerDepositReturn;
window.quickRestock = quickRestock;
window.editOwnerStock = editOwnerStock;
window.generateOwnerInventoryReport = generateOwnerInventoryReport;

// Account Management Functions
async function openAccountSettings() {
    try {
        // Load current user profile from database
        const response = await fetch('../php/api/users.php?path=profile');
        const result = await response.json();

        if (!result.success) {
            showError('Failed to load profile data');
            return;
        }

        const profile = result.data;

        showModal('Account Settings', `
            <div class="space-y-6">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <h3 class="text-lg font-semibold text-slate-800 mb-4">Profile Settings</h3>
                        <div class="space-y-4">
                            <div>
                                <label class="block text-sm font-medium text-slate-700 mb-2">Full Name</label>
                                <input type="text" id="settingsName" value="${profile.full_name || ''}" class="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-slate-700 mb-2">Email Address</label>
                                <input type="email" id="settingsEmail" value="${profile.email || ''}" class="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-slate-700 mb-2">Phone Number</label>
                                <input type="tel" id="settingsPhone" value="${profile.phone || ''}" class="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
                            </div>
                        </div>
                    </div>

                    <div>
                        <h3 class="text-lg font-semibold text-slate-800 mb-4">Account Information</h3>
                        <div class="space-y-3 text-sm">
                            <p class="text-slate-600">Role: <span class="font-medium text-amber-600">${profile.role}</span></p>
                            <p class="text-slate-600">Status: <span class="font-medium ${profile.status === 'active' ? 'text-green-600' : 'text-red-600'}">${profile.status}</span></p>
                            <p class="text-slate-600">Member Since: <span class="font-medium text-slate-800">${new Date(profile.created_at).toLocaleDateString()}</span></p>
                            <p class="text-slate-600">Last Updated: <span class="font-medium text-slate-800">${new Date(profile.updated_at).toLocaleDateString()}</span></p>
                        </div>
                    </div>
                </div>
            </div>
        `, [
            { text: 'Cancel', onclick: 'closeModal()', className: 'bg-gray-500 hover:bg-gray-600' },
            { text: 'Save Changes', onclick: 'saveAccountSettings()', className: 'bg-amber-500 hover:bg-amber-600' }
        ]);
    } catch (error) {
        console.error('Error loading account settings:', error);
        showError('Failed to load account settings');
    }
}

async function saveAccountSettings() {
    try {
        const name = document.getElementById('settingsName').value;
        const email = document.getElementById('settingsEmail').value;
        const phone = document.getElementById('settingsPhone').value;

        if (!name || !email) {
            showError('Name and email are required');
            return;
        }

        const response = await fetch('../php/api/users.php?path=profile', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                full_name: name,
                email: email,
                phone: phone
            })
        });

        const result = await response.json();

        if (result.success) {
            // Update displayed values
            document.getElementById('ownerName').textContent = name;
            document.getElementById('ownerEmail').textContent = email;
            document.getElementById('currentUser').textContent = name.split(' ')[0]; // First name only
            document.getElementById('profileName').textContent = name.split(' ')[0]; // First name only

            closeModal();
            showSuccess('Account settings updated successfully');
        } else {
            showError(result.error || 'Failed to update account settings');
        }
    } catch (error) {
        console.error('Error saving account settings:', error);
        showError('Failed to save account settings');
    }
}

function editProfile() {
    showModal('Edit Profile', `
        <div class="space-y-4">
            <div class="text-center mb-6">
                <div class="inline-block relative">
                    <div class="w-24 h-24 bg-amber-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-user text-amber-600 text-2xl"></i>
                    </div>
                    <button class="absolute bottom-0 right-0 bg-amber-500 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-amber-600">
                        <i class="fas fa-camera text-xs"></i>
                    </button>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-medium text-slate-700 mb-2">First Name</label>
                    <input type="text" id="firstName" value="Pia" class="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
                </div>
                <div>
                    <label class="block text-sm font-medium text-slate-700 mb-2">Last Name</label>
                    <input type="text" id="lastName" value="" class="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
                </div>
            </div>

            <div>
                <label class="block text-sm font-medium text-slate-700 mb-2">Bio</label>
                <textarea id="profileBio" rows="3" placeholder="Tell us about yourself..." class="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"></textarea>
            </div>

            <div>
                <label class="block text-sm font-medium text-slate-700 mb-2">Location</label>
                <input type="text" id="profileLocation" placeholder="City, Country" class="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
            </div>
        </div>
    `, [
        { text: 'Cancel', onclick: 'closeModal()', className: 'bg-gray-500 hover:bg-gray-600' },
        { text: 'Save Profile', onclick: 'saveProfile()', className: 'bg-amber-500 hover:bg-amber-600' }
    ]);
}

function saveProfile() {
    const firstName = document.getElementById('firstName').value;
    const lastName = document.getElementById('lastName').value;
    const fullName = firstName + (lastName ? ' ' + lastName : '');

    document.getElementById('ownerName').textContent = fullName;
    document.getElementById('currentUser').textContent = fullName.split(' ')[0]; // First name only
    document.getElementById('profileName').textContent = fullName.split(' ')[0]; // First name only

    closeModal();
    showSuccess('Profile updated successfully');
}

function changePassword() {
    showModal('Change Password', `
        <div class="space-y-4">
            <div class="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div class="flex items-center">
                    <i class="fas fa-info-circle text-amber-600 mr-2"></i>
                    <span class="text-sm text-amber-800">For security, we'll send a verification code to your email.</span>
                </div>
            </div>

            <div>
                <label class="block text-sm font-medium text-slate-700 mb-2">Current Password</label>
                <input type="password" id="currentPassword" class="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
            </div>

            <div>
                <label class="block text-sm font-medium text-slate-700 mb-2">New Password</label>
                <input type="password" id="newPassword" class="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
                <div class="mt-1 text-xs text-slate-500">
                    Password must be at least 8 characters with numbers and special characters
                </div>
            </div>

            <div>
                <label class="block text-sm font-medium text-slate-700 mb-2">Confirm New Password</label>
                <input type="password" id="confirmPassword" class="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
            </div>
        </div>
    `, [
        { text: 'Cancel', onclick: 'closeModal()', className: 'bg-gray-500 hover:bg-gray-600' },
        { text: 'Change Password', onclick: 'submitPasswordChange()', className: 'bg-amber-500 hover:bg-amber-600' }
    ]);
}

async function submitPasswordChange() {
    try {
        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (!currentPassword || !newPassword || !confirmPassword) {
            showError('Please fill in all password fields');
            return;
        }

        if (newPassword !== confirmPassword) {
            showError('New passwords do not match');
            return;
        }

        if (newPassword.length < 8) {
            showError('Password must be at least 8 characters long');
            return;
        }

        const response = await fetch('../php/api/users.php?path=password', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                current_password: currentPassword,
                new_password: newPassword
            })
        });

        const result = await response.json();

        if (result.success) {
            closeModal();
            showSuccess('Password changed successfully');
        } else {
            showError(result.error || 'Failed to change password');
        }
    } catch (error) {
        console.error('Error changing password:', error);
        showError('Failed to change password');
    }
}

async function viewAccountHistory() {
    try {
        const response = await fetch('../php/api/users.php?path=activity');
        const result = await response.json();

        let activityHtml = '';
        if (result.success && result.data.length > 0) {
            activityHtml = result.data.map(activity => {
                const actionIcons = {
                    'login': '<i class="fas fa-sign-in-alt text-green-600"></i>',
                    'profile_update': '<i class="fas fa-edit text-amber-600"></i>',
                    'password_change': '<i class="fas fa-key text-blue-600"></i>',
                    'account_created': '<i class="fas fa-user-plus text-purple-600"></i>',
                    'status_change': '<i class="fas fa-shield-alt text-green-600"></i>'
                };

                const actionColors = {
                    'login': 'bg-green-100',
                    'profile_update': 'bg-amber-100',
                    'password_change': 'bg-blue-100',
                    'account_created': 'bg-purple-100',
                    'status_change': 'bg-green-100'
                };

                const actionName = activity.action.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                const timestamp = new Date(activity.created_at).toLocaleString();

                return `
                    <div class="flex items-center space-x-3 p-3 bg-slate-50 rounded-lg">
                        <div class="${actionColors[activity.action] || 'bg-gray-100'} p-2 rounded-full">
                            ${actionIcons[activity.action] || '<i class="fas fa-info text-gray-600"></i>'}
                        </div>
                        <div class="flex-1">
                            <div class="text-sm font-medium text-slate-800">${actionName}</div>
                            <div class="text-xs text-slate-500">${activity.details || ''}</div>
                            <div class="text-xs text-slate-400">${timestamp}</div>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            activityHtml = '<div class="text-center text-slate-500 py-8">No activity history found</div>';
        }

        showModal('Account History', `
            <div class="space-y-4">
                <div class="border-b border-slate-200 pb-4">
                    <h3 class="text-lg font-semibold text-slate-800 mb-4">Recent Activity</h3>
                </div>

                <div class="space-y-3 max-h-96 overflow-y-auto">
                    ${activityHtml}
                </div>
            </div>
        `, [
            { text: 'Close', onclick: 'closeModal()', className: 'bg-amber-500 hover:bg-amber-600' }
        ]);
    } catch (error) {
        console.error('Error loading account history:', error);
        showError('Failed to load account history');
    }
}

// Custom modal function for account management
function showModal(title, content, buttons = []) {
    // Create modal HTML
    const modalId = 'dynamicModal';

    // Remove existing dynamic modal if any
    const existingModal = document.getElementById(modalId);
    if (existingModal) {
        existingModal.remove();
    }

    // Default buttons if none provided
    if (buttons.length === 0) {
        buttons = [
            { text: 'Close', onclick: 'closeModal("' + modalId + '")', className: 'bg-gray-500 hover:bg-gray-600' }
        ];
    }

    // Create buttons HTML
    const buttonsHtml = buttons.map(button =>
        `<button onclick="${button.onclick}" class="${button.className} text-white px-6 py-3 rounded-xl transition">
            ${button.text}
        </button>`
    ).join(' ');

    const modalHtml = `
        <div id="${modalId}" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
            <div class="bg-white rounded-2xl p-8 max-w-4xl w-full m-4 max-h-[90vh] overflow-y-auto">
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-2xl font-bold text-slate-800">${title}</h2>
                    <button onclick="closeModal('${modalId}')" class="text-slate-400 hover:text-slate-600">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>

                <div class="mb-6">
                    ${content}
                </div>

                <div class="flex justify-end space-x-4">
                    ${buttonsHtml}
                </div>
            </div>
        </div>
    `;

    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // Show modal
    document.getElementById(modalId).classList.remove('hidden');
}

// Custom close modal function
// Open modal function (like CSR dashboard)
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
    }
}

// Close modal function (updated to hide instead of remove)
function closeModal(modalId = 'dynamicModal') {
    const modal = document.getElementById(modalId);
    if (modal) {
        // Check if it's a dynamically created modal (has no parent initially)
        if (modalId === 'dynamicModal' && modal.parentElement) {
            modal.remove(); // Remove dynamic modals
        } else {
            modal.classList.add('hidden'); // Hide static modals (like inventory modals)
        }
    }
}

// Success message function
function showSuccess(message) {
    showNotification(message, 'success');
}

// Error message function
function showError(message) {
    showNotification(message, 'error');
}

// Generic notification function
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(n => n.remove());

    const bgColor = type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500';
    const icon = type === 'success' ? 'fas fa-check' : type === 'error' ? 'fas fa-times' : 'fas fa-info';

    const notificationHtml = `
        <div class="notification fixed top-4 right-4 z-50 ${bgColor} text-white px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3">
            <i class="${icon}"></i>
            <span>${message}</span>
            <button onclick="this.parentElement.remove()" class="ml-4 text-white hover:text-gray-200">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', notificationHtml);

    // Auto-remove after 5 seconds
    setTimeout(() => {
        const notification = document.querySelector('.notification');
        if (notification) {
            notification.remove();
        }
    }, 5000);
}

// Load user profile data on page load
async function loadUserProfile() {
    try {
        const response = await fetch('../php/api/users.php?path=profile');

        // Check if response is OK
        if (!response.ok) {
            console.log('Profile API not available, using fallback data');
            loadFallbackProfile();
            return;
        }

        // Check if response is JSON
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            console.log('Profile API returned non-JSON response, using fallback data');
            loadFallbackProfile();
            return;
        }

        const result = await response.json();

        if (result.success) {
            const profile = result.data;

            // Update displayed profile information
            const ownerNameEl = document.getElementById('ownerName');
            const ownerEmailEl = document.getElementById('ownerEmail');
            const currentUserEl = document.getElementById('currentUser');
            const profileNameEl = document.getElementById('profileName');

            if (ownerNameEl && profile.full_name) {
                ownerNameEl.textContent = profile.full_name;
            }
            if (ownerEmailEl && profile.email) {
                ownerEmailEl.textContent = profile.email;
            }
            if (currentUserEl && profile.full_name) {
                currentUserEl.textContent = profile.full_name.split(' ')[0]; // First name only
            }
            if (profileNameEl && profile.full_name) {
                profileNameEl.textContent = profile.full_name.split(' ')[0]; // First name only
            }
        } else {
            console.log('Profile API returned error, using fallback data');
            loadFallbackProfile();
        }
    } catch (error) {
        console.log('Error loading user profile, using fallback data:', error.message);
        loadFallbackProfile();
    }
}

// Fallback profile data when API is not available
function loadFallbackProfile() {
    // Use session storage data if available
    const user = sessionStorage.getItem('staff_user');
    if (user) {
        try {
            const userData = JSON.parse(user);

            const ownerNameEl = document.getElementById('ownerName');
            const ownerEmailEl = document.getElementById('ownerEmail');
            const currentUserEl = document.getElementById('currentUser');
            const profileNameEl = document.getElementById('profileName');

            if (ownerNameEl && userData.full_name) {
                ownerNameEl.textContent = userData.full_name;
            }
            if (ownerEmailEl && userData.email) {
                ownerEmailEl.textContent = userData.email;
            }
            if (currentUserEl && userData.name) {
                currentUserEl.textContent = userData.name.split(' ')[0]; // First name only
            }
            if (profileNameEl && userData.name) {
                profileNameEl.textContent = userData.name.split(' ')[0]; // First name only
            }
        } catch (e) {
            // Use default values
            setDefaultProfile();
        }
    } else {
        setDefaultProfile();
    }
}

// Set default profile values
function setDefaultProfile() {
    const ownerNameEl = document.getElementById('ownerName');
    const ownerEmailEl = document.getElementById('ownerEmail');
    const currentUserEl = document.getElementById('currentUser');
    const profileNameEl = document.getElementById('profileName');

    if (ownerNameEl) ownerNameEl.textContent = 'Owner';
    if (ownerEmailEl) ownerEmailEl.textContent = 'owner@staycationhaven.com';
    if (currentUserEl) currentUserEl.textContent = 'Owner';
    if (profileNameEl) profileNameEl.textContent = 'Owner';
}

// Make account management functions globally accessible
window.openAccountSettings = openAccountSettings;
window.saveAccountSettings = saveAccountSettings;
window.editProfile = editProfile;
window.saveProfile = saveProfile;
window.changePassword = changePassword;
window.submitPasswordChange = submitPasswordChange;
window.viewAccountHistory = viewAccountHistory;
window.loadUserProfile = loadUserProfile;
window.showModal = showModal;
window.closeModal = closeModal;
window.showSuccess = showSuccess;
window.showError = showError;

// Profile Dropdown Functions
function initializeProfileDropdown() {
    // Close dropdown when clicking outside
    document.addEventListener('click', function(event) {
        const dropdown = document.getElementById('profileDropdown');
        const menu = document.getElementById('profileDropdownMenu');

        if (dropdown && menu && !dropdown.contains(event.target)) {
            menu.classList.add('hidden');
        }
    });
}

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
        const sessionData = sessionStorage.getItem('staff_user') || localStorage.getItem('authToken');
        if (sessionData) {
            try {
                let user;
                if (sessionData.startsWith('{')) {
                    user = JSON.parse(sessionData);
                } else {
                    // For owner dashboard, we might use a different auth structure
                    user = {
                        full_name: document.getElementById('profileName').textContent || 'Owner',
                        email: 'admin@staycationhaven.com',
                        role: 'owner'
                    };
                }
                updateProfileDropdownContent(user);
            } catch (e) {
                console.error('Error parsing user data:', e);
                // Fallback user data
                updateProfileDropdownContent({
                    full_name: 'Owner',
                    email: 'admin@staycationhaven.com',
                    role: 'owner'
                });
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
                <button onclick="openProfileManager()" class="w-full text-left px-6 py-3 text-slate-700 hover:bg-slate-50 transition flex items-center space-x-3">
                    <div class="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center">
                        <i class="fas fa-id-card text-blue-500 text-sm"></i>
                    </div>
                    <div>
                        <div class="font-medium">Manage Profile</div>
                        <div class="text-xs text-slate-500">Update profile information</div>
                    </div>
                </button>
                <button onclick="openSecuritySettings()" class="w-full text-left px-6 py-3 text-slate-700 hover:bg-slate-50 transition flex items-center space-x-3">
                    <div class="w-8 h-8 bg-green-50 rounded-full flex items-center justify-center">
                        <i class="fas fa-shield-alt text-green-500 text-sm"></i>
                    </div>
                    <div>
                        <div class="font-medium">Security Settings</div>
                        <div class="text-xs text-slate-500">Change password and security</div>
                    </div>
                </button>
                <button onclick="viewAccountHistory()" class="w-full text-left px-6 py-3 text-slate-700 hover:bg-slate-50 transition flex items-center space-x-3">
                    <div class="w-8 h-8 bg-purple-50 rounded-full flex items-center justify-center">
                        <i class="fas fa-history text-purple-500 text-sm"></i>
                    </div>
                    <div>
                        <div class="font-medium">Account History</div>
                        <div class="text-xs text-slate-500">View account activity</div>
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

// Update profile information in dynamically created dropdown
function updateProfileDropdownContent(userData) {
    console.log('🔍 Owner Dashboard - Updating dynamic dropdown content with userData:', userData);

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

    const displayName = userData.full_name || userData.name || userData.username || 'Owner';
    const displayEmail = userData.email || 'admin@staycationhaven.com';
    const displayRole = roleDisplayNames[userData.role] || userData.role || 'Owner';

    console.log('🔍 Owner Dashboard - Dynamic dropdown display values:', { displayName, displayEmail, displayRole });

    if (dropdownUserName) {
        dropdownUserName.textContent = displayName;
        console.log('✅ Owner Dashboard - Updated dynamic dropdownUserName to:', displayName);
    }
    if (dropdownUserEmail) {
        dropdownUserEmail.textContent = displayEmail;
        console.log('✅ Owner Dashboard - Updated dynamic dropdownUserEmail to:', displayEmail);
    }
    if (dropdownUserRole) {
        dropdownUserRole.textContent = displayRole;
        console.log('✅ Owner Dashboard - Updated dynamic dropdownUserRole to:', displayRole);
    }
}

function openProfileManager() {
    toggleProfileDropdown();
    editProfile();
}

function openSecuritySettings() {
    toggleProfileDropdown();
    changePassword();
}

function openAccountSettings() {
    toggleProfileDropdown();
    editProfile();
}

function closeProfileDropdown() {
    const menu = document.getElementById('profileDropdownMenu');
    if (menu) {
        menu.classList.add('hidden');
    }
}

// Logout function
async function logout() {
    if (confirm('Are you sure you want to logout?')) {
        // Log logout activity BEFORE clearing session data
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
            // Clear session/auth data
            localStorage.removeItem('authToken');
            sessionStorage.clear();

            // Redirect to login page
            window.location.href = '../login.html';
        }, 500);
    }
}

// Monthly Target Management Functions

// Revenue Modal Functions
async function openRevenueModal() {
    const modal = document.getElementById('revenueModal');
    modal.classList.remove('hidden');

    try {
        // Fetch revenue breakdown from API
        const response = await fetch('../php/api/owner_dashboard.php?action=revenue_breakdown');
        const result = await response.json();

        if (result.success) {
            const data = result.data;

            // Update Today's Revenue Breakdown
            document.getElementById('todayDownpayments').textContent = '₱' + data.today.downpayments.toLocaleString('en-US', {minimumFractionDigits: 2});
            document.getElementById('todayCollections').textContent = '₱' + data.today.collections.toLocaleString('en-US', {minimumFractionDigits: 2});
            document.getElementById('todayTotal').textContent = '₱' + data.today.total.toLocaleString('en-US', {minimumFractionDigits: 2});

            // Update Monthly Revenue Breakdown
            document.getElementById('monthDownpayments').textContent = '₱' + data.month.downpayments.toLocaleString('en-US', {minimumFractionDigits: 2});
            document.getElementById('monthCollections').textContent = '₱' + data.month.collections.toLocaleString('en-US', {minimumFractionDigits: 2});
            document.getElementById('monthTotal').textContent = '₱' + data.month.total.toLocaleString('en-US', {minimumFractionDigits: 2});
        } else {
            throw new Error(result.message || 'Failed to fetch revenue breakdown');
        }
    } catch (error) {
        console.error('Error loading revenue breakdown:', error);
        showNotification('Failed to load revenue breakdown', 'error');
    }
}

function closeRevenueModal() {
    document.getElementById('revenueModal').classList.add('hidden');
}

// Occupancy Modal Functions
async function openOccupancyModal() {
    const modal = document.getElementById('occupancyModal');
    modal.classList.remove('hidden');

    try {
        // Fetch occupancy breakdown from API
        const response = await fetch('../php/api/owner_dashboard.php?action=occupancy_breakdown');
        const result = await response.json();

        if (result.success) {
            const data = result.data;

            // Update Overall Occupancy
            document.getElementById('todayOccupancy').textContent = data.overall.today.percentage + '%';
            document.getElementById('todayOccupancyCount').textContent = data.overall.today.occupied + ' / ' + data.overall.today.total + ' units';
            document.getElementById('monthOccupancy').textContent = data.overall.month.percentage + '%';
            document.getElementById('monthOccupancyCount').textContent = data.overall.month.total_occupied_days + ' occupied days';

            // Populate Per Unit Table
            const tbody = document.getElementById('unitOccupancyTableBody');
            tbody.innerHTML = '';

            if (data.per_unit && data.per_unit.length > 0) {
                data.per_unit.forEach(unit => {
                    const row = document.createElement('tr');
                    row.className = 'border-b border-slate-700 hover:bg-slate-700/30 transition';
                    row.innerHTML = `
                        <td class="py-2 md:py-3 px-2 text-xs md:text-sm text-white font-medium">${unit.unit_name}</td>
                        <td class="py-2 md:py-3 px-2 text-center">
                            <span class="inline-block px-2 md:px-3 py-1 rounded-full text-xs ${unit.today_status === 'Occupied' ? 'bg-green-500/20 text-green-400' : 'bg-slate-600/50 text-slate-300'}">
                                ${unit.today_status}
                            </span>
                        </td>
                        <td class="py-2 md:py-3 px-2 text-center text-xs md:text-sm text-green-400 font-semibold">${unit.month_percentage}%</td>
                        <td class="py-2 md:py-3 px-2 text-right text-xs md:text-sm text-slate-300">${unit.days_occupied} days</td>
                    `;
                    tbody.appendChild(row);
                });
            } else {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4 text-slate-400 text-xs md:text-sm">No units found</td></tr>';
            }
        } else {
            throw new Error(result.message || 'Failed to fetch occupancy breakdown');
        }
    } catch (error) {
        console.error('Error loading occupancy breakdown:', error);
        showNotification('Failed to load occupancy breakdown', 'error');
    }
}

function closeOccupancyModal() {
    document.getElementById('occupancyModal').classList.add('hidden');
}

// Target Modal Functions
async function openTargetModal() {
    const modal = document.getElementById('targetModal');
    modal.classList.remove('hidden');

    try {
        // Fetch target breakdown from API
        const response = await fetch('../php/api/owner_dashboard.php?action=target_breakdown');
        const result = await response.json();

        if (result.success) {
            const data = result.data;

            // Populate edit input with current target
            document.getElementById('modalTargetAmount').value = data.overall.target.toLocaleString('en-US');

            // Update Overall Target
            document.getElementById('overallTargetAmount').textContent = '₱' + data.overall.target.toLocaleString('en-US', {minimumFractionDigits: 2});
            document.getElementById('overallCurrentRevenue').textContent = '₱' + data.overall.current.toLocaleString('en-US', {minimumFractionDigits: 2});
            document.getElementById('overallProgress').textContent = data.overall.percentage + '%';
            document.getElementById('overallProgressBar').style.width = data.overall.percentage + '%';

            // Populate Per Unit Revenue Table
            const tbody = document.getElementById('unitRevenueTableBody');
            tbody.innerHTML = '';

            if (data.per_unit && data.per_unit.length > 0) {
                data.per_unit.forEach(unit => {
                    const row = document.createElement('tr');
                    row.className = 'border-b border-slate-700 hover:bg-slate-700/30 transition';
                    row.innerHTML = `
                        <td class="py-2 md:py-3 px-2 text-xs md:text-sm text-white font-medium">${unit.unit_name}</td>
                        <td class="py-2 md:py-3 px-2 text-right text-xs md:text-sm text-green-400 font-semibold">₱${unit.revenue.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                        <td class="py-2 md:py-3 px-2 text-right text-xs md:text-sm text-slate-300">${unit.bookings}</td>
                        <td class="py-2 md:py-3 px-2 text-right text-xs md:text-sm text-amber-400 font-semibold">${unit.percentage}%</td>
                    `;
                    tbody.appendChild(row);
                });
            } else {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4 text-slate-400 text-xs md:text-sm">No units found</td></tr>';
            }
        } else {
            throw new Error(result.message || 'Failed to fetch target breakdown');
        }
    } catch (error) {
        console.error('Error loading target breakdown:', error);
        showNotification('Failed to load target breakdown', 'error');
    }
}

function closeTargetModal() {
    document.getElementById('targetModal').classList.add('hidden');
}

// Update target from modal
async function updateTargetFromModal(event) {
    event.preventDefault();

    const targetAmount = parseFloat(document.getElementById('modalTargetAmount').value.replace(/,/g, ''));

    if (!targetAmount || targetAmount < 1000) {
        alert('Please enter a valid target amount (minimum ₱1,000)');
        return;
    }

    try {
        const response = await fetch('../php/api/owner_dashboard.php?action=set_target', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                target_amount: targetAmount,
                user_id: 1
            })
        });

        const result = await response.json();

        if (result.success) {
            showNotification('Monthly target updated successfully!', 'success');
            // Refresh the modal data
            await openTargetModal();
            // Refresh dashboard
            await loadDashboardData();
        } else {
            alert('Failed to save target: ' + result.message);
        }
    } catch (error) {
        console.error('Error saving target:', error);
        alert('An error occurred while saving the target.');
    }
}

// Delete monthly target
async function deleteMonthlyTarget() {
    if (!confirm('Are you sure you want to delete the monthly target?')) {
        return;
    }

    try {
        const response = await fetch('../php/api/owner_dashboard.php?action=delete_target', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: 1 })
        });

        const result = await response.json();

        if (result.success) {
            showNotification('Monthly target deleted successfully!', 'success');
            closeTargetModal();
            await loadDashboardData();
        } else {
            alert('Failed to delete target: ' + result.message);
        }
    } catch (error) {
        console.error('Error deleting target:', error);
        alert('An error occurred while deleting the target.');
    }
}


// Utility function to show success message
function showSuccess(message) {
    // Create a temporary success notification
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
    notification.innerHTML = `
        <div class="flex items-center space-x-2">
            <i class="fas fa-check-circle"></i>
            <span>${message}</span>
        </div>
    `;

    document.body.appendChild(notification);

    // Remove after 3 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 3000);
}

// Make dropdown functions globally accessible
window.toggleProfileDropdown = toggleProfileDropdown;
window.openProfileManager = openProfileManager;
window.openSecuritySettings = openSecuritySettings;
window.openAccountSettings = openAccountSettings;
window.closeProfileDropdown = closeProfileDropdown;
window.logout = logout;

// Make target modal functions globally accessible
window.openTargetModal = openTargetModal;
window.closeTargetModal = closeTargetModal;
window.updateTargetFromModal = updateTargetFromModal;
window.deleteMonthlyTarget = deleteMonthlyTarget;

// Format target amount input - allow only numbers and format with commas
document.addEventListener('DOMContentLoaded', function() {
    const targetAmountInput = document.getElementById('targetAmount');
    if (targetAmountInput) {
        targetAmountInput.addEventListener('input', function(e) {
            // Remove all non-digit characters
            let value = e.target.value.replace(/[^\d]/g, '');

            // Format with commas for thousands
            if (value) {
                value = parseInt(value).toLocaleString('en-US');
            }

            e.target.value = value;
        });

        targetAmountInput.addEventListener('keydown', function(e) {
            // Allow backspace, delete, tab, escape, enter, and decimal point
            if ([8, 9, 27, 13, 46, 110, 190].indexOf(e.keyCode) !== -1 ||
                // Allow Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
                (e.keyCode === 65 && e.ctrlKey === true) ||
                (e.keyCode === 67 && e.ctrlKey === true) ||
                (e.keyCode === 86 && e.ctrlKey === true) ||
                (e.keyCode === 88 && e.ctrlKey === true) ||
                // Allow home, end, left, right
                (e.keyCode >= 35 && e.keyCode <= 39)) {
                return;
            }
            // Ensure that it is a number and stop the keypress
            if ((e.shiftKey || (e.keyCode < 48 || e.keyCode > 57)) && (e.keyCode < 96 || e.keyCode > 105)) {
                e.preventDefault();
            }
        });
    }
});

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const dropdown = document.getElementById('profileDropdown');
    const menu = document.getElementById('profileDropdownMenu');

    if (dropdown && !dropdown.contains(event.target)) {
        if (menu) {
            menu.classList.add('hidden');
        }
    }
});

// Debug: Log that functions are loaded
console.log('Account management functions loaded:', {
    editProfile: typeof window.editProfile,
    changePassword: typeof window.changePassword,
    viewAccountHistory: typeof window.viewAccountHistory,
    showModal: typeof window.showModal,
    toggleProfileDropdown: typeof window.toggleProfileDropdown
});

// Haven Management Functions
// Note: currentHavenId is already declared at line 433 for calendar functionality
let currentHavenImages = [];

// Load havens from API
async function loadHavens() {
    try {
        console.log('🔍 Loading havens from API...');
        // Only show active havens (soft delete - data retained but not displayed)
        // Add timestamp AND random number to prevent any caching
        const cacheBuster = Date.now() + '_' + Math.random();
        const response = await fetch('../php/api/havens.php?action=list&include_deleted=false&nocache=' + cacheBuster, {
            method: 'GET',
            headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
            }
        });
        console.log('📥 Response status:', response.status);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const responseText = await response.text();
        console.log('📝 Raw response:', responseText);

        let result;
        try {
            result = JSON.parse(responseText);
            console.log('✅ Parsed JSON result:', result);
        } catch (parseError) {
            console.error('❌ JSON parse error:', parseError);
            console.log('Raw response was:', responseText);
            throw new Error('Invalid JSON response from server');
        }

        if (result && result.success) {
            // Triple-check filter: Remove ANY haven with status 'deleted' (case-insensitive)
            const activeHavens = result.havens.filter(haven => {
                const isDeleted = haven.status && haven.status.toLowerCase() === 'deleted';
                if (isDeleted) {
                    console.log('🚫 Filtering out deleted haven:', haven.id, haven.name);
                }
                return !isDeleted;
            });
            console.log('✅ Rendering havens:', activeHavens.length, 'items (filtered from', result.havens.length, 'total)');
            console.log('🎨 First haven color check:', activeHavens[0]?.color);
            console.log('🎨 All havens data:', activeHavens);
            renderHavens(activeHavens);
        } else {
            console.error('Failed to load havens:', result ? result.message : 'Invalid response');
            showHavensError('Failed to load havens: ' + (result ? result.message : 'Invalid response'));
        }
    } catch (error) {
        console.error('Error loading havens:', error);
        showHavensError('Error loading havens: ' + error.message);
    }
}

// Render havens in the grid
function renderHavens(havens) {
    const grid = document.getElementById('havensGrid');
    if (!grid) return;

    if (havens.length === 0) {
        grid.innerHTML = `
            <div class="text-center py-8 col-span-full">
                <i class="fas fa-home text-4xl text-amber-500 mb-4"></i>
                <p class="text-slate-400 mb-6">No havens found</p>
            </div>
            <div class="bg-slate-700/30 rounded-lg p-4 border-2 border-dashed border-amber-500/50 hover:border-amber-500 hover:bg-slate-700/50 transition cursor-pointer"
                 onclick="console.log('🎯 Add Haven card clicked (empty state)'); if(typeof openAddHavenModal === 'function') { openAddHavenModal(); } else { console.error('openAddHavenModal function not found'); }">
                <div class="flex flex-col items-center justify-center h-full min-h-[200px] text-center">
                    <div class="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center mb-4">
                        <i class="fas fa-plus text-3xl text-amber-400"></i>
                    </div>
                    <h4 class="text-white font-semibold mb-2">Add New Haven</h4>
                    <p class="text-slate-400 text-sm">Click to create a new haven</p>
                </div>
            </div>
        `;
        return;
    }

    // Render haven cards
    const havenCards = havens.map(haven => {
        // Debug log to check owner_name
        if (haven.name === 'haven67') {
            console.log('🔍 Haven67 data:', haven);
            console.log('🔍 Owner name:', haven.owner_name);
        }

        return `
        <div class="bg-slate-700/50 rounded-lg p-4 border border-slate-600/50 hover:border-amber-500/50 transition cursor-pointer relative"
             onclick="console.log('🖱️ Haven card clicked:', ${haven.id}); openHavenDetails(${haven.id})">
            <!-- Color indicator strip -->
            <div class="absolute top-0 left-0 right-0 h-1 rounded-t-lg" style="background-color: ${haven.color || '#6B7280'}"></div>

            <div class="flex items-center justify-between mb-3">
                <div class="flex items-center space-x-2">
                    <div class="w-4 h-4 rounded-full border-2 border-white" style="background-color: ${haven.color || '#6B7280'}"></div>
                    <h4 class="text-white font-semibold">${haven.name}</h4>
                </div>
                <div class="flex items-center space-x-2">
                    <span class="text-xs px-2 py-1 rounded-full ${haven.status === 'available' ? 'bg-green-500/20 text-green-400' : haven.status === 'maintenance' ? 'bg-yellow-500/20 text-yellow-400' : haven.status === 'deleted' ? 'bg-gray-500/20 text-gray-400' : 'bg-red-500/20 text-red-400'}">
                        ${haven.status === 'maintenance' ? 'Under Maintenance' : haven.status === 'deleted' ? '🗑️ Archived (All data retained)' : haven.status}
                    </span>
                    ${haven.status !== 'deleted' ? `
                    <button onclick="event.stopPropagation(); toggleMaintenanceMode(${haven.id}, '${haven.name}', '${haven.status}')"
                            class="${haven.status === 'maintenance' ? 'bg-green-500/20 hover:bg-green-500 text-green-400' : 'bg-yellow-500/20 hover:bg-yellow-500 text-yellow-400'} hover:text-white p-2 rounded-full transition duration-200 text-xs"
                            title="${haven.status === 'maintenance' ? 'Remove from maintenance' : 'Set to maintenance'} - ${haven.name}">
                        <i class="fas ${haven.status === 'maintenance' ? 'fa-check' : 'fa-wrench'}"></i>
                    </button>
                    <button onclick="event.stopPropagation(); deleteHaven(${haven.id}, '${haven.name}')"
                            class="bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-white p-2 rounded-full transition duration-200 text-xs"
                            title="Archive ${haven.name}">
                        <i class="fas fa-archive"></i>
                    </button>
                    ` : `
                    <span class="text-xs text-gray-400 italic">Hidden from website</span>
                    `}
                </div>
            </div>
            <div class="text-slate-400 text-sm space-y-1">
                <div><i class="fas fa-building mr-2"></i>${haven.tower} - Floor ${haven.floor}</div>
                <div><i class="fas fa-eye mr-2"></i>${haven.view_type || 'Standard View'}</div>
                <div><i class="fas fa-images mr-2"></i>${haven.images && Array.isArray(haven.images) ? haven.images.length : 0} photos</div>
                ${haven.owner_name && haven.owner_name !== 'NULL' ? `<div class="text-purple-400"><i class="fas fa-user mr-2"></i>Partner: ${haven.owner_name}</div>` : ''}
            </div>
            <div class="mt-3 pt-3 border-t border-slate-600">
                <div class="flex items-center justify-between">
                    <div>
                        <div class="text-amber-400 font-semibold">₱${parseFloat(haven.weekday_rate_21h).toLocaleString()}</div>
                        <div class="text-xs text-slate-500">21h weekday rate</div>
                    </div>
                    <button onclick="event.stopPropagation(); togglePromo(${haven.id}, '${haven.name}', ${haven.promo_active || false})"
                            class="${haven.promo_active ? 'bg-green-500/20 text-green-400 hover:bg-green-500' : 'bg-purple-500/20 text-purple-400 hover:bg-purple-500'} hover:text-white px-3 py-1 rounded-lg transition duration-200 text-xs font-semibold flex items-center gap-1"
                            title="${haven.promo_active ? 'Deactivate Promo' : 'Activate Promo'}">
                        <i class="fas ${haven.promo_active ? 'fa-check-circle' : 'fa-tag'}"></i>
                        ${haven.promo_active ? 'PROMO ON' : 'Set Promo'}
                    </button>
                </div>
            </div>
        </div>
    `;
    });

    // Add the "Add Haven" card
    const addHavenCard = `
        <div class="bg-slate-700/30 rounded-lg p-4 border-2 border-dashed border-amber-500/50 hover:border-amber-500 hover:bg-slate-700/50 transition cursor-pointer"
             onclick="console.log('🎯 Add Haven card clicked'); if(typeof openAddHavenModal === 'function') { openAddHavenModal(); } else { console.error('openAddHavenModal function not found'); }">
            <div class="flex flex-col items-center justify-center h-full min-h-[200px] text-center">
                <div class="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center mb-4">
                    <i class="fas fa-plus text-3xl text-amber-400"></i>
                </div>
                <h4 class="text-white font-semibold mb-2">Add New Haven</h4>
                <p class="text-slate-400 text-sm">Click to create a new haven</p>
            </div>
        </div>
    `;

    // Combine haven cards with add haven card
    grid.innerHTML = havenCards.concat(addHavenCard).join('');
}

// Show error message
function showHavensError(message) {
    const grid = document.getElementById('havensGrid');
    if (grid) {
        grid.innerHTML = `
            <div class="text-center py-8 col-span-full">
                <i class="fas fa-exclamation-triangle text-4xl text-red-500 mb-4"></i>
                <p class="text-red-400">${message}</p>
                <button onclick="loadHavens()" class="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg mt-4 transition">
                    Try Again
                </button>
            </div>
        `;
    }
}

// Open haven details modal
async function openHavenDetails(havenId) {
    try {
        const response = await fetch(`../php/api/havens.php?action=details&id=${havenId}`);
        const result = await response.json();

        if (result.success) {
            currentHavenId = havenId;
            populateHavenModal(result.haven);
            document.getElementById('havenDetailModal').classList.remove('hidden');
        } else {
            console.log('Failed to load haven details: ' + result.message);
        }
    } catch (error) {
        console.error('Error loading haven details:', error);
        console.log('Error connecting to server');
    }
}

// Populate the haven modal with data
async function populateHavenModal(haven) {
    console.log('🏠 populateHavenModal() called with:', haven);
    document.getElementById('havenModalTitle').textContent = haven.name;
    document.getElementById('havenName').value = haven.name;
    document.getElementById('havenTower').value = haven.tower;
    document.getElementById('havenFloor').value = haven.floor;
    document.getElementById('havenViewType').value = haven.view_type || 'Standard View';

    // Populate pricing fields
    document.getElementById('havenWeekday6h').value = haven.weekday_rate_6h || '';
    document.getElementById('havenWeekday10h').value = haven.weekday_rate_10h || '';
    document.getElementById('havenWeekday21h').value = haven.weekday_rate_21h || '';
    document.getElementById('havenWeekend21h').value = haven.weekend_rate_21h || '';

    // Populate check-in times
    const checkin6h = document.getElementById('checkinTime6h');
    const checkin10h = document.getElementById('checkinTime10h');
    const checkin21h = document.getElementById('checkinTime21h');

    if (checkin6h) checkin6h.value = haven.checkin_6h || '08:00';
    if (checkin10h) checkin10h.value = haven.checkin_10h || '08:00';
    if (checkin21h) checkin21h.value = haven.checkin_21h || '14:00';

    currentHavenImages = haven.images || [];
    console.log('🖼️ Setting currentHavenImages:', currentHavenImages);
    console.log('🔢 Number of images loaded from database:', currentHavenImages.length);
    if (currentHavenImages.length > 0) {
        console.log('📋 Image IDs:', currentHavenImages.map(img => img.id));
    }
    renderHavenImages();

    // Load photo tour images
    loadPhotoTourImages(currentHavenId);

    // Populate YouTube video URL
    const videoUrlInput = document.getElementById('havenVideoUrl');
    if (videoUrlInput) {
        videoUrlInput.value = haven.video_url || '';
        if (haven.video_url) {
            updateVideoPreview(haven.video_url);
        }
    }

    // Load blocked dates for this haven
    await loadBlockedDates(haven.id);
}

// Update YouTube video preview
function updateVideoPreview(url) {
    const preview = document.getElementById('videoPreview');
    const iframe = document.getElementById('videoIframe');

    if (!url || url.trim() === '') {
        preview.classList.add('hidden');
        return;
    }

    // Extract YouTube video ID from URL
    const videoId = extractYouTubeId(url);

    if (videoId) {
        iframe.src = `https://www.youtube.com/embed/${videoId}`;
        preview.classList.remove('hidden');
    } else {
        preview.classList.add('hidden');
        alert('Invalid YouTube URL. Please use a valid YouTube link.');
    }
}

// Extract YouTube video ID from various URL formats
function extractYouTubeId(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}

// Render images in the modal
function renderHavenImages() {
    console.log('🖼️ renderHavenImages() called, images count:', currentHavenImages.length);
    const grid = document.getElementById('havenImagesGrid');
    if (!grid) {
        console.log('❌ havenImagesGrid element not found');
        return;
    }

    console.log('📷 Current images:', currentHavenImages);

    if (currentHavenImages.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full text-center py-8">
                <i class="fas fa-images text-4xl text-slate-500 mb-4"></i>
                <p class="text-slate-400">No images uploaded yet</p>
            </div>
        `;
        return;
    }

    console.log('🎨 Rendering images grid with HTML');
    grid.innerHTML = currentHavenImages.map((image, index) => `
        <div class="relative group">
            <img src="${image.data}" alt="${image.name}" class="w-full h-32 object-cover rounded-lg">
            <div class="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                <button onclick="removeHavenImage(${index})" class="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm">
                    <i class="fas fa-trash mr-1"></i>Remove
                </button>
            </div>
            <div class="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white text-xs p-2 rounded-b-lg truncate">
                ${image.name}
            </div>
        </div>
    `).join('');
    console.log('✅ Images grid HTML updated');
}

// Add image button click
function addHavenImage() {
    console.log('🖼️ addHavenImage() called');
    const fileInput = document.getElementById('havenImageInput');

    if (!fileInput) {
        console.error('❌ havenImageInput element not found');
        console.log('Error: Image upload input not found');
        return;
    }

    console.log('✅ File input found, triggering click');
    fileInput.click();
}

// Handle image upload - now opens editor
async function handleImageUpload(event) {
    console.log('📤 handleImageUpload() called');
    const file = event.target.files[0];

    if (!file) {
        console.log('❌ No file selected');
        return;
    }

    console.log('📁 File selected:', file.name, 'Size:', file.size, 'Type:', file.type);

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
        console.log('Image must be smaller than 10MB');
        return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
        console.log('Please select a valid image file');
        return;
    }

    // Open image editor with this file
    openImageEditor(file);

    // Clear the input
    event.target.value = '';
}

// Remove image
function removeHavenImage(index) {
    if (confirm('Are you sure you want to remove this image?')) {
        currentHavenImages.splice(index, 1);
        renderHavenImages();
    }
}

// Convert file to base64
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Compress image before converting to base64 (for photo tour to reduce packet size)
function compressAndConvertImage(file, maxWidth = 1920, maxHeight = 1080, quality = 0.85) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                // Create canvas
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                // Calculate new dimensions while maintaining aspect ratio
                if (width > maxWidth || height > maxHeight) {
                    const ratio = Math.min(maxWidth / width, maxHeight / height);
                    width = width * ratio;
                    height = height * ratio;
                }

                canvas.width = width;
                canvas.height = height;

                // Draw and compress
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                // Convert to base64 with compression
                const compressedBase64 = canvas.toDataURL('image/jpeg', quality);

                console.log(`   Original size: ${(file.size / 1024).toFixed(2)} KB`);
                console.log(`   Compressed size: ${(compressedBase64.length * 0.75 / 1024).toFixed(2)} KB`);
                console.log(`   Dimensions: ${width}x${height}`);

                resolve(compressedBase64);
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Save haven changes
async function saveHavenChanges() {
    try {
        console.log('💾 saveHavenChanges() called');
        console.log('🖼️ Images to save:', currentHavenImages.length, currentHavenImages);

        const updateData = {
            id: currentHavenId,
            name: document.getElementById('havenName').value,
            tower: document.getElementById('havenTower').value,
            floor: parseInt(document.getElementById('havenFloor').value),
            view_type: document.getElementById('havenViewType').value,
            weekday_rate_6h: parseFloat(document.getElementById('havenWeekday6h').value) || 0,
            weekday_rate_10h: parseFloat(document.getElementById('havenWeekday10h').value) || 0,
            weekday_rate_21h: parseFloat(document.getElementById('havenWeekday21h').value) || 0,
            weekend_rate_21h: parseFloat(document.getElementById('havenWeekend21h').value) || 0,
            images: currentHavenImages,
            video_url: document.getElementById('havenVideoUrl').value.trim()
        };

        console.log('📤 Sending update data:', updateData);
        console.log('📊 Sending', currentHavenImages.length, 'images to server');
        console.log('📋 Image IDs being sent:', currentHavenImages.map(img => img.id));

        const jsonPayload = JSON.stringify(updateData);
        console.log('📏 Total payload size:', jsonPayload.length, 'characters');

        const response = await fetch('../php/api/havens.php?action=update', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: jsonPayload
        });

        if (!response.ok) {
            console.error('❌ HTTP Error:', response.status, response.statusText);
            throw new Error('HTTP ' + response.status + ': ' + response.statusText);
        }

        const result = await response.json();
        console.log('📥 Server response:', result);

        if (result.success) {
            // Also update check-in times
            const checkin6h = document.getElementById('checkinTime6h')?.value || '08:00';
            const checkin10h = document.getElementById('checkinTime10h')?.value || '08:00';
            const checkin21h = document.getElementById('checkinTime21h')?.value || '14:00';

            const timeResponse = await fetch('../php/api/havens.php?action=update_checkin_times', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    haven_id: currentHavenId,
                    checkin_6h: checkin6h,
                    checkin_10h: checkin10h,
                    checkin_21h: checkin21h
                })
            });

            const timeResult = await timeResponse.json();
            console.log('⏰ Check-in times update result:', timeResult);

            // Save photo tour images if any category has images
            const allPhotoTourImages = [];
            console.log('🔍 Collecting photo tour images from all categories...');

            Object.keys(currentPhotoTourImages).forEach(category => {
                console.log(`   Category "${category}": ${currentPhotoTourImages[category].length} images`);
                currentPhotoTourImages[category].forEach((image, index) => {
                    console.log(`      ${index + 1}. ${image.name} (isNew: ${image.isNew})`);
                    allPhotoTourImages.push({
                        name: image.name,
                        data: image.data,
                        category: category,
                        isNew: image.isNew
                    });
                });
            });

            console.log(`📊 Total photo tour images to save: ${allPhotoTourImages.length}`);

            if (allPhotoTourImages.length > 0) {
                console.log('📸 Saving photo tour images to database...');
                const photoTourResponse = await fetch('../php/api/havens.php?action=save_photo_tour', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        haven_id: currentHavenId,
                        images: allPhotoTourImages
                    })
                });

                const photoTourResult = await photoTourResponse.json();
                console.log('📸 Photo tour save result:', photoTourResult);

                if (photoTourResult.success) {
                    console.log(`✅ Photo tour saved successfully! Saved ${photoTourResult.count} images`);
                    // Reload photo tour images to ensure we have the latest from database
                    console.log('🔄 Reloading photo tour images from database...');
                    await loadPhotoTourImages(currentHavenId);
                } else {
                    console.error('❌ Failed to save photo tour:', photoTourResult.message);
                    alert('Failed to save photo tour: ' + photoTourResult.message);
                }
            } else {
                console.log('ℹ️ No photo tour images to save');
            }

            console.log('✅ Haven saved successfully');
            showSuccess('Haven updated successfully!');
            closeHavenModal();
            loadHavens(); // Refresh the grid
        } else {
            alert('Failed to update haven: ' + result.message);
        }
    } catch (error) {
        console.error('Error saving haven:', error);
        alert('Error connecting to server');
    }
}

// Close haven modal
function closeHavenModal() {
    document.getElementById('havenDetailModal').classList.add('hidden');
    currentHavenId = null;
    currentHavenImages = [];
    // Reset all photo tour categories
    Object.keys(currentPhotoTourImages).forEach(category => {
        currentPhotoTourImages[category] = [];
    });
}

// Refresh havens
function refreshHavens() {
    console.log('🔄 Refreshing haven management...');
    showSuccess('Refreshing havens...');
    loadHavens();
}

// Toggle Promo
let currentPromoHaven = null;

async function togglePromo(havenId, havenName, currentStatus) {
    if (currentStatus) {
        // Deactivate promo
        if (!confirm(`Deactivate promo for ${havenName}? The crossed-out price and timer will be hidden from the website.`)) return;

        try {
            const response = await fetch('../php/api/havens.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'toggle_promo',
                    haven_id: havenId,
                    activate: false
                })
            });

            const result = await response.json();

            if (result.success) {
                showSuccess(`Promo deactivated for ${havenName}!`);
                loadHavens();
            } else {
                alert('Failed to deactivate promo: ' + result.message);
            }
        } catch (error) {
            console.error('Error deactivating promo:', error);
            alert('Error connecting to server');
        }
    } else {
        // Open configuration modal
        currentPromoHaven = { id: havenId, name: havenName };
        openPromoModal(havenId, havenName);
    }
}

// Open promo configuration modal
function openPromoModal(havenId, havenName) {
    document.getElementById('promoModalTitle').textContent = `Set Promo for ${havenName}`;
    document.getElementById('promoHavenId').value = havenId;
    document.getElementById('promoOriginalPrice').value = 2000;
    document.getElementById('promoDuration').value = 24;

    // Update preview
    updatePromoPreview();

    // Show modal
    document.getElementById('promoModal').classList.remove('hidden');

    // Add event listeners for live preview
    document.getElementById('promoOriginalPrice').addEventListener('input', updatePromoPreview);
    document.getElementById('promoDuration').addEventListener('change', updatePromoPreview);
}

// Close promo modal
function closePromoModal() {
    document.getElementById('promoModal').classList.add('hidden');
    currentPromoHaven = null;
}

// Update preview in promo modal
function updatePromoPreview() {
    const originalPrice = parseFloat(document.getElementById('promoOriginalPrice').value) || 2000;
    const duration = parseInt(document.getElementById('promoDuration').value) || 24;

    // Get current price (₱1,799 for 21h stay)
    const currentPrice = 1799;

    // Update preview
    document.getElementById('previewOriginalPrice').textContent = `₱${originalPrice.toLocaleString()}`;
    document.getElementById('previewCurrentPrice').textContent = `₱${currentPrice.toLocaleString()}`;
    document.getElementById('previewDuration').textContent = `${String(duration).padStart(2, '0')}:00:00`;
}

// Save promo configuration
async function savePromoConfig(event) {
    event.preventDefault();

    const havenId = document.getElementById('promoHavenId').value;
    const originalPrice = parseFloat(document.getElementById('promoOriginalPrice').value);
    const durationHours = parseInt(document.getElementById('promoDuration').value);

    if (!currentPromoHaven) {
        alert('Error: Haven information not found');
        return;
    }

    try {
        const response = await fetch('../php/api/havens.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'toggle_promo',
                haven_id: havenId,
                activate: true,
                original_price: originalPrice,
                duration_hours: durationHours
            })
        });

        const result = await response.json();

        if (result.success) {
            showSuccess(`Promo activated for ${currentPromoHaven.name}! Duration: ${durationHours} hours`);
            closePromoModal();
            loadHavens(); // Refresh the haven list
        } else {
            alert('Failed to activate promo: ' + result.message);
        }
    } catch (error) {
        console.error('Error activating promo:', error);
        alert('Error connecting to server');
    }
}

// Photo Tour Management
let currentPhotoTourImages = {
    'Living Area': [],
    'Kitchenette': [],
    'Dining Area': [],
    'Full Bathroom': [],
    'Garage': [],
    'Exterior': [],
    'Pool': [],
    'Bedroom': [],
    'Additional Photos': []
};

// Category to file input ID mapping
const categoryInputMap = {
    'Living Area': 'photoTourLivingArea',
    'Kitchenette': 'photoTourKitchenette',
    'Dining Area': 'photoTourDiningArea',
    'Full Bathroom': 'photoTourBathroom',
    'Garage': 'photoTourGarage',
    'Exterior': 'photoTourExterior',
    'Pool': 'photoTourPool',
    'Bedroom': 'photoTourBedroom',
    'Additional Photos': 'photoTourAdditional'
};

// Add photo tour image button click
function addPhotoTourImage(category) {
    console.log('📸 addPhotoTourImage() called for category:', category);
    const inputId = categoryInputMap[category];
    const fileInput = document.getElementById(inputId);

    if (!fileInput) {
        console.error('❌ File input not found for category:', category);
        alert('Error: Photo tour upload input not found');
        return;
    }

    console.log('✅ File input found, triggering click');
    fileInput.click();
}

// Handle photo tour image upload
async function handlePhotoTourUpload(event, category) {
    console.log('📤 handlePhotoTourUpload() called for category:', category);
    const files = event.target.files;

    if (!files || files.length === 0) {
        console.log('❌ No files selected');
        return;
    }

    console.log('📁 Files selected:', files.length);

    // Show loading indicator
    const uploadCount = files.length;
    let processedCount = 0;

    // Process each file
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        console.log(`Processing file ${i + 1}/${files.length}:`, file.name, 'Size:', file.size, 'Type:', file.type);

        // Check file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            alert(`Image ${file.name} must be smaller than 10MB`);
            continue;
        }

        // Check file type
        if (!file.type.startsWith('image/')) {
            alert(`${file.name} is not a valid image file`);
            continue;
        }

        try {
            // Compress and convert to base64 (to reduce packet size)
            const base64 = await compressAndConvertImage(file, 1920, 1080, 0.85);

            // Add to current photo tour images array for this category
            currentPhotoTourImages[category].push({
                name: file.name,
                data: base64,
                category: category,
                isNew: true
            });

            processedCount++;
            console.log(`✅ Photo tour image ${processedCount}/${uploadCount} added to`, category, ':', file.name);
            console.log(`   Current total in ${category}:`, currentPhotoTourImages[category].length);
        } catch (error) {
            console.error('Error processing photo tour image:', error);
            alert(`Error processing ${file.name}. Please try again.`);
        }
    }

    console.log('📷 Final count in', category, ':', currentPhotoTourImages[category].length);
    console.log('📷 All images:', currentPhotoTourImages[category].map(img => img.name));

    // Update the grid for this category
    displayPhotoTourImages(category);

    // Clear the input
    event.target.value = '';

    if (processedCount > 0) {
        alert(`Successfully added ${processedCount} image${processedCount > 1 ? 's' : ''} to ${category}. Click "Save Changes" to save.`);
    }
}

// Display photo tour images in grid
function displayPhotoTourImages(category) {
    const gridId = 'photoTourGrid_' + category.replace(/ /g, '_');
    const grid = document.getElementById(gridId);

    if (!grid) {
        console.error('❌ Grid not found for category:', category);
        return;
    }

    console.log('📷 Images in', category, ':', currentPhotoTourImages[category].length);

    if (currentPhotoTourImages[category].length === 0) {
        grid.innerHTML = `
            <div class="text-center py-4 text-slate-500 text-xs col-span-full">No photos yet</div>
        `;
        return;
    }

    console.log('🎨 Rendering images for', category);
    grid.innerHTML = currentPhotoTourImages[category].map((image, index) => `
        <div class="relative group">
            <img src="${image.data}" alt="${image.name}" class="w-full h-24 object-cover rounded-lg">
            <div class="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                <button onclick="removePhotoTourImage('${category}', ${index})" class="bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded text-xs">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
            <div class="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white text-xs p-1 rounded-b-lg truncate">
                ${image.name}
            </div>
        </div>
    `).join('');
    console.log('✅ Grid updated for', category);
}

// Remove photo tour image
function removePhotoTourImage(category, index) {
    console.log('🗑️ Removing image at index', index, 'from', category);
    currentPhotoTourImages[category].splice(index, 1);
    displayPhotoTourImages(category);
}

// Load photo tour images when opening haven details
async function loadPhotoTourImages(havenId) {
    console.log('📥 Loading photo tour images for haven:', havenId);

    try {
        const response = await fetch(`../php/api/havens.php?action=get_photo_tour&haven_id=${havenId}`);
        const result = await response.json();

        if (result.success && result.images) {
            // Reset all categories
            Object.keys(currentPhotoTourImages).forEach(category => {
                currentPhotoTourImages[category] = [];
            });

            // Group images by category
            result.images.forEach(img => {
                const category = img.category || 'Additional Photos';
                if (currentPhotoTourImages[category]) {
                    // Fix path for admin directory (needs ../ prefix)
                    let imagePath = img.data;
                    if (imagePath && !imagePath.startsWith('data:') && !imagePath.startsWith('../')) {
                        imagePath = '../' + imagePath;
                    }

                    currentPhotoTourImages[category].push({
                        id: img.id,
                        name: img.name || 'Photo',
                        data: imagePath, // Adjusted path for admin directory
                        category: category,
                        isNew: false
                    });
                }
            });

            // Display all categories
            Object.keys(currentPhotoTourImages).forEach(category => {
                displayPhotoTourImages(category);
            });
        } else {
            // Reset all categories
            Object.keys(currentPhotoTourImages).forEach(category => {
                currentPhotoTourImages[category] = [];
                displayPhotoTourImages(category);
            });
        }
    } catch (error) {
        console.error('Error loading photo tour images:', error);
        // Reset all categories
        Object.keys(currentPhotoTourImages).forEach(category => {
            currentPhotoTourImages[category] = [];
            displayPhotoTourImages(category);
        });
    }
}

// Make functions globally accessible
window.loadHavens = loadHavens;
window.refreshHavens = refreshHavens;
window.openHavenDetails = openHavenDetails;
window.closeHavenModal = closeHavenModal;
window.addHavenImage = addHavenImage;
window.handleImageUpload = handleImageUpload;
window.removeHavenImage = removeHavenImage;
window.saveHavenChanges = saveHavenChanges;
window.addPhotoTourImage = addPhotoTourImage;
window.handlePhotoTourUpload = handlePhotoTourUpload;
window.removePhotoTourImage = removePhotoTourImage;
window.loadPhotoTourImages = loadPhotoTourImages;

// Background Management Functions
let currentBackgroundFile = null;

// Handle background image upload
async function handleBackgroundUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
        console.log('Image must be smaller than 10MB');
        return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
        console.log('Please select a valid image file');
        return;
    }

    try {
        // Convert to base64 for preview
        const base64 = await fileToBase64(file);

        // Store the file for later upload
        currentBackgroundFile = {
            file: file,
            base64: base64,
            name: file.name
        };

        // Show preview
        document.getElementById('bgPreviewImage').src = base64;
        document.getElementById('bgPreviewArea').classList.remove('hidden');

        console.log('Background file ready for upload:', file.name);
    } catch (error) {
        console.error('Error processing background image:', error);
        console.log('Error processing image');
    }
}

// Cancel background upload
function cancelBackgroundUpload() {
    currentBackgroundFile = null;
    document.getElementById('bgPreviewArea').classList.add('hidden');
    document.getElementById('bgImageInput').value = '';
}

// Save new background
async function saveNewBackground() {
    if (!currentBackgroundFile) {
        console.log('No image selected');
        return;
    }

    try {
        console.log('🔄 Uploading new background...');

        // Create FormData for file upload
        const formData = new FormData();
        formData.append('background', currentBackgroundFile.file);

        const response = await fetch('../php/api/background.php?action=upload', {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (result.success) {
            console.log('Background updated successfully! The new background will appear across the website.');

            // Update the current background preview
            document.getElementById('currentBgPreview').src = '../bg.jpg?' + new Date().getTime(); // Cache bust

            // Try to refresh main site background if in same domain
            try {
                if (window.opener && window.opener.refreshBackground) {
                    window.opener.refreshBackground();
                    console.log('🔄 Refreshed main site background');
                }
            } catch (e) {
                console.log('ℹ️ Could not auto-refresh main site (different domain/window)');
            }

            // Hide preview area
            cancelBackgroundUpload();

            console.log('✅ Background updated successfully');
        } else {
            console.log('Failed to update background: ' + result.message);
            console.error('❌ Background update failed:', result.message);
        }
    } catch (error) {
        console.error('Error uploading background:', error);
        console.log('Error uploading background: ' + error.message);
    }
}

// Refresh background preview
function refreshBackground() {
    console.log('🔄 Refreshing background preview...');
    showSuccess('Refreshing background...');

    // Add cache buster to reload current background
    const timestamp = new Date().getTime();
    const bgPreview = document.getElementById('currentBgPreview');

    if (bgPreview) {
        bgPreview.src = '../bg.jpg?' + timestamp;
        console.log('✅ Background preview refreshed');
    } else {
        console.error('❌ Background preview element not found');
        showError('Could not refresh background preview');
    }
}

// Make background functions globally accessible
window.handleBackgroundUpload = handleBackgroundUpload;
window.cancelBackgroundUpload = cancelBackgroundUpload;
window.saveNewBackground = saveNewBackground;
window.refreshBackground = refreshBackground;

// Initialize havens and background when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Small delay to ensure everything is loaded
    setTimeout(() => {
        if (document.getElementById('havensGrid')) {
            loadHavens();
        }

        // Refresh background preview on load
        if (document.getElementById('currentBgPreview')) {
            refreshBackground();
        }
    }, 1000);
});

// Account Management Functions for Owner Dashboard

// Load users in accounts tab
async function loadOwnerUsersTable() {
    try {
        console.log('🔍 Loading users for owner dashboard...');
        const response = await fetch('../php/api/csr.php?action=users');
        const result = await response.json();

        const tableBody = document.getElementById('ownerUsersTable');
        if (!tableBody) return;

        tableBody.innerHTML = '';

        if (result.success && result.users) {
            console.log(`✅ Loaded ${result.users.length} users`);

            // Apply filters
            const filteredUsers = applyOwnerUserFilters(result.users);

            filteredUsers.forEach(user => {
                const row = document.createElement('tr');
                row.className = 'hover:bg-slate-700/50 border-b border-slate-700/50';
                row.innerHTML = `
                    <td class="py-2 md:py-3 px-2 md:px-4 text-white font-mono text-xs md:text-sm">${user.id}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4 text-white text-xs md:text-sm">${user.full_name}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4 text-slate-300 text-xs md:text-sm break-all">${user.email}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4 text-slate-300 text-xs md:text-sm hidden md:table-cell">${user.phone || 'N/A'}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4">${getOwnerRoleBadge(user.role)}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4">${getOwnerStatusBadge(user.status)}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4 text-slate-300 text-xs md:text-sm hidden lg:table-cell">${formatOwnerDate(user.created_at)}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4">
                        <div class="flex flex-col md:flex-row gap-1 md:space-x-2">
                            <button onclick="editUserFromOwner(${user.id})"
                                    class="bg-blue-500 hover:bg-blue-600 text-white px-2 md:px-3 py-1 rounded text-xs md:text-sm transition whitespace-nowrap">
                                <i class="fas fa-edit md:mr-1"></i><span class="hidden md:inline">Edit</span>
                            </button>
                            ${user.role !== 'owner' ? `
                                <button onclick="deleteUserFromOwner(${user.id})"
                                        class="bg-red-500 hover:bg-red-600 text-white px-2 md:px-3 py-1 rounded text-xs md:text-sm transition whitespace-nowrap">
                                    <i class="fas fa-trash md:mr-1"></i><span class="hidden md:inline">Delete</span>
                                </button>
                            ` : ''}
                        </div>
                    </td>
                `;
                tableBody.appendChild(row);
            });

            // Show message if no users match filters
            if (filteredUsers.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="8" class="p-4 text-center text-slate-400">No users match the current filters</td></tr>';
            }
        } else {
            console.error('❌ Failed to load users:', result.message);
            tableBody.innerHTML = '<tr><td colspan="8" class="p-4 text-center text-slate-400">No users found</td></tr>';
        }
    } catch (error) {
        console.error('❌ Error loading users:', error);
        const tableBody = document.getElementById('ownerUsersTable');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="8" class="p-4 text-center text-slate-400">Error loading users</td></tr>';
        }
    }
}

// Utility functions for user management
function formatOwnerDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function getOwnerRoleBadge(role) {
    const normalizedRole = (role || '').toLowerCase();

    const badges = {
        'guest': '<span class="px-2 py-1 bg-slate-500 text-white rounded-full text-xs font-semibold">Guest</span>',
        'owner': '<span class="px-2 py-1 bg-amber-500 text-white rounded-full text-xs font-semibold">Owner</span>',
        'owner/admin': '<span class="px-2 py-1 bg-amber-500 text-white rounded-full text-xs font-semibold">Owner/Admin</span>',
        'csr': '<span class="px-2 py-1 bg-blue-500 text-white rounded-full text-xs font-semibold">CSR</span>',
        'csr staff': '<span class="px-2 py-1 bg-blue-500 text-white rounded-full text-xs font-semibold">CSR Staff</span>',
        'cleaner': '<span class="px-2 py-1 bg-green-500 text-white rounded-full text-xs font-semibold">Cleaner</span>',
        'guest_assistance': '<span class="px-2 py-1 bg-purple-500 text-white rounded-full text-xs font-semibold">Guest Assistance</span>',
        'guest assistance': '<span class="px-2 py-1 bg-purple-500 text-white rounded-full text-xs font-semibold">Guest Assistance</span>',
        'assistance': '<span class="px-2 py-1 bg-purple-500 text-white rounded-full text-xs font-semibold">Assistance</span>',
        'system': '<span class="px-2 py-1 bg-slate-500 text-white rounded-full text-xs font-semibold">System</span>'
    };

    return badges[normalizedRole] || `<span class="px-2 py-1 bg-gray-500 text-white rounded-full text-xs font-semibold">${role}</span>`;
}

function getOwnerStatusBadge(status) {
    const badges = {
        'active': '<span class="px-2 py-1 bg-green-500 text-white rounded-full text-xs">Active</span>',
        'inactive': '<span class="px-2 py-1 bg-gray-500 text-white rounded-full text-xs">Inactive</span>',
        'suspended': '<span class="px-2 py-1 bg-red-500 text-white rounded-full text-xs">Suspended</span>'
    };
    return badges[status] || `<span class="px-2 py-1 bg-gray-500 text-white rounded-full text-xs">${status}</span>`;
}

// Filter users based on search and filter criteria
function applyOwnerUserFilters(users) {
    const searchTerm = document.getElementById('ownerSearchUsers')?.value.toLowerCase().trim() || '';
    const roleFilter = document.getElementById('ownerRoleFilter')?.value || '';
    const statusFilter = document.getElementById('ownerStatusFilter')?.value || '';

    return users.filter(user => {
        // Search filter - check name, email, and phone
        const matchesSearch = !searchTerm ||
            user.full_name.toLowerCase().includes(searchTerm) ||
            user.email.toLowerCase().includes(searchTerm) ||
            (user.phone && user.phone.toLowerCase().includes(searchTerm));

        // Role filter
        const matchesRole = !roleFilter || user.role === roleFilter;

        // Status filter
        const matchesStatus = !statusFilter || user.status === statusFilter;

        return matchesSearch && matchesRole && matchesStatus;
    });
}

// Setup event listeners for search and filters
function setupOwnerUserFilters() {
    // Search input with debouncing
    const searchInput = document.getElementById('ownerSearchUsers');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                loadOwnerUsersTable();
            }, 300); // 300ms delay for better performance
        });
    }

    // Role filter
    const roleFilter = document.getElementById('ownerRoleFilter');
    if (roleFilter) {
        roleFilter.addEventListener('change', function() {
            loadOwnerUsersTable();
        });
    }

    // Status filter
    const statusFilter = document.getElementById('ownerStatusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', function() {
            loadOwnerUsersTable();
        });
    }
}

// Clear all filters
function clearOwnerUserFilters() {
    const searchInput = document.getElementById('ownerSearchUsers');
    const roleFilter = document.getElementById('ownerRoleFilter');
    const statusFilter = document.getElementById('ownerStatusFilter');

    if (searchInput) searchInput.value = '';
    if (roleFilter) roleFilter.value = '';
    if (statusFilter) statusFilter.value = '';

    // Reload table with cleared filters
    loadOwnerUsersTable();
}

// Modal functions
function openCreateUserModal() {
    document.getElementById('ownerCreateUserModal').classList.remove('hidden');
}

function closeOwnerModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// Create user function
async function createUserFromOwner(event) {
    event.preventDefault();

    const userData = {
        full_name: document.getElementById('ownerCreateUserName').value,
        email: document.getElementById('ownerCreateUserEmail').value,
        phone: document.getElementById('ownerCreateUserPhone').value,
        role: document.getElementById('ownerCreateUserRole').value,
        password: document.getElementById('ownerCreateUserPassword').value
    };

    // Validate required fields
    if (!userData.full_name || !userData.email || !userData.role || !userData.password) {
        console.log('❌ Please fill in all required fields');
        return;
    }

    try {
        console.log('🔍 Creating user...', userData);
        const response = await fetch('../php/api/csr.php?action=create_user', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });

        const result = await response.json();

        if (result.success) {
            // Log the activity
            if (window.activityLogger) {
                await window.activityLogger.logUserManagement('created', null, {
                    full_name: userData.full_name,
                    email: userData.email,
                    role: userData.role
                });
            }

            console.log('✅ ' + result.message);
            closeOwnerModal('ownerCreateUserModal');
            // Clear form
            document.getElementById('ownerCreateUserForm').reset();
            // Reload users table to show new user
            loadOwnerUsersTable();
        } else {
            console.log('❌ ' + result.message);
        }
    } catch (error) {
        console.error('Error creating user:', error);
        console.log('❌ Error creating user: ' + error.message);
    }
}

// Edit user function
async function editUserFromOwner(userId) {
    try {
        console.log('🔍 Loading user data for editing...', userId);
        const response = await fetch('../php/api/csr.php?action=users');
        const result = await response.json();

        if (result.success && result.users) {
            const user = result.users.find(u => u.id == userId);
            if (user) {
                // Populate the edit form
                document.getElementById('ownerEditUserId').value = user.id;
                document.getElementById('ownerEditUserName').value = user.full_name;
                document.getElementById('ownerEditUserEmail').value = user.email;
                document.getElementById('ownerEditUserPhone').value = user.phone || '';
                document.getElementById('ownerEditUserRole').value = user.role;
                document.getElementById('ownerEditUserStatus').value = user.status;

                // Show the modal
                document.getElementById('ownerEditUserModal').classList.remove('hidden');
            } else {
                console.log('❌ User not found');
            }
        } else {
            console.log('❌ Failed to load user data');
        }
    } catch (error) {
        console.error('Error loading user for editing:', error);
        console.log('❌ Error loading user data: ' + error.message);
    }
}

// Delete user function
async function deleteUserFromOwner(userId) {
    if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        try {
            console.log('🔍 Deleting user...', userId);
            const response = await fetch('../php/api/csr.php?action=delete_user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: userId })
            });

            const result = await response.json();

            if (result.success) {
                // Log the activity
                if (window.activityLogger) {
                    await window.activityLogger.logUserManagement('deleted', userId, null);
                }

                console.log('✅ ' + result.message);
                // Reload users table to remove deleted user
                loadOwnerUsersTable();
            } else {
                console.log('❌ ' + result.message);
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            console.log('❌ Error deleting user: ' + error.message);
        }
    }
}

// Update user function
async function updateUserFromOwner(event) {
    event.preventDefault();

    const userId = document.getElementById('ownerEditUserId').value;
    const userData = {
        full_name: document.getElementById('ownerEditUserName').value,
        email: document.getElementById('ownerEditUserEmail').value,
        phone: document.getElementById('ownerEditUserPhone').value,
        role: document.getElementById('ownerEditUserRole').value,
        status: document.getElementById('ownerEditUserStatus').value
    };

    // Validate required fields
    if (!userData.full_name || !userData.email || !userData.role || !userData.status) {
        console.log('❌ Please fill in all required fields');
        return;
    }

    try {
        console.log('🔍 Updating user...', userId, userData);
        const response = await fetch('../php/api/csr.php?action=update_user', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: userId,
                ...userData
            })
        });

        const result = await response.json();

        if (result.success) {
            // Log the activity
            if (window.activityLogger) {
                await window.activityLogger.logUserManagement('updated', userId, userData);
            }

            // Check if the updated user is the current logged-in user
            const staffUserData = sessionStorage.getItem('staff_user');
            let isCurrentUser = false;

            if (staffUserData) {
                try {
                    const currentUser = JSON.parse(staffUserData);
                    // Check by email (more reliable) or by ID
                    isCurrentUser = (currentUser.email === userData.email) ||
                                  (currentUser.id && currentUser.id.toString() === userId.toString());
                } catch (e) {
                    console.log('Could not parse staff user data:', e);
                }
            }

            if (isCurrentUser) {
                // Update dashboard display elements with new name
                const currentUserEl = document.getElementById('currentUser');
                const profileNameEl = document.getElementById('profileName');
                const ownerNameEl = document.getElementById('ownerName');
                const ownerEmailEl = document.getElementById('ownerEmail');

                if (currentUserEl && userData.full_name) {
                    currentUserEl.textContent = userData.full_name.split(' ')[0]; // First name only
                }
                if (profileNameEl && userData.full_name) {
                    profileNameEl.textContent = userData.full_name.split(' ')[0]; // First name only
                }
                if (ownerNameEl && userData.full_name) {
                    ownerNameEl.textContent = userData.full_name;
                }
                if (ownerEmailEl && userData.email) {
                    ownerEmailEl.textContent = userData.email;
                }

                // Update session storage with new user data
                const existingUserData = sessionStorage.getItem('staff_user');
                if (existingUserData) {
                    try {
                        const userObj = JSON.parse(existingUserData);
                        userObj.full_name = userData.full_name;
                        userObj.name = userData.full_name;
                        userObj.email = userData.email;
                        sessionStorage.setItem('staff_user', JSON.stringify(userObj));
                    } catch (e) {
                        console.log('Could not update session storage:', e);
                    }
                }
            }

            console.log('✅ ' + result.message);
            closeOwnerModal('ownerEditUserModal');
            // Reload users table to show updated user
            loadOwnerUsersTable();
        } else {
            console.log('❌ ' + result.message);
        }
    } catch (error) {
        console.error('Error updating user:', error);
        console.log('❌ Error updating user: ' + error.message);
    }
}

// Activity Logs Management Functions

// Load activity logs
async function loadActivityLogs() {
    try {
        console.log('🔍 Loading activity logs...');

        // Load stats first
        const statsResponse = await fetch('../php/api/recent_activities.php?action=stats');
        const statsResult = await statsResponse.json();

        if (statsResult.success) {
            const stats = statsResult.data;

            // Map the available stats to the expected fields
            document.getElementById('todayActivitiesCount').textContent = stats.today_total || 0;
            document.getElementById('weekActivitiesCount').textContent = stats.today_total || 0; // Using today for now
            document.getElementById('activeUsersCount').textContent = stats.top_users ? stats.top_users.length : 0;

            // Get most active action from by_type array
            const mostActiveAction = stats.by_type && stats.by_type.length > 0
                ? stats.by_type[0].action_type
                : 'none';
            document.getElementById('mostActiveAction').textContent = mostActiveAction;
        }

        // Load activity logs with filters
        const roleFilter = document.getElementById('activityRoleFilter')?.value || '';
        const userFilter = document.getElementById('activityUserFilter')?.value || '';
        const typeFilter = document.getElementById('activityTypeFilter')?.value || '';
        const dateFilter = document.getElementById('activityDateFilter')?.value || '';

        console.log('🔍 Activity Logs Filters:', { roleFilter, userFilter, typeFilter, dateFilter });

        let url = '../php/api/recent_activities.php?action=recent&limit=100';

        // Only add filters if they have actual values (not empty strings)
        if (roleFilter && roleFilter.trim() !== '' && roleFilter !== 'undefined') {
            url += `&role=${encodeURIComponent(roleFilter)}`;
            console.log(`📋 Adding role filter: ${roleFilter}`);
        }
        if (userFilter && userFilter.trim() !== '' && userFilter !== 'undefined') {
            url += `&user_id=${encodeURIComponent(userFilter)}`;
            console.log(`👤 Adding user filter: ${userFilter}`);
        }
        if (typeFilter && typeFilter.trim() !== '' && typeFilter !== 'undefined') {
            url += `&action_type=${encodeURIComponent(typeFilter)}`;
            console.log(`⚡ Adding action filter: ${typeFilter}`);
        }
        if (dateFilter && dateFilter.trim() !== '' && dateFilter !== 'undefined') {
            url += `&start_date=${encodeURIComponent(dateFilter)}&end_date=${encodeURIComponent(dateFilter)}`;
            console.log(`📅 Adding date filter: ${dateFilter}`);
        }

        console.log('🌐 Activity Logs API URL:', url);

        const response = await fetch(url);
        const result = await response.json();

        const tableBody = document.getElementById('activityLogsTable');
        if (!tableBody) return;

        tableBody.innerHTML = '';

        if (result.success && result.data) {
            console.log(`✅ Loaded ${result.data.length} activity logs`);

            result.data.forEach(log => {
                const row = document.createElement('tr');
                row.className = 'hover:bg-slate-700/50';

                // Format date and time properly
                let time = 'N/A';
                let date = 'N/A';

                if (log.raw_timestamp || log.created_at) {
                    const dateTime = new Date(log.raw_timestamp || log.created_at);

                    // Check if date is valid
                    if (!isNaN(dateTime.getTime())) {
                        time = dateTime.toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                            hour12: true
                        });
                        date = dateTime.toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                        });
                    } else {
                        console.warn('Invalid date for log:', log.raw_timestamp || log.created_at);
                    }
                }

                // Get proper action description and clean up any 'undefined' entries
                let actionDescription = log.description || log.action_description || getActionDescription(log.action_type);
                const userName = log.user || log.user_name || 'Staff User';

                // Clean up action descriptions that contain 'undefined'
                if (actionDescription.includes('undefined')) {
                    const actionType = log.action_type;
                    const targetId = log.target_id;

                    console.log('🔍 Cleaning up undefined description:', {
                        original: actionDescription,
                        userName: userName,
                        actionType: actionType,
                        logData: log
                    });

                    switch (actionType) {
                        case 'payment_verification':
                            if (actionDescription.includes('approved')) {
                                actionDescription = `${userName} approved payment for booking ${targetId}`;
                            } else if (actionDescription.includes('rejected')) {
                                actionDescription = `${userName} rejected payment for booking ${targetId}`;
                            } else {
                                actionDescription = `${userName} verified payment for booking ${targetId}`;
                            }
                            break;
                        case 'booking_update':
                            if (actionDescription.includes('approved')) {
                                actionDescription = `${userName} approved booking ${targetId}`;
                            } else if (actionDescription.includes('rejected')) {
                                actionDescription = `${userName} rejected booking ${targetId}`;
                            } else {
                                actionDescription = `${userName} updated booking ${targetId}`;
                            }
                            break;
                        case 'login':
                            actionDescription = `${userName} logged in`;
                            break;
                        case 'logout':
                            actionDescription = `${userName} logged out`;
                            break;
                        case 'user_management':
                            actionDescription = `${userName} managed user account`;
                            break;
                        default:
                            actionDescription = `${userName} performed ${actionType} action`;
                    }

                    console.log('✅ Fixed description:', actionDescription);
                }

                row.innerHTML = `
                    <td class="p-4 text-slate-300 font-mono">${time}</td>
                    <td class="p-4 text-slate-300">${date}</td>
                    <td class="p-4 text-white font-medium">${userName}</td>
                    <td class="p-4">${getActivityRoleBadge(log.user_role)}</td>
                    <td class="p-4 text-slate-300">${actionDescription}</td>
                `;
                tableBody.appendChild(row);
            });

            // Load user filter options
            loadActivityUserFilter(result.data);

            // Show empty message if no logs match filters
            if (result.data.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-slate-400">No activity logs match the current filters</td></tr>';
            }
        } else {
            console.error('❌ Failed to load activity logs:', result.message);
            tableBody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-slate-400">No activity logs found</td></tr>';
        }
    } catch (error) {
        console.error('❌ Error loading activity logs:', error);
        const tableBody = document.getElementById('activityLogsTable');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-slate-400">Error loading activity logs</td></tr>';
        }
    }
}

// Load user filter options grouped by roles
function loadActivityUserFilter(logs) {
    const userFilter = document.getElementById('activityUserFilter');
    if (!userFilter) return;

    // Get unique users from logs
    const users = new Map();
    logs.forEach(log => {
        if (log.user_name && !users.has(log.user_id)) {
            users.set(log.user_id, {
                id: log.user_id,
                name: log.user_name,
                role: log.user_role || 'guest'
            });
        }
    });

    // Group users by role
    const usersByRole = {};
    users.forEach(user => {
        const role = user.role;
        if (!usersByRole[role]) {
            usersByRole[role] = [];
        }
        usersByRole[role].push(user);
    });

    // Clear existing options except "All Users"
    userFilter.innerHTML = '<option value="">All Users</option>';

    // Define role order for better UX
    const roleOrder = ['owner', 'csr', 'cleaner', 'guest_assistance', 'guest'];
    const roleLabels = {
        'owner': 'Owners',
        'csr': 'CSR Staff',
        'cleaner': 'Cleaners',
        'guest_assistance': 'Guest Assistance',
        'guest': 'Guests'
    };

    // Add users grouped by role
    roleOrder.forEach(role => {
        if (usersByRole[role] && usersByRole[role].length > 0) {
            // Add role group header
            const optgroup = document.createElement('optgroup');
            optgroup.label = roleLabels[role] || role.charAt(0).toUpperCase() + role.slice(1);
            userFilter.appendChild(optgroup);

            // Sort users alphabetically within each role
            usersByRole[role].sort((a, b) => a.name.localeCompare(b.name));

            // Add users in this role
            usersByRole[role].forEach(user => {
                const option = document.createElement('option');
                option.value = user.id;
                option.textContent = user.name;
                optgroup.appendChild(option);
            });
        }
    });

    // Add any remaining roles not in the predefined order
    Object.keys(usersByRole).forEach(role => {
        if (!roleOrder.includes(role)) {
            const optgroup = document.createElement('optgroup');
            optgroup.label = role.charAt(0).toUpperCase() + role.slice(1);
            userFilter.appendChild(optgroup);

            usersByRole[role].sort((a, b) => a.name.localeCompare(b.name));
            usersByRole[role].forEach(user => {
                const option = document.createElement('option');
                option.value = user.id;
                option.textContent = user.name;
                optgroup.appendChild(option);
            });
        }
    });
}

// Setup activity filters
function setupActivityFilters() {
    // Role filter
    const roleFilter = document.getElementById('activityRoleFilter');
    if (roleFilter) {
        roleFilter.addEventListener('change', function() {
            // When role filter changes, update user filter to show only users of that role
            const selectedRole = this.value;
            if (selectedRole) {
                filterUsersByRole(selectedRole);
            } else {
                // If no role selected, reload all users
                loadActivityLogs(); // This will reload the user filter with all users
            }
            loadActivityLogs();
        });
    }

    // User filter
    const userFilter = document.getElementById('activityUserFilter');
    if (userFilter) {
        userFilter.addEventListener('change', function() {
            loadActivityLogs();
        });
    }

    // Type filter
    const typeFilter = document.getElementById('activityTypeFilter');
    if (typeFilter) {
        typeFilter.addEventListener('change', function() {
            loadActivityLogs();
        });
    }

    // Date filter
    const dateFilter = document.getElementById('activityDateFilter');
    if (dateFilter) {
        dateFilter.addEventListener('change', function() {
            loadActivityLogs();
        });
    }
}

// Filter users by selected role
function filterUsersByRole(selectedRole) {
    const userFilter = document.getElementById('activityUserFilter');
    if (!userFilter) return;

    // Get all options and optgroups
    const allOptions = Array.from(userFilter.children);

    // Clear current selection
    userFilter.value = '';

    // Show only the "All Users" option and the selected role group
    allOptions.forEach(element => {
        if (element.tagName === 'OPTION' && element.value === '') {
            // Keep "All Users" option
            element.style.display = '';
        } else if (element.tagName === 'OPTGROUP') {
            // Show only the optgroup for the selected role
            const roleLabels = {
                'owner': 'Owners',
                'csr': 'CSR Staff',
                'cleaner': 'Cleaners',
                'guest_assistance': 'Guest Assistance',
                'guest': 'Guests'
            };

            if (element.label === roleLabels[selectedRole]) {
                element.style.display = '';
            } else {
                element.style.display = 'none';
            }
        }
    });
}

// Clear activity filters
function clearActivityFilters() {
    const roleFilter = document.getElementById('activityRoleFilter');
    const userFilter = document.getElementById('activityUserFilter');
    const typeFilter = document.getElementById('activityTypeFilter');
    const dateFilter = document.getElementById('activityDateFilter');

    console.log('🧹 Clearing activity filters...');

    if (roleFilter) {
        roleFilter.value = '';
        roleFilter.selectedIndex = 0;
    }
    if (userFilter) {
        userFilter.value = '';
        userFilter.selectedIndex = 0;
        // Show all user options when clearing filters
        Array.from(userFilter.children).forEach(element => {
            element.style.display = '';
        });
    }
    if (typeFilter) {
        typeFilter.value = '';
        typeFilter.selectedIndex = 0;
    }
    if (dateFilter) {
        dateFilter.value = '';
    }

    console.log('✅ Filters cleared, reloading activity logs...');

    // Reload activity logs with cleared filters
    loadActivityLogs();
}

// Refresh activity logs and sync with recent activities
function refreshActivityLogs() {
    console.log('🔄 Refreshing activity logs...');
    showSuccess('Refreshing activity logs...');

    // Refresh both activity logs and recent activities to keep them in sync
    loadActivityLogs();
    if (window.loadRecentActivities) {
        console.log('🔄 Also refreshing recent activities for sync...');
        loadRecentActivities();
    }
}

// Export activity logs (placeholder)
function exportActivityLogs() {
    console.log('Activity logs export functionality will be implemented.');
}

// Utility functions for activity logs
function formatActivityDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

function getActivityTypeBadge(actionType) {
    const badges = {
        'login': '<span class="px-2 py-1 bg-green-500 text-white rounded-full text-xs">Login</span>',
        'logout': '<span class="px-2 py-1 bg-gray-500 text-white rounded-full text-xs">Logout</span>',
        'booking_update': '<span class="px-2 py-1 bg-blue-500 text-white rounded-full text-xs">Booking</span>',
        'payment_verification': '<span class="px-2 py-1 bg-amber-500 text-white rounded-full text-xs">Payment</span>',
        'user_management': '<span class="px-2 py-1 bg-purple-500 text-white rounded-full text-xs">User Mgmt</span>',
        'cleaning_task': '<span class="px-2 py-1 bg-cyan-500 text-white rounded-full text-xs">Cleaning</span>',
        'guest_assistance': '<span class="px-2 py-1 bg-pink-500 text-white rounded-full text-xs">Guest Help</span>',
        'inventory_update': '<span class="px-2 py-1 bg-orange-500 text-white rounded-full text-xs">Inventory</span>'
    };
    return badges[actionType] || `<span class="px-2 py-1 bg-gray-500 text-white rounded-full text-xs">${actionType}</span>`;
}

function getActivityRoleBadge(role) {
    const normalizedRole = (role || '').toLowerCase();

    const badges = {
        'owner': '<span class="px-2 py-1 bg-amber-500 text-white rounded-full text-xs font-semibold">Owner</span>',
        'owner/admin': '<span class="px-2 py-1 bg-amber-500 text-white rounded-full text-xs font-semibold">Owner/Admin</span>',
        'csr': '<span class="px-2 py-1 bg-blue-500 text-white rounded-full text-xs font-semibold">CSR</span>',
        'csr staff': '<span class="px-2 py-1 bg-blue-500 text-white rounded-full text-xs font-semibold">CSR Staff</span>',
        'cleaner': '<span class="px-2 py-1 bg-green-500 text-white rounded-full text-xs font-semibold">Cleaner</span>',
        'guest assistance': '<span class="px-2 py-1 bg-purple-500 text-white rounded-full text-xs font-semibold">Guest Assistance</span>',
        'assistance': '<span class="px-2 py-1 bg-purple-500 text-white rounded-full text-xs font-semibold">Assistance</span>',
        'guest_assistance': '<span class="px-2 py-1 bg-purple-500 text-white rounded-full text-xs font-semibold">Guest Assistance</span>',
        'system': '<span class="px-2 py-1 bg-slate-500 text-white rounded-full text-xs font-semibold">System</span>'
    };

    return badges[normalizedRole] || `<span class="px-2 py-1 bg-gray-500 text-white rounded-full text-xs font-semibold">${role}</span>`;
}

// CSR Activity Management Functions

// Load all CSR activity data
async function loadCSRActivityData() {
    await Promise.all([
        loadCSRStats(),
        loadActiveCSRs(),
        loadRecentCSRActivities()
    ]);
}

// Load CSR statistics
async function loadCSRStats() {
    try {
        console.log('🔍 Loading CSR activity stats...');

        const today = new Date().toISOString().split('T')[0];

        // Get CSR login activities today
        const loginResponse = await fetch(`../php/api/recent_activities.php?action=recent&limit=100`);
        const loginResult = await loginResponse.json();

        // Get CSR booking activities today
        const bookingResponse = await fetch(`../php/api/recent_activities.php?action=recent&limit=100`);
        const bookingResult = await bookingResponse.json();

        // Get CSR payment activities today
        const paymentResponse = await fetch(`../php/api/recent_activities.php?action=recent&limit=100`);
        const paymentResult = await paymentResponse.json();

        // Count CSR-specific activities
        const csrLogins = loginResult.success ? loginResult.data.filter(log => log.user_role === 'CSR Staff' && log.action_type === 'login').length : 0;
        const csrBookingActions = bookingResult.success ? bookingResult.data.filter(log => log.user_role === 'CSR Staff' && log.action_type === 'booking_update').length : 0;
        const csrPaymentActions = paymentResult.success ? paymentResult.data.filter(log => log.user_role === 'CSR Staff' && log.action_type === 'payment_verification').length : 0;
        const csrTotalActions = csrLogins + csrBookingActions + csrPaymentActions;

        // Update UI
        document.getElementById('csrLoginsToday').textContent = csrLogins;
        document.getElementById('csrBookingActions').textContent = csrBookingActions;
        document.getElementById('csrPaymentActions').textContent = csrPaymentActions;
        document.getElementById('csrTotalActions').textContent = csrTotalActions;

        console.log('✅ CSR stats loaded successfully');

    } catch (error) {
        console.error('❌ Error loading CSR stats:', error);
        // Set defaults on error
        document.getElementById('csrLoginsToday').textContent = '0';
        document.getElementById('csrBookingActions').textContent = '0';
        document.getElementById('csrPaymentActions').textContent = '0';
        document.getElementById('csrTotalActions').textContent = '0';
    }
}

// Load active CSR users
async function loadActiveCSRs() {
    try {
        console.log('🔍 Loading active CSR users...');

        const today = new Date().toISOString().split('T')[0];

        // Get today's login activities for CSR users
        const response = await fetch(`../php/api/recent_activities.php?action=recent&limit=100`);
        const result = await response.json();

        const activeCSRList = document.getElementById('activeCSRList');
        if (!activeCSRList) return;

        if (result.success && result.data) {
            // Get unique CSR users who logged in today
            const csrUsers = new Map();
            result.data.forEach(log => {
                if (log.user_role === 'CSR Staff' && log.user && log.action_type === 'login') {
                    if (!csrUsers.has(log.user) || new Date(log.raw_timestamp) > new Date(csrUsers.get(log.user).lastLogin)) {
                        csrUsers.set(log.user, {
                            name: log.user,
                            lastLogin: log.raw_timestamp,
                            id: log.id
                        });
                    }
                }
            });

            if (csrUsers.size > 0) {
                let html = '';
                csrUsers.forEach(user => {
                    const lastLoginTime = formatActivityDate(user.lastLogin);
                    html += `
                        <div class="flex justify-between items-center">
                            <div>
                                <div class="text-white text-sm">${user.name}</div>
                                <div class="text-slate-400 text-xs">Last login: ${lastLoginTime}</div>
                            </div>
                            <div class="flex items-center">
                                <div class="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                                <span class="text-green-400 text-xs">Active</span>
                            </div>
                        </div>
                    `;
                });
                activeCSRList.innerHTML = html;
            } else {
                activeCSRList.innerHTML = '<div class="text-center text-slate-400 text-sm">No CSR staff active today</div>';
            }
        } else {
            activeCSRList.innerHTML = '<div class="text-center text-slate-400 text-sm">Unable to load active CSR staff</div>';
        }

        console.log('✅ Active CSR users loaded successfully');

    } catch (error) {
        console.error('❌ Error loading active CSR users:', error);
        const activeCSRList = document.getElementById('activeCSRList');
        if (activeCSRList) {
            activeCSRList.innerHTML = '<div class="text-center text-slate-400 text-sm">Error loading active CSR staff</div>';
        }
    }
}

// Load recent CSR activities
async function loadRecentCSRActivities() {
    try {
        console.log('🔍 Loading recent CSR activities...');

        // Get recent activities (last 50)
        const response = await fetch('../php/api/recent_activities.php?action=recent&limit=50');
        const result = await response.json();

        const recentActivitiesDiv = document.getElementById('recentCSRActivities');
        if (!recentActivitiesDiv) return;

        if (result.success && result.data) {
            // Show ALL staff activities, not just CSR
            const staffActivities = result.data.filter(log =>
                log.user_role && ['CSR Staff', 'Cleaner', 'Guest Assistance', 'Owner/Admin', 'System'].includes(log.user_role)
            );

            if (staffActivities.length > 0) {
                let html = '';
                html += `
                    <div class="flex items-center justify-between mb-4">
                        <h4 class="text-lg font-semibold text-white">Recent Staff Activities</h4>
                        <button onclick="clearActivityLogs()"
                                class="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm transition">
                            <i class="fas fa-trash mr-1"></i>Clear Logs
                        </button>
                    </div>
                `;

                staffActivities.slice(0, 15).forEach(activity => { // Show last 15 activities
                    const timeAgo = getTimeAgo(activity.created_at);
                    const actionIcon = getActionIcon(activity.action_type);
                    const roleInfo = getRoleInfo(activity.user_role);

                    html += `
                        <div class="flex items-start space-x-3 p-3 hover:bg-slate-600/30 rounded-lg border-l-2 ${roleInfo.borderColor} mb-2">
                            <div class="text-amber-400 mt-1 text-lg">${actionIcon}</div>
                            <div class="flex-1">
                                <div class="flex items-center space-x-2 mb-1">
                                    <span class="text-white font-medium">${activity.user_name || 'Unknown Staff'}</span>
                                    <span class="${roleInfo.badgeColor} px-2 py-0.5 rounded-full text-xs font-medium">
                                        ${roleInfo.label}
                                    </span>
                                </div>
                                <div class="text-slate-300 text-sm mb-1">${activity.description || activity.action_description || 'No description'}</div>
                                <div class="text-slate-400 text-xs">
                                    ${timeAgo} • ${activity.ip_address || 'Unknown IP'}
                                    ${activity.target_type ? ` • ${activity.target_type}: ${activity.target_id}` : ''}
                                </div>
                            </div>
                        </div>
                    `;
                });
                recentActivitiesDiv.innerHTML = html;
            } else {
                recentActivitiesDiv.innerHTML = '<div class="text-center text-slate-400 text-sm">No recent staff activities</div>';
            }
        } else {
            recentActivitiesDiv.innerHTML = '<div class="text-center text-slate-400 text-sm">Unable to load recent activities</div>';
        }

        console.log('✅ Recent CSR activities loaded successfully');

    } catch (error) {
        console.error('❌ Error loading recent CSR activities:', error);
        const recentActivitiesDiv = document.getElementById('recentCSRActivities');
        if (recentActivitiesDiv) {
            recentActivitiesDiv.innerHTML = '<div class="text-center text-slate-400 text-sm">Error loading recent activities</div>';
        }
    }
}

// Refresh functions
function refreshCSRStats() {
    console.log('🔄 Refreshing CSR statistics...');
    showSuccess('Refreshing CSR stats...');
    loadCSRStats();
}

function refreshActiveCSRs() {
    console.log('🔄 Refreshing active CSR list...');
    showSuccess('Refreshing active CSRs...');
    loadActiveCSRs();
}

function refreshRecentCSRActivities() {
    console.log('🔄 Refreshing recent CSR activities...');
    showSuccess('Refreshing recent activities...');
    loadRecentCSRActivities();
}

// Missing refresh function for Staff Data Overview
function refreshStaffData() {
    console.log('🔄 Refreshing staff data overview...');

    // Refresh CSR stats
    loadCSRStats();

    // Refresh active CSRs list
    loadActiveCSRs();

    // Refresh recent activities
    loadRecentCSRActivities();

    // Show success message
    showSuccess('Staff data overview refreshed successfully');

    console.log('✅ Staff data refresh completed');
}

// Make all refresh functions globally accessible
window.refreshGuestReports = refreshGuestReports;
window.refreshStaffData = refreshStaffData;
window.refreshCSRStats = refreshCSRStats;
window.refreshActiveCSRs = refreshActiveCSRs;
window.refreshRecentCSRActivities = refreshRecentCSRActivities;
window.refreshActivityLogs = refreshActivityLogs;
window.refreshHavens = refreshHavens;
window.refreshBackground = refreshBackground;

// Test function to verify all refresh buttons work
window.testAllRefreshButtons = function() {
    console.log('🧪 Testing all refresh buttons...');

    const refreshFunctions = [
        'refreshGuestReports',
        'refreshStaffData',
        'refreshCSRStats',
        'refreshActiveCSRs',
        'refreshRecentCSRActivities',
        'refreshActivityLogs',
        'refreshHavens',
        'refreshBackground'
    ];

    refreshFunctions.forEach(funcName => {
        if (typeof window[funcName] === 'function') {
            console.log(`✅ ${funcName} - Available`);
        } else {
            console.error(`❌ ${funcName} - Missing or not accessible`);
        }
    });

    console.log('🧪 Test complete! Check console for results.');
    showSuccess('All refresh functions tested - check console for details');
};

// Utility functions
function getTimeAgo(dateString) {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
}

function getActionIcon(actionType) {
    const icons = {
        'login': '<i class="fas fa-sign-in-alt"></i>',
        'logout': '<i class="fas fa-sign-out-alt"></i>',
        'booking_update': '<i class="fas fa-calendar-check"></i>',
        'payment_verification': '<i class="fas fa-credit-card"></i>',
        'user_management': '<i class="fas fa-users-cog"></i>',
        'cleaning_task': '<i class="fas fa-broom"></i>',
        'cleaning_completed': '<i class="fas fa-check-circle"></i>',
        'guest_assistance': '<i class="fas fa-concierge-bell"></i>',
        'inventory_update': '<i class="fas fa-boxes"></i>'
    };
    return icons[actionType] || '<i class="fas fa-circle"></i>';
}

function getActionDescription(actionType) {
    const descriptions = {
        'login': 'Logged into the system',
        'logout': 'Logged out of the system',
        'booking_update': 'Updated booking status',
        'payment_verification': 'Verified payment',
        'user_management': 'Managed user account',
        'cleaning_task': 'Performed cleaning task',
        'guest_assistance': 'Provided guest assistance',
        'inventory_update': 'Updated inventory'
    };
    return descriptions[actionType] || `Performed ${actionType} action`;
}

function getRoleInfo(role) {
    const roleConfigs = {
        'owner': {
            label: 'Owner',
            badgeColor: 'bg-purple-500 text-white',
            borderColor: 'border-purple-500'
        },
        'csr': {
            label: 'CSR',
            badgeColor: 'bg-green-500 text-white',
            borderColor: 'border-green-500'
        },
        'cleaner': {
            label: 'Cleaner',
            badgeColor: 'bg-blue-500 text-white',
            borderColor: 'border-blue-500'
        },
        'guest_assistance': {
            label: 'Guest Assist',
            badgeColor: 'bg-cyan-500 text-white',
            borderColor: 'border-cyan-500'
        }
    };
    return roleConfigs[role] || {
        label: role || 'Staff',
        badgeColor: 'bg-gray-500 text-white',
        borderColor: 'border-gray-500'
    };
}

async function clearActivityLogs() {
    if (!confirm('⚠️ Are you sure you want to clear all activity logs? This action cannot be undone.')) {
        return;
    }

    try {
        console.log('🔍 Clearing activity logs...');

        const response = await fetch('../php/api/activity_logger.php?action=clear', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}) // Clear all logs
        });

        const result = await response.json();

        if (result.success) {
            console.log('✅ Activity logs cleared successfully!');
            // Refresh the activity logs display
            loadRecentCSRActivities();
            loadActivityLogs();
        } else {
            console.log('❌ Failed to clear activity logs: ' + (result.message || 'Unknown error'));
        }

    } catch (error) {
        console.error('❌ Error clearing activity logs:', error);
        console.log('❌ Error clearing activity logs: ' + error.message);
    }
}

// showStaffTab function already handles accounts case above

// Function to refresh all activity displays when new activities are logged
function syncAllActivityDisplays() {
    console.log('🔄 Syncing all activity displays...');

    // Refresh recent activities
    if (window.loadRecentActivities) {
        loadRecentActivities();
    }

    // Refresh activity logs if the tab is visible or always refresh data
    if (window.loadActivityLogs) {
        loadActivityLogs();
    }
}

// Auto-refresh activities to keep them synchronized
function startActivityAutoRefresh() {
    // Refresh activities every 30 seconds to keep them in sync
    setInterval(() => {
        console.log('🔄 Auto-syncing activities...');

        // Only refresh if the page is visible (performance optimization)
        if (!document.hidden) {
            syncAllActivityDisplays();
        }
    }, 30000); // 30 seconds

    console.log('✅ Activity auto-refresh started (30-second interval)');
}

// Make functions globally accessible
window.loadOwnerUsersTable = loadOwnerUsersTable;
window.setupOwnerUserFilters = setupOwnerUserFilters;
window.clearOwnerUserFilters = clearOwnerUserFilters;
window.openCreateUserModal = openCreateUserModal;
window.closeOwnerModal = closeOwnerModal;
window.createUserFromOwner = createUserFromOwner;
window.editUserFromOwner = editUserFromOwner;
window.updateUserFromOwner = updateUserFromOwner;
window.deleteUserFromOwner = deleteUserFromOwner;
window.loadActivityLogs = loadActivityLogs;
window.setupActivityFilters = setupActivityFilters;
window.clearActivityFilters = clearActivityFilters;
window.refreshActivityLogs = refreshActivityLogs;
window.exportActivityLogs = exportActivityLogs;
window.loadCSRActivityData = loadCSRActivityData;
window.refreshCSRStats = refreshCSRStats;
window.refreshActiveCSRs = refreshActiveCSRs;
window.refreshRecentCSRActivities = refreshRecentCSRActivities;
window.clearActivityLogs = clearActivityLogs;
window.syncAllActivityDisplays = syncAllActivityDisplays;
window.startActivityAutoRefresh = startActivityAutoRefresh;

// Image Positioning Functions
let currentEditingFile = null;
let canvas = null;
let ctx = null;
let originalImage = null;
let scaledImageSize = { width: 0, height: 0 };
let imagePosition = { x: 0, y: 0 };
let isDragging = false;
let dragStart = null;
let cropMode = false;
let cropRect = { x: 50, y: 50, width: 200, height: 150 };

// Open image editor with selected file
function openImageEditor(file) {
    console.log('🖼️ Opening image editor for:', file.name);
    currentEditingFile = file;

    // Show the modal
    document.getElementById('imageEditorModal').classList.remove('hidden');

    // Load image into img element
    const reader = new FileReader();
    reader.onload = function(e) {
        const img = document.getElementById('cropImage');
        img.src = e.target.result;
        img.style.display = 'block';

        // Store original image for cropping
        originalImage = new Image();
        originalImage.onload = function() {
            console.log('✅ Image loaded:', originalImage.naturalWidth + 'x' + originalImage.naturalHeight);

            // Update info display
            document.getElementById('imageSize').textContent = originalImage.naturalWidth + ' × ' + originalImage.naturalHeight;
            document.getElementById('fileSize').textContent = formatFileSize(file.size);
        };
        originalImage.src = e.target.result;
    };
    reader.readAsDataURL(file);

    // Setup crop event listeners
    setupCropListeners();
}

// Setup crop event listeners
function setupCropListeners() {
    const cropBox = document.getElementById('cropBox');
    const handles = cropBox.querySelectorAll('[data-handle]');

    let isResizing = false;
    let isDragging = false;
    let currentHandle = null;
    let startPos = { x: 0, y: 0 };
    let startRect = { left: 0, top: 0, width: 0, height: 0 };

    // Handle start of drag/resize (mouse and touch)
    function handleStart(e) {
        const touch = e.touches ? e.touches[0] : e;

        if (e.target.dataset.handle) {
            // Resizing
            isResizing = true;
            currentHandle = e.target.dataset.handle;
        } else {
            // Dragging
            isDragging = true;
        }

        startPos.x = touch.clientX;
        startPos.y = touch.clientY;

        const rect = cropBox.getBoundingClientRect();
        const parentRect = document.getElementById('imageViewport').getBoundingClientRect();

        startRect.left = rect.left - parentRect.left;
        startRect.top = rect.top - parentRect.top;
        startRect.width = rect.width;
        startRect.height = rect.height;

        e.preventDefault();
    }

    // Add both mouse and touch event listeners
    cropBox.addEventListener('mousedown', handleStart);
    cropBox.addEventListener('touchstart', handleStart, { passive: false });

    // Handle move (mouse and touch)
    function handleMove(e) {
        if (!isResizing && !isDragging) return;

        const touch = e.touches ? e.touches[0] : e;
        const deltaX = touch.clientX - startPos.x;
        const deltaY = touch.clientY - startPos.y;

        if (isDragging) {
            // Move the crop box
            const viewport = document.getElementById('imageViewport');
            const viewportWidth = viewport.offsetWidth;
            const viewportHeight = viewport.offsetHeight;

            const newLeft = Math.max(0, Math.min(viewportWidth - startRect.width, startRect.left + deltaX));
            const newTop = Math.max(0, Math.min(viewportHeight - startRect.height, startRect.top + deltaY));

            cropBox.style.left = newLeft + 'px';
            cropBox.style.top = newTop + 'px';
        } else if (isResizing) {
            // Resize the crop box
            let newLeft = startRect.left;
            let newTop = startRect.top;
            let newWidth = startRect.width;
            let newHeight = startRect.height;

            switch (currentHandle) {
                case 'nw':
                    newLeft = startRect.left + deltaX;
                    newTop = startRect.top + deltaY;
                    newWidth = startRect.width - deltaX;
                    newHeight = startRect.height - deltaY;
                    break;
                case 'ne':
                    newTop = startRect.top + deltaY;
                    newWidth = startRect.width + deltaX;
                    newHeight = startRect.height - deltaY;
                    break;
                case 'sw':
                    newLeft = startRect.left + deltaX;
                    newWidth = startRect.width - deltaX;
                    newHeight = startRect.height + deltaY;
                    break;
                case 'se':
                    newWidth = startRect.width + deltaX;
                    newHeight = startRect.height + deltaY;
                    break;
                case 'n':
                    newTop = startRect.top + deltaY;
                    newHeight = startRect.height - deltaY;
                    break;
                case 's':
                    newHeight = startRect.height + deltaY;
                    break;
                case 'w':
                    newLeft = startRect.left + deltaX;
                    newWidth = startRect.width - deltaX;
                    break;
                case 'e':
                    newWidth = startRect.width + deltaX;
                    break;
            }

            // Constrain to bounds
            const viewport = document.getElementById('imageViewport');
            const viewportWidth = viewport.offsetWidth;
            const viewportHeight = viewport.offsetHeight;

            newLeft = Math.max(0, newLeft);
            newTop = Math.max(0, newTop);
            newWidth = Math.max(50, Math.min(viewportWidth - newLeft, newWidth));
            newHeight = Math.max(50, Math.min(viewportHeight - newTop, newHeight));

            cropBox.style.left = newLeft + 'px';
            cropBox.style.top = newTop + 'px';
            cropBox.style.width = newWidth + 'px';
            cropBox.style.height = newHeight + 'px';
        }
    }

    // Add move event listeners for both mouse and touch
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('touchmove', handleMove, { passive: false });

    // Handle end of drag/resize (mouse and touch)
    function handleEnd() {
        isResizing = false;
        isDragging = false;
        currentHandle = null;
    }

    document.addEventListener('mouseup', handleEnd);
    document.addEventListener('touchend', handleEnd);
}

// Format file size for display
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Accept positioned image and add to haven
async function acceptEditedImage() {
    console.log('🎯 acceptEditedImage() called');

    if (!currentEditingFile) {
        console.log('No image file selected');
        return;
    }

    try {
        console.log('🔄 Processing image...');

        // Get cropped or full image based on crop mode
        const base64 = applyCrop();

        if (!base64) {
            console.log('Failed to process image');
            return;
        }

        console.log('📏 Processed image base64 size:', base64.length, 'characters');

        // Create new image object
        const newImage = {
            id: Date.now().toString(),
            name: currentEditingFile.name,
            data: base64,
            size: Math.round(base64.length * 0.75), // Approximate file size from base64
            uploaded_at: new Date().toISOString(),
            positioned: true,
            originalSize: currentEditingFile.size
        };

        console.log('🖼️ Positioned image object:', {
            id: newImage.id,
            name: newImage.name,
            dataSize: newImage.data.length,
            originalSize: newImage.originalSize,
            newSize: newImage.size
        });

        // Add to haven images
        currentHavenImages.push(newImage);
        console.log('✅ Image added to array. Total images now:', currentHavenImages.length);
        console.log('📊 Current image IDs:', currentHavenImages.map(img => img.id));

        // Check total size
        const totalSize = JSON.stringify(currentHavenImages).length;
        console.log('📏 Total JSON size of all images:', totalSize, 'characters');
        if (totalSize > 16000000) { // 16MB warning (MySQL longtext limit is ~4GB but practical limit is lower)
            console.warn('⚠️ WARNING: Total image data is very large (' + (totalSize/1000000).toFixed(2) + 'MB). This might cause issues.');
        }

        renderHavenImages();

        // Close editor
        closeImageEditor();

        // Show save reminder
        console.log('💡 Positioned image added. Remember to click "Save Changes" to persist to database.');

    } catch (error) {
        console.error('Error processing positioned image:', error);
        console.log('Error processing positioned image');
    }
}

// Close image editor
function closeImageEditor() {
    document.getElementById('imageEditorModal').classList.add('hidden');
    currentEditingFile = null;
    canvas = null;
    ctx = null;
    originalImage = null;
    scaledImageSize = { width: 0, height: 0 };
    imagePosition = { x: 0, y: 0 };
    isDragging = false;
    dragStart = null;
}

// Enable crop mode
function enableCropMode() {
    cropMode = true;
    document.getElementById('cropOverlay').classList.remove('hidden');
    document.getElementById('enableCropBtn').classList.add('hidden');
    document.getElementById('disableCropBtn').classList.remove('hidden');

    // Initialize crop box with responsive dimensions
    const viewport = document.getElementById('imageViewport');
    const viewportWidth = viewport.offsetWidth;
    const viewportHeight = viewport.offsetHeight;

    const cropBox = document.getElementById('cropBox');
    // Set crop box to 75% of viewport size, centered
    const cropWidth = viewportWidth * 0.75;
    const cropHeight = viewportHeight * 0.8;
    const cropLeft = (viewportWidth - cropWidth) / 2;
    const cropTop = (viewportHeight - cropHeight) / 2;

    cropBox.style.left = cropLeft + 'px';
    cropBox.style.top = cropTop + 'px';
    cropBox.style.width = cropWidth + 'px';
    cropBox.style.height = cropHeight + 'px';

    console.log('🔲 Crop mode enabled with dimensions:', cropWidth, 'x', cropHeight);
}

// Disable crop mode
function disableCropMode() {
    cropMode = false;
    document.getElementById('cropOverlay').classList.add('hidden');
    document.getElementById('enableCropBtn').classList.remove('hidden');
    document.getElementById('disableCropBtn').classList.add('hidden');
    console.log('❌ Crop mode disabled');
}

// Apply crop (called when accepting image)
function applyCrop() {
    if (!originalImage) {
        console.log('No image loaded');
        return null;
    }

    // Create canvas for cropping
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (cropMode) {
        // Get crop box dimensions
        const cropBox = document.getElementById('cropBox');
        const cropLeft = parseInt(cropBox.style.left) || 100;
        const cropTop = parseInt(cropBox.style.top) || 80;
        const cropWidth = parseInt(cropBox.style.width) || 300;
        const cropHeight = parseInt(cropBox.style.height) || 240;

        // Calculate image scale and position
        const viewport = document.getElementById('imageViewport');
        const viewportWidth = viewport.offsetWidth;
        const viewportHeight = viewport.offsetHeight;

        const imageAspect = originalImage.naturalWidth / originalImage.naturalHeight;
        const viewportAspect = viewportWidth / viewportHeight;

        let imageDisplayWidth, imageDisplayHeight, imageX, imageY;

        if (imageAspect > viewportAspect) {
            // Image is wider than viewport
            imageDisplayWidth = viewportWidth;
            imageDisplayHeight = viewportWidth / imageAspect;
            imageX = 0;
            imageY = (viewportHeight - imageDisplayHeight) / 2;
        } else {
            // Image is taller than viewport
            imageDisplayHeight = viewportHeight;
            imageDisplayWidth = viewportHeight * imageAspect;
            imageX = (viewportWidth - imageDisplayWidth) / 2;
            imageY = 0;
        }

        // Calculate crop area in original image coordinates
        const scaleX = originalImage.naturalWidth / imageDisplayWidth;
        const scaleY = originalImage.naturalHeight / imageDisplayHeight;

        const cropXInImage = (cropLeft - imageX) * scaleX;
        const cropYInImage = (cropTop - imageY) * scaleY;
        const cropWidthInImage = cropWidth * scaleX;
        const cropHeightInImage = cropHeight * scaleY;

        // Set canvas size to the actual cropped area in original image resolution (maintains quality)
        canvas.width = Math.min(cropWidthInImage, originalImage.naturalWidth - Math.max(0, cropXInImage));
        canvas.height = Math.min(cropHeightInImage, originalImage.naturalHeight - Math.max(0, cropYInImage));

        // Draw cropped portion at original resolution (no scaling down)
        ctx.drawImage(
            originalImage,
            Math.max(0, cropXInImage),
            Math.max(0, cropYInImage),
            canvas.width,
            canvas.height,
            0, 0, canvas.width, canvas.height
        );
    } else {
        // No crop mode - return full image at original resolution
        canvas.width = originalImage.naturalWidth;
        canvas.height = originalImage.naturalHeight;
        ctx.drawImage(originalImage, 0, 0);
    }

    return canvas.toDataURL('image/jpeg', 0.9);
}

// Make functions global
window.openImageEditor = openImageEditor;
window.closeImageEditor = closeImageEditor;
window.acceptEditedImage = acceptEditedImage;
window.enableCropMode = enableCropMode;
window.disableCropMode = disableCropMode;

// Test function to ensure buttons work
window.testCrop = function() {
    console.log('🧪 Test crop function called');
    console.log('Crop function is working!');
};

// ====== REAL ACTIVITY DATA LOADING ======

// Load recent activities from database
async function loadRecentActivities() {
    try {
        console.log("🔄 Loading recent activities from database...");

        const response = await fetch("../php/api/recent_activities.php?action=recent&limit=10");

        if (!response.ok) {
            console.error("❌ HTTP Error:", response.status, response.statusText);
            showFallbackActivities();
            return;
        }

        const result = await response.json();
        console.log("📥 API Response:", result);

        if (result.success && result.data) {
            displayRecentActivities(result.data);
            console.log("✅ Recent activities loaded:", result.data.length, "activities");

            // Sync with activity logs - only if the activity logs tab is currently visible
            const activityTab = document.getElementById('activityStaffTab');
            if (activityTab && activityTab.classList.contains('active') && window.loadActivityLogs) {
                console.log("🔄 Syncing with activity logs...");
                loadActivityLogs();
            }
        } else {
            console.error("❌ Failed to load recent activities:", result.message);
            showFallbackActivities();
        }

    } catch (error) {
        console.error("❌ Error loading recent activities:", error);
        showFallbackActivities();
    }
}

// Display recent activities from the logs API (same format as Activity Logs tab)
function displayRecentActivitiesFromLogs(logs) {
    const container = document.getElementById("recentActivity");

    if (!container) {
        console.error("❌ Recent activities container not found");
        return;
    }

    // Clear any existing static content first
    console.log("🔄 Clearing existing activity content...");
    container.innerHTML = "";

    if (logs.length === 0) {
        container.innerHTML = `
            <tr>
                <td colspan="5" class="p-4 text-center text-slate-400 text-sm">
                    No recent activities found
                </td>
            </tr>
        `;
        return;
    }

    container.innerHTML = logs.map(log => {
        // Handle the current API response format - only 5 columns are returned
        const id = log.col1 || log.id || '';
        const userId = log.col2 || log.user_id || '';
        const actionType = log.col3 || log.action_type || '';
        const actionDescription = log.col4 || log.action_description || '';

        // Debug logging
        if (actionType === 'payment_verification' || actionType === 'booking_update') {
            console.log('📋 Activity:', { actionType, actionDescription });
        }
        const targetType = log.col5 || log.target_type || '';

        // Default values for missing data
        const targetId = '';
        const createdAt = new Date().toISOString(); // Current time as fallback
        const userName = 'System User';
        const userRole = 'system';

        return `
        <tr class="hover:bg-slate-600/30 transition-colors" title="${createdAt}">
            <td class="p-4 text-slate-300">${formatActivityTime(createdAt)}</td>
            <td class="p-4 text-white">${formatActivityAction(actionType, actionDescription)}</td>
            <td class="p-4">
                <div class="text-slate-300">${userName}</div>
                <div class="text-slate-400 text-xs">${formatUserRole(userRole)}</div>
            </td>
            <td class="p-4 text-slate-300">${formatActivityDetails(targetType, targetId, actionDescription)}</td>
            <td class="p-4">
                <span class="${getStatusClasses(actionType, actionDescription)} px-3 py-1 rounded-full text-xs font-semibold">
                    ${getActivityStatus(actionType, actionDescription)}
                </span>
            </td>
        </tr>
        `;
    }).join("");

    console.log("✅ Recent activities displayed:", logs.length, "activities");
}

// Display recent activities in the dashboard (legacy function for compatibility)
function displayRecentActivities(activities) {
    const container = document.getElementById("recentActivity");

    if (!container) {
        console.error("❌ Recent activities container not found");
        return;
    }

    // Clear any existing static content first
    console.log("🔄 Clearing existing activity content...");
    container.innerHTML = "";

    if (activities.length === 0) {
        container.innerHTML = `
            <tr>
                <td colspan="5" class="p-4 text-center text-slate-400 text-sm">
                    No recent activities found
                </td>
            </tr>
        `;
        return;
    }

    container.innerHTML = activities.map(activity => {
        // Get role-based color
        const roleColor = getRoleColor(activity.user_role);

        return `
        <tr class="hover:bg-slate-600/30 transition-colors border-l-4 ${roleColor.border}" title="${activity.full_timestamp}">
            <td class="p-2 md:p-4 text-slate-300 text-xs md:text-sm whitespace-nowrap">${activity.time}</td>
            <td class="p-2 md:p-4 text-white text-xs md:text-sm whitespace-nowrap">${activity.action}</td>
            <td class="p-2 md:p-4">
                <div class="text-slate-300 text-xs md:text-sm whitespace-nowrap">${activity.user}</div>
                <div class="${roleColor.text} text-xs font-semibold whitespace-nowrap">${activity.user_role}</div>
            </td>
            <td class="p-2 md:p-4 text-slate-300 text-xs md:text-sm whitespace-nowrap">${activity.details}</td>
            <td class="p-2 md:p-4">
                <span class="${getStatusStyle(activity.status)} px-2 md:px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">
                    ${activity.status}
                </span>
            </td>
        </tr>
        `;
    }).join("");

    console.log("📊 Displayed", activities.length, "recent activities");
}

// Get status styling
function getStatusStyle(status) {
    const statusStyles = {
        "Active": "bg-green-100 text-green-800",
        "Completed": "bg-blue-100 text-blue-800",
        "Pending": "bg-yellow-100 text-yellow-800",
        "Approved": "bg-green-100 text-green-800",
        "Rejected": "bg-red-100 text-red-800",
        "Resolved": "bg-purple-100 text-purple-800",
        "Updated": "bg-amber-100 text-amber-800",
        "Verified": "bg-cyan-100 text-cyan-800"
    };

    return statusStyles[status] || "bg-slate-100 text-slate-800";
}

// Get role-based color coding
function getRoleColor(role) {
    const normalizedRole = (role || '').toLowerCase();

    const roleColors = {
        'owner': { border: 'border-amber-500', text: 'text-amber-400' },
        'owner/admin': { border: 'border-amber-500', text: 'text-amber-400' },
        'csr': { border: 'border-blue-500', text: 'text-blue-400' },
        'csr staff': { border: 'border-blue-500', text: 'text-blue-400' },
        'cleaner': { border: 'border-green-500', text: 'text-green-400' },
        'guest assistance': { border: 'border-purple-500', text: 'text-purple-400' },
        'assistance': { border: 'border-purple-500', text: 'text-purple-400' },
        'system': { border: 'border-slate-500', text: 'text-slate-400' }
    };

    return roleColors[normalizedRole] || { border: 'border-slate-600', text: 'text-slate-400' };
}

// Get status classes based on action type and description
function getStatusClasses(actionType, actionDescription = '') {
    const status = getActivityStatus(actionType, actionDescription);
    return getStatusStyle(status);
}

// Show fallback message when no real data available
function showFallbackActivities() {
    const container = document.getElementById("recentActivity");

    if (!container) return;

    container.innerHTML = `
        <tr>
            <td colspan="5" class="p-4 text-center text-slate-400 text-sm">
                <i class="fas fa-info-circle mb-2 block"></i>
                <div>No recent activities available.</div>
                <div class="text-xs mt-1">Activities will appear here as staff use the system.</div>
            </td>
        </tr>
    `;
}

// Helper functions for formatting activity data
function formatActivityTime(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

function formatActivityAction(actionType, description) {
    const actionMap = {
        'login': 'Staff Login',
        'logout': 'Staff Logout',
        'booking_update': 'Booking Update',
        'payment_verification': 'Payment Verified',
        'user_management': 'User Management',
        'cleaning_task': 'Cleaning Task',
        'cleaning_completed': 'Cleaned',
        'guest_assistance': 'Guest Assistance',
        'inventory_update': 'Inventory Update'
    };

    const baseAction = actionMap[actionType] || actionType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());

    // Extract specific action from description if available
    if (description) {
        if (description.includes('approved')) return 'Booking Approved';
        if (description.includes('rejected')) return 'Booking Rejected';
        if (description.includes('verified')) return 'Payment Verified';
        if (description.includes('Completed CSR-assigned cleaning') || description.includes('Completed checkout cleaning')) return 'Cleaned';
        if (description.includes('completed')) return 'Task Completed';
        if (description.includes('created')) return 'Account Created';
        if (description.includes('updated')) return 'Record Updated';
    }

    return baseAction;
}

function formatUserRole(role) {
    const roleMap = {
        'owner': 'Owner/Admin',
        'csr': 'CSR Staff',
        'cleaner': 'Cleaner',
        'guest_assistance': 'Guest Assistance',
        'assistance': 'Guest Assistance',
        'system': 'System'
    };

    return roleMap[role] || role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
}

function formatActivityDetails(targetType, targetId, description) {
    if (targetType && targetId) {
        switch (targetType) {
            case 'booking':
                return "Booking #" + targetId;
            case 'payment':
                return "Payment #" + targetId;
            case 'user':
                return "User ID " + targetId;
            case 'task':
                return "Task #" + targetId;
            case 'ticket':
                return "Ticket #" + targetId;
            case 'inventory':
                return "Item #" + targetId;
            default:
                return targetId;
        }
    }

    // Extract meaningful details from description
    if (description) {
        if (description.includes('Haven')) {
            const match = description.match(/Haven (\d+|[A-Z]+\d*)/i);
            if (match) return match[0];
        }

        if (description.includes('BK')) {
            const match = description.match(/BK\d+/);
            if (match) return match[0];
        }

        // Return truncated description as fallback
        return description.length > 30 ? description.substring(0, 30) + '...' : description;
    }

    return 'N/A';
}

function getActivityStatus(actionType, actionDescription = '') {
    // Check description for rejected/approved keywords (works for both payment and booking)
    const descLower = actionDescription.toLowerCase();

    console.log('🔍 getActivityStatus called:', { actionType, actionDescription, descLower });

    if (descLower.includes('rejected') || descLower.includes('reject')) {
        console.log('✅ Returning: Rejected');
        return 'Rejected';
    }

    if (descLower.includes('approved') || descLower.includes('approve')) {
        console.log('✅ Returning: Approved');
        return 'Approved';
    }

    // For payment verification specifically
    if (actionType === 'payment_verification') {
        return 'Verified';
    }

    const statusMap = {
        'login': 'Active',
        'logout': 'Completed',
        'booking_update': 'Pending',
        'user_management': 'Completed',
        'cleaning_task': 'Completed',
        'guest_assistance': 'Resolved',
        'inventory_update': 'Updated'
    };

    const status = statusMap[actionType] || 'Completed';
    console.log('✅ Returning from statusMap:', status);
    return status;
}

// Make functions globally available
window.loadRecentActivities = loadRecentActivities;
window.displayRecentActivities = displayRecentActivities;
window.displayRecentActivitiesFromLogs = displayRecentActivitiesFromLogs;

console.log("✅ Recent activities functions loaded");

// ========================
// HAVEN MANAGEMENT FUNCTIONS
// ========================

// Create Add Haven Modal dynamically if not found
function createAddHavenModalDynamically() {
    console.log('🔧 Creating Add Haven modal dynamically...');

    try {
        const modal = document.createElement('div');
        modal.id = 'addHavenModal';
        modal.className = 'fixed inset-0 modal-overlay hidden z-50 flex items-center justify-center';

        modal.innerHTML = `
            <div class="modal-content rounded-2xl p-8 max-w-2xl w-full m-4 max-h-[90vh] overflow-y-auto">
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-2xl font-bold text-white">Add New Haven</h2>
                    <button onclick="closeModal('addHavenModal')" class="text-slate-400 hover:text-white transition">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>

                <form id="addHavenForm" class="space-y-6">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm font-medium text-slate-300 mb-2">Haven Name *</label>
                            <input type="text" name="name" required class="form-input w-full px-4 py-3 rounded-xl text-white" placeholder="e.g., Haven 10">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-slate-300 mb-2">Tower *</label>
                            <select name="tower" required class="form-input w-full px-4 py-3 rounded-xl text-white">
                                <option value="">Select Tower</option>
                                <option value="Tower A">Tower A</option>
                                <option value="Tower D">Tower D</option>
                            </select>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm font-medium text-slate-300 mb-2">Floor *</label>
                            <input type="text" name="floor" required class="form-input w-full px-4 py-3 rounded-xl text-white" placeholder="e.g., 5th Floor">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-slate-300 mb-2">View *</label>
                            <select name="view" required class="form-input w-full px-4 py-3 rounded-xl text-white">
                                <option value="">Select View</option>
                                <option value="City View">City View</option>
                                <option value="Pool View">Pool View</option>
                                <option value="Garden View">Garden View</option>
                                <option value="Sea View">Sea View</option>
                            </select>
                        </div>
                    </div>

                    <div class="space-y-4">
                        <h3 class="text-lg font-semibold text-white">Rate Structure</h3>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label class="block text-sm font-medium text-slate-300 mb-2">6 Hours Rate (₱) *</label>
                                <input type="number" name="weekday_rate_6h" required min="0" step="50" class="form-input w-full px-4 py-3 rounded-xl text-white" placeholder="999" value="999">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-slate-300 mb-2">10 Hours Rate (₱) *</label>
                                <input type="number" name="weekday_rate_10h" required min="0" step="50" class="form-input w-full px-4 py-3 rounded-xl text-white" placeholder="1599" value="1599">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-slate-300 mb-2">21 Hours Weekday (₱) *</label>
                                <input type="number" name="weekday_rate_21h" required min="0" step="50" class="form-input w-full px-4 py-3 rounded-xl text-white" placeholder="1799" value="1799">
                            </div>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-1 gap-4">
                            <div>
                                <label class="block text-sm font-medium text-slate-300 mb-2">21 Hours Weekend (Fri-Sat) (₱) *</label>
                                <input type="number" name="weekend_rate_21h" required min="0" step="50" class="form-input w-full px-4 py-3 rounded-xl text-white" placeholder="1999" value="1999">
                            </div>
                        </div>
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-slate-300 mb-2">Description</label>
                        <textarea name="description" rows="3" class="form-input w-full px-4 py-3 rounded-xl text-white" placeholder="Optional description of the haven..."></textarea>
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-slate-300 mb-2">Amenities</label>
                        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="WiFi" class="mr-2" checked>
                                <i class="fas fa-wifi mr-1 text-blue-400"></i>WiFi
                            </label>
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="Netflix" class="mr-2" checked>
                                <i class="fab fa-netflix mr-1 text-red-500"></i>Netflix
                            </label>
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="PS4" class="mr-2">
                                <i class="fab fa-playstation mr-1 text-blue-500"></i>PS4
                            </label>
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="Glow Bed" class="mr-2">
                                <i class="fas fa-bed mr-1 text-yellow-400"></i>Glow Bed
                            </label>
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="Air Conditioning" class="mr-2" checked>
                                <i class="fas fa-snowflake mr-1 text-cyan-400"></i>Air Conditioning
                            </label>
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="Kitchen" class="mr-2">
                                <i class="fas fa-utensils mr-1 text-orange-400"></i>Kitchen
                            </label>
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="Balcony" class="mr-2">
                                <i class="fas fa-building mr-1 text-green-400"></i>Balcony
                            </label>
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="TV" class="mr-2" checked>
                                <i class="fas fa-tv mr-1 text-purple-400"></i>TV
                            </label>
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="Pool Access" class="mr-2" checked>
                                <i class="fas fa-swimming-pool mr-1 text-blue-400"></i>Pool Access
                            </label>
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="Parking" class="mr-2">
                                <i class="fas fa-car mr-1 text-gray-400"></i>Parking
                            </label>
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="Washer/Dryer" class="mr-2">
                                <i class="fas fa-tshirt mr-1 text-indigo-400"></i>Washer/Dryer
                            </label>
                            <label class="flex items-center text-slate-300">
                                <input type="checkbox" name="amenities" value="Towels" class="mr-2">
                                <i class="fas fa-bath mr-1 text-teal-400"></i>Towels
                            </label>
                        </div>
                    </div>

                    <div class="flex justify-end space-x-4">
                        <button type="button" onclick="closeModal('addHavenModal')"
                                class="px-6 py-3 bg-gray-600 text-white rounded-xl hover:bg-gray-700 transition">
                            Cancel
                        </button>
                        <button type="submit" class="px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-xl transition">
                            <i class="fas fa-plus mr-2"></i>Add Haven
                        </button>
                    </div>
                </form>
            </div>
        `;

        // Append to body
        document.body.appendChild(modal);

        console.log('✅ Modal created dynamically and added to DOM');
        return modal;

    } catch (error) {
        console.error('❌ Failed to create modal dynamically:', error);
        return null;
    }
}

// Open Add Haven Modal
function openAddHavenModal() {
    console.log('🏠 Opening Add Haven Modal...');

    // Wait for DOM to be ready if not already
    if (document.readyState !== 'complete') {
        console.log('⏳ DOM not ready, waiting...');
        setTimeout(() => openAddHavenModal(), 100);
        return;
    }

    try {
        console.log('🔍 Searching for modal in DOM...');
        console.log('🔍 Total elements in DOM:', document.querySelectorAll('*').length);

        // Multiple strategies to find the modal
        let modal = document.getElementById('addHavenModal');

        if (!modal) {
            // Try alternative search methods
            modal = document.querySelector('#addHavenModal');
            console.log('🔍 QuerySelector result:', modal ? 'Found' : 'Still not found');
        }

        if (!modal) {
            // Search by class or other attributes
            modal = document.querySelector('[id="addHavenModal"]');
            console.log('🔍 Attribute search result:', modal ? 'Found' : 'Still not found');
        }

        if (!modal) {
            console.error('❌ Add Haven modal not found in DOM after multiple search attempts');
            console.log('🔍 Available modal IDs:', Array.from(document.querySelectorAll('[id*="Modal"]')).map(el => el.id));

            // Try to create the modal dynamically as a fallback
            console.log('🔧 Attempting to create modal dynamically...');
            modal = createAddHavenModalDynamically();

            if (!modal) {
                alert('Error: Add Haven modal not found and could not be created. Please refresh the page and try again.');
                return;
            }
        }

        console.log('✅ Modal found:', modal.id, 'Classes:', modal.className);

        // Check if modal has proper structure
        const modalContent = modal.querySelector('.modal-content');
        if (!modalContent) {
            console.warn('⚠️ Modal content not found, modal might have structural issues');
        }

        // Reset form first
        const form = document.getElementById('addHavenForm');
        if (form) {
            form.reset();
            console.log('✅ Form reset successfully');
        } else {
            console.warn('⚠️ Form not found inside modal');
        }

        // Ensure event listeners are set up
        setupHavenFormListeners();

        // Open the modal
        console.log('🚀 Attempting to open modal...');
        openModal('addHavenModal');

        console.log('✅ Modal opened successfully');

    } catch (error) {
        console.error('❌ Error opening Add Haven modal:', error);
        console.error('❌ Error stack:', error.stack);
        alert('Error opening modal: ' + error.message);
    }
}

// Toggle Haven Maintenance Mode
async function toggleMaintenanceMode(havenId, havenName, currentStatus) {
    console.log('🔧 Toggling maintenance mode for haven:', havenId, havenName, 'Current status:', currentStatus);

    const isCurrentlyMaintenance = currentStatus === 'maintenance';
    const newStatus = isCurrentlyMaintenance ? 'available' : 'maintenance';
    const action = isCurrentlyMaintenance ? 'removing from maintenance' : 'setting to maintenance';

    // Show confirmation dialog
    const confirmed = confirm(`Are you sure you want to ${action.toLowerCase()} "${havenName}"?\n\n${isCurrentlyMaintenance ?
        'This will make the haven available for booking again.' :
        'This will prevent guests from booking this haven until maintenance is complete.'}`);

    if (!confirmed) {
        console.log('🚫 Maintenance toggle cancelled by user');
        return;
    }

    try {
        console.log(`🔧 ${action} for haven ID:`, havenId);

        const response = await fetch('../php/api/havens.php?action=update_status', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                haven_id: havenId,
                status: newStatus
            })
        });

        const result = await response.json();

        if (result.success) {
            console.log('✅ Haven maintenance status updated successfully');

            // Log activity
            if (window.activityLogger) {
                await window.activityLogger.logActivity(
                    'inventory_update',
                    `${isCurrentlyMaintenance ? 'Removed' : 'Set'} haven "${havenName}" ${isCurrentlyMaintenance ? 'from' : 'to'} maintenance mode`,
                    'haven',
                    havenId,
                    { status: currentStatus },
                    { status: newStatus }
                );
            }

            alert(`Haven "${havenName}" ${isCurrentlyMaintenance ? 'removed from maintenance mode' : 'set to maintenance mode'} successfully!`);

            // Refresh havens display
            if (typeof refreshHavens === 'function') {
                refreshHavens();
            }
        } else {
            console.error('❌ Failed to update haven maintenance status:', result.message);
            alert('Error updating haven status: ' + result.message);
        }
    } catch (error) {
        console.error('❌ Error updating haven maintenance status:', error);
        alert('Error updating haven status: ' + error.message);
    }
}

// Delete Haven directly (called from individual haven cards)
async function deleteHaven(havenId, havenName) {
    console.log('🗑️ Deleting haven:', havenId, havenName);

    // Show confirmation dialog
    const confirmed = confirm(`Are you sure you want to delete "${havenName}"?\n\nThis action cannot be undone and will remove:\n• All associated bookings\n• Payment records\n• Cleaning tasks\n• Haven images and data`);

    if (!confirmed) {
        console.log('🚫 Deletion cancelled by user');
        return;
    }

    try {
        console.log('🗑️ Sending delete request for haven ID:', havenId);

        const response = await fetch('../php/api/havens.php?action=delete', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ haven_id: havenId })
        });

        const result = await response.json();

        if (result.success) {
            console.log('✅ Haven deleted successfully');

            // Log activity
            if (window.activityLogger) {
                await window.activityLogger.logActivity(
                    'inventory_update',
                    `Deleted haven: ${havenName}`,
                    'haven',
                    havenId,
                    { name: havenName },
                    null
                );
            }

            alert(`Haven "${havenName}" deleted successfully!`);

            // Refresh havens display
            await loadHavens();

            // Also refresh dropdown if needed
            if (typeof loadHavensToDropdown === 'function') {
                await loadHavensToDropdown();
            }
        } else {
            console.error('❌ Failed to delete haven:', result.message);
            alert('Error deleting haven: ' + result.message);
        }
    } catch (error) {
        console.error('❌ Error deleting haven:', error);
        alert('Error deleting haven: ' + error.message);
    }
}

// Open Delete Haven Modal (keeping for backward compatibility if needed)
function openDeleteHavenModal() {
    console.log('🗑️ Opening Delete Haven Modal...');

    // Load available havens for deletion
    loadHavensForDeletion();

    openModal('deleteHavenModal');
}

// Load havens for deletion dropdown
async function loadHavensForDeletion() {
    try {
        console.log('📋 Loading havens for deletion...');

        // Only show active havens (soft delete - data retained but not displayed)
        const cacheBuster = Date.now() + '_' + Math.random();
        const response = await fetch('../php/api/havens.php?action=list&include_deleted=false&nocache=' + cacheBuster, {
            headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache'
            }
        });
        const result = await response.json();

        const select = document.getElementById('deleteHavenSelect');
        if (!select) return;

        // Clear existing options except the first one
        select.innerHTML = '<option value="">Choose a haven...</option>';

        if (result.success && result.havens) {
            // Filter out deleted havens
            const activeHavens = result.havens.filter(haven => haven.status !== 'deleted');
            activeHavens.forEach(haven => {
                const option = document.createElement('option');
                option.value = haven.id;
                option.textContent = `${haven.name} (${haven.tower}, ${haven.floor})`;
                option.dataset.haven = JSON.stringify(haven);
                select.appendChild(option);
            });

            console.log(`✅ Loaded ${activeHavens.length} active havens for deletion`);
        } else {
            console.error('❌ Failed to load havens:', result.message);
        }
    } catch (error) {
        console.error('❌ Error loading havens for deletion:', error);
    }
}

// Handle Add Haven Form Submission
function setupHavenFormListeners() {
    const addHavenForm = document.getElementById('addHavenForm');
    if (addHavenForm && !addHavenForm.hasEventListener) {
        addHavenForm.hasEventListener = true; // Prevent multiple listeners
        addHavenForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            console.log('💾 Submitting Add Haven form...');

            try {
                const formData = new FormData(addHavenForm);

                // Collect amenities
                const amenities = [];
                const amenityCheckboxes = addHavenForm.querySelectorAll('input[name="amenities"]:checked');
                amenityCheckboxes.forEach(checkbox => {
                    amenities.push(checkbox.value);
                });

                // Get current user information (owner)
                const currentUser = sessionStorage.getItem('staff_user') || localStorage.getItem('staycation_user');
                const userData = currentUser ? JSON.parse(currentUser) : null;
                const ownerId = userData ? userData.id : null;
                const ownerName = userData ? (userData.name || 'Owner') : 'Owner';

                // Prepare data with owner information
                const havenData = {
                    name: formData.get('name'),
                    tower: formData.get('tower'),
                    floor: formData.get('floor'),
                    view_type: formData.get('view'),
                    weekday_rate_6h: parseFloat(formData.get('weekday_rate_6h')) || 999,
                    weekday_rate_10h: parseFloat(formData.get('weekday_rate_10h')) || 1599,
                    weekday_rate_21h: parseFloat(formData.get('weekday_rate_21h')) || 1799,
                    weekend_rate_21h: parseFloat(formData.get('weekend_rate_21h')) || 1999,
                    description: formData.get('description') || '',
                    amenities: amenities,
                    owner_id: ownerId,
                    owner_name: ownerName
                };

                console.log('📤 Sending haven data with owner:', havenData);

                const response = await fetch('../php/api/havens.php?action=create', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(havenData)
                });

                const result = await response.json();

                if (result.success) {
                    console.log('✅ Haven added successfully');

                    // Log activity
                    if (window.activityLogger) {
                        await window.activityLogger.logActivity(
                            'inventory_update',
                            `Added new haven: ${havenData.name}`,
                            'haven',
                            result.haven_id,
                            null,
                            havenData
                        );
                    }

                    alert('Haven added successfully!');
                    closeModal('addHavenModal');

                    // Refresh havens display
                    if (typeof refreshHavens === 'function') {
                        refreshHavens();
                    }
                } else {
                    console.error('❌ Failed to add haven:', result.message);
                    alert('Error adding haven: ' + result.message);
                }
            } catch (error) {
                console.error('❌ Error adding haven:', error);
                alert('Error adding haven: ' + error.message);
            }
        });
    }

    const deleteHavenForm = document.getElementById('deleteHavenForm');
    if (deleteHavenForm) {
        deleteHavenForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            console.log('🗑️ Submitting Delete Haven form...');

            try {
                const formData = new FormData(deleteHavenForm);
                const havenId = formData.get('havenId');

                if (!havenId) {
                    alert('Please select a haven to delete');
                    return;
                }

                // Get haven details for logging
                const select = document.getElementById('deleteHavenSelect');
                const selectedOption = select.querySelector(`option[value="${havenId}"]`);
                let havenData = null;

                if (selectedOption && selectedOption.dataset.haven) {
                    havenData = JSON.parse(selectedOption.dataset.haven);
                }

                console.log('🗑️ Deleting haven ID:', havenId, 'Data:', havenData);

                const response = await fetch('../php/api/havens.php?action=delete', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ haven_id: havenId })
                });

                const result = await response.json();

                if (result.success) {
                    console.log('✅ Haven deleted successfully');

                    // Log activity
                    if (window.activityLogger && havenData) {
                        await window.activityLogger.logActivity(
                            'inventory_update',
                            `Deleted haven: ${havenData.name}`,
                            'haven',
                            havenId,
                            havenData,
                            null
                        );
                    }

                    alert('Haven deleted successfully!');
                    closeModal('deleteHavenModal');

                    // Refresh havens display
                    if (typeof refreshHavens === 'function') {
                        refreshHavens();
                    }
                } else {
                    console.error('❌ Failed to delete haven:', result.message);
                    alert('Error deleting haven: ' + result.message);
                }
            } catch (error) {
                console.error('❌ Error deleting haven:', error);
                alert('Error deleting haven: ' + error.message);
            }
        });
    }

    // Handle haven selection for deletion preview
    const deleteHavenSelect = document.getElementById('deleteHavenSelect');
    if (deleteHavenSelect) {
        deleteHavenSelect.addEventListener('change', function() {
            const selectedOption = this.options[this.selectedIndex];
            const infoDiv = document.getElementById('selectedHavenInfo');
            const detailsDiv = document.getElementById('havenDetailsDisplay');

            if (selectedOption.value && selectedOption.dataset.haven) {
                const haven = JSON.parse(selectedOption.dataset.haven);

                detailsDiv.innerHTML = `
                    <div><strong>Name:</strong> ${haven.name}</div>
                    <div><strong>Location:</strong> ${haven.tower}, ${haven.floor}</div>
                    <div><strong>View:</strong> ${haven.view || 'N/A'}</div>
                    <div><strong>Weekday Rate:</strong> ₱${haven.weekday_rate || 'N/A'}</div>
                    <div><strong>Weekend Rate:</strong> ₱${haven.weekend_rate || 'N/A'}</div>
                `;

                infoDiv.classList.remove('hidden');
            } else {
                infoDiv.classList.add('hidden');
            }
        });
    }
}

// Initialize form listeners when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    setupHavenFormListeners();
});

// Make functions globally available
window.openAddHavenModal = openAddHavenModal;
window.toggleMaintenanceMode = toggleMaintenanceMode;
window.deleteHaven = deleteHaven;
window.openDeleteHavenModal = openDeleteHavenModal;
window.loadHavensForDeletion = loadHavensForDeletion;

console.log("✅ Haven management functions loaded");

// Debug: Test modal existence on load
setTimeout(() => {
    console.log("🧪 Testing modal existence...");
    console.log("🧪 Document ready state:", document.readyState);
    console.log("🧪 Total elements in document:", document.querySelectorAll('*').length);

    const modal = document.getElementById('addHavenModal');
    console.log("🧪 addHavenModal found:", !!modal);

    if (modal) {
        console.log("🧪 Modal classes:", modal.className);
        console.log("🧪 Modal structure valid:", !!modal.querySelector('.modal-content'));
        console.log("🧪 Modal parent:", modal.parentElement?.tagName);
    } else {
        // Search for the modal in different ways
        console.log("🧪 Searching with querySelector:");
        const modalByQuery = document.querySelector('#addHavenModal');
        console.log("🧪 Found by querySelector:", !!modalByQuery);

        console.log("🧪 All elements with 'Modal' in ID:");
        const allModals = document.querySelectorAll('[id*="Modal"]');
        allModals.forEach(el => console.log("🧪 Found modal:", el.id, el.tagName));

        console.log("🧪 Searching in entire document:");
        const textSearch = document.documentElement.innerHTML.includes('addHavenModal');
        console.log("🧪 'addHavenModal' found in HTML:", textSearch);
    }

    console.log("🧪 openAddHavenModal function available:", typeof window.openAddHavenModal);

    // Test if we can create the modal manually
    if (!modal) {
        console.log("🧪 Attempting to create modal element for testing...");
        const testModal = document.createElement('div');
        testModal.id = 'addHavenModal-test';
        testModal.innerHTML = '<div>Test Modal</div>';
        document.body.appendChild(testModal);
        const foundTest = document.getElementById('addHavenModal-test');
        console.log("🧪 Test modal creation successful:", !!foundTest);
        if (foundTest) foundTest.remove();
    }
}, 2000);

// ===========================================
// BLOCKED DATES MANAGEMENT
// ===========================================

// Store blocked dates for current haven
let currentHavenBlockedDates = [];

// Load blocked dates for a haven
async function loadBlockedDates(havenId) {
    try {
        const response = await fetch(`/php/api/havens.php?action=blocked_dates&haven_id=${havenId}`);
        const result = await response.json();

        if (result.success) {
            currentHavenBlockedDates = result.blocked_dates || [];
            renderBlockedDatesList();
        } else {
            console.error('Failed to load blocked dates:', result.message);
            currentHavenBlockedDates = [];
            renderBlockedDatesList();
        }
    } catch (error) {
        console.error('Error loading blocked dates:', error);
        currentHavenBlockedDates = [];
        renderBlockedDatesList();
    }
}

// Add blocked date range
window.addBlockedDateRange = async function() {
    const fromDate = document.getElementById('blockDateFrom').value;
    const toDate = document.getElementById('blockDateTo').value;
    const reason = document.getElementById('blockReason')?.value || '';

    if (!fromDate || !toDate) {
        alert('Please select both from and to dates');
        return;
    }

    if (new Date(fromDate) > new Date(toDate)) {
        alert('From date must be before or equal to To date');
        return;
    }

    if (!currentHavenId) {
        alert('No haven selected');
        return;
    }

    try {
        // Save to database
        const response = await fetch('/php/api/havens.php?action=block_dates', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                haven_id: currentHavenId,
                start_date: fromDate,
                end_date: toDate,
                reason: reason
            })
        });

        const result = await response.json();

        if (result.success) {
            // Reload blocked dates from database
            await loadBlockedDates(currentHavenId);

            // Clear inputs
            document.getElementById('blockDateFrom').value = '';
            document.getElementById('blockDateTo').value = '';
            if (document.getElementById('blockReason')) {
                document.getElementById('blockReason').value = '';
            }

            showSuccess('Date range blocked successfully');
        } else {
            alert('Failed to block dates: ' + result.message);
        }
    } catch (error) {
        console.error('Error blocking dates:', error);
        alert('An error occurred while blocking dates');
    }
};

// Remove blocked date range (unblock)
window.removeBlockedDateRange = async function(blockId) {
    if (!confirm('Remove this blocked date range? This will make these dates available for booking again.')) {
        return;
    }

    try {
        const response = await fetch('/php/api/havens.php?action=unblock_dates', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                block_id: blockId
            })
        });

        const result = await response.json();

        if (result.success) {
            // Reload blocked dates from database
            await loadBlockedDates(currentHavenId);
            showSuccess('Date range unblocked successfully');
        } else {
            alert('Failed to unblock dates: ' + result.message);
        }
    } catch (error) {
        console.error('Error unblocking dates:', error);
        alert('An error occurred while unblocking dates');
    }
};

// Render blocked dates list
function renderBlockedDatesList() {
    const list = document.getElementById('blockedDatesList');

    if (!list) {
        console.error('blockedDatesList element not found');
        return;
    }

    if (currentHavenBlockedDates.length === 0) {
        list.innerHTML = '<div class="text-slate-400 text-sm italic">No blocked dates yet</div>';
        return;
    }

    list.innerHTML = currentHavenBlockedDates.map((range) => `
        <div class="flex items-center justify-between bg-slate-800/50 border border-red-500/30 rounded-lg p-3">
            <div class="flex-1">
                <div class="flex items-center space-x-3 text-white">
                    <i class="fas fa-calendar-times text-red-400"></i>
                    <span>${formatDate(range.start_date)} → ${formatDate(range.end_date)}</span>
                </div>
                ${range.reason ? `<div class="text-slate-400 text-xs mt-1 ml-7">${range.reason}</div>` : ''}
            </div>
            <button onclick="removeBlockedDateRange(${range.id})"
                    class="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded transition ml-3 text-sm">
                <i class="fas fa-unlock mr-1"></i>Unblock
            </button>
        </div>
    `).join('');
}

// Format date for display
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Load inventory data from CSR inventory system
async function loadOwnerInventoryData() {
    try {
        const response = await fetch('../php/api/inventory.php?action=list');
        const result = await response.json();

        if (result.success && result.inventory) {
            updateInventoryDisplay(result.inventory);
        } else {
            console.error('Failed to load inventory:', result.message);
        }
    } catch (error) {
        console.error('Error loading inventory:', error);
    }
}

// Update inventory display with real data
function updateInventoryDisplay(inventory) {
    // Calculate stock levels
    const critical = inventory.filter(item => item.status === 'critical' || item.status === 'out_of_stock').length;
    const low = inventory.filter(item => item.status === 'low').length;
    const good = inventory.filter(item => item.status === 'good').length;

    // Update Stock Levels section
    const stockLevelsHTML = `
        <div class="flex justify-between items-center">
            <span class="text-slate-300 text-sm">Critical Stock</span>
            <span class="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-semibold">${critical}</span>
        </div>
        <div class="flex justify-between items-center">
            <span class="text-slate-300 text-sm">Low Stock</span>
            <span class="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-semibold">${low}</span>
        </div>
        <div class="flex justify-between items-center">
            <span class="text-slate-300 text-sm">Well Stocked</span>
            <span class="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-semibold">${good}</span>
        </div>
    `;

    const stockLevelsContainer = document.getElementById('stockLevelsContainer');
    if (stockLevelsContainer) {
        stockLevelsContainer.innerHTML = stockLevelsHTML;
    }

    // Update total badge
    const totalBadge = document.getElementById('inventoryTotalBadge');
    if (totalBadge) {
        totalBadge.textContent = `${inventory.length} item${inventory.length !== 1 ? 's' : ''}`;
    }

    // Display inventory items list (like CSR dashboard)
    const inventoryListHTML = inventory.map(item => {
        const statusColors = {
            'good': { bg: 'bg-green-100', text: 'text-green-800', label: 'In Stock' },
            'low': { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Low Stock' },
            'critical': { bg: 'bg-red-100', text: 'text-red-800', label: 'Critical' },
            'out_of_stock': { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Out of Stock' }
        };

        const status = statusColors[item.status] || statusColors['good'];

        const iconColors = {
            'Amenity kits': { bg: 'bg-yellow-100', icon: 'fas fa-gift', color: 'text-yellow-600' },
            'Amenity Kits': { bg: 'bg-yellow-100', icon: 'fas fa-gift', color: 'text-yellow-600' }
        };

        const iconStyle = iconColors[item.item_name] || { bg: 'bg-blue-100', icon: 'fas fa-box', color: 'text-blue-600' };

        return `
            <div class="stock-item flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 md:p-4 bg-slate-700/30 rounded-lg border border-slate-600/50 gap-3" data-id="${item.id}" data-name="${item.item_name}">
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
                        <button onclick="editOwnerInventoryItem(${item.id})" class="bg-amber-500 hover:bg-amber-600 text-white px-2 py-1.5 md:py-1 rounded text-xs transition" title="Edit Item">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="deleteOwnerInventoryItem(${item.id})" class="bg-red-500 hover:bg-red-600 text-white px-2 py-1.5 md:py-1 rounded text-xs transition" title="Delete Item">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    const inventoryList = document.getElementById('ownerInventoryList');
    if (inventoryList) {
        inventoryList.innerHTML = inventoryListHTML || `
            <div class="text-center text-slate-400 text-sm py-8">
                <i class="fas fa-inbox text-4xl mb-3"></i>
                <p>No inventory items found</p>
            </div>
        `;
    }

    // Update Critical Items section
    const criticalItems = inventory.filter(item =>
        item.status === 'critical' || item.status === 'low' || item.status === 'out_of_stock'
    ).slice(0, 5);

    let criticalItemsHTML;
    if (criticalItems.length > 0) {
        criticalItemsHTML = criticalItems.map(item => {
            const statusClass = item.status === 'critical' || item.status === 'out_of_stock'
                ? 'bg-red-100 text-red-800'
                : 'bg-yellow-100 text-yellow-800';

            return `
                <div class="flex justify-between items-center">
                    <span class="text-slate-300 text-sm">${item.item_name}</span>
                    <span class="${statusClass} px-2 py-1 rounded-full text-xs font-semibold">${item.current_stock} ${item.unit_type}</span>
                </div>
            `;
        }).join('');
    } else {
        criticalItemsHTML = `
            <div class="text-center text-slate-400 text-sm py-2">
                <i class="fas fa-check-circle mr-1"></i>All items well stocked
            </div>
        `;
    }

    const criticalItemsContainer = document.getElementById('criticalItemsContainer');
    if (criticalItemsContainer) {
        criticalItemsContainer.innerHTML = criticalItemsHTML;
    }
}


// Owner inventory management functions
function openOwnerAddStockModal() {
    openModal('addStockModal');
}

async function editOwnerInventoryItem(itemId) {
    try {
        const response = await fetch('../php/api/inventory.php?action=list');
        const result = await response.json();

        if (result.success) {
            const item = result.inventory.find(inv => inv.id == itemId);
            if (item) {
                // Populate edit form
                const form = document.getElementById('editStockForm');
                form.item_id.value = item.id;
                form.edit_item_name.value = item.item_name;
                form.edit_category.value = item.category;
                form.edit_current_stock.value = item.current_stock;
                form.edit_minimum_stock.value = item.minimum_stock;
                form.edit_unit_type.value = item.unit_type;

                openModal('editStockModal');
            }
        }
    } catch (error) {
        console.error('Error loading item:', error);
        alert('Failed to load item details');
    }
}

async function deleteOwnerInventoryItem(itemId) {
    if (!confirm(`Are you sure you want to delete "${itemName}"?`)) {
        return;
    }

    try {
        const response = await fetch(`../php/api/inventory.php?action=delete&item_id=${itemId}`, {
            method: 'DELETE'
        });
        const result = await response.json();

        if (result.success) {
            showSuccess('Item deleted successfully');
            loadOwnerInventoryData(); // Reload inventory
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error deleting item:', error);
        alert('Failed to delete item');
    }
}


// Owner inventory add/update functions
async function ownerAddInventoryItem(event) {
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
            showSuccess('Item added successfully');
            form.reset();
            closeModal('addStockModal');
            loadOwnerInventoryData();
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error adding item:', error);
        alert('Failed to add item');
    }
}

async function ownerUpdateInventoryItem(event) {
    event.preventDefault();
    const form = event.target;
    const itemId = form.item_id.value;
    const data = {
        item_name: form.edit_item_name.value,
        category: form.edit_category.value,
        current_stock: parseInt(form.edit_current_stock.value),
        minimum_stock: parseInt(form.edit_minimum_stock.value),
        unit_type: form.edit_unit_type.value
    };

    try {
        const response = await fetch(`../php/api/inventory.php?action=update&item_id=${itemId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();

        if (result.success) {
            showSuccess('Item updated successfully');
            closeModal('editStockModal');
            loadOwnerInventoryData();
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error updating item:', error);
        alert('Failed to update item');
    }
}

// ==========================================
// ACCOUNT APPROVAL FUNCTIONS
// ==========================================

// Load pending approvals
async function loadPendingApprovals() {
    console.log('📋 Loading pending approvals...');

    const tableBody = document.getElementById('pendingApprovalsTable');
    const loadingDiv = document.getElementById('approvalsLoading');
    const emptyDiv = document.getElementById('approvalsEmpty');

    if (!tableBody) return;

    // Show loading
    if (loadingDiv) loadingDiv.classList.remove('hidden');
    if (emptyDiv) emptyDiv.classList.add('hidden');
    tableBody.innerHTML = '';

    try {
        const response = await fetch('../php/api/approvals.php?action=get_pending');
        const result = await response.json();

        if (loadingDiv) loadingDiv.classList.add('hidden');

        if (result.success && result.users && result.users.length > 0) {
            console.log(`✅ Found ${result.users.length} pending approvals`);

            // Update badge count
            updateApprovalsBadge(result.users.length);

            result.users.forEach(user => {
                const row = document.createElement('tr');
                row.className = 'hover:bg-slate-700/50 border-b border-slate-700/50';
                row.innerHTML = `
                    <td class="py-2 md:py-3 px-2 md:px-4 text-white font-mono text-xs md:text-sm">${user.id}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4 text-white text-xs md:text-sm">${user.full_name}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4 text-slate-300 text-xs md:text-sm break-all">${user.email}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4 text-slate-300 text-xs md:text-sm hidden md:table-cell">${user.phone || 'N/A'}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4">${getOwnerRoleBadge(user.role)}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4 text-slate-300 text-xs md:text-sm hidden lg:table-cell">${formatOwnerDate(user.created_at)}</td>
                    <td class="py-2 md:py-3 px-2 md:px-4">
                        <div class="flex flex-col md:flex-row gap-1 md:space-x-2">
                            <button onclick="approveAccount(${user.id})"
                                    class="bg-green-500 hover:bg-green-600 text-white px-2 md:px-3 py-1 rounded text-xs md:text-sm transition whitespace-nowrap">
                                <i class="fas fa-check md:mr-1"></i><span class="hidden md:inline">Approve</span>
                            </button>
                            <button onclick="rejectAccount(${user.id})"
                                    class="bg-red-500 hover:bg-red-600 text-white px-2 md:px-3 py-1 rounded text-xs md:text-sm transition whitespace-nowrap">
                                <i class="fas fa-times md:mr-1"></i><span class="hidden md:inline">Reject</span>
                            </button>
                        </div>
                    </td>
                `;
                tableBody.appendChild(row);
            });
        } else {
            // Show empty state
            if (emptyDiv) emptyDiv.classList.remove('hidden');
            updateApprovalsBadge(0);
        }

    } catch (error) {
        console.error('❌ Error loading pending approvals:', error);
        if (loadingDiv) loadingDiv.classList.add('hidden');
        tableBody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-slate-400">Error loading pending approvals</td></tr>';
    }
}

// Update the badge count for pending approvals
function updateApprovalsBadge(count) {
    const badge = document.getElementById('pendingApprovalsBadge');
    if (badge) {
        if (count > 0) {
            badge.textContent = count;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }
}

// Approve an account
async function approveAccount(userId) {
    if (!confirm('Are you sure you want to approve this account?')) return;

    try {
        console.log('✅ Approving account:', userId);
        const response = await fetch('../php/api/approvals.php?action=approve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId })
        });

        const result = await response.json();

        if (result.success) {
            showSuccess('Account approved successfully');
            loadPendingApprovals(); // Refresh the list
            loadOwnerUsersTable(); // Refresh the accounts table
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error approving account:', error);
        alert('Failed to approve account');
    }
}

// Reject an account
async function rejectAccount(userId) {
    if (!confirm('Are you sure you want to reject this account? This will delete the account.')) return;

    try {
        console.log('❌ Rejecting account:', userId);
        const response = await fetch('../php/api/approvals.php?action=reject', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId })
        });

        const result = await response.json();

        if (result.success) {
            showSuccess('Account rejected and deleted');
            loadPendingApprovals(); // Refresh the list
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error rejecting account:', error);
        alert('Failed to reject account');
    }
}

// Load pending approvals count on dashboard load
async function loadPendingApprovalsCount() {
    try {
        const response = await fetch('../php/api/approvals.php?action=get_pending');
        const result = await response.json();

        if (result.success && result.users) {
            updateApprovalsBadge(result.users.length);
        }
    } catch (error) {
        console.error('Error loading pending approvals count:', error);
    }
}
