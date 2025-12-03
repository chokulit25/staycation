// Unit Management Functions

let currentUnitId = null;
let editMode = false;
let uploadedPhotos = [];

// Initialize unit management
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const user = requireAuth(['owner']);
    if (!user) return;
    
    // Initialize dashboard
    loadUnitsData();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    // Filters
    document.getElementById('statusFilter').addEventListener('change', function() {
        loadUnitsGrid();
        loadUnitsTable();
    });
    
    document.getElementById('towerFilter').addEventListener('change', function() {
        loadUnitsGrid();
        loadUnitsTable();
    });
    
    // Unit form
    document.getElementById('unitForm').addEventListener('submit', function(e) {
        e.preventDefault();
        if (editMode) {
            updateUnit(this);
        } else {
            addNewUnit(this);
        }
    });
}

// Load units data from database
async function loadUnitsData() {
    try {
        const response = await fetch('../php/api/havens.php?action=list');
        const result = await response.json();

        if (result.success) {
            const units = result.havens;

            // Calculate stats
            const totalUnits = units.length;
            const availableUnits = units.filter(u => u.status === 'available').length;
            const occupiedUnits = units.filter(u => u.status === 'occupied').length;
            const maintenanceUnits = units.filter(u => u.status === 'maintenance').length;

            // Update stats
            document.getElementById('totalUnits').textContent = totalUnits;
            document.getElementById('availableUnits').textContent = availableUnits;
            document.getElementById('occupiedUnits').textContent = occupiedUnits;
            document.getElementById('maintenanceUnits').textContent = maintenanceUnits;

            // Store units data globally for other functions
            window.unitsData = units;

            // Load grids and tables
            loadUnitsGrid();
            loadUnitsTable();
        } else {
            showError('Failed to load units data: ' + result.message);
        }
    } catch (error) {
        console.error('Error loading units data:', error);
        showError('Failed to load units data. Please check your connection.');
    }
}

// Load units grid
function loadUnitsGrid() {
    const units = window.unitsData || [];
    const statusFilter = document.getElementById('statusFilter').value;
    const towerFilter = document.getElementById('towerFilter').value;
    
    let filteredUnits = units;
    if (statusFilter) filteredUnits = filteredUnits.filter(u => u.status === statusFilter);
    if (towerFilter) filteredUnits = filteredUnits.filter(u => u.tower === towerFilter);
    
    const gridDiv = document.getElementById('unitsGrid');
    gridDiv.innerHTML = '';
    
    filteredUnits.forEach(unit => {
        const unitCard = document.createElement('div');
        unitCard.className = 'dashboard-card rounded-xl p-6 hover:scale-105 transition-transform cursor-pointer';
        unitCard.onclick = () => viewUnitDetails(unit.id);
        
        const statusColors = {
            available: 'bg-green-100 text-green-800',
            occupied: 'bg-red-100 text-red-800',
            maintenance: 'bg-yellow-100 text-yellow-800'
        };
        
        unitCard.innerHTML = `
            <div class="flex justify-between items-start mb-4">
                <div>
                    <h4 class="text-xl font-semibold text-white">${unit.name}</h4>
                    <p class="text-slate-400">${unit.tower} • Floor ${unit.floor} • ${unit.view_type || 'Standard View'}</p>
                </div>
                <span class="${statusColors[unit.status]} px-3 py-1 rounded-full text-xs font-semibold capitalize">
                    ${unit.status}
                </span>
            </div>

            <div class="space-y-3">
                <div class="flex justify-between">
                    <span class="text-slate-300">21h Rate:</span>
                    <span class="text-white font-semibold">₱${parseFloat(unit.weekday_rate_21h).toLocaleString()}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-slate-300">10h Rate:</span>
                    <span class="text-white font-semibold">₱${parseFloat(unit.weekday_rate_10h).toLocaleString()}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-slate-300">6h Rate:</span>
                    <span class="text-white font-semibold">₱${parseFloat(unit.weekday_rate_6h).toLocaleString()}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-slate-300">Weekend Rate:</span>
                    <span class="text-white font-semibold">₱${parseFloat(unit.weekend_rate_21h).toLocaleString()}</span>
                </div>
                
                <div class="mt-4">
                    <div class="text-slate-300 text-sm mb-2">Amenities:</div>
                    <div class="flex flex-wrap gap-1">
                        ${unit.amenities.slice(0, 3).map(amenity => 
                            `<span class="bg-amber-500/20 text-amber-400 px-2 py-1 rounded text-xs">${amenity}</span>`
                        ).join('')}
                        ${unit.amenities.length > 3 ? 
                            `<span class="bg-slate-700 text-slate-400 px-2 py-1 rounded text-xs">+${unit.amenities.length - 3}</span>` : ''
                        }
                    </div>
                </div>
            </div>
            
            <div class="mt-4 flex space-x-2" onclick="event.stopPropagation()">
                <button onclick="editUnit('${unit.id}')" 
                        class="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-3 rounded text-sm transition">
                    <i class="fas fa-edit mr-1"></i>Edit
                </button>
                <button onclick="toggleUnitStatus('${unit.id}')" 
                        class="flex-1 ${unit.status === 'available' ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'} text-white py-2 px-3 rounded text-sm transition">
                    <i class="fas ${unit.status === 'available' ? 'fa-pause' : 'fa-play'} mr-1"></i>
                    ${unit.status === 'available' ? 'Disable' : 'Enable'}
                </button>
            </div>
        `;
        
        gridDiv.appendChild(unitCard);
    });
}

