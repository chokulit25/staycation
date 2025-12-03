// Load reservation data and haven data
let reservationData = {};
let havenData = {};

// Load admin units data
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
                reviews: havenDataDefaults[havenId]?.reviews || 75
            };
        });
        return displayData;
    }
    return havenDataDefaults;
}

// Display haven summary
function displayHavenSummary() {
    const haven = getHavenData()[reservationData.haven];
    if (!haven) return;
    
    document.getElementById('havenSummary').innerHTML = `
        <div class="flex space-x-4">
            <img src="${haven.image}" alt="${haven.name}" 
                 class="w-24 h-24 object-cover rounded-lg"
                 onerror="this.src='${haven.fallbackImage}'">
            <div class="flex-1">
                <h3 class="font-semibold text-gray-900 mb-1">${haven.name} w/ ${haven.amenities.includes('PS4') ? 'PS4' : 'Premium Amenities'}</h3>
                <p class="text-sm text-gray-600 mb-2">${haven.view} • ${haven.tower}</p>
                <div class="flex items-center text-sm">
                    <i class="fas fa-star text-yellow-500 mr-1"></i>
                    <span class="font-semibold">${haven.rating}</span>
                    <span class="text-gray-500 ml-1">(${haven.reviews} reviews)</span>
                    <span class="text-gray-500 ml-2">•</span>
                    <span class="text-gray-500 ml-2">Guest favorite</span>
                </div>
            </div>
        </div>
    `;
}

// Display trip details
function displayTripDetails() {
    const checkinDate = new Date(reservationData.checkin);
    const checkoutDate = new Date(reservationData.checkout);
    const totalGuests = reservationData.adults + reservationData.children + reservationData.infants;
    
    document.getElementById('tripDetails').innerHTML = `
        <div>
            <h4 class="font-medium text-gray-900">Dates</h4>
            <p class="text-sm text-gray-600">${checkinDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${checkoutDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
            <button class="text-sm text-pink-600 underline mt-1">Change</button>
        </div>
        <div>
            <h4 class="font-medium text-gray-900">Guests</h4>
            <p class="text-sm text-gray-600">${reservationData.adults} adult${reservationData.adults > 1 ? 's' : ''}${reservationData.children > 0 ? `, ${reservationData.children} child${reservationData.children > 1 ? 'ren' : ''}` : ''}${reservationData.infants > 0 ? `, ${reservationData.infants} infant${reservationData.infants > 1 ? 's' : ''}` : ''}</p>
            <button class="text-sm text-pink-600 underline mt-1">Change</button>
        </div>
    `;
}

// Display price details
function displayPriceDetails() {
    const haven = getHavenData()[reservationData.haven];
    const nights = reservationData.nights;
    
    // Calculate base price per night
    const checkinDate = new Date(reservationData.checkin);
    const dayOfWeek = checkinDate.getDay();
    const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
    const pricePerNight = isWeekend ? haven.weekendPrice : haven.basePrice;
    const basePrice = pricePerNight * nights;
    
    // Extra pax fee calculation
    const totalGuests = reservationData.adults + reservationData.children;
    const extraPax = Math.max(0, totalGuests - 2);
    const extraPaxFee = extraPax * 300 * nights;
    
    const subtotal = basePrice + extraPaxFee;
    const cleaningFee = 500;
    const serviceFee = Math.round(subtotal * 0.1);
    const total = subtotal + cleaningFee + serviceFee;
    
    let priceBreakdown = `
        <div class="flex justify-between items-center">
            <span class="text-gray-900">₱${pricePerNight.toLocaleString()} × ${nights} night${nights > 1 ? 's' : ''}</span>
            <span class="text-gray-900">₱${basePrice.toLocaleString()}</span>
        </div>
    `;
    
    if (extraPaxFee > 0) {
        priceBreakdown += `
            <div class="flex justify-between items-center">
                <span class="text-gray-900">Extra pax fee</span>
                <span class="text-gray-900">₱${extraPaxFee.toLocaleString()}</span>
            </div>
        `;
    }
    
    priceBreakdown += `
        <div class="flex justify-between items-center">
            <span class="text-gray-900 underline">Cleaning fee</span>
            <span class="text-gray-900">₱${cleaningFee.toLocaleString()}</span>
        </div>
        <div class="flex justify-between items-center">
            <span class="text-gray-900 underline">Service fee</span>
            <span class="text-gray-900">₱${serviceFee.toLocaleString()}</span>
        </div>
    `;
    
    document.getElementById('priceDetails').innerHTML = priceBreakdown;
    document.getElementById('finalTotal').textContent = `₱${total.toLocaleString()}`;
}

