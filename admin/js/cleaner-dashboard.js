// Simple Cleaner Dashboard - Working Version

let currentTaskId = null;
let isAvailable = true;

// Initialize cleaner dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('🔍 Simple Cleaner Dashboard loading...');

    // Check both sessionStorage and localStorage for compatibility
    let sessionData = sessionStorage.getItem('staff_user');

    if (!sessionData) {
        console.log('⚠️ sessionStorage empty, checking localStorage...');
        sessionData = localStorage.getItem('staycation_user');

        if (sessionData) {
            console.log('✓ Found user in localStorage, syncing to sessionStorage');
            sessionStorage.setItem('staff_user', sessionData);
        }
    }

    if (sessionData) {
        try {
            const user = JSON.parse(sessionData);
            console.log('✅ User found:', user);
            console.log('✅ User authenticated:', user.email, 'Role:', user.role);

            // Load custom user name from database
            loadCustomUserName(user);

            // Update profile dropdown
            updateProfileDropdown(user);

            // Set up activity logger
            if (window.activityLogger) {
                window.activityLogger.setCurrentUser(user);
                console.log('✅ Activity logger initialized');
                window.activityLogger.logLogin();
            }

            // Load dashboard data
            loadDashboardData();
            loadDailyTasks();
            updateDashboardCounts();
            setupEventListeners();

            console.log('✅ Cleaner Dashboard loaded successfully');

        } catch (error) {
            console.error('❌ Error parsing user data:', error);
        }
    } else {
        console.error('❌ No session found, redirecting to login');
        window.location.href = '../login.html';
    }
});

// Setup event listeners
function setupEventListeners() {
    const photoInput = document.getElementById('photoInput');
    if (photoInput) {
        photoInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                showSuccess('Photo selected: ' + file.name);
            }
        });
    }
}

// Load dashboard data
function loadDashboardData() {
    // Load from database - initialize with zeros (with null checks)
    const todayEarnings = document.getElementById('todayEarnings');
    if (todayEarnings) todayEarnings.textContent = '₱0.00';

    const cleanerRating = document.getElementById('cleanerRating');
    if (cleanerRating) cleanerRating.textContent = '0.0';

    const totalJobs = document.getElementById('totalJobs');
    if (totalJobs) totalJobs.textContent = '0';

    const dailyEarnings = document.getElementById('dailyEarnings');
    if (dailyEarnings) dailyEarnings.textContent = '₱0.00';

    const weeklyEarnings = document.getElementById('weeklyEarnings');
    if (weeklyEarnings) weeklyEarnings.textContent = '₱0.00';

    const monthlyEarnings = document.getElementById('monthlyEarnings');
    if (monthlyEarnings) monthlyEarnings.textContent = '₱0.00';

    updateAvailabilityButton();
}

// Switch between task tabs
window.switchCleanerTaskTab = function(tab) {
    const tabs = ['pending', 'completed', 'havens', 'history'];

    tabs.forEach(t => {
        const tabButton = document.getElementById(`${t}TasksTab`) || document.getElementById(`${t}Tab`);
        const tabContent = document.getElementById(`${t}TasksContent`) || document.getElementById(`${t}Content`);

        if (t === tab) {
            if (tabButton) {
                tabButton.className = 'px-3 py-2 rounded-t-lg font-semibold transition bg-white text-amber-600 border-b-2 border-amber-600 text-xs whitespace-nowrap';
            }
            if (tabContent) {
                tabContent.classList.remove('hidden');
            }
        } else {
            if (tabButton) {
                tabButton.className = 'px-3 py-2 rounded-t-lg font-semibold transition bg-gray-200 text-gray-600 text-xs whitespace-nowrap';
            }
            if (tabContent) {
                tabContent.classList.add('hidden');
            }
        }
    });

    // Load data for the selected tab
    if (tab === 'pending') {
        loadPendingTasks();
    } else if (tab === 'completed') {
        loadCompletedTasks();
    } else if (tab === 'havens') {
        loadHavensForCleaning();
    } else if (tab === 'history') {
        loadCleanerHistory();
    }
};

