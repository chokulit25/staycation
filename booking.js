console.log('✅ Booking.js loaded - Version 2025100802 - Add-ons fixed to match test form logic');

// Pre-fill form with data from sessionStorage (from haven gallery modal)
function prefillFromSessionStorage() {
    const bookingDataStr = sessionStorage.getItem('bookingData');
    if (!bookingDataStr) {
        console.log('ℹ️ No booking data found in sessionStorage');
        return;
    }

    try {
        const bookingData = JSON.parse(bookingDataStr);
        console.log('✅ Found booking data in sessionStorage:', bookingData);

        // Use setTimeout to ensure DOM is fully rendered
        setTimeout(() => {
            // Try multiple possible field selectors - guest index starts from 0
            const firstNameInput = document.querySelector('input[name="guest_0_firstName"]') ||
                                   document.querySelector('input[name="guest_1_firstName"]') ||
                                   document.querySelector('input[placeholder*="First"]');
            const lastNameInput = document.querySelector('input[name="guest_0_lastName"]') ||
                                 document.querySelector('input[name="guest_1_lastName"]') ||
                                 document.querySelector('input[placeholder*="Last"]');
            const emailInput = document.querySelector('input[name="guest_0_email"]') ||
                              document.querySelector('input[name="guest_1_email"]') ||
                              document.querySelector('input[placeholder*="email"]') ||
                              document.querySelector('input[type="email"]');
            const phoneInput = document.querySelector('input[name="guest_0_phone"]') ||
                              document.querySelector('input[name="guest_1_phone"]') ||
                              document.querySelector('input[placeholder*="number"]') ||
                              document.querySelector('input[type="tel"]');

            console.log('🔍 Form fields found:', {
                firstName: !!firstNameInput,
                lastName: !!lastNameInput,
                email: !!emailInput,
                phone: !!phoneInput
            });

            // Pre-fill first and last name from sessionStorage
            if (firstNameInput && bookingData.guestFirstName) {
                firstNameInput.value = bookingData.guestFirstName;
                console.log('✅ Pre-filled first name:', bookingData.guestFirstName);
            }

            if (lastNameInput && bookingData.guestLastName) {
                lastNameInput.value = bookingData.guestLastName;
                console.log('✅ Pre-filled last name:', bookingData.guestLastName);
            }

            if (emailInput && bookingData.guestEmail) {
                emailInput.value = bookingData.guestEmail;
                console.log('✅ Pre-filled email:', bookingData.guestEmail);
            }

            if (phoneInput && bookingData.guestPhone) {
                phoneInput.value = bookingData.guestPhone;
                console.log('✅ Pre-filled phone:', bookingData.guestPhone);
            }

            console.log('✅ Pre-filled guest information from session storage');

        }, 500); // Wait 500ms for DOM to render

        // Optional: Clear sessionStorage after using it
        // sessionStorage.removeItem('bookingData');

    } catch (error) {
        console.error('❌ Error parsing booking data from sessionStorage:', error);
    }
}

// Load havens from database API
async function loadHavensFromAPI() {
    try {
        console.log('🔍 Loading havens from database API...');
        const response = await fetch('php/api/havens.php?action=list');
        const result = await response.json();

        if (result.success) {
            console.log('✅ Successfully loaded havens from API:', result.havens.length);
            return result.havens;
        } else {
            console.error('❌ API returned error:', result.message);
            return [];
        }
    } catch (error) {
        console.error('❌ Error loading havens from API:', error);
        return [];
    }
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
        weekendPrice: 1999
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
        weekendPrice: 1999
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
        weekendPrice: 1999
    },
    '4': {
        name: 'Tower D - Haven 4',
        tower: 'Tower A',
        floor: '18th Floor',
        view: 'City View',
        image: 'assets/images/haven4.jpg',
        fallbackImage: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&h=600&fit=crop',
        amenities: ['WiFi', 'Netflix', 'PS4', 'Glow Bed', 'Balcony'],
        basePrice: 1799,
        weekendPrice: 1999
    }
};

// Convert API haven data to display format
function convertAPIToDisplayData(apiHavens) {
    const displayData = {};

    apiHavens.forEach(haven => {
        displayData[haven.id] = {
            name: haven.name,
            tower: haven.tower,
            floor: `Floor ${haven.floor}`,
            view: haven.view_type || 'Standard View',
            image: haven.images && haven.images.length > 0 ? haven.images[0].data : getFallbackImage(parseInt(haven.id) - 1),
            fallbackImage: getFallbackImage(parseInt(haven.id) - 1),
            amenities: haven.amenities || [],
            basePrice: parseFloat(haven.weekday_rate_21h),
            weekendPrice: parseFloat(haven.weekend_rate_21h),
            status: haven.status,
            allImages: haven.images || [],
            color: haven.color || '#6B7280', // Add color
            // Add rate details for more specific pricing
            rates: {
                weekday_6h: parseFloat(haven.weekday_rate_6h),
                weekday_10h: parseFloat(haven.weekday_rate_10h),
                weekday_21h: parseFloat(haven.weekday_rate_21h),
                weekend_21h: parseFloat(haven.weekend_rate_21h)
            }
        };
    });

    return displayData;
}

function getFallbackImage(index) {
    const fallbackImages = [
        'https://images.unsplash.com/photo-1586105251261-72a756497a11?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
    ];
    return fallbackImages[index % fallbackImages.length];
}

// Global haven data - will be loaded from API
let havenData = {};

// Parse URL parameters
function getURLParams() {
    const params = new URLSearchParams(window.location.search);
    const result = {
        haven: params.get('haven'),
        checkin: params.get('checkin'),
        checkout: params.get('checkout'),
        checkinTime: params.get('checkinTime'),
        checkoutTime: params.get('checkoutTime'),
        nextDay: params.get('nextDay'),
        duration: params.get('duration'),
        stayType: params.get('stayType'),
        adults: parseInt(params.get('adults')) || 1,
        children: parseInt(params.get('children')) || 0,
        infants: parseInt(params.get('infants')) || 0
    };
    
    console.log('🔍 Booking page URL parameters:', result);
    console.log('🔍 Raw URL:', window.location.search);
    
    return result;
}

