// Load admin units data and defaults
function loadAdminUnitsData() {
    const adminUnits = JSON.parse(localStorage.getItem('staycation_units') || '[]');
    return adminUnits;
}

const havenDataDefaults = {
    '1': { name: 'Tower D - Haven 1', tower: 'Tower D', floor: '10th Floor', view: 'City View', image: 'assets/images/haven1.jpg', fallbackImage: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=600&fit=crop', amenities: ['WiFi', 'Netflix', 'Balcony'], basePrice: 1799, weekendPrice: 1999, rating: 4.85, reviews: 95 },
    '2': { name: 'Tower D - Haven 2', tower: 'Tower D', floor: '15th Floor', view: 'City View', image: 'assets/images/haven2.jpg', fallbackImage: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=600&fit=crop', amenities: ['WiFi', 'Netflix', 'PS4', 'Glow Bed'], basePrice: 1799, weekendPrice: 1999, rating: 4.92, reviews: 88 },
    '3': { name: 'Tower D - Haven 3', tower: 'Tower D', floor: '12th Floor', view: 'Garden View', image: 'assets/images/haven3.jpg', fallbackImage: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&h=600&fit=crop', amenities: ['WiFi', 'Netflix', 'Balcony'], basePrice: 1799, weekendPrice: 1999, rating: 4.85, reviews: 72 },
    '4': { name: 'Tower D - Haven 4', tower: 'Tower D', floor: '18th Floor', view: 'City View', image: 'assets/images/haven4.jpg', fallbackImage: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&h=600&fit=crop', amenities: ['WiFi', 'Netflix', 'PS4', 'Glow Bed', 'Balcony'], basePrice: 1799, weekendPrice: 1999, rating: 4.96, reviews: 105 },
    '5': { name: 'Tower D - Haven 5', tower: 'Tower D', floor: '20th Floor', view: 'Skyline View', image: 'assets/images/haven5.jpg', fallbackImage: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&h=600&fit=crop', amenities: ['WiFi', 'Netflix', 'Glow Bed', 'Balcony'], basePrice: 1799, weekendPrice: 1999, rating: 4.89, reviews: 93 },
    '7': { name: 'Tower D - Haven 7', tower: 'Tower D', floor: '25th Floor', view: 'Premium City View', image: 'assets/images/haven7.jpg', fallbackImage: 'https://images.unsplash.com/photo-1540518614846-7eded47ee09f?w=800&h=600&fit=crop', amenities: ['WiFi', 'Netflix', 'PS4', 'Glow Bed', 'Balcony'], basePrice: 1799, weekendPrice: 1999, rating: 4.94, reviews: 128 },
    '8': { name: 'Tower D - Haven 8', tower: 'Tower D', floor: '22nd Floor', view: 'Skyline View', image: 'assets/images/haven8.jpg', fallbackImage: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&h=600&fit=crop', amenities: ['WiFi', 'Netflix', 'Balcony'], basePrice: 1799, weekendPrice: 1999, rating: 4.91, reviews: 82 },
    '9': { name: 'Tower A - Haven 9', tower: 'Tower A', floor: '30th Floor', view: 'Premium Skyline View', image: 'assets/images/haven9.jpg', fallbackImage: 'https://images.unsplash.com/photo-1568495248636-6432b97bd949?w=800&h=600&fit=crop', amenities: ['WiFi', 'Netflix', 'PS4', 'Glow Bed', 'Balcony'], basePrice: 1799, weekendPrice: 1999, rating: 4.98, reviews: 142 }
};

// Get combined haven data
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
                rating: havenDataDefaults[havenId]?.rating || 4.8,
                reviews: havenDataDefaults[havenId]?.reviews || 75,
                allImages: unit.images || []
            };
        });
        return displayData;
    }
    return havenDataDefaults;
}

// Reservation state
let reservationData = {
    adults: 1,
    children: 0,
    infants: 0,
    checkin: '',
    checkout: '',
    haven: '',
    nights: 0,
    totalPrice: 0
};

// Parse URL parameters
function getURLParams() {
    const params = new URLSearchParams(window.location.search);
    return {
        haven: params.get('haven'),
        checkin: params.get('checkin'),
        checkout: params.get('checkout'),
        adults: parseInt(params.get('adults')) || 1,
        children: parseInt(params.get('children')) || 0,
        infants: parseInt(params.get('infants')) || 0
    };
}

// Calculate number of nights
function calculateNights(checkin, checkout) {
    if (!checkin || !checkout) return 0;
    const checkinDate = new Date(checkin);
    const checkoutDate = new Date(checkout);
    const diffTime = checkoutDate - checkinDate;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
}

// Calculate price
function calculatePrice(haven, checkin, checkout) {
    const havenData = getHavenData()[haven];
    if (!havenData || !checkin || !checkout) return 0;
    
    const nights = calculateNights(checkin, checkout);
    if (nights <= 0) return 0;
    
    const checkinDate = new Date(checkin);
    const dayOfWeek = checkinDate.getDay();
    const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
    
    const pricePerNight = isWeekend ? havenData.weekendPrice : havenData.basePrice;
    return pricePerNight * nights;
}

// Display haven header
function displayHavenHeader(haven) {
    const havenData = getHavenData()[haven];
    if (!havenData) return;
    
    document.getElementById('havenHeader').innerHTML = `
        <h1 class="text-2xl font-bold text-gray-900 mb-2">${havenData.name} w/ ${havenData.amenities.includes('PS4') ? 'PS4' : 'Premium Amenities'}</h1>
        <div class="flex items-center space-x-4 text-sm">
            <div class="flex items-center">
                <i class="fas fa-star rating-stars mr-1"></i>
                <span class="font-semibold">${havenData.rating}</span>
                <span class="text-gray-500">(${havenData.reviews})</span>
            </div>
            <span class="text-gray-500">•</span>
            <span class="text-gray-600">${havenData.view}, ${havenData.tower}</span>
        </div>
    `;
}

// Display haven images
function displayHavenImages(haven) {
    const havenData = getHavenData()[haven];
    if (!havenData) return;
    
    // If admin has uploaded multiple images, show them
    if (havenData.allImages && havenData.allImages.length > 1) {
        const images = havenData.allImages.slice(0, 5); // Show up to 5 images
        document.getElementById('havenImages').innerHTML = `
            <div class="grid grid-cols-2 gap-2 rounded-xl overflow-hidden">
                <div class="col-span-1 row-span-2">
                    <img src="${images[0].data}" alt="${havenData.name}" class="w-full h-80 object-cover">
                </div>
                ${images.slice(1, 5).map((img, index) => `
                    <div class="${index >= 2 ? 'relative' : ''}">
                        <img src="${img.data}" alt="${havenData.name}" class="w-full h-39 object-cover">
                        ${index === 2 && images.length > 4 ? `
                            <div class="absolute inset-0 bg-black/50 flex items-center justify-center">
                                <span class="text-white font-semibold">+${images.length - 4} more</span>
                            </div>
                        ` : ''}
                    </div>
                `).join('')}
            </div>
        `;
    } else {
        // Single image fallback
        document.getElementById('havenImages').innerHTML = `
            <div class="rounded-xl overflow-hidden">
                <img src="${havenData.image}" alt="${havenData.name}" 
                     class="w-full h-80 object-cover"
                     onerror="this.src='${havenData.fallbackImage}'">
            </div>
        `;
    }
}

// Display amenities
function displayAmenities(haven) {
    const havenData = getHavenData()[haven];
    if (!havenData) return;
    
    const amenityIcons = {
        'WiFi': 'fas fa-wifi',
        'Netflix': 'fab fa-netflix',
        'PS4': 'fab fa-playstation',
        'Glow Bed': 'fas fa-bed',
        'Balcony': 'fas fa-building',
        'Kitchen': 'fas fa-utensils',
        'Pool Access': 'fas fa-swimming-pool',
        'Parking': 'fas fa-car'
    };
    
    document.getElementById('amenitiesList').innerHTML = havenData.amenities.map(amenity => `
        <div class="flex items-center space-x-3 py-2">
            <i class="${amenityIcons[amenity] || 'fas fa-check'} text-gray-600"></i>
            <span class="text-gray-900">${amenity}</span>
        </div>
    `).join('');
}

// Display price header
function displayPriceHeader(haven, checkin) {
    const havenData = getHavenData()[haven];
    if (!havenData) return;
    
    const checkinDate = new Date(checkin);
    const dayOfWeek = checkinDate.getDay();
    const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
    const pricePerNight = isWeekend ? havenData.weekendPrice : havenData.basePrice;
    
    document.getElementById('priceHeader').innerHTML = `
        <div class="flex items-baseline space-x-2">
            <span class="text-2xl font-bold text-gray-900">₱${pricePerNight.toLocaleString()}</span>
            <span class="text-gray-600">night</span>
        </div>
        <div class="flex items-center space-x-2">
            <div class="flex items-center">
                <i class="fas fa-star rating-stars mr-1"></i>
                <span class="font-semibold">${havenData.rating}</span>
            </div>
            <span class="text-gray-500">•</span>
            <span class="text-gray-600 underline">${havenData.reviews} reviews</span>
        </div>
    `;
}

// Update guest display
function updateGuestDisplay() {
    const totalGuests = reservationData.adults + reservationData.children;
    let display = `${totalGuests} guest${totalGuests > 1 ? 's' : ''}`;
    if (reservationData.infants > 0) {
        display += `, ${reservationData.infants} infant${reservationData.infants > 1 ? 's' : ''}`;
    }
    document.getElementById('guestDisplay').textContent = display;
}

// Update guest counts in reservation
function updateReservationGuests(type, change) {
    const currentValue = reservationData[type];
    const newValue = Math.max(0, currentValue + change);
    
    if (type === 'adults' && newValue < 1) return;
    
    reservationData[type] = newValue;
    document.getElementById(`reservation${type.charAt(0).toUpperCase() + type.slice(1)}Count`).textContent = newValue;
    updateGuestDisplay();
    updatePriceBreakdown();
}

// Toggle guest editor
function toggleGuestEditor() {
    const editor = document.getElementById('guestEditor');
    editor.classList.toggle('hidden');
}

// Update price breakdown
function updatePriceBreakdown() {
    if (!reservationData.checkin || !reservationData.checkout || !reservationData.haven) return;
    
    const havenData = getHavenData()[reservationData.haven];
    const nights = reservationData.nights;
    const basePrice = calculatePrice(reservationData.haven, reservationData.checkin, reservationData.checkout);
    
    // Extra pax fee calculation
    const totalGuests = reservationData.adults + reservationData.children;
    const extraPax = Math.max(0, totalGuests - 2);
    const extraPaxFee = extraPax * 300 * nights;
    
    const subtotal = basePrice + extraPaxFee;
    const cleaningFee = 500;
    const serviceFee = Math.round(subtotal * 0.1);
    const total = subtotal + cleaningFee + serviceFee;
    
    reservationData.totalPrice = total;
    
    const breakdown = `
        <div class="flex justify-between items-center">
            <span class="text-gray-900">₱${(basePrice / nights).toLocaleString()} × ${nights} night${nights > 1 ? 's' : ''}</span>
            <span class="text-gray-900">₱${basePrice.toLocaleString()}</span>
        </div>
        ${extraPaxFee > 0 ? `
        <div class="flex justify-between items-center">
            <span class="text-gray-900">Extra pax fee (${extraPax} × ₱300 × ${nights} night${nights > 1 ? 's' : ''})</span>
            <span class="text-gray-900">₱${extraPaxFee.toLocaleString()}</span>
        </div>
        ` : ''}
        <div class="flex justify-between items-center">
            <span class="text-gray-900 underline">Cleaning fee</span>
            <span class="text-gray-900">₱${cleaningFee.toLocaleString()}</span>
        </div>
        <div class="flex justify-between items-center">
            <span class="text-gray-900 underline">Service fee</span>
            <span class="text-gray-900">₱${serviceFee.toLocaleString()}</span>
        </div>
    `;
    
    document.getElementById('priceBreakdown').innerHTML = breakdown;
    document.getElementById('totalPrice').textContent = `₱${total.toLocaleString()}`;
}

// Proceed to checkout
function proceedToCheckout() {
    // Store reservation data
    localStorage.setItem('reservationData', JSON.stringify(reservationData));
    
    // Go to checkout page
    window.location.href = 'checkout.html';
}

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    const params = getURLParams();
    
    if (!params.haven) {
        window.location.href = 'index.html';
        return;
    }
    
    // Initialize reservation data
    reservationData.haven = params.haven;
    reservationData.checkin = params.checkin || '';
    reservationData.checkout = params.checkout || '';
    reservationData.adults = params.adults;
    reservationData.children = params.children;
    reservationData.infants = params.infants;
    reservationData.nights = calculateNights(params.checkin, params.checkout);
    
    // Display haven information
    displayHavenHeader(params.haven);
    displayHavenImages(params.haven);
    displayAmenities(params.haven);
    displayPriceHeader(params.haven, params.checkin);
    
    // Set form values
    document.getElementById('checkinInput').value = params.checkin || '';
    document.getElementById('checkoutInput').value = params.checkout || '';
    document.getElementById('reservationAdultsCount').textContent = params.adults;
    document.getElementById('reservationChildrenCount').textContent = params.children;
    document.getElementById('reservationInfantsCount').textContent = params.infants;
    
    // Update displays
    updateGuestDisplay();
    updatePriceBreakdown();
});