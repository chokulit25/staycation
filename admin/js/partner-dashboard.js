// Partner Dashboard - Working Version
console.log('Partner Dashboard JS loaded');

// Calendar state variables
let currentHavenId = null;
let currentCalendarMonth = new Date().getMonth();
let currentCalendarYear = new Date().getFullYear();
let havenBookings = {};
let havenBlockedDates = {};

// Initialize partner dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('Partner Dashboard loading...');

    // Check both sessionStorage and localStorage for compatibility
    let sessionData = sessionStorage.getItem('staff_user');

    if (!sessionData) {
        console.log('sessionStorage empty, checking localStorage...');
        sessionData = localStorage.getItem('staycation_user');

        if (sessionData) {
            console.log('Found user in localStorage, syncing to sessionStorage');
            sessionStorage.setItem('staff_user', sessionData);
        }
    }

    if (sessionData) {
        try {
            const user = JSON.parse(sessionData);
            console.log('User found:', user);
            console.log('User authenticated:', user.email, 'Role:', user.role);

            // Check if user is Partner
            if (user.role !== 'Partner') {
                console.error('Access denied - not a Partner. Role:', user.role);
                alert('Access denied. Partner role required.');
                window.location.href = '../login.html';
                return;
            }

            // Update UI with user info
            updateUserDisplay(user);

            // Start real-time clock
            startRealTimeClock();

            // Set up activity logger
            if (window.activityLogger) {
                window.activityLogger.setCurrentUser(user);
                console.log('Activity logger initialized');
                window.activityLogger.logLogin();
            }

            // Load havens and profit data
            setTimeout(() => {
                loadHavens();
                initializeHavenCalendar();
                loadProfitData();
            }, 100);

            console.log('Partner Dashboard loaded successfully');

        } catch (error) {
            console.error('Error parsing user data:', error);
            window.location.href = '../login.html';
        }
    } else {
        console.error('No session found, redirecting to login');
        window.location.href = '../login.html';
    }
});

// Update user display elements
function updateUserDisplay(user) {
    const userName = user.full_name || user.name || 'Partner';
    const firstName = userName.split(' ')[0];

    // Update header elements
    const userRoleTitle = document.getElementById('userRoleTitle');
    if (userRoleTitle) userRoleTitle.textContent = firstName;

    const profileName = document.getElementById('profileName');
    if (profileName) profileName.textContent = firstName;

    const dropdownUserName = document.getElementById('dropdownUserName');
    if (dropdownUserName) dropdownUserName.textContent = userName;

    const dropdownUserEmail = document.getElementById('dropdownUserEmail');
    if (dropdownUserEmail) dropdownUserEmail.textContent = user.email || '';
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

        // Compact time for mobile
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

// Toggle profile dropdown
function toggleProfileDropdown() {
    const menu = document.getElementById('profileDropdownMenu');
    if (menu) {
        menu.classList.toggle('hidden');
    }
}

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const dropdown = document.getElementById('profileDropdown');
    const menu = document.getElementById('profileDropdownMenu');

    if (dropdown && menu && !dropdown.contains(event.target)) {
        menu.classList.add('hidden');
    }
});

// Manage account function
function manageAccount() {
    // TODO: Implement account settings modal or page
    alert('Account settings coming soon!');
}

// Logout function
function logout() {
    // Clear session data
    sessionStorage.removeItem('staff_user');
    localStorage.removeItem('staycation_user');

    // Log logout activity
    if (window.activityLogger) {
        window.activityLogger.logLogout();
    }

    // Redirect to login
    window.location.href = '../login.html';
}

// ===========================================
// MODAL UTILITY FUNCTIONS
// ===========================================
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
    }
}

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

// ===========================================
// NOTIFICATION FUNCTIONS
// ===========================================
function showSuccess(message) {
    showNotification(message, 'success');
}

function showError(message) {
    showNotification(message, 'error');
}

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

    // Auto-remove after 3 seconds
    setTimeout(() => {
        const notification = document.querySelector('.notification');
        if (notification) {
            notification.remove();
        }
    }, 3000);
}