// Calculate price based on dates and stay type with detailed breakdown
function calculatePrice(haven, checkinDate, stayType, adults, children, checkoutDate) {
    const havenInfo = havenData[haven];
    if (!havenInfo) return { total: 0, breakdown: 'Haven not found', downpayment: 0, securityDeposit: 0, grandTotal: 0, remainingBalance: 0 };
    
    if (!checkinDate || !stayType) {
        return { total: 0, breakdown: 'Please complete your booking details on the main page', downpayment: 0, securityDeposit: 0, grandTotal: 0, remainingBalance: 0 };
    }
    
    // Rate structure matching search.js
    const rates = {
        '6h': { price: 999 },
        '10h': { price: 1599 },
        '21h': { weekday: 1799, weekend: 1999 },
        'multiday': { weekday: 1799, weekend: 1999, discountThreshold: 3, weekdayDiscount: 1599, weekendDiscount: 1799 }
    };
    
    let totalRate = 0;
    let breakdown = '';
    
    if (stayType === '6h') {
        totalRate = rates['6h'].price;
        breakdown = '6 Hours Stay: ₱999';
    } else if (stayType === '10h') {
        totalRate = rates['10h'].price;
        breakdown = '10 Hours Stay: ₱1,599';
    } else if (stayType === '21h' || stayType === 'multiday') {
        if (!checkoutDate) {
            // For single day bookings, default to 1 day
            totalRate = rates['21h'].weekday;
            breakdown = `${stayType === '21h' ? '21 Hours' : 'Multi-day'} Stay (1 day)`;
        } else {
            const checkin = new Date(checkinDate);
            const checkout = new Date(checkoutDate);
            const diffTime = Math.abs(checkout - checkin);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays <= 0) {
                totalRate = rates['21h'].weekday;
                breakdown = `${stayType === '21h' ? '21 Hours' : 'Multi-day'} Stay (1 day)`;
            } else {
                let weekdayCount = 0;
                let weekendCount = 0;
                
                for (let i = 0; i < diffDays; i++) {
                    const currentDate = new Date(checkin);
                    currentDate.setDate(currentDate.getDate() + i);
                    const dayOfWeek = currentDate.getDay();
                    
                    if (dayOfWeek === 5 || dayOfWeek === 6) {
                        weekendCount++;
                    } else {
                        weekdayCount++;
                    }
                }
                
                if (stayType === 'multiday' && diffDays >= rates.multiday.discountThreshold) {
                    totalRate = weekdayCount * rates.multiday.weekdayDiscount + weekendCount * rates.multiday.weekendDiscount;
                    breakdown = `Multi-day Stay (${diffDays} ${diffDays > 1 ? 'days' : 'day'}) - Bulk Discount Applied`;
                } else {
                    totalRate = weekdayCount * rates['21h'].weekday + weekendCount * rates['21h'].weekend;
                    breakdown = `${stayType === '21h' ? '21 Hours' : 'Multi-day'} Stay (${diffDays} ${diffDays > 1 ? 'days' : 'day'})`;
                }
                
                if (weekdayCount > 0 && weekendCount > 0) {
                    breakdown += ` • ${weekdayCount} weekday${weekdayCount > 1 ? 's' : ''}, ${weekendCount} weekend${weekendCount > 1 ? 's' : ''}`;
                }
            }
        }
    }
    
    // Extra pax fee for more than 2 guests
    const totalGuests = adults + children;
    const extraPax = Math.max(0, totalGuests - 2);
    const extraPaxFee = extraPax * 300;
    
    if (extraPaxFee > 0) {
        totalRate += extraPaxFee;
        breakdown += `\nExtra Pax Fee (${extraPax} × ₱300): ₱${extraPaxFee.toLocaleString()}`;
    }
    
    // Security deposit and downpayment structure
    const securityDeposit = 1000;
    
    // Calculate nights for downpayment (₱500 per night)
    let nights = 1; // Default for hour-based stays
    if (stayType === '21h' || stayType === 'multiday') {
        if (checkoutDate) {
            const checkin = new Date(checkinDate);
            const checkout = new Date(checkoutDate);
            const diffTime = Math.abs(checkout - checkin);
            nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        }
    }
    
    const downpayment = nights * 500;
    const subtotal = totalRate;
    const grandTotal = totalRate + securityDeposit;
    const remainingBalance = totalRate - downpayment + securityDeposit;
    
    // Update breakdown to match index.html format
    breakdown += `\n\n--- BREAKDOWN ---`;
    breakdown += `\nRoom Rate: ₱${subtotal.toLocaleString()}`;
    breakdown += `\nSecurity Deposit: ₱${securityDeposit.toLocaleString()}`;
    breakdown += `\nTotal: ₱${grandTotal.toLocaleString()}`;
    breakdown += `\n\n--- PAYMENT ---`;
    breakdown += `\nDownpayment (Pay Online to Secure Booking): ₱${downpayment.toLocaleString()}`;
    breakdown += `\nRemaining Balance (Pay Upon Check-in): ₱${remainingBalance.toLocaleString()}`;
    breakdown += `\n\nNote: Security deposit is refundable the next day upon checkout if no missing/broken items.`;
    
    return { 
        total: totalRate,
        grandTotal: grandTotal,
        downpayment: downpayment,
        remainingBalance: remainingBalance,
        securityDeposit: securityDeposit,
        breakdown: breakdown 
    };
}

// Display selected haven
function displaySelectedHaven(havenId) {
    const haven = havenData[havenId];
    
    if (!haven) {
        document.getElementById('selectedHavenCard').innerHTML = `
            <div class="text-center text-red-600">
                <i class="fas fa-exclamation-triangle text-4xl mb-2"></i>
                <p>Haven not found. Please go back and select a valid haven.</p>
            </div>
        `;
        return;
    }
    
    document.getElementById('selectedHavenCard').innerHTML = `
        <div class="flex flex-col md:flex-row gap-6">
            <div class="md:w-1/3">
                <img src="${haven.image}" alt="${haven.name}" 
                     class="w-full h-48 object-cover rounded-lg"
                     onerror="this.src='${haven.fallbackImage}'">
            </div>
            <div class="md:w-2/3">
                <h3 class="text-2xl font-bold text-gray-800 mb-2">${haven.name}</h3>
                <p class="text-gray-600 mb-4">${haven.view} • ${haven.tower} • ${haven.floor}</p>
                <div class="flex flex-wrap gap-2">
                    ${haven.amenities.map(amenity => 
                        `<span class="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-sm">${amenity}</span>`
                    ).join('')}
                </div>
            </div>
        </div>
    `;
}