// Load units table
function loadUnitsTable() {
    const units = StaycationData.loadData('units') || [];
    const statusFilter = document.getElementById('statusFilter').value;
    const towerFilter = document.getElementById('towerFilter').value;
    
    let filteredUnits = units;
    if (statusFilter) filteredUnits = filteredUnits.filter(u => u.status === statusFilter);
    if (towerFilter) filteredUnits = filteredUnits.filter(u => u.tower === towerFilter);
    
    const tableBody = document.getElementById('unitsTable');
    tableBody.innerHTML = '';
    
    filteredUnits.forEach(unit => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-slate-700/50';
        row.innerHTML = `
            <td class="p-4 text-white font-semibold">${unit.name}</td>
            <td class="p-4 text-slate-300">${unit.tower}</td>
            <td class="p-4 text-slate-300">${unit.floor}</td>
            <td class="p-4 text-slate-300">${unit.view}</td>
            <td class="p-4 text-white">${StaycationData.formatCurrency(unit.weekdayRate)}</td>
            <td class="p-4 text-white">${StaycationData.formatCurrency(unit.weekendRate)}</td>
            <td class="p-4">${StaycationData.getStatusBadge(unit.status)}</td>
            <td class="p-4">
                <div class="flex space-x-2">
                    <button onclick="viewUnitDetails('${unit.id}')" 
                            class="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition">
                        <i class="fas fa-eye mr-1"></i>View
                    </button>
                    <button onclick="editUnit('${unit.id}')" 
                            class="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1 rounded text-sm transition">
                        <i class="fas fa-edit mr-1"></i>Edit
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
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
        status: formData.get('status'),
        amenities: amenities,
        description: formData.get('description') || '',
        images: uploadedPhotos.slice(),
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
    uploadedPhotos = [];
    clearPhotoPreview();
    
    // Refresh dashboard
    loadUnitsData();
}

// Edit unit
async function editUnit(unitId) {
    try {
        // Fetch unit details from database
        const response = await fetch(`../php/api/havens.php?action=details&id=${unitId}`);
        const result = await response.json();

        if (!result.success) {
            showError('Failed to load unit details: ' + result.message);
            return;
        }

        const unit = result.haven;

        // Set edit mode
        editMode = true;
        currentUnitId = unitId;

        // Update modal title and button
        document.getElementById('modalTitle').textContent = 'Edit Unit';
        document.getElementById('submitButton').textContent = 'Update Unit';

        // Populate form with unit data
        const form = document.getElementById('unitForm');
        form.name.value = unit.name;
        form.tower.value = unit.tower;
        form.floor.value = unit.floor;
        form.view.value = unit.view_type || '';

        // Handle the rate fields - check what exists in the form
        if (form.weekdayRate6h) form.weekdayRate6h.value = unit.weekday_rate_6h;
        if (form.weekdayRate10h) form.weekdayRate10h.value = unit.weekday_rate_10h;
        if (form.weekdayRate21h) form.weekdayRate21h.value = unit.weekday_rate_21h;
        if (form.weekendRate21h) form.weekendRate21h.value = unit.weekend_rate_21h;
        if (form.weekdayRate) form.weekdayRate.value = unit.weekday_rate_21h;
        if (form.weekendRate) form.weekendRate.value = unit.weekend_rate_21h;

        form.status.value = unit.status;

        // Check amenities
        const amenityCheckboxes = form.querySelectorAll('input[name="amenities"]');
        amenityCheckboxes.forEach(checkbox => {
            checkbox.checked = unit.amenities.includes(checkbox.value);
        });

        // Load existing photos
        uploadedPhotos = unit.images ? [...unit.images] : [];
        displayPhotosInPreview();

        // Open modal
        StaycationData.openModal('addUnitModal');
    } catch (error) {
        console.error('Error loading unit details:', error);
        showError('Failed to load unit details. Please check your connection.');
    }
}

// Update unit
async function updateUnit(form) {
    const formData = new FormData(form);
    const amenities = formData.getAll('amenities');

    try {
        // Prepare update data
        const updateData = {
            id: currentUnitId,
            name: formData.get('name'),
            tower: formData.get('tower'),
            floor: parseInt(formData.get('floor')),
            view_type: formData.get('view'),
            weekday_rate_6h: parseFloat(formData.get('weekdayRate6h')) || 999.00,
            weekday_rate_10h: parseFloat(formData.get('weekdayRate10h')) || 1599.00,
            weekday_rate_21h: parseFloat(formData.get('weekdayRate21h')) || 1799.00,
            weekend_rate_21h: parseFloat(formData.get('weekendRate21h')) || 1999.00,
            status: formData.get('status'),
            amenities: amenities,
            images: uploadedPhotos.slice()
        };

        // Send update request
        const response = await fetch('../php/api/havens.php?action=update', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updateData)
        });

        const result = await response.json();

        if (result.success) {
            // Close modal and show success
            StaycationData.closeModal('addUnitModal');
            showSuccess('Unit updated successfully!');

            // Refresh data
            await loadUnitsData();
        } else {
            showError('Failed to update unit: ' + result.message);
        }
    } catch (error) {
        console.error('Error updating unit:', error);
        showError('Failed to update unit. Please check your connection.');
    }

    // Reset form and mode
        form.reset();
        uploadedPhotos = [];
        clearPhotoPreview();
        resetFormMode();
        
        // Refresh dashboard
        loadUnitsData();
    }
}

// Reset form mode
function resetFormMode() {
    editMode = false;
    currentUnitId = null;
    uploadedPhotos = [];
    clearPhotoPreview();
    document.getElementById('modalTitle').textContent = 'Add New Unit';
    document.getElementById('submitButton').textContent = 'Add Unit';
}

// Toggle unit status
function toggleUnitStatus(unitId) {
    const units = StaycationData.loadData('units') || [];
    const unitIndex = units.findIndex(u => u.id === unitId);
    
    if (unitIndex !== -1) {
        const currentStatus = units[unitIndex].status;
        
        if (currentStatus === 'available') {
            units[unitIndex].status = 'maintenance';
        } else if (currentStatus === 'maintenance') {
            units[unitIndex].status = 'available';
        }
        // Don't toggle occupied units automatically
        
        StaycationData.saveData('units', units);
        showSuccess('Unit status updated successfully!');
        loadUnitsData();
    }
}

// View unit details
function viewUnitDetails(unitId) {
    const units = StaycationData.loadData('units') || [];
    const unit = units.find(u => u.id === unitId);
    
    if (!unit) return;
    
    currentUnitId = unitId;
    
    const detailsDiv = document.getElementById('unitDetails');
    detailsDiv.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <!-- Basic Information -->
            <div class="space-y-4">
                <div>
                    <h4 class="text-slate-300 text-sm font-semibold mb-3">Basic Information</h4>
                    <div class="bg-slate-700/50 rounded-lg p-4 space-y-3">
                        <div class="flex justify-between">
                            <span class="text-slate-400">Unit Name:</span>
                            <span class="text-white font-semibold">${unit.name}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-slate-400">Tower:</span>
                            <span class="text-white">${unit.tower}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-slate-400">Floor:</span>
                            <span class="text-white">${unit.floor}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-slate-400">View:</span>
                            <span class="text-white">${unit.view}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-slate-400">Status:</span>
                            <span>${StaycationData.getStatusBadge(unit.status)}</span>
                        </div>
                    </div>
                </div>
                
                <!-- Pricing -->
                <div>
                    <h4 class="text-slate-300 text-sm font-semibold mb-3">Pricing</h4>
                    <div class="bg-slate-700/50 rounded-lg p-4 space-y-3">
                        <div class="flex justify-between">
                            <span class="text-slate-400">Weekday Rate:</span>
                            <span class="text-white font-semibold">${StaycationData.formatCurrency(unit.weekdayRate)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-slate-400">Weekend Rate:</span>
                            <span class="text-white font-semibold">${StaycationData.formatCurrency(unit.weekendRate)}</span>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Amenities & Description -->
            <div class="space-y-4">
                <div>
                    <h4 class="text-slate-300 text-sm font-semibold mb-3">Amenities</h4>
                    <div class="bg-slate-700/50 rounded-lg p-4">
                        <div class="flex flex-wrap gap-2">
                            ${unit.amenities.map(amenity => 
                                `<span class="bg-amber-500/20 text-amber-400 px-3 py-1 rounded-full text-sm">${amenity}</span>`
                            ).join('')}
                        </div>
                    </div>
                </div>
                
                ${unit.description ? `
                <div>
                    <h4 class="text-slate-300 text-sm font-semibold mb-3">Description</h4>
                    <div class="bg-slate-700/50 rounded-lg p-4">
                        <p class="text-white">${unit.description}</p>
                    </div>
                </div>
                ` : ''}
                
                <!-- Unit Photos -->
                ${unit.images && unit.images.length > 0 ? `
                <div>
                    <h4 class="text-slate-300 text-sm font-semibold mb-3">Unit Photos (${unit.images.length})</h4>
                    <div class="bg-slate-700/50 rounded-lg p-4">
                        <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
                            ${unit.images.map((image, index) => `
                                <div class="relative group cursor-pointer" onclick="viewFullImage('${image.data}')">
                                    <img src="${image.data}" alt="${image.name}" 
                                         class="w-full h-20 object-cover rounded-lg border border-slate-600">
                                    <div class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                                        <i class="fas fa-expand text-white text-lg"></i>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
                ` : ''}
                
                <!-- Quick Actions -->
                <div>
                    <h4 class="text-slate-300 text-sm font-semibold mb-3">Quick Actions</h4>
                    <div class="space-y-2">
                        <button onclick="editUnit('${unit.id}'); closeModal('unitDetailModal')" 
                                class="w-full bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition">
                            <i class="fas fa-edit mr-2"></i>Edit Unit Details
                        </button>
                        <button onclick="toggleUnitStatus('${unit.id}'); closeModal('unitDetailModal')" 
                                class="w-full ${unit.status === 'available' ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'} text-white py-2 px-4 rounded-lg transition">
                            <i class="fas ${unit.status === 'available' ? 'fa-pause' : 'fa-play'} mr-2"></i>
                            ${unit.status === 'available' ? 'Set to Maintenance' : 'Set to Available'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Booking History -->
        <div class="mt-6">
            <h4 class="text-slate-300 text-sm font-semibold mb-3">Recent Bookings</h4>
            <div class="bg-slate-700/50 rounded-lg p-4">
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <div>
                            <p class="text-white">Juan Dela Cruz</p>
                            <p class="text-slate-400 text-sm">Sep 6-7, 2024</p>
                        </div>
                        <span class="status-approved px-3 py-1 rounded-full text-xs font-semibold">Completed</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <div>
                            <p class="text-white">Maria Santos</p>
                            <p class="text-slate-400 text-sm">Sep 8-9, 2024</p>
                        </div>
                        <span class="status-pending px-3 py-1 rounded-full text-xs font-semibold">Pending</span>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    StaycationData.openModal('unitDetailModal');
}

// Handle modal close to reset form mode
document.addEventListener('click', function(e) {
    if (e.target.onclick && e.target.onclick.toString().includes('closeModal')) {
        setTimeout(resetFormMode, 100);
    }
});

// Photo Upload Functions
function handlePhotoUpload(input) {
    const files = Array.from(input.files);
    const maxFiles = 10;
    const maxSize = 10 * 1024 * 1024; // 10MB

    if (uploadedPhotos.length + files.length > maxFiles) {
        showError(`Maximum ${maxFiles} photos allowed. You can upload ${maxFiles - uploadedPhotos.length} more.`);
        return;
    }

    files.forEach(file => {
        if (file.size > maxSize) {
            showError(`Photo ${file.name} is too large. Maximum size is 10MB.`);
            return;
        }
        
        if (!file.type.startsWith('image/')) {
            showError(`${file.name} is not a valid image file.`);
            return;
        }
        
        const reader = new FileReader();
        reader.onload = async function(e) {
            const photoData = {
                id: Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                name: file.name,
                data: e.target.result,
                size: file.size
            };

            uploadedPhotos.push(photoData);
            displayPhotosInPreview();

            // If editing an existing unit, upload to database immediately
            if (editMode && currentUnitId) {
                try {
                    const response = await fetch('../php/api/havens.php?action=upload_image', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            haven_id: currentUnitId,
                            image_data: photoData
                        })
                    });

                    const result = await response.json();
                    if (result.success) {
                        showSuccess('Image uploaded successfully!');
                        // Update the photo ID with the server response
                        photoData.id = result.image.id;
                    } else {
                        showError('Failed to upload image: ' + result.message);
                        // Remove from uploadedPhotos if failed
                        const index = uploadedPhotos.findIndex(p => p.id === photoData.id);
                        if (index > -1) {
                            uploadedPhotos.splice(index, 1);
                            displayPhotosInPreview();
                        }
                    }
                } catch (error) {
                    console.error('Error uploading image:', error);
                    showError('Failed to upload image. Please check your connection.');
                }
            }
        };
        reader.readAsDataURL(file);
    });
    
    // Clear the input so the same file can be selected again
    input.value = '';
}