// ===========================================
// HAVEN MANAGEMENT FUNCTIONS
// ===========================================
async function loadHavens() {
    try {
        // Get current partner's user ID
        const currentUser = sessionStorage.getItem('staff_user') || localStorage.getItem('staycation_user');
        if (!currentUser) {
            console.error('❌ No user session found');
            showHavensError('Please log in to view your havens');
            return;
        }

        const userData = JSON.parse(currentUser);
        const partnerId = userData.id;
        console.log('🔍 Loading havens for partner ID:', partnerId);

        // Only show active havens owned by this partner
        // Add timestamp AND random number to prevent any caching
        const cacheBuster = Date.now() + '_' + Math.random();
        const response = await fetch(`../php/api/havens.php?action=list&include_deleted=false&owner_id=${partnerId}&nocache=${cacheBuster}`, {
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
            // Get havens array (might be empty if partner has no havens yet)
            const havens = result.havens || [];

            // Triple-check filter: Remove ANY haven with status 'deleted' (case-insensitive)
            const activeHavens = havens.filter(haven => {
                const isDeleted = haven.status && haven.status.toLowerCase() === 'deleted';
                if (isDeleted) {
                    console.log('🚫 Filtering out deleted haven:', haven.id, haven.name);
                }
                return !isDeleted;
            });
            console.log('✅ Rendering havens:', activeHavens.length, 'items (filtered from', havens.length, 'total)');
            if (activeHavens.length > 0) {
                console.log('🎨 First haven color check:', activeHavens[0]?.color);
                console.log('🎨 All havens data:', activeHavens);
            } else {
                console.log('📝 No havens found - will show Add Haven card');
            }
            renderHavens(activeHavens);
        } else {
            console.error('Failed to load havens:', result ? result.message : 'Invalid response');
            // If response failed, show empty state with Add Haven card
            renderHavens([]);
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
    const havenCards = havens.map(haven => `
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
                ${haven.owner_name ? `<div class="text-purple-400"><i class="fas fa-user mr-2"></i>Owner: ${haven.owner_name}</div>` : ''}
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
    `);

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

            // Map the available stats to the expected fields (with null checks for partner dashboard)
            const todayEl = document.getElementById('todayActivitiesCount');
            if (todayEl) todayEl.textContent = stats.today_total || 0;

            const weekEl = document.getElementById('weekActivitiesCount');
            if (weekEl) weekEl.textContent = stats.today_total || 0; // Using today for now

            const activeUsersEl = document.getElementById('activeUsersCount');
            if (activeUsersEl) activeUsersEl.textContent = stats.top_users ? stats.top_users.length : 0;

            // Get most active action from by_type array
            const mostActiveAction = stats.by_type && stats.by_type.length > 0
                ? stats.by_type[0].action_type
                : 'none';
            const mostActiveEl = document.getElementById('mostActiveAction');
            if (mostActiveEl) mostActiveEl.textContent = mostActiveAction;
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
        // Get role-based color with safe defaults
        const userRole = activity.user_role || activity.role || 'System';
        const roleColor = getRoleColor(userRole);
        const time = activity.time || 'N/A';
        const action = activity.action || 'Unknown Action';
        const user = activity.user || 'System User';
        const details = activity.details || '';
        const status = activity.status || 'Active';
        const timestamp = activity.full_timestamp || new Date().toISOString();

        return `
        <tr class="hover:bg-slate-600/30 transition-colors border-l-4 ${roleColor.border}" title="${timestamp}">
            <td class="p-2 md:p-4 text-slate-300 text-xs md:text-sm whitespace-nowrap">${time}</td>
            <td class="p-2 md:p-4 text-white text-xs md:text-sm whitespace-nowrap">${action}</td>
            <td class="p-2 md:p-4">
                <div class="text-slate-300 text-xs md:text-sm whitespace-nowrap">${user}</div>
                <div class="${roleColor.text} text-xs font-semibold whitespace-nowrap">${userRole}</div>
            </td>
            <td class="p-2 md:p-4 text-slate-300 text-xs md:text-sm whitespace-nowrap">${details}</td>
            <td class="p-2 md:p-4">
                <span class="${getStatusStyle(status)} px-2 md:px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">
                    ${status}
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
            <div class="modal-content bg-white rounded-2xl p-8 max-w-2xl w-full m-4 max-h-[90vh] overflow-y-auto shadow-2xl">
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-2xl font-bold text-gray-800">Add New Haven</h2>
                    <button onclick="closeModal('addHavenModal')" class="text-gray-500 hover:text-gray-800 transition">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>

                <form id="addHavenForm" class="space-y-6">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">Haven Name *</label>
                            <input type="text" name="name" required class="form-input w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-gray-800" placeholder="e.g., Haven 10">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">Tower *</label>
                            <select name="tower" required class="form-input w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-gray-800">
                                <option value="">Select Tower</option>
                                <option value="Tower A">Tower A</option>
                                <option value="Tower D">Tower D</option>
                            </select>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">Floor *</label>
                            <input type="text" name="floor" required class="form-input w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-gray-800" placeholder="e.g., 5th Floor">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">View *</label>
                            <select name="view" required class="form-input w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-gray-800">
                                <option value="">Select View</option>
                                <option value="City View">City View</option>
                                <option value="Pool View">Pool View</option>
                                <option value="Garden View">Garden View</option>
                                <option value="Sea View">Sea View</option>
                            </select>
                        </div>
                    </div>

                    <div class="space-y-4">
                        <h3 class="text-lg font-semibold text-gray-800">Rate Structure</h3>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-2">6 Hours Rate (₱) *</label>
                                <input type="number" name="weekday_rate_6h" required min="0" step="50" class="form-input w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-gray-800" placeholder="999" value="999">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-2">10 Hours Rate (₱) *</label>
                                <input type="number" name="weekday_rate_10h" required min="0" step="50" class="form-input w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-gray-800" placeholder="1599" value="1599">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-2">21 Hours Weekday (₱) *</label>
                                <input type="number" name="weekday_rate_21h" required min="0" step="50" class="form-input w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-gray-800" placeholder="1799" value="1799">
                            </div>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-1 gap-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-2">21 Hours Weekend (Fri-Sat) (₱) *</label>
                                <input type="number" name="weekend_rate_21h" required min="0" step="50" class="form-input w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-gray-800" placeholder="1999" value="1999">
                            </div>
                        </div>
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Description</label>
                        <textarea name="description" rows="3" class="form-input w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-gray-800" placeholder="Optional description of the haven..."></textarea>
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Amenities</label>
                        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="WiFi" class="mr-2" checked>
                                <i class="fas fa-wifi mr-1 text-blue-500"></i>WiFi
                            </label>
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="Netflix" class="mr-2" checked>
                                <i class="fab fa-netflix mr-1 text-red-500"></i>Netflix
                            </label>
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="PS4" class="mr-2">
                                <i class="fab fa-playstation mr-1 text-blue-500"></i>PS4
                            </label>
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="Glow Bed" class="mr-2">
                                <i class="fas fa-bed mr-1 text-yellow-500"></i>Glow Bed
                            </label>
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="Air Conditioning" class="mr-2" checked>
                                <i class="fas fa-snowflake mr-1 text-cyan-500"></i>Air Conditioning
                            </label>
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="Kitchen" class="mr-2">
                                <i class="fas fa-utensils mr-1 text-orange-500"></i>Kitchen
                            </label>
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="Balcony" class="mr-2">
                                <i class="fas fa-building mr-1 text-green-500"></i>Balcony
                            </label>
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="TV" class="mr-2" checked>
                                <i class="fas fa-tv mr-1 text-purple-500"></i>TV
                            </label>
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="Pool Access" class="mr-2" checked>
                                <i class="fas fa-swimming-pool mr-1 text-blue-500"></i>Pool Access
                            </label>
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="Parking" class="mr-2">
                                <i class="fas fa-car mr-1 text-gray-500"></i>Parking
                            </label>
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="Washer/Dryer" class="mr-2">
                                <i class="fas fa-tshirt mr-1 text-indigo-500"></i>Washer/Dryer
                            </label>
                            <label class="flex items-center text-gray-700">
                                <input type="checkbox" name="amenities" value="Towels" class="mr-2">
                                <i class="fas fa-bath mr-1 text-teal-500"></i>Towels
                            </label>
                        </div>
                    </div>

                    <div class="flex justify-end space-x-4">
                        <button type="button" onclick="closeModal('addHavenModal')"
                                class="px-6 py-3 bg-gray-300 text-gray-700 rounded-xl hover:bg-gray-400 transition">
                            Cancel
                        </button>
                        <button type="submit" class="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl transition">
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

                // Get current partner's information
                const currentUser = sessionStorage.getItem('staff_user') || localStorage.getItem('staycation_user');
                const userData = JSON.parse(currentUser);
                const partnerId = userData.id;
                const partnerName = userData.name || userData.email;

                // Prepare data with owner_id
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
                    owner_id: partnerId,
                    owner_name: partnerName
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

// ============================================
// HAVEN BOOKING CALENDAR FUNCTIONS
// ============================================

function initializeHavenCalendar() {
    console.log('🏠 Initializing Haven Calendar for Partner...');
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

// Load Partner's Havens to Dropdown (filtered by owner_id)
async function loadHavensToDropdown() {
    console.log('🔄 Loading partner havens to dropdown...');
    try {
        // Get current partner's user ID
        const currentUser = sessionStorage.getItem('staff_user') || localStorage.getItem('staycation_user');
        if (!currentUser) {
            console.error('❌ No user session found');
            return;
        }

        const userData = JSON.parse(currentUser);
        const partnerId = userData.id;
        console.log('👤 Partner ID:', partnerId);

        // Fetch only partner's havens
        const cacheBuster = Date.now() + '_' + Math.random();
        const response = await fetch(`../php/api/havens.php?action=list&include_deleted=false&owner_id=${partnerId}&nocache=${cacheBuster}`, {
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
            console.log(`✅ Found ${activeHavens.length} active partner havens`);
            activeHavens.forEach(haven => {
                const option = document.createElement('option');
                option.value = haven.id;
                option.textContent = haven.name || `Haven ${haven.id}`;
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
async function openBookingModalForDate(dateString) {
    const modal = document.getElementById('newBookingModal');
    if (!modal) {
        console.error('Booking modal not found');
        return;
    }

    // Get current haven's pricing
    if (currentHavenId) {
        try {
            const response = await fetch(`../php/api/havens.php?action=list&include_deleted=false`);
            const data = await response.json();

            if (data.success && data.havens) {
                const haven = data.havens.find(h => h.id == currentHavenId);
                if (haven) {
                    // Update duration dropdown with actual haven prices
                    const durationSelect = document.getElementById('adminDurationType');
                    if (durationSelect) {
                        durationSelect.innerHTML = `
                            <option value="6h">6 Hours - ₱${parseFloat(haven.weekday_rate_6h || 999).toFixed(2)}</option>
                            <option value="10h">10 Hours - ₱${parseFloat(haven.weekday_rate_10h || 1599).toFixed(2)}</option>
                            <option value="21h">21 Hours (Overnight) - ₱${parseFloat(haven.weekday_rate_21h || 1799).toFixed(2)}+</option>
                        `;
                    }

                    // Store haven data for price calculation
                    window.currentHavenPricing = {
                        weekday_rate_6h: parseFloat(haven.weekday_rate_6h || 999),
                        weekday_rate_10h: parseFloat(haven.weekday_rate_10h || 1599),
                        weekday_rate_21h: parseFloat(haven.weekday_rate_21h || 1799),
                        weekend_rate_21h: parseFloat(haven.weekend_rate_21h || 1999)
                    };
                }
            }
        } catch (error) {
            console.error('Error fetching haven pricing:', error);
        }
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

    // Update price based on haven pricing
    updateAdminPrice();

    console.log('✅ Booking modal opened for date:', dateString);
}

// Close booking modal
function closeNewBookingModal() {
    const modal = document.getElementById('newBookingModal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

// Update addon counters
function updateAdminAddon(addonType, change) {
    const countElement = document.getElementById(`admin${addonType.charAt(0).toUpperCase() + addonType.slice(1)}Count`);
    if (!countElement) return;

    let currentCount = parseInt(countElement.textContent) || 0;
    let newCount = Math.max(0, currentCount + change);
    countElement.textContent = newCount;

    updateAdminPrice();
}

// Update price calculation
function updateAdminPrice() {
    const durationType = document.getElementById('adminDurationType')?.value;
    const totalAmountInput = document.getElementById('adminTotalAmount');

    if (!durationType || !totalAmountInput) return;

    // Get base prices from current haven or use defaults
    const pricing = window.currentHavenPricing || {
        weekday_rate_6h: 999,
        weekday_rate_10h: 1599,
        weekday_rate_21h: 1799,
        weekend_rate_21h: 1999
    };

    // Base prices from current haven
    let basePrice = 0;
    if (durationType === '6h') basePrice = pricing.weekday_rate_6h;
    else if (durationType === '10h') basePrice = pricing.weekday_rate_10h;
    else if (durationType === '21h') basePrice = pricing.weekday_rate_21h;

    // Add-ons
    const poolPass = parseInt(document.getElementById('adminPoolPassCount')?.textContent || 0);
    const towels = parseInt(document.getElementById('adminTowelsCount')?.textContent || 0);
    const bathRobe = parseInt(document.getElementById('adminBathRobeCount')?.textContent || 0);
    const extraComforter = parseInt(document.getElementById('adminExtraComforterCount')?.textContent || 0);
    const guestKit = parseInt(document.getElementById('adminGuestKitCount')?.textContent || 0);
    const extraSlippers = parseInt(document.getElementById('adminExtraSlippersCount')?.textContent || 0);

    const addonsTotal = (poolPass * 150) + (towels * 50) + (bathRobe * 100) + (extraComforter * 100) + (guestKit * 50) + (extraSlippers * 50);

    totalAmountInput.value = basePrice + addonsTotal;
}

// Handle payment proof upload
function handleAdminPaymentProofUpload(input) {
    if (input.files && input.files[0]) {
        const file = input.files[0];
        if (file.size > 5 * 1024 * 1024) {
            alert('File size must be less than 5MB');
            input.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById('adminPaymentProofPreview');
            const image = document.getElementById('adminPaymentProofImage');
            if (preview && image) {
                image.src = e.target.result;
                preview.classList.remove('hidden');
            }
        };
        reader.readAsDataURL(file);
    }
}

// Remove payment proof
function removeAdminPaymentProof() {
    const input = document.getElementById('adminPaymentProof');
    const preview = document.getElementById('adminPaymentProofPreview');
    const image = document.getElementById('adminPaymentProofImage');

    if (input) input.value = '';
    if (image) image.src = '';
    if (preview) preview.classList.add('hidden');
}

// ===========================================
// PROFIT TRACKING FUNCTIONS
// ===========================================

let monthlyTrendChart = null;

// Load profit data
async function loadProfitData() {
    try {
        const sessionData = sessionStorage.getItem('staff_user') || localStorage.getItem('staycation_user');
        if (!sessionData) {
            console.error('No session found');
            return;
        }

        const user = JSON.parse(sessionData);
        const partnerId = user.id;

        // Fetch profit stats
        const statsResponse = await fetch(`../../php/api/partner_dashboard.php?action=profit_stats&partner_id=${partnerId}`);
        const statsData = await statsResponse.json();

        if (statsData.success) {
            const stats = statsData.data;

            // Store data globally for modal access
            profitStatsData = stats;

            // Update overview cards
            document.getElementById('todayProfit').textContent = `₱${formatNumber(stats.todayProfit)}`;
            document.getElementById('monthProfit').textContent = `₱${formatNumber(stats.monthProfit)}`;
            document.getElementById('totalProfit').textContent = `₱${formatNumber(stats.totalProfit)}`;
            document.getElementById('havenCount').textContent = stats.havenCount;

            // Update profit per haven table
            updateProfitPerHavenTable(stats.profitPerHaven);

            // Update monthly trend chart
            updateMonthlyTrendChart(stats.monthlyTrend);
        }

        // Fetch profit breakdown
        const breakdownResponse = await fetch(`../../php/api/partner_dashboard.php?action=profit_breakdown&partner_id=${partnerId}`);
        const breakdownData = await breakdownResponse.json();

        if (breakdownData.success) {
            const breakdown = breakdownData.data;

            // Store data globally for modal access
            profitBreakdownData = breakdown;

            // Update breakdown display
            document.getElementById('monthDownpayments').textContent = `₱${formatNumber(breakdown.month.downpayments)}`;
            document.getElementById('monthCollections').textContent = `₱${formatNumber(breakdown.month.collections)}`;
            document.getElementById('monthTotal').textContent = `₱${formatNumber(breakdown.month.total)}`;
        }

    } catch (error) {
        console.error('Error loading profit data:', error);
        showError('Failed to load profit data');
    }
}

// Update profit per haven table
function updateProfitPerHavenTable(profitData) {
    const tbody = document.getElementById('profitPerHavenTable');

    if (!profitData || profitData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="2" class="py-8 text-center text-slate-400 text-sm">
                    No profit data available yet
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = profitData.map(haven => `
        <tr class="border-b border-slate-600/50 hover:bg-slate-700/30 transition">
            <td class="py-3 text-sm text-white">${haven.name}</td>
            <td class="py-3 text-sm font-semibold text-right ${parseFloat(haven.profit) > 0 ? 'text-green-400' : 'text-slate-400'}">
                ₱${formatNumber(haven.profit)}
            </td>
        </tr>
    `).join('');
}

// Update monthly trend chart
function updateMonthlyTrendChart(trendData) {
    const canvas = document.getElementById('monthlyTrendChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    // Destroy existing chart if it exists
    if (monthlyTrendChart) {
        monthlyTrendChart.destroy();
    }

    // Create new chart
    monthlyTrendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: trendData.months,
            datasets: [{
                label: 'Monthly Profit',
                data: trendData.data,
                borderColor: 'rgb(59, 130, 246)',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: 'rgb(59, 130, 246)',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    borderColor: 'rgb(59, 130, 246)',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            return 'Profit: ₱' + formatNumber(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#94a3b8',
                        callback: function(value) {
                            return '₱' + formatNumberShort(value);
                        }
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#94a3b8'
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                }
            }
        }
    });
}

// Refresh profit data
function refreshProfitData() {
    showSuccess('Refreshing profit data...');
    loadProfitData();
}

// Format number with commas
function formatNumber(number) {
    return parseFloat(number).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Format number with K/M suffix for charts
function formatNumberShort(number) {
    if (number >= 1000000) {
        return (number / 1000000).toFixed(1) + 'M';
    } else if (number >= 1000) {
        return (number / 1000).toFixed(1) + 'K';
    }
    return number.toFixed(0);
}

// Store profit data globally for modal access
let profitStatsData = null;
let profitBreakdownData = null;

// Open profit modal with specific content
function openProfitModal(type) {
    const modal = document.getElementById('profitDetailsModal');
    const titleElement = document.getElementById('profitModalTitle');
    const contentElement = document.getElementById('profitModalContent');

    if (!modal || !titleElement || !contentElement) return;

    // Set title based on type
    const titles = {
        'today': "Today's Profit Details",
        'month': "This Month's Profit Details",
        'total': "Total Profit Details",
        'havens': "My Havens Details"
    };

    titleElement.textContent = titles[type] || 'Profit Details';

    // Generate content based on type
    contentElement.innerHTML = generateProfitModalContent(type);

    // Show modal
    modal.classList.remove('hidden');

    // Initialize charts if needed
    setTimeout(() => {
        if (type === 'month' || type === 'total') {
            initializeModalCharts(type);
        }
    }, 100);
}

// Close profit modal
function closeProfitModal() {
    const modal = document.getElementById('profitDetailsModal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

// Initialize charts in modal
function initializeModalCharts(type) {
    if (!profitStatsData) return;

    if (type === 'month') {
        const canvas = document.getElementById('modalMonthlyChart');
        if (canvas) {
            const ctx = canvas.getContext('2d');
            new Chart(ctx, {
                type: 'line',
                data: {
                    labels: profitStatsData.monthlyTrend.months,
                    datasets: [{
                        label: 'Monthly Profit',
                        data: profitStatsData.monthlyTrend.data,
                        borderColor: 'rgb(59, 130, 246)',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } }
                }
            });
        }
    } else if (type === 'total') {
        const canvas = document.getElementById('modalTotalChart');
        if (canvas) {
            const ctx = canvas.getContext('2d');
            new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: profitStatsData.monthlyTrend.months,
                    datasets: [{
                        label: 'Profit',
                        data: profitStatsData.monthlyTrend.data,
                        backgroundColor: 'rgba(168, 85, 247, 0.6)',
                        borderColor: 'rgb(168, 85, 247)',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } }
                }
            });
        }
    }
}

// Generate modal content based on type
function generateProfitModalContent(type) {
    if (!profitStatsData || !profitBreakdownData) {
        return `
            <div class="text-center py-8">
                <i class="fas fa-exclamation-circle text-4xl text-yellow-500 mb-4"></i>
                <p class="text-slate-400">No data available. Please refresh the page.</p>
            </div>
        `;
    }

    switch(type) {
        case 'today':
            return generateTodayContent();
        case 'month':
            return generateMonthContent();
        case 'total':
            return generateTotalContent();
        case 'havens':
            return generateHavensContent();
        default:
            return '<p class="text-slate-400">Invalid type</p>';
    }
}

// Generate Today's Profit content
function generateTodayContent() {
    const today = profitBreakdownData.today;
    const todayProfit = profitStatsData.todayProfit || 0;

    return `
        <div class="space-y-4">
            <div class="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white">
                <div class="flex items-center justify-between mb-2">
                    <h3 class="text-lg font-semibold">Total Today's Profit</h3>
                    <i class="fas fa-calendar-day text-3xl opacity-75"></i>
                </div>
                <p class="text-4xl font-bold">₱${formatNumber(todayProfit)}</p>
                <p class="text-sm opacity-90 mt-2">${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
            <div class="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4">
                <h4 class="text-white font-semibold mb-4 flex items-center">
                    <i class="fas fa-list text-blue-400 mr-2"></i>Revenue Breakdown
                </h4>
                <div class="space-y-3">
                    <div class="flex justify-between items-center p-3 bg-slate-800/50 rounded">
                        <span class="text-slate-300">Downpayments</span>
                        <span class="text-lg font-semibold text-green-400">₱${formatNumber(today.downpayments)}</span>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-slate-800/50 rounded">
                        <span class="text-slate-300">Collections</span>
                        <span class="text-lg font-semibold text-blue-400">₱${formatNumber(today.collections)}</span>
                    </div>
                    <div class="flex justify-between items-center p-4 bg-gradient-to-r from-green-500/20 to-blue-500/20 rounded border border-green-500/30">
                        <span class="text-lg font-semibold text-white">Total</span>
                        <span class="text-2xl font-bold text-white">₱${formatNumber(today.total)}</span>
                    </div>
                </div>
            </div>
            ${generatePerHavenBreakdown()}
        </div>
    `;
}

// Generate This Month's content
function generateMonthContent() {
    const month = profitBreakdownData.month;
    const monthProfit = profitStatsData.monthProfit || 0;

    return `
        <div class="space-y-4">
            <div class="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white">
                <div class="flex items-center justify-between mb-2">
                    <h3 class="text-lg font-semibold">This Month's Total Profit</h3>
                    <i class="fas fa-calendar-alt text-3xl opacity-75"></i>
                </div>
                <p class="text-4xl font-bold">₱${formatNumber(monthProfit)}</p>
                <p class="text-sm opacity-90 mt-2">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}</p>
            </div>
            <div class="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4">
                <h4 class="text-white font-semibold mb-4 flex items-center">
                    <i class="fas fa-list text-blue-400 mr-2"></i>Revenue Breakdown
                </h4>
                <div class="space-y-3">
                    <div class="flex justify-between items-center p-3 bg-slate-800/50 rounded">
                        <span class="text-slate-300">Downpayments</span>
                        <span class="text-lg font-semibold text-green-400">₱${formatNumber(month.downpayments)}</span>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-slate-800/50 rounded">
                        <span class="text-slate-300">Collections</span>
                        <span class="text-lg font-semibold text-blue-400">₱${formatNumber(month.collections)}</span>
                    </div>
                    <div class="flex justify-between items-center p-4 bg-gradient-to-r from-green-500/20 to-blue-500/20 rounded border border-green-500/30">
                        <span class="text-lg font-semibold text-white">Total</span>
                        <span class="text-2xl font-bold text-white">₱${formatNumber(month.total)}</span>
                    </div>
                </div>
            </div>
            ${generatePerHavenBreakdown()}
            <div class="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4">
                <h4 class="text-white font-semibold mb-4 flex items-center">
                    <i class="fas fa-chart-line text-purple-400 mr-2"></i>6-Month Trend
                </h4>
                <div class="h-64">
                    <canvas id="modalMonthlyChart"></canvas>
                </div>
            </div>
        </div>
    `;
}

// Generate Total Profit content
function generateTotalContent() {
    const totalProfit = profitStatsData.totalProfit || 0;
    const monthProfit = profitStatsData.monthProfit || 0;
    const avgMonthly = profitStatsData.monthlyTrend && profitStatsData.monthlyTrend.data.length > 0
        ? profitStatsData.monthlyTrend.data.reduce((a, b) => a + b, 0) / profitStatsData.monthlyTrend.data.length
        : 0;

    return `
        <div class="space-y-4">
            <div class="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-6 text-white">
                <div class="flex items-center justify-between mb-2">
                    <h3 class="text-lg font-semibold">All-Time Total Profit</h3>
                    <i class="fas fa-coins text-3xl opacity-75"></i>
                </div>
                <p class="text-4xl font-bold">₱${formatNumber(totalProfit)}</p>
                <p class="text-sm opacity-90 mt-2">Since you started</p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4">
                    <h4 class="text-slate-300 text-sm mb-2">This Month</h4>
                    <p class="text-2xl font-bold text-blue-400">₱${formatNumber(monthProfit)}</p>
                </div>
                <div class="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4">
                    <h4 class="text-slate-300 text-sm mb-2">Average Monthly</h4>
                    <p class="text-2xl font-bold text-green-400">₱${formatNumber(avgMonthly)}</p>
                </div>
            </div>
            ${generatePerHavenBreakdown()}
            <div class="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4">
                <h4 class="text-white font-semibold mb-4 flex items-center">
                    <i class="fas fa-chart-area text-amber-400 mr-2"></i>Historical Performance
                </h4>
                <div class="h-64">
                    <canvas id="modalTotalChart"></canvas>
                </div>
            </div>
        </div>
    `;
}

// Generate Havens content
function generateHavensContent() {
    const havenCount = profitStatsData.havenCount || 0;
    const profitPerHaven = profitStatsData.profitPerHaven || [];
    const totalProfit = profitStatsData.totalProfit || 0;
    const avgProfitPerHaven = havenCount > 0 ? totalProfit / havenCount : 0;

    return `
        <div class="space-y-4">
            <div class="bg-gradient-to-br from-amber-500 to-amber-600 rounded-lg p-6 text-white">
                <div class="flex items-center justify-between mb-2">
                    <h3 class="text-lg font-semibold">My Havens</h3>
                    <i class="fas fa-building text-3xl opacity-75"></i>
                </div>
                <p class="text-4xl font-bold">${havenCount}</p>
                <p class="text-sm opacity-90 mt-2">Units owned</p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4">
                    <h4 class="text-slate-300 text-sm mb-2">Total Revenue (All Time)</h4>
                    <p class="text-2xl font-bold text-green-400">₱${formatNumber(totalProfit)}</p>
                </div>
                <div class="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4">
                    <h4 class="text-slate-300 text-sm mb-2">Average per Haven</h4>
                    <p class="text-2xl font-bold text-blue-400">₱${formatNumber(avgProfitPerHaven)}</p>
                </div>
            </div>
            <div class="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4">
                <h4 class="text-white font-semibold mb-4 flex items-center">
                    <i class="fas fa-list text-amber-400 mr-2"></i>Haven Performance (This Month)
                </h4>
                ${profitPerHaven.length > 0 ? `
                    <div class="space-y-2">
                        ${profitPerHaven.map((haven, index) => `
                            <div class="flex items-center justify-between p-3 bg-slate-800/50 rounded hover:bg-slate-800/70 transition">
                                <div class="flex items-center">
                                    <div class="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center text-white font-bold mr-3 text-sm">
                                        ${index + 1}
                                    </div>
                                    <span class="text-white font-medium">${haven.name}</span>
                                </div>
                                <span class="text-lg font-semibold ${parseFloat(haven.profit) > 0 ? 'text-green-400' : 'text-slate-400'}">
                                    ₱${formatNumber(haven.profit)}
                                </span>
                            </div>
                        `).join('')}
                    </div>
                ` : `
                    <p class="text-center text-slate-400 py-8">No haven data available</p>
                `}
            </div>
        </div>
    `;
}

// Generate per haven breakdown
function generatePerHavenBreakdown() {
    const profitPerHaven = profitStatsData.profitPerHaven || [];

    if (profitPerHaven.length === 0) return '';

    return `
        <div class="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4">
            <h4 class="text-white font-semibold mb-4 flex items-center">
                <i class="fas fa-building text-amber-400 mr-2"></i>Performance by Haven
            </h4>
            <div class="space-y-2">
                ${profitPerHaven.map((haven, index) => `
                    <div class="flex items-center justify-between p-3 bg-slate-800/50 rounded">
                        <div class="flex items-center">
                            <div class="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500 flex items-center justify-center text-amber-400 font-bold mr-3 text-sm">
                                ${index + 1}
                            </div>
                            <span class="text-white">${haven.name}</span>
                        </div>
                        <span class="font-semibold ${parseFloat(haven.profit) > 0 ? 'text-green-400' : 'text-slate-400'}">
                            ₱${formatNumber(haven.profit)}
                        </span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// Make profit functions globally accessible
window.loadProfitData = loadProfitData;
window.refreshProfitData = refreshProfitData;
window.openProfitModal = openProfitModal;
window.closeProfitModal = closeProfitModal;

// Make modal functions globally accessible
window.closeNewBookingModal = closeNewBookingModal;
window.updateAdminAddon = updateAdminAddon;
window.updateAdminPrice = updateAdminPrice;
window.handleAdminPaymentProofUpload = handleAdminPaymentProofUpload;
window.removeAdminPaymentProof = removeAdminPaymentProof;