// Display stay summary
function displayStaySummary(params) {
    const summaryDiv = document.getElementById('staySummary');
    
    console.log('🔍 displayStaySummary called with params:', params);
    console.log('🔍 checkinTime:', params.checkinTime);
    console.log('🔍 checkoutTime:', params.checkoutTime);
    console.log('🔍 duration:', params.duration);
    console.log('🔍 nextDay:', params.nextDay);
    
    if (!params.checkin || !params.stayType) {
        summaryDiv.innerHTML = `
            <div class="text-center text-amber-600">
                <i class="fas fa-info-circle mb-2"></i>
                <p>Complete booking details missing. Please return to the main page to fill in your stay dates and preferences.</p>
                <a href="index.html?haven=${params.haven}" class="inline-block mt-2 bg-amber-500 text-white px-4 py-2 rounded-lg hover:bg-amber-600 transition">
                    Complete Booking Details
                </a>
            </div>
        `;
        return;
    }
    
    const stayTypeLabels = {
        '6h': '6 Hours',
        '10h': '10 Hours', 
        '21h': '21 Hours',
        'multiday': 'Multi-Day'
    };
    
    const totalGuests = params.adults + params.children + params.infants;
    
    summaryDiv.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            <div>
                <span class="font-medium text-gray-700 text-xs md:text-sm">Check-in:</span>
                <span class="text-gray-900 text-xs md:text-sm">${new Date(params.checkin).toLocaleDateString()}</span>
                ${params.checkinTime ? `<br><small class="text-green-600 font-semibold text-xs">📥 ${params.checkinTime}</small>` : ''}
            </div>
            ${params.checkout ? `
            <div>
                <span class="font-medium text-gray-700 text-xs md:text-sm">Check-out:</span>
                <span class="text-gray-900 text-xs md:text-sm">${new Date(params.checkout).toLocaleDateString()}</span>
                ${params.checkoutTime ? `<br><small class="text-red-600 font-semibold text-xs">📤 ${params.checkoutTime}${params.nextDay === 'true' ? ' (next day)' : ''}</small>` : ''}
            </div>
            ` : ''}
            <div>
                <span class="font-medium text-gray-700 text-xs md:text-sm">Stay Type:</span>
                <span class="text-gray-900 text-xs md:text-sm">${stayTypeLabels[params.stayType]}</span>
                ${params.duration ? `<br><small class="text-blue-600 text-xs">${params.duration}</small>` : ''}
            </div>
            <div>
                <span class="font-medium text-gray-700 text-xs md:text-sm">Guests:</span>
                <span class="text-gray-900 text-xs md:text-sm">${totalGuests} guest${totalGuests > 1 ? 's' : ''}</span>
                ${params.adults > 0 ? `<br><small class="text-gray-600 text-xs">${params.adults} adult${params.adults > 1 ? 's' : ''}</small>` : ''}
                ${params.children > 0 ? `<br><small class="text-gray-600 text-xs">${params.children} child${params.children > 1 ? 'ren' : ''}</small>` : ''}
                ${params.infants > 0 ? `<br><small class="text-gray-600 text-xs">${params.infants} infant${params.infants > 1 ? 's' : ''}</small>` : ''}
            </div>
        </div>
    `;
}

// Display price breakdown
function displayPriceBreakdown(params) {
    const breakdownDiv = document.getElementById('priceBreakdown');
    const calculation = calculatePrice(params.haven, params.checkin, params.stayType, params.adults, params.children, params.checkout);
    
    if (calculation.total === 0) {
        breakdownDiv.innerHTML = `
            <div class="text-center text-amber-600">
                <p>${calculation.breakdown}</p>
            </div>
        `;
        return;
    }
    
    // Calculate add-ons using quantities
    const addonPrices = {
        poolPass: 150,
        towels: 50,
        bathRobe: 100,
        extraComforter: 100,
        guestKit: 50,
        extraSlippers: 50
    };
    
    let addOnTotal = 0;
    let addOnBreakdown = [];
    
    Object.keys(addons).forEach(type => {
        if (addons[type] > 0) {
            const price = addonPrices[type];
            const total = addons[type] * price;
            addOnTotal += total;
            
            const displayNames = {
                poolPass: 'Pool Pass',
                towels: 'Towels',
                bathRobe: 'Bath Robe',
                extraComforter: 'Extra Comforter',
                guestKit: 'Guest Kit',
                extraSlippers: 'Extra Slippers'
            };
            
            addOnBreakdown.push({
                name: displayNames[type],
                quantity: addons[type],
                price: price,
                total: total
            });
        }
    });
    const roomRateWithAddons = calculation.total + addOnTotal;
    const grandTotalWithAddons = calculation.grandTotal + addOnTotal;
    const remainingBalanceWithAddons = calculation.remainingBalance + addOnTotal;
    
    // Convert breakdown string to HTML format (same as index.html)
    const breakdownLines = calculation.breakdown.split('\n').filter(line => line.trim());
    let breakdownHtml = '';
    
    breakdownLines.forEach(line => {
        if (line.startsWith('--- ') && line.endsWith(' ---')) {
            breakdownHtml += `<div class="font-bold text-gray-800 text-center py-2 border-b border-gray-200 text-sm md:text-base">${line.replace(/---/g, '').trim()}</div>`;
        } else if (line.includes('Extra Pax Fee')) {
            const parts = line.split(':');
            breakdownHtml += `<div class="flex justify-between items-center py-2 bg-amber-50 px-2 md:px-3 rounded-lg border-l-4 border-amber-400">
                <span class="text-amber-900 font-medium flex items-center text-xs md:text-sm">
                    <i class="fas fa-users text-amber-600 mr-1 md:mr-2 text-xs md:text-base"></i>
                    ${parts[0]}
                </span>
                <span class="text-amber-900 font-bold text-xs md:text-sm">${parts[1] ? parts[1].trim() : ''}</span>
            </div>`;
        } else if (line.includes('Stay')) {
            const parts = line.split(':');
            breakdownHtml += `<div class="flex justify-between items-center py-2">
                <span class="text-gray-700 text-xs md:text-sm">${parts[0]}</span>
                <span class="text-gray-900 text-xs md:text-sm">${parts[1] ? parts[1].trim() : ''}</span>
            </div>`;
        } else if (line.includes('Room Rate') || line.includes('Security Deposit') || line.includes('Total')) {
            const parts = line.split(':');
            const isGrandTotal = line.includes('Total:');
            const isSecurityDeposit = line.includes('Security Deposit');
            let amount = parts[1] ? parts[1].trim() : '';

            // Update amounts to include add-ons
            if (line.includes('Room Rate') && addOnTotal > 0) {
                amount = `₱${roomRateWithAddons.toLocaleString()}`;
            } else if (line.includes('Total:') && addOnTotal > 0) {
                amount = `₱${grandTotalWithAddons.toLocaleString()}`;
            }

            let iconHtml = '';
            if (line.includes('Room Rate')) {
                iconHtml = '<i class="fas fa-home text-amber-600 mr-1 md:mr-2 text-xs md:text-base"></i>';
            } else if (isSecurityDeposit) {
                iconHtml = '<i class="fas fa-shield-alt text-blue-600 mr-1 md:mr-2 text-xs md:text-base"></i>';
            } else if (isGrandTotal) {
                iconHtml = '<i class="fas fa-calculator text-green-600 mr-1 md:mr-2 text-xs md:text-base"></i>';
            }

            breakdownHtml += `<div class="flex justify-between items-center py-2 md:py-3 ${isGrandTotal ? 'border-t border-gray-300 bg-gray-50 rounded-lg px-2 md:px-3 font-bold' : isSecurityDeposit ? 'bg-blue-50 px-2 md:px-3 rounded-lg' : ''}">
                <span class="${isGrandTotal ? 'text-gray-800 font-bold text-xs md:text-sm' : 'text-gray-700 text-xs md:text-sm'} flex items-center">
                    ${iconHtml}${parts[0]}
                </span>
                <span class="${isGrandTotal ? 'text-green-700 font-bold text-sm md:text-lg' : 'text-gray-900 font-medium text-xs md:text-sm'}">${amount}</span>
            </div>`;
        } else if (line.includes('Downpayment') || line.includes('Remaining Balance')) {
            const parts = line.split(':');
            const isDownpayment = line.includes('Downpayment');
            let amount = parts[1] ? parts[1].trim() : '';

            // Update remaining balance to include add-ons
            if (line.includes('Remaining Balance') && addOnTotal > 0) {
                amount = `₱${remainingBalanceWithAddons.toLocaleString()}`;
            }

            const iconHtml = isDownpayment ? '<i class="fas fa-credit-card text-green-600 mr-1 md:mr-2 text-xs md:text-base"></i>' : '<i class="fas fa-calendar-check text-blue-600 mr-1 md:mr-2 text-xs md:text-base"></i>';

            if (isDownpayment) {
                // Enhanced styling for downpayment - the main online payment
                breakdownHtml += `<div class="flex justify-between items-center py-3 md:py-4 px-3 md:px-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border-2 border-green-400 shadow-lg relative">
                    <div class="absolute -top-2 left-2 md:left-4 bg-green-500 text-white px-2 md:px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide shadow-md">
                        💳 Pay Online Now
                    </div>
                    <span class="text-green-900 font-semibold text-sm md:text-lg flex items-center pt-2">
                        ${iconHtml}${parts[0]}
                    </span>
                    <span class="text-green-900 font-bold text-lg md:text-2xl">${amount}</span>
                </div>`;
            } else {
                // Regular styling for remaining balance
                breakdownHtml += `<div class="flex justify-between items-center py-2 md:py-3 bg-blue-50 px-2 md:px-3 rounded-lg border-l-4 border-blue-400">
                    <span class="text-blue-900 font-medium flex items-center text-xs md:text-sm">
                        ${iconHtml}${parts[0]}
                    </span>
                    <span class="text-blue-900 font-bold text-sm md:text-lg">${amount}</span>
                </div>`;
            }
        } else if (line.includes('Note:')) {
            breakdownHtml += `<div class="text-xs md:text-sm text-yellow-800 bg-yellow-50 p-2 md:p-3 rounded-lg mt-2 border border-yellow-200 flex items-start">
                <i class="fas fa-info-circle text-yellow-600 mr-1 md:mr-2 mt-0.5 text-xs md:text-sm"></i>
                <span>${line}</span>
            </div>`;
        } else if (line.trim()) {
            breakdownHtml += `<div class="text-xs md:text-sm text-gray-600 pl-3 md:pl-4">${line}</div>`;
        }
    });

    // Add add-ons section if any
    if (addOnTotal > 0) {
        let addonsHtml = '<div class="font-bold text-gray-800 text-center py-2 border-b border-gray-200 text-sm md:text-base">ADD-ONS</div>';

        const addonIcons = {
            'Pool Pass': 'fas fa-swimmer text-blue-600',
            'Towels': 'fas fa-bath text-green-600',
            'Bath Robe': 'fas fa-user-tie text-indigo-600',
            'Extra Comforter': 'fas fa-bed text-pink-600',
            'Guest Kit': 'fas fa-gift text-yellow-600',
            'Extra Slippers': 'fas fa-shoe-prints text-gray-600'
        };

        addOnBreakdown.forEach(addon => {
            const iconClass = addonIcons[addon.name] || 'fas fa-plus text-gray-600';
            addonsHtml += `<div class="flex justify-between items-center py-2">
                <span class="text-gray-700 flex items-center text-xs md:text-sm">
                    <i class="${iconClass} mr-1 md:mr-2 text-xs md:text-base"></i>
                    ${addon.name} (${addon.quantity} × ₱${addon.price})
                </span>
                <span class="text-gray-900 font-medium text-xs md:text-sm">₱${addon.total.toLocaleString()}</span>
            </div>`;
        });
        
        // Insert add-ons before BREAKDOWN section
        const breakdownIndex = breakdownHtml.indexOf('BREAKDOWN');
        if (breakdownIndex !== -1) {
            // Find the start of the BREAKDOWN div
            const divStart = breakdownHtml.lastIndexOf('<div', breakdownIndex);
            const beforeBreakdown = breakdownHtml.substring(0, divStart);
            const afterBreakdown = breakdownHtml.substring(divStart);
            breakdownHtml = beforeBreakdown + addonsHtml + afterBreakdown;
        }
    }
    
    breakdownDiv.innerHTML = `<div class="space-y-2 md:space-y-3 bg-white rounded-lg p-3 md:p-4 border border-amber-200">${breakdownHtml}</div>`;
}

// Generate guest information forms
function generateGuestForms(params) {
    const container = document.getElementById('guestInformationContainer');
    const totalGuests = params.adults + params.children;
    
    if (totalGuests <= 0) {
        container.innerHTML = `
            <div class="text-center text-amber-600">
                <i class="fas fa-info-circle mb-2"></i>
                <p>No guest information available. Please return to the main page to specify guest count.</p>
            </div>
        `;
        return;
    }
    
    let formsHTML = '';
    
    for (let i = 0; i < totalGuests; i++) {
        const isMainGuest = i === 0;
        const guestType = i < params.adults ? 'Adult' : 'Child';
        const isAdult = i < params.adults;

        formsHTML += `
            <div class="guest-form bg-gray-50 rounded-lg p-4 mb-4">
                <h4 class="text-md font-semibold text-gray-800 mb-3 flex items-center">
                    <i class="fas fa-user text-amber-500 mr-2"></i>
                    ${guestType} ${i + 1}${isMainGuest ? ' (Main Guest)' : ''}
                </h4>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                        <input type="text" name="guest_${i}_firstName" required
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                        <input type="text" name="guest_${i}_lastName" required
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Age</label>
                        <input type="number" name="guest_${i}_age" id="guest_${i}_age" min="${isAdult ? '18' : '1'}" max="100" required
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                               onchange="toggleGuestIdUpload(${i}, this.value)">
                    </div>
                    ${i < params.adults ? `
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Gender</label>
                        <select name="guest_${i}_gender" required
                                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
                            <option value="">Select Gender</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                    ` : `
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Gender</label>
                        <select name="guest_${i}_gender" required
                                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500">
                            <option value="">Select Gender</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                        </select>
                    </div>
                    `}
                    ${isMainGuest ? `
                    <div class="md:col-span-2">
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-2">
                                    <i class="fas fa-envelope text-amber-500 mr-1"></i>
                                    Email Address
                                </label>
                                <input type="email" name="guest_${i}_email" required
                                       class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                                       placeholder="Primary contact email">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-2">
                                    <i class="fas fa-phone text-amber-500 mr-1"></i>
                                    Phone Number
                                </label>
                                <input type="tel" name="guest_${i}_phone" required
                                       class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                                       placeholder="Primary contact number">
                            </div>
                            <div class="md:col-span-2">
                                <label class="block text-sm font-medium text-gray-700 mb-2">
                                    <i class="fab fa-facebook text-blue-600 mr-1"></i>
                                    Facebook Name or Link
                                </label>
                                <input type="text" name="guest_${i}_facebook" required
                                       class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                                       placeholder="e.g., Juan Dela Cruz or facebook.com/juandelacruz">
                                <p class="text-xs text-gray-500 mt-1">
                                    <i class="fas fa-info-circle mr-1"></i>
                                    Alternative contact in case email is incorrect
                                </p>
                            </div>
                        </div>
                    </div>
                    ` : ''}

                    <!-- ID Upload Section (conditionally shown for guests over 10) -->
                    <div class="md:col-span-2" id="guest_${i}_idSection" style="display: ${isAdult ? 'block' : 'none'};">
                        <div class="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                            <label class="block text-sm font-medium text-blue-900 mb-2">
                                <i class="fas fa-id-card text-blue-600 mr-2"></i>
                                Valid ID (Required for guests 10+ years old)
                            </label>
                            <div class="border-2 border-dashed border-blue-300 rounded-lg p-4 text-center hover:border-blue-400 transition">
                                <input type="file" id="guest_${i}_id" name="guest_${i}_id" accept="image/*" class="hidden" ${isAdult ? 'required' : ''} onchange="handleGuestIdUpload(${i}, this)">
                                <label for="guest_${i}_id" class="cursor-pointer">
                                    <i class="fas fa-cloud-upload-alt text-3xl text-blue-500 mb-2"></i>
                                    <p class="text-blue-700 mb-1">Click to upload ID photo</p>
                                    <p class="text-blue-600 text-xs">PNG, JPG, JPEG up to 5MB</p>
                                </label>
                            </div>

                            <!-- Preview uploaded image -->
                            <div id="guest_${i}_idPreview" class="hidden mt-3">
                                <div class="bg-white rounded-lg p-3 border border-blue-200">
                                    <div class="flex items-center justify-between mb-2">
                                        <span class="text-xs font-medium text-blue-900">ID Photo:</span>
                                        <button type="button" onclick="removeGuestId(${i})" class="text-red-500 hover:text-red-700 text-sm">
                                            <i class="fas fa-times"></i>
                                        </button>
                                    </div>
                                    <img id="guest_${i}_idImage" src="" alt="ID Photo" class="max-w-full h-auto rounded border max-h-32">
                                </div>
                            </div>

                            <p class="text-xs text-blue-600 mt-2">
                                <i class="fas fa-info-circle mr-1"></i>
                                Accepted: Driver's License, Passport, National ID, School ID
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    // Add infants section if there are any
    if (params.infants > 0) {
        formsHTML += `
            <div class="guest-form bg-blue-50 rounded-lg p-4 mb-4">
                <h4 class="text-md font-semibold text-gray-800 mb-3 flex items-center">
                    <i class="fas fa-baby text-blue-500 mr-2"></i>
                    Infants (${params.infants})
                </h4>
                <p class="text-sm text-gray-600 mb-3">
                    Please provide the names of infants (under 2 years) for our records.
                </p>
                <div class="space-y-3">
        `;
        
        for (let i = 0; i < params.infants; i++) {
            formsHTML += `
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Infant ${i + 1} - First Name</label>
                        <input type="text" name="infant_${i}_firstName" required 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                        <input type="text" name="infant_${i}_lastName" required 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Age (months)</label>
                        <input type="number" name="infant_${i}_ageMonths" min="0" max="23" required
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    </div>
                </div>
            `;
        }
        
        formsHTML += `
                </div>
            </div>
        `;
    }
    
    container.innerHTML = formsHTML;
}

