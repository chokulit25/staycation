// Load admin units data and create haven display data
function loadAdminUnitsData() {
    const adminUnits = JSON.parse(localStorage.getItem('staycation_units') || '[]');
    return adminUnits;
}

// Default haven data as fallback
const havenDataDefaults = {
    '1': {
        name: 'Tower D - Haven 1',
        tower: 'Tower D',
        floor: '10th Floor',
        view: 'City View',
        image: 'assets/images/haven1.jpg',
        fallbackImage: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=600&fit=crop',
        amenities: ['WiFi', 'Netflix', 'Balcony'],
        basePrice: 1799,
        weekendPrice: 1999,
        rating: 4.85,
        reviews: 95
    },
    '2': {
        name: 'Tower D - Haven 2',
        tower: 'Tower D',
        floor: '15th Floor',
        view: 'City View',
        image: 'assets/images/haven2.jpg',
        fallbackImage: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=600&fit=crop',
        amenities: ['WiFi', 'Netflix', 'PS4', 'Glow Bed'],
        basePrice: 1799,
        weekendPrice: 1999,
        rating: 4.92,
        reviews: 88
    },
    '3': {
        name: 'Tower D - Haven 3',
        tower: 'Tower D',
        floor: '12th Floor',
        view: 'Garden View',
        image: 'assets/images/haven3.jpg',
        fallbackImage: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&h=600&fit=crop',
        amenities: ['WiFi', 'Netflix', 'Balcony'],
        basePrice: 1799,
        weekendPrice: 1999,
        rating: 4.85,
        reviews: 72
    },
    '4': {
        name: 'Tower D - Haven 4',
        tower: 'Tower D',
        floor: '18th Floor',
        view: 'City View',
        image: 'assets/images/haven4.jpg',
        fallbackImage: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&h=600&fit=crop',
        amenities: ['WiFi', 'Netflix', 'PS4', 'Glow Bed', 'Balcony'],
        basePrice: 1799,
        weekendPrice: 1999,
        rating: 4.96,
        reviews: 105
    },
    '5': {
        name: 'Tower D - Haven 5',
        tower: 'Tower D',
        floor: '20th Floor',
        view: 'Skyline View',
        image: 'assets/images/haven5.jpg',
        fallbackImage: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&h=600&fit=crop',
        amenities: ['WiFi', 'Netflix', 'Glow Bed', 'Balcony'],
        basePrice: 1799,
        weekendPrice: 1999,
        rating: 4.89,
        reviews: 93
    },
    '7': {
        name: 'Tower D - Haven 7',
        tower: 'Tower D',
        floor: '25th Floor',
        view: 'Premium City View',
        image: 'assets/images/haven7.jpg',
        fallbackImage: 'https://images.unsplash.com/photo-1540518614846-7eded47ee09f?w=800&h=600&fit=crop',
        amenities: ['WiFi', 'Netflix', 'PS4', 'Glow Bed', 'Balcony'],
        basePrice: 1799,
        weekendPrice: 1999,
        rating: 4.94,
        reviews: 128
    },
    '8': {
        name: 'Tower D - Haven 8',
        tower: 'Tower D',
        floor: '22nd Floor',
        view: 'Skyline View',
        image: 'assets/images/haven8.jpg',
        fallbackImage: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&h=600&fit=crop',
        amenities: ['WiFi', 'Netflix', 'Balcony'],
        basePrice: 1799,
        weekendPrice: 1999,
        rating: 4.91,
        reviews: 82
    },
    '9': {
        name: 'Tower A - Haven 9',
        tower: 'Tower A',
        floor: '30th Floor',
        view: 'Premium Skyline View',
        image: 'assets/images/haven9.jpg',
        fallbackImage: 'https://images.unsplash.com/photo-1568495248636-6432b97bd949?w=800&h=600&fit=crop',
        amenities: ['WiFi', 'Netflix', 'PS4', 'Glow Bed', 'Balcony'],
        basePrice: 1799,
        weekendPrice: 1999,
        rating: 4.98,
        reviews: 142
    }
};

// Get combined haven data (admin + defaults)
function getHavenData() {
    const adminUnits = loadAdminUnitsData();
    const displayData = {};
    
    if (adminUnits.length > 0) {
        adminUnits.forEach((unit, index) => {
            const havenId = (index + 2).toString();
            displayData[havenId] = {
                name: unit.name,
                tower: unit.tower,
                floor: unit.floor,
                view: unit.view,
                image: unit.images && unit.images.length > 0 ? unit.images[0].data : havenDataDefaults[havenId]?.image,
                fallbackImage: havenDataDefaults[havenId]?.fallbackImage || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=600&fit=crop',
                amenities: unit.amenities || [],
                basePrice: unit.weekdayRate,
                weekendPrice: unit.weekendRate,
                status: unit.status,
                rating: havenDataDefaults[havenId]?.rating || 4.8,
                reviews: havenDataDefaults[havenId]?.reviews || 75,
                allImages: unit.images || []
            };
        });
        return displayData;
    }
    return havenDataDefaults;
}

