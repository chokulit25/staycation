// Booking Settings Management System
let bookingSettings = {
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
            checkout: '11:00',
            allowEarlyCheckin: false,
            allowLateCheckout: false,
            allowCustomSchedule: false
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
            weekend: 1999,
            discountThreshold: 3,
            weekdayDiscount: 1599,
            weekendDiscount: 1799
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
        },
        seasonalSettings: {
            christmasStart: '2024-12-20',
            christmasEnd: '2025-01-05',
            holyWeekStart: '',
            holyWeekEnd: '',
            holidayPremium: false,
            holidayExtendedStay: false,
            holidayAdvanceBooking: false
        }
    },
    blockedDates: [
        {
            id: 'haven1-dec22',
            haven: '1',
            from: '2024-12-22',
            to: '2024-12-25',
            reason: 'Christmas Period - High Demand'
        },
        {
            id: 'all-jan15',
            haven: 'all',
            from: '2025-01-15',
            to: '2025-01-15',
            reason: 'Maintenance Day'
        }
    ]
};

// Load settings from localStorage on page load
function loadSettings() {
    const saved = localStorage.getItem('staycation_booking_settings');
    if (saved) {
        bookingSettings = { ...bookingSettings, ...JSON.parse(saved) };
    }
    updateUI();
}

// Save settings to localStorage
function saveSettings() {
    localStorage.setItem('staycation_booking_settings', JSON.stringify(bookingSettings));
    
    // Also update the main website's booking system
    updateMainWebsiteSettings();
}