// Toggle ID upload section based on age
window.toggleGuestIdUpload = function(guestIndex, age) {
    const idSection = document.getElementById(`guest_${guestIndex}_idSection`);
    const idInput = document.getElementById(`guest_${guestIndex}_id`);

    if (age && parseInt(age) > 10) {
        idSection.style.display = 'block';
        idInput.required = true;
    } else {
        idSection.style.display = 'none';
        idInput.required = false;
        // Clear the upload if age is changed to <= 10
        removeGuestId(guestIndex);
    }
};

// Handle guest ID upload
window.handleGuestIdUpload = function(guestIndex, input) {
    if (input.files && input.files[0]) {
        const file = input.files[0];

        // Validate file size (10MB max)
        if (file.size > 10 * 1024 * 1024) {
            alert('File size too large. Maximum 10MB allowed.');
            input.value = '';
            return;
        }

        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif'];
        if (!allowedTypes.includes(file.type)) {
            alert('Invalid file type. Only JPG, PNG, and GIF are allowed.');
            input.value = '';
            return;
        }

        // Preview the image
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById(`guest_${guestIndex}_idImage`).src = e.target.result;
            document.getElementById(`guest_${guestIndex}_idPreview`).classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }
};

// Remove guest ID
window.removeGuestId = function(guestIndex) {
    const input = document.getElementById(`guest_${guestIndex}_id`);
    const preview = document.getElementById(`guest_${guestIndex}_idPreview`);
    const image = document.getElementById(`guest_${guestIndex}_idImage`);

    if (input) input.value = '';
    if (image) image.src = '';
    if (preview) preview.classList.add('hidden');
};

