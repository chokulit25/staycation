// Cleaner Dashboard Modals - Total Rooms Cleaned & Pending Rooms

let currentCleanedTab = 'today';
let allCleanedTasks = [];
let allPendingTasks = [];

// ==================== TOTAL ROOMS CLEANED MODAL ====================

// Open Total Rooms Modal
window.openTotalRoomsModal = async function() {
    const modal = document.getElementById('totalRoomsModal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        currentCleanedTab = 'today';
        await loadCleanedRooms();
    }
};

// Close Total Rooms Modal
window.closeTotalRoomsModal = function(event) {
    if (!event || event.target.id === 'totalRoomsModal') {
        const modal = document.getElementById('totalRoomsModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    }
};

// Switch tabs in Total Rooms Modal
window.switchCleanedTab = function(tab) {
    currentCleanedTab = tab;

    // Update tab styles
    const todayTab = document.getElementById('todayCleanedTab');
    const allTab = document.getElementById('allCleanedTab');

    if (tab === 'today') {
        todayTab.classList.remove('bg-gray-200', 'text-gray-600');
        todayTab.classList.add('bg-white', 'text-amber-600', 'border-b-2', 'border-amber-600');
        allTab.classList.remove('bg-white', 'text-amber-600', 'border-b-2', 'border-amber-600');
        allTab.classList.add('bg-gray-200', 'text-gray-600');

        document.getElementById('todayCleanedGrid').classList.remove('hidden');
        document.getElementById('allCleanedGrid').classList.add('hidden');
    } else {
        allTab.classList.remove('bg-gray-200', 'text-gray-600');
        allTab.classList.add('bg-white', 'text-amber-600', 'border-b-2', 'border-amber-600');
        todayTab.classList.remove('bg-white', 'text-amber-600', 'border-b-2', 'border-amber-600');
        todayTab.classList.add('bg-gray-200', 'text-gray-600');

        document.getElementById('todayCleanedGrid').classList.add('hidden');
        document.getElementById('allCleanedGrid').classList.remove('hidden');

        renderAllCleanedRooms();
    }
};

// Load cleaned rooms data
async function loadCleanedRooms() {
    try {
        console.log('🔍 Loading cleaned rooms...');

        // Get current user ID from session
        const sessionData = sessionStorage.getItem('staff_user');
        let cleanerId = null;
        if (sessionData) {
            try {
                const user = JSON.parse(sessionData);
                cleanerId = user.id;
            } catch (e) {
                console.error('Error parsing user data:', e);
            }
        }

        // Fetch completed tasks filtered by cleaner ID
        const url = cleanerId
            ? `../php/api/cleaner.php?action=get_completed_tasks&cleaner_id=${cleanerId}`
            : '../php/api/cleaner.php?action=get_completed_tasks';
        console.log('📡 Fetching with URL:', url);

        const response = await fetch(url);
        const result = await response.json();
        console.log('📊 Cleaned rooms response:', result);

        if (result.success) {
            allCleanedTasks = result.tasks || [];
            renderTodayCleanedRooms();
        } else {
            console.error('❌ Failed to load cleaned rooms:', result.message);
            console.error('Error details:', result);
        }
    } catch (error) {
        console.error('❌ Error loading cleaned rooms:', error);
    }
}

// Render today's cleaned rooms
function renderTodayCleanedRooms() {
    const grid = document.getElementById('todayCleanedGrid');
    if (!grid) return;

    const today = new Date().toISOString().split('T')[0];
    const todayTasks = allCleanedTasks.filter(task => {
        const taskDate = task.completed_at?.split(' ')[0];
        return taskDate === today;
    });

    if (todayTasks.length === 0) {
        grid.innerHTML = `
            <div class="text-center py-12 text-gray-400">
                <i class="fas fa-calendar-day text-5xl mb-4"></i>
                <p>No rooms cleaned today</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = todayTasks.map(task => `
        <div class="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl p-4 md:p-6">
            <div class="flex flex-col sm:flex-row justify-between items-start gap-3 mb-4">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 md:w-12 md:h-12 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                        <i class="fas fa-check text-white text-lg md:text-xl"></i>
                    </div>
                    <div>
                        <h4 class="font-bold text-lg md:text-xl text-gray-800">${task.haven_name || 'Room'}</h4>
                        <p class="text-xs md:text-sm text-gray-600">${task.tower || ''} - Floor ${task.floor || ''}</p>
                    </div>
                </div>
                <div class="flex flex-col items-start sm:items-end w-full sm:w-auto">
                    <div class="text-xs md:text-sm text-gray-600">Completed</div>
                    <div class="font-semibold text-green-600 text-sm md:text-base">${formatTime(task.completed_at)}</div>
                </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-4 text-xs md:text-sm">
                <div>
                    <span class="text-gray-600">Check-out:</span>
                    <span class="font-semibold ml-2">${task.check_out_date ? formatDate(task.check_out_date) : 'N/A'}</span>
                </div>
                <div>
                    <span class="text-gray-600">Guest:</span>
                    <span class="font-semibold ml-2">${task.guest_name || 'N/A'}</span>
                </div>
            </div>
            <div class="mt-2 md:mt-3 pt-2 md:pt-3 border-t border-green-200 text-xs md:text-sm">
                <span class="text-gray-600">Cleaner:</span>
                <span class="font-semibold ml-2 text-green-700">${task.cleaner_name || 'N/A'}</span>
            </div>
        </div>
    `).join('');
}

// Render all cleaned rooms
function renderAllCleanedRooms() {
    const grid = document.getElementById('allCleanedResultsGrid');
    if (!grid) return;

    if (allCleanedTasks.length === 0) {
        grid.innerHTML = `
            <div class="text-center py-12 text-gray-400">
                <i class="fas fa-check-circle text-5xl mb-4"></i>
                <p>No completed cleaning tasks</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = allCleanedTasks.map(task => `
        <div class="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl p-6">
            <div class="flex justify-between items-start mb-4">
                <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center">
                        <i class="fas fa-broom text-white text-xl"></i>
                    </div>
                    <div>
                        <h4 class="font-bold text-xl text-gray-800">${task.haven_name || 'Room'}</h4>
                        <p class="text-sm text-gray-600">${task.tower || ''} - Floor ${task.floor || ''}</p>
                    </div>
                </div>
                <div class="text-right flex flex-col items-end gap-2">
                    <span class="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-semibold">
                        <i class="fas fa-check mr-1"></i>Completed
                    </span>
                    ${task.task_type === 'checkout' ? '<span class="text-xs text-blue-600 font-semibold">Checkout Cleaning</span>' : '<span class="text-xs text-purple-600 font-semibold">General Cleaning</span>'}
                </div>
            </div>
            <div class="space-y-2 text-sm">
                <div class="flex items-center">
                    <i class="fas fa-calendar-check text-amber-500 mr-2 w-5"></i>
                    <span class="text-gray-600">Completed:</span>
                    <span class="font-semibold ml-2">${formatDateTime(task.completed_at)}</span>
                </div>
                ${task.guest_name ? `
                <div class="flex items-center">
                    <i class="fas fa-user text-blue-500 mr-2 w-5"></i>
                    <span class="text-gray-600">Guest:</span>
                    <span class="font-semibold ml-2">${task.guest_name}</span>
                </div>
                ` : ''}
                ${task.assigned_by_csr_name ? `
                <div class="flex items-center">
                    <i class="fas fa-user-tie text-purple-500 mr-2 w-5"></i>
                    <span class="text-gray-600">Assigned by:</span>
                    <span class="font-semibold ml-2">${task.assigned_by_csr_name}</span>
                </div>
                ` : ''}
            </div>
        </div>
    `).join('');
}

// Filter cleaned rooms by date
window.filterCleanedByDate = function() {
    const dateInput = document.getElementById('cleanedDateFilter');
    if (!dateInput || !dateInput.value) {
        alert('Please select a date');
        return;
    }

    const selectedDate = dateInput.value;
    const filteredTasks = allCleanedTasks.filter(task => {
        const taskDate = task.completed_at?.split(' ')[0];
        return taskDate === selectedDate;
    });

    const grid = document.getElementById('allCleanedResultsGrid');
    if (!grid) return;

    if (filteredTasks.length === 0) {
        grid.innerHTML = `
            <div class="text-center py-12 text-gray-400">
                <i class="fas fa-calendar-times text-5xl mb-4"></i>
                <p>No rooms cleaned on ${formatDate(selectedDate)}</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = filteredTasks.map(task => `
        <div class="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl p-6">
            <div class="flex justify-between items-start mb-4">
                <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center">
                        <i class="fas fa-broom text-white text-xl"></i>
                    </div>
                    <div>
                        <h4 class="font-bold text-xl text-gray-800">${task.haven_name || 'Room'}</h4>
                        <p class="text-sm text-gray-600">${task.tower || ''} - Floor ${task.floor || ''}</p>
                    </div>
                </div>
                <div class="text-right flex flex-col items-end gap-2">
                    <span class="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-semibold">
                        <i class="fas fa-check mr-1"></i>Completed
                    </span>
                    ${task.task_type === 'checkout' ? '<span class="text-xs text-blue-600 font-semibold">Checkout Cleaning</span>' : '<span class="text-xs text-purple-600 font-semibold">General Cleaning</span>'}
                </div>
            </div>
            <div class="space-y-2 text-sm">
                <div class="flex items-center">
                    <i class="fas fa-calendar-check text-amber-500 mr-2 w-5"></i>
                    <span class="text-gray-600">Completed:</span>
                    <span class="font-semibold ml-2">${formatDateTime(task.completed_at)}</span>
                </div>
                ${task.guest_name ? `
                <div class="flex items-center">
                    <i class="fas fa-user text-blue-500 mr-2 w-5"></i>
                    <span class="text-gray-600">Guest:</span>
                    <span class="font-semibold ml-2">${task.guest_name}</span>
                </div>
                ` : ''}
                ${task.assigned_by_csr_name ? `
                <div class="flex items-center">
                    <i class="fas fa-user-tie text-purple-500 mr-2 w-5"></i>
                    <span class="text-gray-600">Assigned by:</span>
                    <span class="font-semibold ml-2">${task.assigned_by_csr_name}</span>
                </div>
                ` : ''}
            </div>
        </div>
    `).join('');
};

// Clear date filter
window.clearCleanedDateFilter = function() {
    document.getElementById('cleanedDateFilter').value = '';
    renderAllCleanedRooms();
};

// ==================== PENDING ROOMS MODAL ====================

// Open Pending Rooms Modal
window.openPendingRoomsModal = async function() {
    const modal = document.getElementById('pendingRoomsModal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        await loadPendingRooms();
    }
};

// Close Pending Rooms Modal
window.closePendingRoomsModal = function(event) {
    if (!event || event.target.id === 'pendingRoomsModal') {
        const modal = document.getElementById('pendingRoomsModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    }
};

// Load pending rooms
async function loadPendingRooms() {
    try {
        const response = await fetch('../php/api/cleaner.php?action=get_cleaning_tasks');
        const result = await response.json();

        if (result.success) {
            allPendingTasks = result.tasks || [];
            renderPendingRooms();
        } else {
            console.error('Failed to load pending rooms:', result.message);
        }
    } catch (error) {
        console.error('Error loading pending rooms:', error);
    }
}

// Render pending rooms
function renderPendingRooms() {
    const grid = document.getElementById('pendingRoomsGrid');
    if (!grid) return;

    if (allPendingTasks.length === 0) {
        grid.innerHTML = `
            <div class="text-center py-12 text-gray-400">
                <i class="fas fa-check-double text-5xl mb-4 text-green-400"></i>
                <p>No pending rooms - All clean!</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = allPendingTasks.map(task => {
        const isHavenTask = task.task_type === 'haven';
        const taskIcon = isHavenTask ? 'fa-home' : 'fa-clock';
        const taskLabel = isHavenTask ? 'CSR Assigned' : 'Post-Checkout';
        const taskBadgeColor = isHavenTask ? 'bg-purple-500' : 'bg-red-500';

        return `
        <div class="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-300 rounded-xl p-4 md:p-6">
            <div class="flex flex-col sm:flex-row justify-between items-start gap-3 mb-4">
                <div class="flex items-center gap-3">
                    ${task.haven_color ? `<div class="w-10 h-10 md:w-12 md:h-12 rounded-full border-4 border-white shadow-lg flex-shrink-0" style="background-color: ${task.haven_color}"></div>` : `
                    <div class="w-10 h-10 md:w-12 md:h-12 rounded-full bg-red-500 flex items-center justify-center flex-shrink-0">
                        <i class="fas ${taskIcon} text-white text-lg md:text-xl"></i>
                    </div>
                    `}
                    <div>
                        <h4 class="font-bold text-lg md:text-xl text-gray-800">${task.haven_name || 'Room'}</h4>
                        <p class="text-xs md:text-sm text-gray-600">${task.tower || ''} - Floor ${task.floor || ''}</p>
                    </div>
                </div>
                <div class="flex flex-col items-start sm:items-end w-full sm:w-auto">
                    <span class="px-2 md:px-3 py-1 ${taskBadgeColor} text-white rounded-full text-xs md:text-sm font-semibold mb-2 whitespace-nowrap">
                        <i class="fas fa-exclamation-triangle mr-1"></i>${taskLabel}
                    </span>
                    <div class="text-xs text-gray-500">${isHavenTask ? 'Marked by CSR' : 'After guest checkout'}</div>
                </div>
            </div>
            ${!isHavenTask ? `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-4 text-xs md:text-sm mb-4">
                <div>
                    <span class="text-gray-600">Check-out:</span>
                    <span class="font-semibold ml-2">${formatDate(task.check_out_date)} ${task.check_out_time || ''}</span>
                </div>
                <div>
                    <span class="text-gray-600">Guest:</span>
                    <span class="font-semibold ml-2">${task.guest_name || 'N/A'}</span>
                </div>
            </div>
            ` : `
            <div class="bg-purple-100 border border-purple-300 rounded-lg p-2 md:p-3 mb-4 text-xs md:text-sm">
                <i class="fas fa-info-circle text-purple-600 mr-2"></i>
                <span class="text-purple-800 font-semibold">This haven was manually marked for cleaning by CSR</span>
            </div>
            `}
            <div class="flex justify-end">
                <button onclick="window.location.reload()" class="px-3 md:px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition text-xs md:text-base">
                    <i class="fas fa-broom mr-2"></i>Go to Tasks
                </button>
            </div>
        </div>
    `}).join('');
}

// ==================== HELPER FUNCTIONS ====================

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(dateTimeString) {
    if (!dateTimeString) return 'N/A';
    const date = new Date(dateTimeString);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function formatDateTime(dateTimeString) {
    if (!dateTimeString) return 'N/A';
    return formatDate(dateTimeString) + ' ' + formatTime(dateTimeString);
}

console.log('✅ Cleaner modals script loaded');