// Load pending tasks
async function loadPendingTasks() {
    try {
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

        // Fetch tasks filtered by cleaner ID
        const url = cleanerId
            ? `../php/api/cleaner.php?action=get_cleaning_tasks&cleaner_id=${cleanerId}`
            : '../php/api/cleaner.php?action=get_cleaning_tasks';
        console.log('🔍 Loading pending tasks with URL:', url);
        console.log('🔍 Cleaner ID:', cleanerId);
        const response = await fetch(url);
        const result = await response.json();
        console.log('📊 Pending tasks result:', result);

        const container = document.getElementById('pendingTasksContent');
        if (!container) return;

        if (result.success && result.tasks && result.tasks.length > 0) {
            container.innerHTML = result.tasks.map(task => {
                const isHavenTask = task.task_type === 'haven';
                return `
                    <div class="bg-slate-700/50 rounded-lg p-6 border border-slate-600">
                        <div class="flex justify-between items-start mb-4">
                            <div class="flex items-center space-x-3">
                                ${task.haven_color ? `<div class="w-12 h-12 rounded-full border-4 border-white shadow-lg" style="background-color: ${task.haven_color}"></div>` : ''}
                                <div>
                                    <h4 class="text-xl font-bold text-white">${task.haven_name}</h4>
                                    <p class="text-sm text-slate-400">Tower ${task.tower} - Floor ${task.floor}</p>
                                </div>
                            </div>
                            <span class="px-3 py-1 ${isHavenTask ? 'bg-purple-500' : 'bg-yellow-500'} text-white rounded-full text-sm">
                                ${isHavenTask ? 'CSR Assigned' : 'Post-Checkout'}
                            </span>
                        </div>
                        ${!isHavenTask ? `
                        <div class="mb-4 text-slate-300">
                            <p><strong>Guest:</strong> ${task.guest_name}</p>
                            <p><strong>Check-out:</strong> ${task.check_out_date} ${task.check_out_time || ''}</p>
                        </div>
                        ` : `
                        <div class="mb-4 p-3 bg-purple-900/30 border border-purple-500 rounded-lg text-purple-200 text-sm">
                            <i class="fas fa-info-circle mr-2"></i>Manually marked for cleaning by CSR
                        </div>
                        `}
                        <button onclick="markTaskComplete('${isHavenTask ? task.haven_id : task.booking_id}', '${isHavenTask ? 'haven' : 'booking'}')"
                                class="w-full bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition">
                            <i class="fas fa-check mr-2"></i>Mark as Complete
                        </button>
                    </div>
                `;
            }).join('');
        } else {
            container.innerHTML = `
                <div class="text-center py-12">
                    <i class="fas fa-check-double text-6xl text-green-400 mb-4"></i>
                    <h4 class="text-xl font-semibold text-white mb-2">All caught up!</h4>
                    <p class="text-slate-400">No pending cleaning tasks.</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading pending tasks:', error);
    }
}

// Load completed tasks
async function loadCompletedTasks() {
    try {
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
        console.log('🔍 Fetching completed tasks with cleaner_id:', cleanerId);
        console.log('📡 URL:', url);
        const response = await fetch(url);
        const result = await response.json();
        console.log('📊 Completed tasks result:', result);

        const container = document.getElementById('completedTasksContent');
        if (!container) return;

        if (result.success && result.tasks && result.tasks.length > 0) {
            container.innerHTML = result.tasks.map(task => {
                const taskTypeLabel = task.task_type === 'haven' ? 'CSR Cleaning' : 'Checkout Cleaning';
                const taskTypeColor = task.task_type === 'haven' ? 'bg-purple-500' : 'bg-blue-500';

                return `
                    <div class="bg-green-50 border-2 border-green-300 rounded-lg p-4 md:p-6">
                        <div class="flex flex-col sm:flex-row justify-between items-start gap-3 mb-4">
                            <div class="flex items-center space-x-3">
                                ${task.haven_color ? `<div class="w-10 h-10 md:w-12 md:h-12 rounded-full border-4 border-white shadow-lg flex-shrink-0" style="background-color: ${task.haven_color}"></div>` : ''}
                                <div>
                                    <h4 class="text-lg md:text-xl font-bold text-gray-800">${task.haven_name}</h4>
                                    <p class="text-xs md:text-sm text-gray-600">Tower ${task.tower} - Floor ${task.floor}</p>
                                </div>
                            </div>
                            <div class="flex flex-row sm:flex-col items-center sm:items-end gap-2 w-full sm:w-auto">
                                <span class="px-2 md:px-3 py-1 bg-green-500 text-white rounded-full text-xs md:text-sm whitespace-nowrap">
                                    <i class="fas fa-check mr-1"></i>Completed
                                </span>
                                <span class="px-2 md:px-3 py-1 ${taskTypeColor} text-white rounded-full text-xs whitespace-nowrap">
                                    ${taskTypeLabel}
                                </span>
                            </div>
                        </div>
                        <div class="text-gray-700 text-xs md:text-sm space-y-1">
                            <p><i class="fas fa-calendar-check text-amber-500 mr-2"></i><strong>Completed:</strong> ${formatDateTime(task.completed_at)}</p>
                            ${task.guest_name ? `<p><i class="fas fa-user text-blue-500 mr-2"></i><strong>Guest:</strong> ${task.guest_name}</p>` : ''}
                            ${task.assigned_by_csr_name ? `<p><i class="fas fa-user-tie text-purple-500 mr-2"></i><strong>Assigned by:</strong> ${task.assigned_by_csr_name}</p>` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            container.innerHTML = `
                <div class="text-center py-12">
                    <i class="fas fa-clipboard-check text-6xl text-slate-600 mb-4"></i>
                    <h4 class="text-xl font-semibold text-white mb-2">No completed tasks yet</h4>
                    <p class="text-slate-400">Completed cleaning tasks will appear here.</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading completed tasks:', error);
    }
}

// Load havens marked for cleaning
async function loadHavensForCleaning() {
    try {
        console.log('🔍 Loading havens for cleaning...');
        const response = await fetch('../php/api/cleaner.php?action=get_cleaning_tasks');
        const result = await response.json();
        console.log('✅ API Response:', result);

        const container = document.getElementById('havensGrid');
        if (!container) {
            console.error('❌ havensGrid container not found!');
            return;
        }

        if (result.success && result.tasks) {
            console.log(`📋 Total tasks: ${result.tasks.length}`);

            // Filter only haven tasks
            const havenTasks = result.tasks.filter(task => task.task_type === 'haven');
            console.log(`🏠 Haven tasks: ${havenTasks.length}`, havenTasks);

            if (havenTasks.length > 0) {
                container.innerHTML = havenTasks.map(task => `
                    <div class="bg-white border-2 border-amber-500 rounded-lg p-6 shadow-lg hover:shadow-xl transition">
                        <div class="flex justify-between items-start mb-4">
                            <div class="flex items-center space-x-3">
                                ${task.haven_color ? `<div class="w-12 h-12 rounded-full border-4 border-white shadow-lg" style="background-color: ${task.haven_color}"></div>` : ''}
                                <div>
                                    <h4 class="text-xl font-bold text-gray-800">${task.haven_name}</h4>
                                    <p class="text-sm text-gray-600">Tower ${task.tower} - Floor ${task.floor}</p>
                                </div>
                            </div>
                            <span class="px-3 py-1 bg-purple-500 text-white rounded-full text-sm">
                                CSR Assigned
                            </span>
                        </div>
                        <div class="mb-4 p-3 bg-purple-100 border border-purple-300 rounded-lg text-sm">
                            <i class="fas fa-info-circle text-purple-600 mr-2"></i>
                            <span class="text-purple-800 font-semibold">Marked by CSR for cleaning</span>
                        </div>
                        <button onclick="markHavenClean('${task.haven_id}')"
                                class="w-full bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition">
                            <i class="fas fa-check mr-2"></i>Mark as Clean
                        </button>
                    </div>
                `).join('');
            } else {
                container.innerHTML = `
                    <div class="col-span-full text-center py-12">
                        <i class="fas fa-home text-6xl text-slate-600 mb-4"></i>
                        <h4 class="text-xl font-semibold text-white mb-2">No havens assigned</h4>
                        <p class="text-slate-400">CSR will assign havens for cleaning here.</p>
                    </div>
                `;
            }
        }
    } catch (error) {
        console.error('Error loading havens:', error);
    }
}

// Mark task as complete
window.markTaskComplete = async function(taskId, taskType) {
    if (!confirm('Mark this cleaning task as complete?')) return;

    try {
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

        const response = await fetch('../php/api/cleaner.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'mark_completed',
                task_id: taskId,
                task_type: taskType,
                cleaner_id: cleanerId
            })
        });

        const result = await response.json();

        if (result.success) {
            alert('Task marked as complete!');
            updateDashboardCounts();
            loadPendingTasks();
        } else {
            alert('Failed to mark task as complete: ' + result.message);
        }
    } catch (error) {
        console.error('Error marking task complete:', error);
        alert('Error marking task as complete');
    }
};

// Mark haven as clean
window.markHavenClean = async function(havenId) {
    if (!confirm('Mark this haven as clean?')) return;

    try {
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

        const response = await fetch('../php/api/cleaner.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'mark_completed',
                task_id: havenId,
                task_type: 'haven',
                cleaner_id: cleanerId
            })
        });

        const result = await response.json();

        if (result.success) {
            alert('Haven marked as clean!');
            updateDashboardCounts();
            loadHavensForCleaning();
        } else {
            alert('Failed to mark haven as clean: ' + result.message);
        }
    } catch (error) {
        console.error('Error marking haven as clean:', error);
        alert('Error marking haven as clean');
    }
};

// Load daily tasks
function loadDailyTasks() {
    // Load the pending tasks tab by default
    loadPendingTasks();
}

// Helper function to format date time
function formatDateTime(dateTimeString) {
    if (!dateTimeString) return 'N/A';
    const date = new Date(dateTimeString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' +
           date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

// Update dashboard counts
window.updateDashboardCounts = async function() {
    try {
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

        // Get pending tasks count - filtered by cleaner ID
        const pendingUrl = cleanerId
            ? `../php/api/cleaner.php?action=get_cleaning_tasks&cleaner_id=${cleanerId}`
            : '../php/api/cleaner.php?action=get_cleaning_tasks';
        const pendingResponse = await fetch(pendingUrl);
        const pendingResult = await pendingResponse.json();

        // Get completed tasks count - filtered by cleaner ID
        const completedUrl = cleanerId
            ? `../php/api/cleaner.php?action=get_completed_tasks&cleaner_id=${cleanerId}`
            : '../php/api/cleaner.php?action=get_completed_tasks';
        const completedResponse = await fetch(completedUrl);
        const completedResult = await completedResponse.json();

        if (pendingResult.success) {
            const pendingCount = pendingResult.tasks ? pendingResult.tasks.length : 0;
            document.getElementById('dashboardPendingRooms').textContent = pendingCount;
        }

        if (completedResult.success) {
            const completedCount = completedResult.tasks ? completedResult.tasks.length : 0;
            document.getElementById('dashboardTotalRooms').textContent = completedCount;
        }
    } catch (error) {
        console.error('Error updating dashboard counts:', error);
    }
};

// Old task rendering code (keeping for compatibility)
function loadDailyTasksOld() {
    const dailyTasksDiv = document.getElementById('dailyTasks');
    if (!dailyTasksDiv) return;

    const tasks = [];

    tasks.forEach(task => {
        const taskCard = document.createElement('div');
        taskCard.className = 'bg-slate-700/50 rounded-lg p-6 border border-slate-600';

        const statusColor = {
            'pending': 'text-yellow-400',
            'in_progress': 'text-blue-400',
            'completed': 'text-green-400'
        }[task.status] || 'text-slate-400';

        taskCard.innerHTML = `
            <div class="flex justify-between items-start mb-4">
                <div>
                    <h4 class="text-xl font-semibold text-white">${task.unit}</h4>
                    <p class="text-slate-400 capitalize">${task.type.replace('_', ' ')}</p>
                    <p class="text-amber-400 font-semibold">₱${task.commission.toLocaleString()}</p>
                </div>
                <span class="${statusColor} font-semibold capitalize">${task.status.replace('_', ' ')}</span>
            </div>

            <div class="space-y-3">
                ${generateTaskChecklist(task)}
            </div>

            <div class="mt-6 flex space-x-3">
                ${generateTaskButtons(task)}
            </div>
        `;

        dailyTasksDiv.appendChild(taskCard);
    });
}

// Generate task checklist
function generateTaskChecklist(task) {
    const checklists = {
        'checkout_cleaning': [
            'Take before photos',
            'Strip beds and collect linens',
            'Clean bathroom thoroughly',
            'Vacuum and mop floors',
            'Clean kitchen and appliances',
            'Restock amenities',
            'Take after photos'
        ],
        'checkin_prep': [
            'Take before photos',
            'Deep clean all surfaces',
            'Make beds with fresh linens',
            'Stock bathroom amenities',
            'Check all appliances work',
            'Final inspection',
            'Take after photos'
        ]
    };

    const items = checklists[task.type] || ['Complete cleaning task'];

    return items.map(item => `
        <div class="flex items-center space-x-3">
            <input type="checkbox" class="w-5 h-5 text-amber-500 rounded" ${task.status === 'completed' ? 'checked disabled' : ''}>
            <span class="text-slate-300">${item}</span>
        </div>
    `).join('');
}

// Generate task buttons
function generateTaskButtons(task) {
    switch(task.status) {
        case 'pending':
            return `
                <button onclick="startTask('${task.id}')"
                        class="btn-primary px-4 py-2 text-white rounded-lg bg-amber-500 hover:bg-amber-600">
                    <i class="fas fa-play mr-2"></i>Start Task
                </button>
            `;
        case 'in_progress':
            return `
                <button onclick="openPhotoModal('before')"
                        class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition">
                    <i class="fas fa-camera mr-2"></i>Before Photo
                </button>
                <button onclick="openPhotoModal('after')"
                        class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition">
                    <i class="fas fa-camera mr-2"></i>After Photo
                </button>
                <button onclick="viewTaskDetails('${task.id}')"
                        class="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg">
                    <i class="fas fa-list mr-2"></i>Checklist
                </button>
            `;
        case 'completed':
            return `
                <span class="text-green-400 font-semibold">
                    <i class="fas fa-check-circle mr-2"></i>Completed
                </span>
            `;
        default:
            return '';
    }
}

// Start a task
function startTask(taskId) {
    console.log('Starting task:', taskId);
    showSuccess('Task started! Don\'t forget to take before and after photos.');
    loadDailyTasks();
}

// View task details
function viewTaskDetails(taskId) {
    console.log('Viewing task details:', taskId);
    console.log('Task details for: ' + taskId);
}

// Complete task
function completeTask() {
    console.log('Completing current task:', currentTaskId);

    // Log activity
    if (window.activityLogger && currentTaskId) {
        window.activityLogger.logCleaningTask(
            currentTaskId,
            'completed cleaning task',
            { task_id: currentTaskId, status: 'completed' }
        );
    }

    showSuccess('Task completed successfully! Commission added to earnings.');
    loadDailyTasks();
    loadDashboardData();
}

// Toggle availability
function toggleAvailability() {
    isAvailable = !isAvailable;
    updateAvailabilityButton();
    showSuccess(`You are now ${isAvailable ? 'available' : 'unavailable'} for new tasks.`);
}

// Update availability button
function updateAvailabilityButton() {
    const button = document.getElementById('availabilityToggle');
    const status = document.getElementById('cleanerStatus');

    if (!button || !status) return;

    if (isAvailable) {
        button.className = 'bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition';
        button.innerHTML = '<i class="fas fa-check-circle mr-2"></i>Available';
        status.textContent = 'Available';
        status.className = 'text-green-400';
    } else {
        button.className = 'bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition';
        button.innerHTML = '<i class="fas fa-times-circle mr-2"></i>Unavailable';
        status.textContent = 'Busy';
        status.className = 'text-red-400';
    }
}

// Open photo modal
function openPhotoModal(type) {
    console.log('Opening photo modal for:', type);
    console.log('Photo modal for: ' + type);
}

// Upload photo
function uploadPhoto() {
    console.log('Uploading photo...');
    showSuccess('Photo uploaded successfully!');
    loadDailyTasks();
}

// Simple notification functions
function showSuccess(message) {
    console.log('✅ ' + message);
    console.log('✅ ' + message);
}

function showError(message) {
    console.log('❌ ' + message);
    console.log('❌ ' + message);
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
                    userRoleTitleElement.textContent = userData.name || 'Cleaner';
                }
            }
        } else {
            console.error('❌ Failed to load users:', result.message);
            const userRoleTitleElement = document.getElementById('userRoleTitle');
            if (userRoleTitleElement) {
                userRoleTitleElement.textContent = userData.name || 'Cleaner';
            }
        }
    } catch (error) {
        console.error('❌ Error loading custom user name:', error);
        const userRoleTitleElement = document.getElementById('userRoleTitle');
        if (userRoleTitleElement) {
            userRoleTitleElement.textContent = userData.name || 'Cleaner';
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
    console.log('🔍 Cleaner Dashboard - Updating profile dropdown with userData:', userData);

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

    console.log('🔍 Cleaner Dashboard - Display values:', { displayName, displayEmail, displayRole });

    if (profileName) {
        profileName.textContent = displayName;
        console.log('✅ Cleaner Dashboard - Updated profileName to:', displayName);
    }
    if (dropdownUserName) {
        dropdownUserName.textContent = displayName;
        console.log('✅ Cleaner Dashboard - Updated dropdownUserName to:', displayName);
    }
    if (dropdownUserEmail) {
        dropdownUserEmail.textContent = displayEmail;
        console.log('✅ Cleaner Dashboard - Updated dropdownUserEmail to:', displayEmail);
    }
    if (dropdownUserRole) {
        dropdownUserRole.textContent = displayRole;
        console.log('✅ Cleaner Dashboard - Updated dropdownUserRole to:', displayRole);
    }
}

// Update profile information in dynamically created dropdown
function updateProfileDropdownContent(userData) {
    console.log('🔍 Cleaner Dashboard - Updating dynamic dropdown content with userData:', userData);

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

    console.log('🔍 Cleaner Dashboard - Dynamic dropdown display values:', { displayName, displayEmail, displayRole });

    if (dropdownUserName) {
        dropdownUserName.textContent = displayName;
        console.log('✅ Cleaner Dashboard - Updated dynamic dropdownUserName to:', displayName);
    }
    if (dropdownUserEmail) {
        dropdownUserEmail.textContent = displayEmail;
        console.log('✅ Cleaner Dashboard - Updated dynamic dropdownUserEmail to:', displayEmail);
    }
    if (dropdownUserRole) {
        dropdownUserRole.textContent = displayRole;
        console.log('✅ Cleaner Dashboard - Updated dynamic dropdownUserRole to:', displayRole);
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

// Make functions globally accessible
window.startTask = startTask;
window.viewTaskDetails = viewTaskDetails;
window.completeTask = completeTask;
window.toggleAvailability = toggleAvailability;
window.openPhotoModal = openPhotoModal;
window.uploadPhoto = uploadPhoto;
window.toggleProfileDropdown = toggleProfileDropdown;
window.openAccountSettings = openAccountSettings;
window.logout = logout;

// ========================
// Cleaner History Functions
// ========================

async function loadCleanerHistory(filters = {}) {
    try {
        // Get current user ID from session
        const sessionData = sessionStorage.getItem('staff_user');
        let cleanerId = null;
        if (sessionData) {
            const user = JSON.parse(sessionData);
            cleanerId = user.id;
        }

        if (!cleanerId) {
            console.error('No cleaner ID found in session');
            return;
        }

        const params = new URLSearchParams({
            action: 'get_completed_tasks',
            cleaner_id: cleanerId,
            ...filters
        });

        const response = await fetch(`../php/api/cleaner.php?${params}`);
        const result = await response.json();

        const historyContent = document.getElementById('cleanerHistoryContent');

        // Populate haven filter only if no filters are applied (initial load)
        if (Object.keys(filters).length === 0) {
            await loadAllHavensFilter();
        }

        if (result.success && result.tasks && result.tasks.length > 0) {
            // Display history
            historyContent.innerHTML = result.tasks.map(task => {
                const taskTypeLabel = task.task_type === 'checkout' ? 'Checkout Cleaning' : 'General Cleaning';
                const taskTypeColor = task.task_type === 'checkout' ? 'bg-blue-500' : 'bg-purple-500';

                return `
                    <div class="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl p-4 md:p-6">
                        <div class="flex flex-col sm:flex-row justify-between items-start gap-3 mb-4">
                            <div class="flex items-center gap-3">
                                ${task.haven_color ? `<div class="w-10 h-10 md:w-12 md:h-12 rounded-full border-4 border-white shadow-lg flex-shrink-0" style="background-color: ${task.haven_color}"></div>` :
                                `<div class="w-10 h-10 md:w-12 md:h-12 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                                    <i class="fas fa-broom text-white text-lg md:text-xl"></i>
                                </div>`}
                                <div>
                                    <h4 class="text-lg md:text-xl font-bold text-gray-800">${task.haven_name || 'Room'}</h4>
                                    <p class="text-xs md:text-sm text-gray-600">${task.tower || ''} - Floor ${task.floor || ''}</p>
                                </div>
                            </div>
                            <div class="flex flex-row sm:flex-col items-center sm:items-end gap-2 w-full sm:w-auto">
                                <span class="px-2 md:px-3 py-1 bg-green-500 text-white rounded-full text-xs font-semibold whitespace-nowrap">
                                    <i class="fas fa-check mr-1"></i>Completed
                                </span>
                                <span class="px-2 md:px-3 py-1 ${taskTypeColor} text-white rounded-full text-xs whitespace-nowrap">
                                    ${taskTypeLabel}
                                </span>
                            </div>
                        </div>
                        <div class="space-y-2 text-xs md:text-sm text-gray-700">
                            <div class="flex items-center flex-wrap">
                                <i class="fas fa-calendar-check text-amber-500 mr-2 w-4 md:w-5"></i>
                                <span class="text-gray-600">Completed:</span>
                                <span class="font-semibold ml-2">${formatDateTime(task.completed_at)}</span>
                            </div>
                            ${task.guest_name ? `
                            <div class="flex items-center flex-wrap">
                                <i class="fas fa-user text-blue-500 mr-2 w-4 md:w-5"></i>
                                <span class="text-gray-600">Guest:</span>
                                <span class="font-semibold ml-2">${task.guest_name}</span>
                            </div>
                            ` : ''}
                            ${task.assigned_by_csr_name ? `
                            <div class="flex items-center flex-wrap">
                                <i class="fas fa-user-tie text-purple-500 mr-2 w-4 md:w-5"></i>
                                <span class="text-gray-600">Assigned by:</span>
                                <span class="font-semibold ml-2">${task.assigned_by_csr_name}</span>
                            </div>
                            ` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            historyContent.innerHTML = `
                <div class="text-center py-12 text-gray-400">
                    <i class="fas fa-history text-5xl mb-4"></i>
                    <p>No cleaning history found</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading cleaner history:', error);
        document.getElementById('cleanerHistoryContent').innerHTML = `
            <div class="text-center py-12 text-red-400">
                <i class="fas fa-exclamation-triangle text-5xl mb-4"></i>
                <p>Error loading cleaning history</p>
            </div>
        `;
    }
}

async function loadAllHavensFilter() {
    try {
        // Fetch all havens from the database
        const response = await fetch('../php/api/cleaner.php?action=get_all_havens');
        const result = await response.json();

        const havenFilter = document.getElementById('cleanerHistoryHavenFilter');
        if (havenFilter && result.success && result.havens) {
            const sortedHavens = result.havens.sort((a, b) => a.name.localeCompare(b.name));
            havenFilter.innerHTML = '<option value="">All Havens</option>' +
                sortedHavens.map(haven => `<option value="${haven.name}">${haven.name}</option>`).join('');
        }
    } catch (error) {
        console.error('Error loading havens filter:', error);
    }
}

function filterCleanerHistory() {
    const filters = {};

    const dateFilter = document.getElementById('cleanerHistoryDateFilter');
    if (dateFilter && dateFilter.value) {
        filters.date = dateFilter.value;
    }

    const havenFilter = document.getElementById('cleanerHistoryHavenFilter');
    if (havenFilter && havenFilter.value) {
        filters.haven = havenFilter.value;
    }

    loadCleanerHistory(filters);
}

function clearCleanerHistoryFilters() {
    const dateFilter = document.getElementById('cleanerHistoryDateFilter');
    if (dateFilter) dateFilter.value = '';

    const havenFilter = document.getElementById('cleanerHistoryHavenFilter');
    if (havenFilter) havenFilter.value = '';

    loadCleanerHistory();
}

// Export functions
window.loadCleanerHistory = loadCleanerHistory;
window.filterCleanerHistory = filterCleanerHistory;
window.clearCleanerHistoryFilters = clearCleanerHistoryFilters;