// Update the main website's booking system
function updateMainWebsiteSettings() {
    // Update search.js variables if the main window is accessible
    try {
        if (window.opener && !window.opener.closed) {
            const mainWindow = window.opener;
            
            // Update rates object
            if (mainWindow.rates) {
                mainWindow.rates = {
                    '6h': { price: bookingSettings.pricing['6h'] },
                    '10h': { price: bookingSettings.pricing['10h'] },
                    '21h': {
                        weekday: bookingSettings.pricing['21h'].weekday,
                        weekend: bookingSettings.pricing['21h'].weekend
                    },
                    'multiday': {
                        weekday: bookingSettings.pricing.multiday.weekday,
                        weekend: bookingSettings.pricing.multiday.weekend,
                        discountThreshold: bookingSettings.pricing.multiday.discountThreshold,
                        weekdayDiscount: bookingSettings.pricing.multiday.weekdayDiscount,
                        weekendDiscount: bookingSettings.pricing.multiday.weekendDiscount
                    }
                };
            }
            
            // Update schedule21h object
            if (mainWindow.schedule21h) {
                const schedule = bookingSettings.timeSchedules['21h'];
                mainWindow.schedule21h = {
                    '1': { 
                        checkin: formatTime(schedule.havens123.checkin), 
                        checkout: formatTime(schedule.havens123.checkout),
                        label: `Haven 1: Check-in ${formatTime(schedule.havens123.checkin)}, Check-out ${formatTime(schedule.havens123.checkout)} (next day)`
                    },
                    '2': { 
                        checkin: formatTime(schedule.havens123.checkin), 
                        checkout: formatTime(schedule.havens123.checkout),
                        label: `Haven 2: Check-in ${formatTime(schedule.havens123.checkin)}, Check-out ${formatTime(schedule.havens123.checkout)} (next day)`
                    },
                    '3': { 
                        checkin: formatTime(schedule.havens123.checkin), 
                        checkout: formatTime(schedule.havens123.checkout),
                        label: `Haven 3: Check-in ${formatTime(schedule.havens123.checkin)}, Check-out ${formatTime(schedule.havens123.checkout)} (next day)`
                    },
                    '4': { 
                        checkin: formatTime(schedule.havens457.checkin), 
                        checkout: formatTime(schedule.havens457.checkout),
                        label: `Haven 4: Check-in ${formatTime(schedule.havens457.checkin)}, Check-out ${formatTime(schedule.havens457.checkout)} (next day)`
                    },
                    '5': { 
                        checkin: formatTime(schedule.havens457.checkin), 
                        checkout: formatTime(schedule.havens457.checkout),
                        label: `Haven 5: Check-in ${formatTime(schedule.havens457.checkin)}, Check-out ${formatTime(schedule.havens457.checkout)} (next day)`
                    },
                    '7': { 
                        checkin: formatTime(schedule.havens457.checkin), 
                        checkout: formatTime(schedule.havens457.checkout),
                        label: `Haven 7: Check-in ${formatTime(schedule.havens457.checkin)}, Check-out ${formatTime(schedule.havens457.checkout)} (next day)`
                    },
                    '8': { 
                        checkin: formatTime(schedule.havens89.checkin), 
                        checkout: formatTime(schedule.havens89.checkout),
                        label: `Haven 8: Check-in ${formatTime(schedule.havens89.checkin)}, Check-out ${formatTime(schedule.havens89.checkout)} (next day)`
                    },
                    '9': { 
                        checkin: formatTime(schedule.havens89.checkin), 
                        checkout: formatTime(schedule.havens89.checkout),
                        label: `Haven 9: Check-in ${formatTime(schedule.havens89.checkin)}, Check-out ${formatTime(schedule.havens89.checkout)} (next day)`
                    }
                };
            }
        }
    } catch (error) {
        console.log('Main website not accessible for live update');
    }
    
    // Create a settings file that the main website can load
    const settingsForWebsite = {
        rates: {
            '6h': { price: bookingSettings.pricing['6h'] },
            '10h': { price: bookingSettings.pricing['10h'] },
            '21h': {
                weekday: bookingSettings.pricing['21h'].weekday,
                weekend: bookingSettings.pricing['21h'].weekend
            },
            'multiday': {
                weekday: bookingSettings.pricing.multiday.weekday,
                weekend: bookingSettings.pricing.multiday.weekend,
                discountThreshold: bookingSettings.pricing.multiday.discountThreshold,
                weekdayDiscount: bookingSettings.pricing.multiday.weekdayDiscount,
                weekendDiscount: bookingSettings.pricing.multiday.weekendDiscount
            }
        },
        schedule21h: {
            '1': { 
                checkin: formatTime(bookingSettings.timeSchedules['21h'].havens123.checkin), 
                checkout: formatTime(bookingSettings.timeSchedules['21h'].havens123.checkout)
            },
            '2': { 
                checkin: formatTime(bookingSettings.timeSchedules['21h'].havens123.checkin), 
                checkout: formatTime(bookingSettings.timeSchedules['21h'].havens123.checkout)
            },
            '3': { 
                checkin: formatTime(bookingSettings.timeSchedules['21h'].havens123.checkin), 
                checkout: formatTime(bookingSettings.timeSchedules['21h'].havens123.checkout)
            },
            '4': { 
                checkin: formatTime(bookingSettings.timeSchedules['21h'].havens457.checkin), 
                checkout: formatTime(bookingSettings.timeSchedules['21h'].havens457.checkout)
            },
            '5': { 
                checkin: formatTime(bookingSettings.timeSchedules['21h'].havens457.checkin), 
                checkout: formatTime(bookingSettings.timeSchedules['21h'].havens457.checkout)
            },
            '7': { 
                checkin: formatTime(bookingSettings.timeSchedules['21h'].havens457.checkin), 
                checkout: formatTime(bookingSettings.timeSchedules['21h'].havens457.checkout)
            },
            '8': { 
                checkin: formatTime(bookingSettings.timeSchedules['21h'].havens89.checkin), 
                checkout: formatTime(bookingSettings.timeSchedules['21h'].havens89.checkout)
            },
            '9': { 
                checkin: formatTime(bookingSettings.timeSchedules['21h'].havens89.checkin), 
                checkout: formatTime(bookingSettings.timeSchedules['21h'].havens89.checkout)
            }
        },
        extraGuestFee: bookingSettings.pricing.extraGuestFee,
        securityDeposit: bookingSettings.pricing.securityDeposit,
        downpaymentPerNight: bookingSettings.pricing.downpaymentPerNight,
        maxAdvanceDays: bookingSettings.availability.maxAdvanceDays,
        minNoticeHours: bookingSettings.availability.minNoticeHours
    };
    
    localStorage.setItem('staycation_website_settings', JSON.stringify(settingsForWebsite));
}