// Collect all guest data from form
function collectGuestData(params) {
    const guestData = {
        mainGuest: {},
        additionalGuests: [],
        infants: []
    };
    
    const totalGuests = params.adults + params.children;
    
    // Collect main guest and additional guest data
    for (let i = 0; i < totalGuests; i++) {
        const firstName = document.querySelector(`input[name="guest_${i}_firstName"]`)?.value;
        const lastName = document.querySelector(`input[name="guest_${i}_lastName"]`)?.value;
        const age = document.querySelector(`input[name="guest_${i}_age"]`)?.value;
        const gender = document.querySelector(`select[name="guest_${i}_gender"]`)?.value;
        const email = document.querySelector(`input[name="guest_${i}_email"]`)?.value;
        const phone = document.querySelector(`input[name="guest_${i}_phone"]`)?.value;
        const facebook = document.querySelector(`input[name="guest_${i}_facebook"]`)?.value;

        const guest = {
            firstName,
            lastName,
            age: parseInt(age),
            gender,
            type: i < params.adults ? 'adult' : 'child'
        };

        if (i === 0) {
            // Main guest
            guestData.mainGuest = {
                ...guest,
                email,
                phone,
                facebook: facebook || '' // Optional field
            };
        } else {
            // Additional guests
            guestData.additionalGuests.push(guest);
        }
    }
    
    // Collect infant data
    for (let i = 0; i < params.infants; i++) {
        const firstName = document.querySelector(`input[name="infant_${i}_firstName"]`)?.value;
        const lastName = document.querySelector(`input[name="infant_${i}_lastName"]`)?.value;
        const ageMonths = document.querySelector(`input[name="infant_${i}_ageMonths"]`)?.value;
        
        guestData.infants.push({
            firstName,
            lastName,
            ageMonths: parseInt(ageMonths),
            type: 'infant'
        });
    }
    
    return guestData;
}

// Validate guest form data
function validateGuestData(guestData, params) {
    const errors = [];
    
    // Validate main guest
    if (!guestData.mainGuest.firstName || !guestData.mainGuest.lastName) {
        errors.push('Main guest name is required');
    }
    if (!guestData.mainGuest.email) {
        errors.push('Main guest email is required');
    }
    if (!guestData.mainGuest.phone) {
        errors.push('Main guest phone number is required');
    }
    
    // Validate additional guests
    guestData.additionalGuests.forEach((guest, index) => {
        if (!guest.firstName || !guest.lastName) {
            errors.push(`Guest ${index + 2} name is required`);
        }
        if (!guest.age || guest.age < 1) {
            errors.push(`Guest ${index + 2} age is required and must be valid`);
        }
    });
    
    // Validate infants
    guestData.infants.forEach((infant, index) => {
        if (!infant.firstName || !infant.lastName) {
            errors.push(`Infant ${index + 1} name is required`);
        }
        if (infant.ageMonths < 0 || infant.ageMonths > 23) {
            errors.push(`Infant ${index + 1} age must be between 0-23 months`);
        }
    });
    
    return errors;
}

// Handle form submission
// Check if requested time slot overlaps with existing bookings
async function checkTimeSlotAvailability(havenId, checkInDate, checkInTime, durationType) {
    try {
        const date = new Date(checkInDate);
        const month = date.getMonth() + 1;
        const year = date.getFullYear();

        const response = await fetch(`php/api/bookings.php?action=haven_bookings&haven_id=${havenId}&month=${month}&year=${year}`);
        const result = await response.json();

        if (!result.success) {
            return { available: true, message: '' };
        }

        // Filter bookings for the specific date
        // Only check APPROVED/CONFIRMED bookings - pending bookings don't block until CSR approves
        const dateString = checkInDate;
        const existingBookings = result.bookings.filter(b => {
            const status = (b.status || '').toLowerCase();
            return b.check_in === dateString && (status === 'approved' || status === 'confirmed');
        });

        if (existingBookings.length === 0) {
            return { available: true, message: '' };
        }

        // Parse requested check-in time
        const [reqHour, reqMin] = checkInTime.split(':').map(Number);
        const requestedStart = reqHour * 60 + reqMin; // Convert to minutes

        // Calculate requested end time based on duration
        let requestedDuration = 0;
        if (durationType === '6h') requestedDuration = 6 * 60;
        else if (durationType === '10h') requestedDuration = 10 * 60;
        else if (durationType === '21h') requestedDuration = 21 * 60;

        const requestedEnd = requestedStart + requestedDuration;

        // Check for 21h bookings (blocks entire day)
        const has21hBooking = existingBookings.some(b => b.duration_type === '21h');
        if (has21hBooking) {
            return {
                available: false,
                message: 'This haven is fully booked for an overnight stay on this date.'
            };
        }

        // If requesting 21h, check if any bookings exist
        if (durationType === '21h' && existingBookings.length > 0) {
            return {
                available: false,
                message: 'Cannot book overnight stay - this haven already has bookings on this date.'
            };
        }

        // Check for time overlaps with existing bookings
        for (const booking of existingBookings) {
            const [existHour, existMin] = (booking.check_in_time || '14:00').split(':').map(Number);
            const existingStart = existHour * 60 + existMin;

            let existingDuration = 0;
            if (booking.duration_type === '6h') existingDuration = 6 * 60;
            else if (booking.duration_type === '10h') existingDuration = 10 * 60;
            else if (booking.duration_type === '21h') existingDuration = 21 * 60;

            const existingEnd = existingStart + existingDuration;

            // Check if time slots overlap
            const overlaps = (requestedStart < existingEnd && requestedEnd > existingStart);

            if (overlaps) {
                const existingCheckIn = booking.check_in_time || '14:00';
                const existingCheckOut = `${Math.floor(existingEnd / 60)}:${String(existingEnd % 60).padStart(2, '0')}`;
                return {
                    available: false,
                    message: `Time slot conflict! This haven is already booked from ${existingCheckIn} to ${existingCheckOut} on this date.`
                };
            }
        }

        return { available: true, message: '' };

    } catch (error) {
        console.error('Error checking time slot availability:', error);
        return { available: true, message: '' }; // Allow booking if check fails
    }
}