// Continue to payment step
function continueToPayment() {
    // Validate login form
    const form = document.getElementById('loginForm');
    const inputs = form.querySelectorAll('input[required]');
    let isValid = true;
    
    inputs.forEach(input => {
        if (!input.value.trim()) {
            isValid = false;
            input.classList.add('border-red-500');
        } else {
            input.classList.remove('border-red-500');
        }
    });
    
    if (!isValid) {
        console.log('Please fill in all required fields.');
        return;
    }
    
    // Show payment section and update progress
    document.getElementById('paymentSection').classList.remove('hidden');
    updateProgressStep(2);
    
    // Scroll to payment section
    document.getElementById('paymentSection').scrollIntoView({ behavior: 'smooth' });
}

// Continue to review step
function continueToReview() {
    // Check if payment method is selected
    const selectedPayment = document.querySelector('input[name="payment"]:checked');
    if (!selectedPayment) {
        console.log('Please select a payment method.');
        return;
    }
    
    // Show review section and update progress
    document.getElementById('reviewSection').classList.remove('hidden');
    updateProgressStep(3);
    
    // Scroll to review section
    document.getElementById('reviewSection').scrollIntoView({ behavior: 'smooth' });
}

// Update progress step visual
function updateProgressStep(step) {
    for (let i = 1; i <= step; i++) {
        const stepElements = document.querySelectorAll(`div:nth-child(${i * 2 - 1}) .w-6`);
        stepElements.forEach(el => {
            el.classList.remove('bg-gray-300', 'text-gray-600');
            el.classList.add('bg-gray-800', 'text-white');
        });
    }
}

// Confirm booking
async function confirmBooking() {
    // Check terms checkbox
    const termsChecked = document.getElementById('terms').checked;
    if (!termsChecked) {
        alert('Please agree to the terms and conditions.');
        return;
    }

    // Show loading state
    const button = event.target;
    button.disabled = true;
    button.textContent = 'Processing...';

    try {
        // Get haven details
        const haven = getHavenData()[reservationData.haven];

        // Prepare booking data - use API expected field names
        const bookingData = {
            haven: reservationData.haven,
            guestName: reservationData.guestName,
            guestEmail: reservationData.guestEmail,
            guestPhone: reservationData.guestPhone,
            checkInDate: reservationData.checkIn,
            checkOutDate: reservationData.checkOut,
            guest_count: reservationData.guests || 1,
            duration_type: reservationData.durationType || '21h',
            total_price: reservationData.totalPrice,
            payment_method: reservationData.paymentMethod || 'pending',
            specialRequests: reservationData.specialRequests || ''
        };

        console.log('Submitting booking:', bookingData);

        // Make API call to create booking
        const response = await fetch('php/api/bookings.php?action=create', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(bookingData)
        });

        // Check if response is OK
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Get response text first to check if it's valid JSON
        const responseText = await response.text();
        console.log('Raw response:', responseText);

        let result;
        try {
            result = JSON.parse(responseText);
        } catch (e) {
            console.error('Failed to parse JSON:', e);
            console.error('Response text:', responseText);
            throw new Error('Invalid response from server. Booking may have been created - please check your email or contact support.');
        }

        console.log('Booking response:', result);

        if (result.success) {
            // Store only minimal booking confirmation (avoid localStorage quota error)
            try {
                localStorage.setItem('bookingConfirmation', JSON.stringify({
                    bookingId: result.booking_id,
                    timestamp: new Date().toISOString()
                }));
            } catch (e) {
                console.warn('Could not save to localStorage:', e);
                // Continue anyway - booking is saved in database
            }

            // Redirect to confirmation page
            window.location.href = `confirmation.html?booking=${result.booking_id}`;
        } else {
            throw new Error(result.message || 'Failed to create booking');
        }
    } catch (error) {
        console.error('Booking error:', error);
        alert('Network error. Please check your connection and try again.\n\nError: ' + error.message);
        button.disabled = false;
        button.textContent = 'Confirm Booking';
    }
}

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    // Load reservation data
    const storedReservation = localStorage.getItem('reservationData');
    if (!storedReservation) {
        window.location.href = 'index.html';
        return;
    }
    
    reservationData = JSON.parse(storedReservation);
    
    // Display all sections
    displayHavenSummary();
    displayTripDetails();
    displayPriceDetails();
});