// Parse URL parameters
function getURLParams() {
    const params = new URLSearchParams(window.location.search);
    return {
        where: params.get('where'),
        checkin: params.get('checkin'),
        checkout: params.get('checkout'),
        adults: parseInt(params.get('adults')) || 1,
        children: parseInt(params.get('children')) || 0,
        infants: parseInt(params.get('infants')) || 0
    };
}

// Calculate price per night
function calculatePrice(haven, checkinDate) {
    if (!checkinDate) {
        return haven.basePrice; // Default to weekday rate
    }
    
    const date = new Date(checkinDate);
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
    
    return isWeekend ? haven.weekendPrice : haven.basePrice;
}

// Create haven card HTML (Airbnb style)
function createHavenCard(havenId, searchParams) {
    const haven = getHavenData()[havenId];
    if (!haven) return '';
    
    const price = calculatePrice(haven, searchParams.checkin);
    const hasPS4 = haven.amenities.includes('PS4');
    
    return `
        <div class="haven-card bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200 cursor-pointer" onclick="selectHaven('${havenId}')">
            <div class="relative overflow-hidden h-64">
                <img src="${haven.image}" 
                     alt="${haven.name}"
                     class="w-full h-full object-cover"
                     onerror="this.src='${haven.fallbackImage}'">
                ${hasPS4 ? '<div class="absolute top-3 right-3 bg-white text-gray-800 text-xs px-2 py-1 rounded-full font-medium shadow-sm">PS4</div>' : ''}
                <div class="absolute top-3 left-3 bg-white/90 backdrop-blur-sm rounded-lg px-2 py-1">
                    <div class="text-xs font-semibold text-gray-800">${haven.tower}</div>
                </div>
            </div>
            
            <div class="p-4">
                <div class="flex justify-between items-start mb-2">
                    <div class="flex-1">
                        <h3 class="font-semibold text-gray-900 truncate">${haven.name}</h3>
                        <p class="text-sm text-gray-500">${haven.view} • ${haven.floor}</p>
                    </div>
                    <div class="flex items-center gap-1 ml-2">
                        <i class="fas fa-star rating-stars text-xs"></i>
                        <span class="text-sm font-medium">${haven.rating}</span>
                        <span class="text-sm text-gray-500">(${haven.reviews})</span>
                    </div>
                </div>
                
                <div class="flex flex-wrap gap-1 mb-3">
                    ${haven.amenities.slice(0, 3).map(amenity => 
                        `<span class="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">${amenity}</span>`
                    ).join('')}
                    ${haven.amenities.length > 3 ? 
                        `<span class="text-xs text-gray-500">+${haven.amenities.length - 3} more</span>` : ''
                    }
                </div>
                
                <div class="flex justify-between items-center">
                    <div class="text-sm text-gray-600">
                        <i class="fas fa-users mr-1"></i>
                        Up to 4 guests
                    </div>
                    <div class="text-right">
                        <div class="font-bold text-gray-900">₱${price.toLocaleString()}</div>
                        <div class="text-xs text-gray-500">per night</div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Update search summary
function updateSearchSummary(params) {
    const summary = document.getElementById('searchSummary');
    const parts = [];
    
    if (params.checkin) parts.push(`${new Date(params.checkin).toLocaleDateString()}`);
    if (params.checkout) parts.push(`${new Date(params.checkout).toLocaleDateString()}`);
    
    const totalGuests = params.adults + params.children + params.infants;
    if (totalGuests > 0) parts.push(`${totalGuests} guest${totalGuests > 1 ? 's' : ''}`);
    
    if (parts.length > 0) {
        summary.textContent = parts.join(' • ');
    } else {
        summary.textContent = 'All available stays';
    }
}

// Filter havens based on search criteria
function filterHavens(params) {
    let availableHavens = Object.keys(getHavenData()).filter(id => {
        const haven = getHavenData()[id];
        
        // If specific haven was selected, show only that one
        if (params.where && params.where === id) {
            return true;
        }
        
        // If no specific haven selected, show available units
        if (haven.status) {
            return haven.status === 'available';
        }
        
        return true; // Show all default havens if no admin data
    });
    
    return availableHavens;
}

// Handle haven selection - goes to reservation page
function selectHaven(havenId) {
    const params = getURLParams();
    const reservationUrl = new URLSearchParams({
        haven: havenId,
        checkin: params.checkin || '',
        checkout: params.checkout || '',
        adults: params.adults,
        children: params.children,
        infants: params.infants
    });
    
    // Go to reservation page (like Airbnb's booking page)
    window.location.href = `reservation.html?${reservationUrl.toString()}`;
}

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    const params = getURLParams();
    const availableHavens = filterHavens(params);
    
    // Update search summary
    updateSearchSummary(params);
    
    // Show results
    const havensGrid = document.getElementById('havensGrid');
    const noResults = document.getElementById('noResults');
    const resultsCount = document.getElementById('resultsCount');
    
    if (availableHavens.length > 0) {
        havensGrid.innerHTML = availableHavens
            .map(havenId => createHavenCard(havenId, params))
            .join('');
        noResults.classList.add('hidden');
        resultsCount.textContent = availableHavens.length;
    } else {
        havensGrid.innerHTML = '';
        noResults.classList.remove('hidden');
        resultsCount.textContent = 0;
    }
});