// Convert 24h time to 12h format
function formatTime(time24) {
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours);
    const period = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${hour12}:${minutes} ${period}`;
}

// Update UI with current settings
function updateUI() {
    // Time Schedules
    document.getElementById('checkin-6h').value = bookingSettings.timeSchedules['6h'].checkin;
    document.getElementById('checkout-6h').value = bookingSettings.timeSchedules['6h'].checkout;
    document.getElementById('display-checkin-6h').textContent = formatTime(bookingSettings.timeSchedules['6h'].checkin);
    document.getElementById('display-checkout-6h').textContent = formatTime(bookingSettings.timeSchedules['6h'].checkout);
    
    document.getElementById('checkin-10h').value = bookingSettings.timeSchedules['10h'].checkin;
    document.getElementById('checkout-10h').value = bookingSettings.timeSchedules['10h'].checkout;
    document.getElementById('display-checkin-10h').textContent = formatTime(bookingSettings.timeSchedules['10h'].checkin);
    document.getElementById('display-checkout-10h').textContent = formatTime(bookingSettings.timeSchedules['10h'].checkout);
    
    // 21h schedules
    document.getElementById('checkin-21h-123').value = bookingSettings.timeSchedules['21h'].havens123.checkin;
    document.getElementById('checkout-21h-123').value = bookingSettings.timeSchedules['21h'].havens123.checkout;
    document.getElementById('checkin-21h-457').value = bookingSettings.timeSchedules['21h'].havens457.checkin;
    document.getElementById('checkout-21h-457').value = bookingSettings.timeSchedules['21h'].havens457.checkout;
    document.getElementById('checkin-21h-89').value = bookingSettings.timeSchedules['21h'].havens89.checkin;
    document.getElementById('checkout-21h-89').value = bookingSettings.timeSchedules['21h'].havens89.checkout;
    
    // Multi-day
    document.getElementById('checkin-multiday').value = bookingSettings.timeSchedules.multiday.checkin;
    document.getElementById('checkout-multiday').value = bookingSettings.timeSchedules.multiday.checkout;
    document.getElementById('display-checkin-multiday').textContent = formatTime(bookingSettings.timeSchedules.multiday.checkin);
    document.getElementById('display-checkout-multiday').textContent = formatTime(bookingSettings.timeSchedules.multiday.checkout);
    document.getElementById('allow-early-checkin').checked = bookingSettings.timeSchedules.multiday.allowEarlyCheckin;
    document.getElementById('allow-late-checkout').checked = bookingSettings.timeSchedules.multiday.allowLateCheckout;
    document.getElementById('allow-custom-schedule').checked = bookingSettings.timeSchedules.multiday.allowCustomSchedule;
    
    // Pricing
    document.getElementById('price-6h').value = bookingSettings.pricing['6h'];
    document.getElementById('price-10h').value = bookingSettings.pricing['10h'];
    document.getElementById('price-21h-weekday').value = bookingSettings.pricing['21h'].weekday;
    document.getElementById('price-21h-weekend').value = bookingSettings.pricing['21h'].weekend;
    document.getElementById('price-multiday-weekday').value = bookingSettings.pricing.multiday.weekday;
    document.getElementById('price-multiday-weekend').value = bookingSettings.pricing.multiday.weekend;
    document.getElementById('discount-threshold').value = bookingSettings.pricing.multiday.discountThreshold;
    document.getElementById('discount-weekday').value = bookingSettings.pricing.multiday.weekdayDiscount;
    document.getElementById('discount-weekend').value = bookingSettings.pricing.multiday.weekendDiscount;
    document.getElementById('extra-guest-fee').value = bookingSettings.pricing.extraGuestFee;
    document.getElementById('security-deposit').value = bookingSettings.pricing.securityDeposit;
    document.getElementById('downpayment-per-night').value = bookingSettings.pricing.downpaymentPerNight;
    
    // Availability
    document.getElementById('max-advance-days').value = bookingSettings.availability.maxAdvanceDays;
    document.getElementById('min-notice-hours').value = bookingSettings.availability.minNoticeHours;
    
    Object.keys(bookingSettings.availability.allowedDays).forEach(day => {
        document.getElementById(`allow-${day}`).checked = bookingSettings.availability.allowedDays[day];
    });
    
    // Seasonal settings
    document.getElementById('christmas-start').value = bookingSettings.availability.seasonalSettings.christmasStart;
    document.getElementById('christmas-end').value = bookingSettings.availability.seasonalSettings.christmasEnd;
    document.getElementById('holywk-start').value = bookingSettings.availability.seasonalSettings.holyWeekStart;
    document.getElementById('holywk-end').value = bookingSettings.availability.seasonalSettings.holyWeekEnd;
    document.getElementById('holiday-premium').checked = bookingSettings.availability.seasonalSettings.holidayPremium;
    document.getElementById('holiday-extended-stay').checked = bookingSettings.availability.seasonalSettings.holidayExtendedStay;
    document.getElementById('holiday-advance-booking').checked = bookingSettings.availability.seasonalSettings.holidayAdvanceBooking;
    
    // Update blocked dates list
    updateBlockedDatesList();
}

// Tab switching functionality
function showTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.add('hidden');
    });
    
    // Remove active class from all tabs
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active', 'border-amber-500', 'text-amber-400');
        btn.classList.add('border-transparent', 'text-slate-400');
    });
    
    // Show selected tab content
    document.getElementById(`content-${tabName}`).classList.remove('hidden');
    
    // Activate selected tab button
    const activeTab = document.getElementById(`tab-${tabName}`);
    activeTab.classList.add('active', 'border-amber-500', 'text-amber-400');
    activeTab.classList.remove('border-transparent', 'text-slate-400');
}

// Save time schedules
function saveTimeSchedules() {
    // Update 6h settings
    bookingSettings.timeSchedules['6h'].checkin = document.getElementById('checkin-6h').value;
    bookingSettings.timeSchedules['6h'].checkout = document.getElementById('checkout-6h').value;
    
    // Update 10h settings
    bookingSettings.timeSchedules['10h'].checkin = document.getElementById('checkin-10h').value;
    bookingSettings.timeSchedules['10h'].checkout = document.getElementById('checkout-10h').value;
    
    // Update 21h settings
    bookingSettings.timeSchedules['21h'].havens123.checkin = document.getElementById('checkin-21h-123').value;
    bookingSettings.timeSchedules['21h'].havens123.checkout = document.getElementById('checkout-21h-123').value;
    bookingSettings.timeSchedules['21h'].havens457.checkin = document.getElementById('checkin-21h-457').value;
    bookingSettings.timeSchedules['21h'].havens457.checkout = document.getElementById('checkout-21h-457').value;
    bookingSettings.timeSchedules['21h'].havens89.checkin = document.getElementById('checkin-21h-89').value;
    bookingSettings.timeSchedules['21h'].havens89.checkout = document.getElementById('checkout-21h-89').value;
    
    // Update multi-day settings
    bookingSettings.timeSchedules.multiday.checkin = document.getElementById('checkin-multiday').value;
    bookingSettings.timeSchedules.multiday.checkout = document.getElementById('checkout-multiday').value;
    bookingSettings.timeSchedules.multiday.allowEarlyCheckin = document.getElementById('allow-early-checkin').checked;
    bookingSettings.timeSchedules.multiday.allowLateCheckout = document.getElementById('allow-late-checkout').checked;
    bookingSettings.timeSchedules.multiday.allowCustomSchedule = document.getElementById('allow-custom-schedule').checked;
    
    saveSettings();
    updateUI();
    showSuccessModal('Time schedules have been updated and will be reflected on the main booking website.');
}

// Save pricing settings
function savePricingSettings() {
    // Update pricing
    bookingSettings.pricing['6h'] = parseFloat(document.getElementById('price-6h').value);
    bookingSettings.pricing['10h'] = parseFloat(document.getElementById('price-10h').value);
    bookingSettings.pricing['21h'].weekday = parseFloat(document.getElementById('price-21h-weekday').value);
    bookingSettings.pricing['21h'].weekend = parseFloat(document.getElementById('price-21h-weekend').value);
    bookingSettings.pricing.multiday.weekday = parseFloat(document.getElementById('price-multiday-weekday').value);
    bookingSettings.pricing.multiday.weekend = parseFloat(document.getElementById('price-multiday-weekend').value);
    bookingSettings.pricing.multiday.discountThreshold = parseInt(document.getElementById('discount-threshold').value);
    bookingSettings.pricing.multiday.weekdayDiscount = parseFloat(document.getElementById('discount-weekday').value);
    bookingSettings.pricing.multiday.weekendDiscount = parseFloat(document.getElementById('discount-weekend').value);
    bookingSettings.pricing.extraGuestFee = parseFloat(document.getElementById('extra-guest-fee').value);
    bookingSettings.pricing.securityDeposit = parseFloat(document.getElementById('security-deposit').value);
    bookingSettings.pricing.downpaymentPerNight = parseFloat(document.getElementById('downpayment-per-night').value);
    
    saveSettings();
    showSuccessModal('Pricing settings have been updated. New rates will apply to all future bookings.');
}

// Save availability settings
function saveAvailabilitySettings() {
    // Update availability
    bookingSettings.availability.maxAdvanceDays = parseInt(document.getElementById('max-advance-days').value);
    bookingSettings.availability.minNoticeHours = parseInt(document.getElementById('min-notice-hours').value);
    
    // Update allowed days
    Object.keys(bookingSettings.availability.allowedDays).forEach(day => {
        bookingSettings.availability.allowedDays[day] = document.getElementById(`allow-${day}`).checked;
    });
    
    // Update seasonal settings
    bookingSettings.availability.seasonalSettings.christmasStart = document.getElementById('christmas-start').value;
    bookingSettings.availability.seasonalSettings.christmasEnd = document.getElementById('christmas-end').value;
    bookingSettings.availability.seasonalSettings.holyWeekStart = document.getElementById('holywk-start').value;
    bookingSettings.availability.seasonalSettings.holyWeekEnd = document.getElementById('holywk-end').value;
    bookingSettings.availability.seasonalSettings.holidayPremium = document.getElementById('holiday-premium').checked;
    bookingSettings.availability.seasonalSettings.holidayExtendedStay = document.getElementById('holiday-extended-stay').checked;
    bookingSettings.availability.seasonalSettings.holidayAdvanceBooking = document.getElementById('holiday-advance-booking').checked;
    
    saveSettings();
    showSuccessModal('Availability settings have been updated. Changes will affect the booking calendar.');
}

// Add blocked date
function addBlockedDate() {
    const haven = document.getElementById('block-haven').value;
    const fromDate = document.getElementById('block-from').value;
    const toDate = document.getElementById('block-to').value;
    const reason = document.getElementById('block-reason').value;
    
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
    
    bookingSettings.blockedDates.push(blockedDate);
    saveSettings();
    updateBlockedDatesList();
    
    // Clear form
    document.getElementById('block-from').value = '';
    document.getElementById('block-to').value = '';
    document.getElementById('block-reason').value = '';
    
    showSuccessModal(`Dates have been blocked for ${haven === 'all' ? 'all havens' : 'Haven ' + haven}.`);
}

// Remove blocked date
function removeBlockedDate(id) {
    bookingSettings.blockedDates = bookingSettings.blockedDates.filter(date => date.id !== id);
    saveSettings();
    updateBlockedDatesList();
    showSuccessModal('Blocked date has been removed.');
}

// Update blocked dates list
function updateBlockedDatesList() {
    const list = document.getElementById('blocked-dates-list');
    if (!list) return;
    
    if (bookingSettings.blockedDates.length === 0) {
        list.innerHTML = '<div class="text-slate-400 text-center py-8">No blocked dates</div>';
        return;
    }
    
    list.innerHTML = bookingSettings.blockedDates.map(date => {
        const havenName = date.haven === 'all' ? 'All Havens' : `Haven ${date.haven}`;
        const dateRange = date.from === date.to ? 
            new Date(date.from).toLocaleDateString() : 
            `${new Date(date.from).toLocaleDateString()} - ${new Date(date.to).toLocaleDateString()}`;
            
        return `
            <div class="blocked-date-item bg-red-500/20 border border-red-500/30 rounded-lg p-3">
                <div class="flex justify-between items-center">
                    <div>
                        <div class="text-white font-medium">${havenName} - ${dateRange}</div>
                        <div class="text-red-400 text-sm">${date.reason}</div>
                    </div>
                    <button onclick="removeBlockedDate('${date.id}')" class="text-red-400 hover:text-red-300 transition">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Apply template for quick blocking