function displayPhotosInPreview() {
    const previewDiv = document.getElementById('photoPreview');
    
    if (uploadedPhotos.length === 0) {
        previewDiv.classList.add('hidden');
        return;
    }
    
    previewDiv.classList.remove('hidden');
    previewDiv.innerHTML = uploadedPhotos.map((photo, index) => `
        <div class="relative group">
            <img src="${photo.data}" alt="${photo.name}" 
                 class="w-full h-32 object-cover rounded-lg border-2 border-slate-600">
            <div class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                <button onclick="removePhoto(${index})" 
                        class="bg-red-500 hover:bg-red-600 text-white p-2 rounded-full transition">
                    <i class="fas fa-trash text-sm"></i>
                </button>
            </div>
            <div class="absolute bottom-1 left-1 bg-black/70 text-white text-xs px-2 py-1 rounded">
                ${index + 1}
            </div>
        </div>
    `).join('');
}

async function removePhoto(index) {
    const photo = uploadedPhotos[index];

    // If editing existing unit and photo has server ID, delete from database
    if (editMode && currentUnitId && photo.id && photo.id.length > 20) {
        try {
            const response = await fetch('../php/api/havens.php?action=delete_image', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    haven_id: currentUnitId,
                    image_id: photo.id
                })
            });

            const result = await response.json();
            if (result.success) {
                showSuccess('Image deleted successfully!');
            } else {
                showError('Failed to delete image: ' + result.message);
                return; // Don't remove from local array if server delete failed
            }
        } catch (error) {
            console.error('Error deleting image:', error);
            showError('Failed to delete image. Please check your connection.');
            return;
        }
    }

    // Remove from local array
    uploadedPhotos.splice(index, 1);
    displayPhotosInPreview();
}

function clearPhotoPreview() {
    const previewDiv = document.getElementById('photoPreview');
    previewDiv.classList.add('hidden');
    previewDiv.innerHTML = '';
}

// View full image function
function viewFullImage(imageSrc) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4';
    modal.onclick = function(e) {
        if (e.target === modal) {
            document.body.removeChild(modal);
        }
    };
    
    modal.innerHTML = `
        <div class="relative max-w-4xl max-h-full">
            <img src="${imageSrc}" class="max-w-full max-h-full object-contain rounded-lg">
            <button onclick="document.body.removeChild(this.closest('.fixed'))" 
                    class="absolute top-4 right-4 bg-red-500 hover:bg-red-600 text-white p-2 rounded-full">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Export functions for global access
window.UnitManagement = {
    addNewUnit,
    editUnit,
    updateUnit,
    toggleUnitStatus,
    viewUnitDetails,
    resetFormMode
};

// Export photo functions globally
window.handlePhotoUpload = handlePhotoUpload;
window.removePhoto = removePhoto;
window.viewFullImage = viewFullImage;