async function handleBookingSubmission(e) {
    e.preventDefault();

    const params = getURLParams();
    const guestData = collectGuestData(params);
    const validationErrors = validateGuestData(guestData, params);

    if (validationErrors.length > 0) {
        alert('Please correct the following errors:\n\n' + validationErrors.join('\n'));
        return;
    }

    // Check time slot availability
    const availability = await checkTimeSlotAvailability(
        params.haven,
        params.checkin,
        params.checkinTime || '14:00',
        params.stayType || '6h'
    );

    if (!availability.available) {
        alert('Booking Not Available\n\n' + availability.message);
        return;
    }
    
    // Get payment method
    const paymentMethod = document.querySelector('input[name="payment"]:checked')?.value;

    // Validate payment method is selected
    if (!paymentMethod) {
        alert('Please select a payment method (GCash or Bank Transfer) before submitting your booking.');
        return;
    }

    // Validate payment proof upload
    const paymentProofInput = document.getElementById('paymentProof');
    if (!paymentProofInput.files || !paymentProofInput.files[0]) {
        alert('Please upload proof of payment before submitting your booking.');
        return;
    }
    
    // Get payment proof as base64
    const paymentProofFile = paymentProofInput.files[0];
    const reader = new FileReader();
    
    reader.onload = async function(e) {
        const paymentProofData = e.target.result;

        // Generate booking ID
        const bookingId = 'BK' + Date.now();

        // Prepare booking data
        const bookingData = {
            bookingId,
            haven: params.haven,
            stayDetails: {
                checkin: params.checkin,
                checkout: params.checkout,
                checkinTime: params.checkinTime || '',
                checkoutTime: params.checkoutTime || '',
                nextDay: params.nextDay === 'true',
                duration: params.duration || '',
                stayType: params.stayType,
                adults: params.adults,
                children: params.children,
                infants: params.infants
            },
            guests: guestData,
            paymentMethod,
            paymentProof: {
                filename: paymentProofFile.name,
                data: paymentProofData,
                size: paymentProofFile.size,
                type: paymentProofFile.type
            },
            status: 'pending_verification', // Will be verified by CSR
            timestamp: new Date().toISOString(),
            downpaymentAmount: calculateDownpayment(params)
        };

        // Transform data for database API using FormData (to support file upload)
        const formData = new FormData();
        formData.append('haven', parseInt(params.haven) || 1);
        formData.append('guestName', `${guestData.mainGuest.firstName} ${guestData.mainGuest.lastName}`);
        formData.append('guestEmail', guestData.mainGuest.email);
        formData.append('guestPhone', guestData.mainGuest.phone);
        formData.append('guestFacebook', guestData.mainGuest.facebook || '');
        formData.append('checkInDate', params.checkin);
        formData.append('check_in_time', params.checkinTime || '14:00');
        formData.append('checkOutDate', params.checkout);
        formData.append('check_out_time', params.checkoutTime || '12:00');
        formData.append('duration_type', params.stayType || '6h');
        formData.append('guest_count', parseInt(params.adults) + parseInt(params.children) + parseInt(params.infants));
        formData.append('specialRequests', guestData.specialRequests || '');

        // Add add-ons data
        const selectedAddOns = [];
        Object.keys(addons).forEach(type => {
            if (addons[type] > 0) {
                const addonPrices = {
                    poolPass: 150,
                    towels: 50,
                    bathRobe: 100,
                    extraComforter: 100,
                    guestKit: 50,
                    extraSlippers: 50
                };
                const displayNames = {
                    poolPass: 'Pool Pass',
                    towels: 'Towels',
                    bathRobe: 'Bath Robe',
                    extraComforter: 'Extra Comforter',
                    guestKit: 'Guest Kit',
                    extraSlippers: 'Extra Slippers'
                };
                selectedAddOns.push({
                    name: displayNames[type],
                    price: addonPrices[type],
                    quantity: addons[type]
                });
            }
        });
        if (selectedAddOns.length > 0) {
            console.log('📦 Adding add-ons to booking:', selectedAddOns);
            formData.append('add_ons', JSON.stringify(selectedAddOns));
        } else {
            console.log('⚠️ No add-ons selected for this booking');
        }

        // Add payment proof file if exists
        if (paymentProofFile) {
            formData.append('paymentProof', paymentProofFile);
        }

        // Add guest ID files for guests over 10 years old
        const totalGuests = parseInt(params.adults) + parseInt(params.children);
        for (let i = 0; i < totalGuests; i++) {
            const idInput = document.getElementById(`guest_${i}_id`);
            const ageInput = document.querySelector(`input[name="guest_${i}_age"]`);

            if (idInput && idInput.files && idInput.files[0] && ageInput && parseInt(ageInput.value) > 10) {
                formData.append(`guest_${i}_id`, idInput.files[0]);
            }
        }

        // Store booking data in window for later submission
        window.pendingBookingData = {
            formData: formData,
            bookingId: bookingId,
            guestData: guestData,
            params: params
        };

        // Show success modal with booking details (booking NOT saved to database yet)
        showBookingSuccessModal(bookingId, guestData, params);
    };
    
    reader.readAsDataURL(paymentProofFile);
}

// Handle payment method switching
function handlePaymentMethodChange() {
    const gcashOption = document.getElementById('gcashOption');
    const bankOption = document.getElementById('bankOption');
    const gcashSection = document.getElementById('gcashQRSection');
    const bankSection = document.getElementById('bankTransferSection');

    if (gcashOption && gcashOption.checked) {
        gcashSection.classList.remove('hidden');
        bankSection.classList.add('hidden');
        loadGCashQRCode(); // Load QR code from admin settings
    } else if (bankOption && bankOption.checked) {
        gcashSection.classList.add('hidden');
        bankSection.classList.remove('hidden');
        loadBankDetails(); // Load bank details from admin settings
    }
}