function applyTemplate(template) {
    const today = new Date();
    const year = today.getFullYear();
    
    switch (template) {
        case 'maintenance':
            document.getElementById('block-haven').value = 'all';
            document.getElementById('block-from').value = `${year}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
            document.getElementById('block-to').value = `${year}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
            document.getElementById('block-reason').value = 'Monthly Maintenance';
            break;
        case 'christmas':
            document.getElementById('block-haven').value = 'all';
            document.getElementById('block-from').value = `${year}-12-20`;
            document.getElementById('block-to').value = `${year + 1}-01-05`;
            document.getElementById('block-reason').value = 'Christmas Holiday Period';
            break;
        case 'newyear':
            document.getElementById('block-haven').value = 'all';
            document.getElementById('block-from').value = `${year}-12-31`;
            document.getElementById('block-to').value = `${year + 1}-01-02`;
            document.getElementById('block-reason').value = 'New Year Holiday';
            break;
        case 'custom':
            document.getElementById('block-haven').value = '';
            document.getElementById('block-from').value = '';
            document.getElementById('block-to').value = '';
            document.getElementById('block-reason').value = '';
            break;
    }
}

// Success modal functions
function showSuccessModal(message) {
    document.getElementById('successMessage').textContent = message;
    document.getElementById('successModal').classList.remove('hidden');
}