// Load payment settings from database
async function loadPaymentSettingsFromDatabase() {
    console.log('🔄 Loading payment settings from database...');
    try {
        const response = await fetch('php/api/settings.php?action=payment');
        console.log('📡 API response status:', response.status);

        const result = await response.json();
        console.log('📋 API result:', result);

        if (result.success) {
            console.log('✅ Payment settings loaded successfully:', result.settings);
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

// Load GCash QR code from database settings
async function loadGCashQRCode() {
    console.log('🔍 Loading GCash QR code...');
    const adminSettings = await loadPaymentSettingsFromDatabase();
    const qrCodeImage = document.getElementById('gcashQRCode');

    console.log('📱 Admin settings:', adminSettings);
    console.log('🖼️ QR Code image element:', qrCodeImage);

    if (adminSettings && adminSettings.gcashQRCode) {
        console.log('✅ QR code found in settings, loading...');
        console.log('📷 QR code data length:', adminSettings.gcashQRCode.length);

        qrCodeImage.src = adminSettings.gcashQRCode;
        qrCodeImage.onerror = function() {
            console.log('❌ Error loading QR code image');
        };
        qrCodeImage.onload = function() {
            console.log('✅ QR code image loaded successfully');
        };
        qrCodeImage.style.display = 'block';

        // Hide the placeholder
        const placeholder = qrCodeImage.nextElementSibling;
        if (placeholder) {
            placeholder.style.display = 'none';
            console.log('🙈 Placeholder hidden');
        }
    } else {
        console.log('❌ No QR code found in admin settings');
        console.log('📊 Settings object keys:', adminSettings ? Object.keys(adminSettings) : 'null');

        // Show placeholder
        qrCodeImage.style.display = 'none';
        const placeholder = qrCodeImage.nextElementSibling;
        if (placeholder) {
            placeholder.style.display = 'block';
            console.log('👁️ Placeholder shown');
        }
    }
}

// Load bank details from database settings
async function loadBankDetails() {
    console.log('🔍 Loading bank details...');
    const adminSettings = await loadPaymentSettingsFromDatabase();
    const bankDetails = adminSettings ? adminSettings.bankDetails : null;

    console.log('🏦 Bank details from settings:', bankDetails);

    if (bankDetails) {
        // Update bank details in the HTML
        const bankDetailsContainer = document.querySelector('#bankTransferSection .text-left.space-y-2');

        if (bankDetailsContainer) {
            const flexDivs = bankDetailsContainer.querySelectorAll('.flex.justify-between');

            // Bank Name (first flex div)
            if (flexDivs[0] && bankDetails.bankName) {
                const bankNameSpan = flexDivs[0].querySelector('span:last-child');
                if (bankNameSpan) bankNameSpan.textContent = bankDetails.bankName;
            }

            // Account Name (second flex div)
            if (flexDivs[1] && bankDetails.accountName) {
                const accountNameSpan = flexDivs[1].querySelector('span:last-child');
                if (accountNameSpan) accountNameSpan.textContent = bankDetails.accountName;
            }

            // Account Number (third flex div)
            if (flexDivs[2] && bankDetails.accountNumber) {
                const accountNumberSpan = flexDivs[2].querySelector('span:last-child');
                if (accountNumberSpan) accountNumberSpan.textContent = bankDetails.accountNumber;
            }

            console.log('✅ Bank details loaded successfully');
        } else {
            console.log('❌ Bank details container not found');
        }
    } else {
        console.log('❌ No bank details found in admin settings');
    }
}

// Handle payment proof upload
function handlePaymentProofUpload(input) {
    const file = input.files[0];
    if (!file) return;

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
        alert('File size too large. Please upload an image under 10MB.');
        input.value = '';
        return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
        alert('Please upload an image file (PNG, JPG, JPEG).');
        input.value = '';
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const preview = document.getElementById('paymentProofPreview');
        const image = document.getElementById('paymentProofImage');
        
        image.src = e.target.result;
        preview.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
}

// Remove payment proof
function removePaymentProof() {
    const input = document.getElementById('paymentProof');
    const preview = document.getElementById('paymentProofPreview');
    
    input.value = '';
    preview.classList.add('hidden');
}

// Add-on quantities management
let addons = {
    poolPass: 0,
    towels: 0,
    bathRobe: 0,
    extraComforter: 0,
    guestKit: 0,
    extraSlippers: 0
};

// Update add-on quantities
function updateAddon(type, change) {
    addons[type] = Math.max(0, addons[type] + change);
    document.getElementById(type + 'Count').textContent = addons[type];

    // Update total for this add-on
    const addonPrices = {
        poolPass: 150,
        towels: 50,
        bathRobe: 100,
        extraComforter: 100,
        guestKit: 50,
        extraSlippers: 50
    };

    const total = addons[type] * addonPrices[type];
    document.getElementById(type + 'Total').textContent = total.toLocaleString();

    // Update price breakdown
    const params = getURLParams();
    displayPriceBreakdown(params);

    console.log(`📦 Add-on updated: ${type} = ${addons[type]}`);
}

// Remove updateAddonButtonStates - not needed with simple logic

// Calculate number of nights from check-in and check-out dates
function calculateNights(checkinDate, checkoutDate) {
    if (!checkinDate || !checkoutDate) return 1; // Default to 1 night for day stays
    
    const checkin = new Date(checkinDate);
    const checkout = new Date(checkoutDate);
    const timeDiff = checkout.getTime() - checkin.getTime();
    const nights = Math.ceil(timeDiff / (1000 * 3600 * 24));
    
    return Math.max(1, nights); // Minimum 1 night
}

// Calculate downpayment based on nights (₱500 per night)
function calculateDownpayment(params) {
    const nights = calculateNights(params.checkin, params.checkout);
    return nights * 500; // ₱500 per night
}

// Update payment method amounts with dynamic downpayment
function updatePaymentAmounts(params) {
    const downpayment = calculateDownpayment(params);
    const nights = calculateNights(params.checkin, params.checkout);
    
    // Update GCash section
    const gcashAmountText = document.querySelector('#gcashQRSection p');
    if (gcashAmountText) {
        gcashAmountText.textContent = `💳 Scan the QR code below to pay your DOWNPAYMENT of ₱${downpayment.toLocaleString()} (${nights} night${nights > 1 ? 's' : ''} × ₱500) to secure your booking`;
    }
    
    // Update Bank Transfer section
    const bankAmountText = document.querySelector('#bankTransferSection p');
    if (bankAmountText) {
        bankAmountText.textContent = `💳 Transfer your DOWNPAYMENT of ₱${downpayment.toLocaleString()} (${nights} night${nights > 1 ? 's' : ''} × ₱500) to secure your booking`;
    }
    
    // Update amount display in bank transfer details
    const bankAmountDisplay = document.querySelector('#bankTransferSection .text-green-600');
    if (bankAmountDisplay) {
        bankAmountDisplay.textContent = `₱${downpayment.toFixed(2)}`;
    }
    
    // Update payment instructions in GCash
    const gcashInstructions = document.querySelector('#gcashQRSection ol li:nth-child(4)');
    if (gcashInstructions) {
        gcashInstructions.textContent = `Enter amount: ₱${downpayment.toLocaleString()}`;
    }
}

// Function to go back to results showing only the selected haven
function goBackToResults() {
    const params = getURLParams();
    
    // If we have all the booking parameters, pass them to results.html
    if (params.haven && params.checkin && params.checkout && params.stayType) {
        const resultsUrl = new URLSearchParams({
            haven: params.haven,
            checkin: params.checkin,
            checkout: params.checkout,
            stayType: params.stayType,
            adults: params.adults || 1,
            children: params.children || 0,
            infants: params.infants || 0
        });
        
        window.location.href = `results.html?${resultsUrl.toString()}`;
    } else if (params.haven) {
        // If we only have the haven ID, just show that haven
        window.location.href = `results.html?haven=${params.haven}`;
    } else {
        // Fallback to all results
        window.location.href = 'results.html';
    }
}

// Show booking success modal
function showBookingSuccessModal(bookingId, guestData, params) {
    const modal = document.getElementById('bookingSuccessModal');
    const content = document.getElementById('bookingSuccessContent');

    const totalGuests = params.adults + params.children + params.infants;

    content.innerHTML = `
        <div class="space-y-4">
            <div class="bg-green-50 border-l-4 border-green-500 p-3 md:p-4 rounded-lg">
                <div class="flex items-start">
                    <div class="flex-shrink-0">
                        <i class="fas fa-info-circle text-green-500 text-xl md:text-2xl"></i>
                    </div>
                    <div class="ml-3 flex-1">
                        <p class="text-xs md:text-sm text-green-800 font-medium">
                            Your booking has been submitted and is pending payment verification.
                        </p>
                        <p class="text-xs md:text-sm text-green-700 mt-1">
                            Our CSR team will verify your payment and confirm your booking shortly.
                        </p>
                    </div>
                </div>
            </div>

            <div class="bg-white border border-gray-200 rounded-lg p-3 md:p-4">
                <h3 class="text-sm md:text-base font-semibold text-gray-800 mb-3 flex items-center">
                    <i class="fas fa-file-alt text-amber-600 mr-2"></i>
                    Booking Details
                </h3>
                <div class="space-y-2 text-xs md:text-sm">
                    <div class="flex justify-between py-2 border-b border-gray-100">
                        <span class="text-gray-600 font-medium">Booking ID:</span>
                        <span class="text-gray-900 font-bold">${bookingId}</span>
                    </div>
                    <div class="flex justify-between py-2 border-b border-gray-100">
                        <span class="text-gray-600 font-medium">Main Guest:</span>
                        <span class="text-gray-900">${guestData.mainGuest.firstName} ${guestData.mainGuest.lastName}</span>
                    </div>
                    <div class="flex justify-between py-2 border-b border-gray-100">
                        <span class="text-gray-600 font-medium">Email:</span>
                        <span class="text-gray-900 break-all">${guestData.mainGuest.email}</span>
                    </div>
                    <div class="flex justify-between py-2 border-b border-gray-100">
                        <span class="text-gray-600 font-medium">Phone:</span>
                        <span class="text-gray-900">${guestData.mainGuest.phone}</span>
                    </div>
                    <div class="flex justify-between py-2 border-b border-gray-100">
                        <span class="text-gray-600 font-medium">Total Guests:</span>
                        <span class="text-gray-900">${totalGuests} guest${totalGuests > 1 ? 's' : ''}</span>
                    </div>
                    <div class="flex justify-between py-2">
                        <span class="text-gray-600 font-medium">Status:</span>
                        <span class="bg-yellow-100 text-yellow-800 px-2 md:px-3 py-1 rounded-full text-xs font-semibold">
                            Pending Payment Verification
                        </span>
                    </div>
                </div>
            </div>
        </div>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
}

// Close booking success modal and go to home
async function continueToHome() {
    // Save booking to database before redirecting
    if (window.pendingBookingData) {
        const { formData } = window.pendingBookingData;

        try {
            console.log('🔄 Submitting booking to database...');

            const response = await fetch('php/api/bookings.php?action=create', {
                method: 'POST',
                body: formData  // Send as FormData, not JSON
            });

            console.log('📡 Response status:', response.status);

            // Check if response is OK
            if (!response.ok) {
                const errorText = await response.text();
                console.error('❌ Server error:', errorText);
                alert('Server error. Please try again or contact support.');
                return;
            }

            const contentType = response.headers.get('content-type');
            console.log('📄 Content-Type:', contentType);

            // Get response text first
            const responseText = await response.text();
            console.log('📝 Response text:', responseText);

            // Try to parse as JSON
            let result;
            try {
                result = JSON.parse(responseText);
            } catch (parseError) {
                console.error('❌ JSON parse error:', parseError);
                console.error('❌ Response was:', responseText);
                alert('Invalid server response. Please try again.');
                return;
            }

            if (result.success) {
                console.log('✅ Booking saved to database successfully!');
                // Clear pending booking data
                window.pendingBookingData = null;
                // Redirect to home
                window.location.href = 'index.html';
            } else {
                console.error('❌ Failed to save booking:', result.message);
                alert('Booking could not be saved: ' + (result.message || 'Unknown error'));
                return;
            }
        } catch (error) {
            console.error('❌ Error submitting booking:', error);
            alert('Network error. Please check your connection and try again.\n\nError: ' + error.message);
            return;
        }
    } else {
        // No pending booking data, just redirect
        window.location.href = 'index.html';
    }
}

// Edit booking - close modal and stay on page
function editBooking() {
    const modal = document.getElementById('bookingSuccessModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = 'auto';

    // Scroll to top of form
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Initialize booking page
document.addEventListener('DOMContentLoaded', async function() {
    try {
        // Load haven data from database first
        const apiHavens = await loadHavensFromAPI();
        havenData = convertAPIToDisplayData(apiHavens);

        const params = getURLParams();

        if (!params.haven) {
            document.body.innerHTML = `
                <div class="min-h-screen flex items-center justify-center bg-gray-50">
                    <div class="text-center">
                        <i class="fas fa-exclamation-triangle text-amber-500 text-6xl mb-4"></i>
                        <h1 class="text-2xl font-bold text-gray-800 mb-2">No Haven Selected</h1>
                        <p class="text-gray-600 mb-6">Please select a haven to proceed with booking.</p>
                        <a href="index.html" class="bg-amber-500 hover:bg-amber-600 text-white px-6 py-3 rounded-lg transition">
                            Back to Home
                        </a>
                    </div>
                </div>
            `;
            return;
        }

        // Display booking information
        displaySelectedHaven(params.haven);
        displayStaySummary(params);
        displayPriceBreakdown(params);
        generateGuestForms(params);
        updatePaymentAmounts(params);

        // Check for sessionStorage booking data and pre-fill forms
        prefillFromSessionStorage();

        // Add payment method change listeners
        const gcashOption = document.getElementById('gcashOption');
        const bankOption = document.getElementById('bankOption');

        if (gcashOption) {
            gcashOption.addEventListener('change', handlePaymentMethodChange);
        }
        if (bankOption) {
            bankOption.addEventListener('change', handlePaymentMethodChange);
        }

        // Initialize payment method display
        handlePaymentMethodChange();

        // Add form submit handler
        document.getElementById('bookingForm').addEventListener('submit', handleBookingSubmission);

    } catch (error) {
        console.error('❌ Error initializing booking page:', error);
        // Fallback to default data if API fails
        havenData = havenDataDefaults;

        const params = getURLParams();

        if (params.haven && havenDataDefaults[params.haven]) {
            displaySelectedHaven(params.haven);
            displayStaySummary(params);
            displayPriceBreakdown(params);
            generateGuestForms(params);
            updatePaymentAmounts(params);

            const gcashOption = document.getElementById('gcashOption');
            const bankOption = document.getElementById('bankOption');

            if (gcashOption) {
                gcashOption.addEventListener('change', handlePaymentMethodChange);
            }
            if (bankOption) {
                bankOption.addEventListener('change', handlePaymentMethodChange);
            }

            handlePaymentMethodChange();

            document.getElementById('bookingForm').addEventListener('submit', handleBookingSubmission);
        }
    }
});