function closeSuccessModal() {
    document.getElementById('successModal').classList.add('hidden');
}

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('staycation_auth_user');
        window.location.href = 'index.html';
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    loadSettings();
    
    // Set minimum dates for date inputs
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('block-from').min = today;
    document.getElementById('block-to').min = today;
    document.getElementById('christmas-start').min = today;
    document.getElementById('christmas-end').min = today;
    document.getElementById('holywk-start').min = today;
    document.getElementById('holywk-end').min = today;
    
    // Update date minimums when dates change
    document.getElementById('block-from').addEventListener('change', function() {
        document.getElementById('block-to').min = this.value;
    });
    
    document.getElementById('christmas-start').addEventListener('change', function() {
        document.getElementById('christmas-end').min = this.value;
    });
    
    document.getElementById('holywk-start').addEventListener('change', function() {
        document.getElementById('holywk-end').min = this.value;
    });
    
    // Update display times when inputs change
    document.getElementById('checkin-6h').addEventListener('change', function() {
        document.getElementById('display-checkin-6h').textContent = formatTime(this.value);
    });
    
    document.getElementById('checkout-6h').addEventListener('change', function() {
        document.getElementById('display-checkout-6h').textContent = formatTime(this.value);
    });
    
    document.getElementById('checkin-10h').addEventListener('change', function() {
        document.getElementById('display-checkin-10h').textContent = formatTime(this.value);
    });
    
    document.getElementById('checkout-10h').addEventListener('change', function() {
        document.getElementById('display-checkout-10h').textContent = formatTime(this.value);
    });
    
    document.getElementById('checkin-multiday').addEventListener('change', function() {
        document.getElementById('display-checkin-multiday').textContent = formatTime(this.value);
    });
    
    document.getElementById('checkout-multiday').addEventListener('change', function() {
        document.getElementById('display-checkout-multiday').textContent = formatTime(this.value);
    });
});