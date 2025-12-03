// Admin Settings Bridge for Main Website
// This file bridges admin booking settings to the main website

// Load admin settings and apply them to the booking system
function loadAdminSettings() {
    try {
        const adminSettings = localStorage.getItem('staycation_website_settings');
        if (adminSettings) {
            const settings = JSON.parse(adminSettings);
            
            // Update rates object if it exists
            if (typeof rates !== 'undefined' && settings.rates) {
                rates = settings.rates;
                console.log('✅ Rates updated from admin settings:', rates);
            }
            
            // Update schedule21h object if it exists
            if (typeof schedule21h !== 'undefined' && settings.schedule21h) {
                // Merge with existing schedule21h, adding labels
                Object.keys(settings.schedule21h).forEach(havenId => {
                    const schedule = settings.schedule21h[havenId];
                    schedule21h[havenId] = {
                        checkin: schedule.checkin,
                        checkout: schedule.checkout,
                        label: `Haven ${havenId}: Check-in ${schedule.checkin}, Check-out ${schedule.checkout} (next day)`
                    };
                });
                console.log('✅ 21h schedules updated from admin settings:', schedule21h);
            }
            
            // Update other variables if they exist
            if (typeof extraGuestFee !== 'undefined' && settings.extraGuestFee) {
                window.extraGuestFee = settings.extraGuestFee;
            }
            
            if (typeof securityDeposit !== 'undefined' && settings.securityDeposit) {
                window.securityDeposit = settings.securityDeposit;
            }
            
            if (typeof downpaymentPerNight !== 'undefined' && settings.downpaymentPerNight) {
                window.downpaymentPerNight = settings.downpaymentPerNight;
            }
            
            // Update calculateRate function to use admin settings
            updateRateCalculation(settings);
            
            // Refresh UI if functions exist
            if (typeof updateRateDisplay === 'function') {
                updateRateDisplay();
            }
            
            console.log('✅ Admin settings successfully applied to main website');
            return true;
        } else {
            console.log('ℹ️ No admin settings found, using defaults');
            return false;
        }
    } catch (error) {
        console.error('❌ Error loading admin settings:', error);
        return false;
    }
}

// Update rate calculation to use admin settings
function updateRateCalculation(settings) {
    // Create a new calculateRate function that uses admin settings
    const originalCalculateRate = window.calculateRate;
    
    window.calculateRate = function() {
        const selectedHaven = document.getElementById('whereSelect')?.value;
        const checkinDate = document.getElementById('checkinDate')?.value;
        const checkoutDate = document.getElementById('checkoutDate')?.value;
        
        if (!selectedHaven || !checkinDate || !selectedStayType) {
            return null;
        }
        
        let totalRate = 0;
        let breakdown = '';
        
        // Use admin settings for rates
        const adminRates = settings.rates || rates;
        
        if (selectedStayType === '6h') {
            totalRate = adminRates['6h'].price;
            breakdown = `6 Hours Stay: ₱${totalRate.toLocaleString()}`;
        } else if (selectedStayType === '10h') {
            totalRate = adminRates['10h'].price;
            breakdown = `10 Hours Stay: ₱${totalRate.toLocaleString()}`;
        } else if (selectedStayType === '21h' || selectedStayType === 'multiday') {
            if (!checkoutDate) return null;
            
            const checkin = new Date(checkinDate);
            const checkout = new Date(checkoutDate);
            const diffTime = Math.abs(checkout - checkin);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays <= 0) return null;
            
            let dailyRate = 0;
            let weekdayCount = 0;
            let weekendCount = 0;
            
            for (let i = 0; i < diffDays; i++) {
                const currentDate = new Date(checkin);
                currentDate.setDate(currentDate.getDate() + i);
                const dayOfWeek = currentDate.getDay();
                
                // Friday (5) and Saturday (6) are weekend rates
                if (dayOfWeek === 5 || dayOfWeek === 6) {
                    weekendCount++;
                } else {
                    weekdayCount++;
                }
            }
            
            if (selectedStayType === 'multiday' && diffDays >= adminRates.multiday.discountThreshold) {
                dailyRate += weekdayCount * adminRates.multiday.weekdayDiscount;
                dailyRate += weekendCount * adminRates.multiday.weekendDiscount;
                breakdown = `Multi-day Stay (${diffDays} ${diffDays > 1 ? 'days' : 'day'}) - Bulk Discount Applied`;
            } else {
                dailyRate += weekdayCount * adminRates['21h'].weekday;
                dailyRate += weekendCount * adminRates['21h'].weekend;
                breakdown = `${selectedStayType === '21h' ? '21 Hours' : 'Multi-day'} Stay (${diffDays} ${diffDays > 1 ? 'days' : 'day'})`;
            }
            
            totalRate = dailyRate;
            
            if (weekdayCount > 0 && weekendCount > 0) {
                breakdown += ` • ${weekdayCount} weekday${weekdayCount > 1 ? 's' : ''}, ${weekendCount} weekend${weekendCount > 1 ? 's' : ''}`;
            }
        }
        
        // Add extra pax fee using admin settings
        const totalGuests = guests.adults + guests.children;
        const extraPax = Math.max(0, totalGuests - 2);
        const adminExtraGuestFee = settings.extraGuestFee || 300;
        const extraPaxFee = extraPax * adminExtraGuestFee;
        
        if (extraPaxFee > 0) {
            totalRate += extraPaxFee;
            breakdown += `\nExtra Pax Fee (${extraPax} × ₱${adminExtraGuestFee.toLocaleString()}): ₱${extraPaxFee.toLocaleString()}`;
        }
        
        // Security deposit and downpayment using admin settings
        const adminSecurityDeposit = settings.securityDeposit || 1000;
        const adminDownpaymentPerNight = settings.downpaymentPerNight || 500;
        
        // Calculate nights for downpayment
        let nights = 1; // Default for hour-based stays
        if (selectedStayType === '21h' || selectedStayType === 'multiday') {
            if (checkoutDate) {
                const checkin = new Date(checkinDate);
                const checkout = new Date(checkoutDate);
                const diffTime = Math.abs(checkout - checkin);
                nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            }
        }
        
        const downpayment = nights * adminDownpaymentPerNight;
        const subtotal = totalRate;
        const grandTotal = totalRate + adminSecurityDeposit;
        const remainingBalance = totalRate - downpayment + adminSecurityDeposit;
        
        // Update breakdown to match plan format
        breakdown += `\n\n--- BREAKDOWN ---`;
        breakdown += `\nRoom Rate: ₱${subtotal.toLocaleString()}`;
        breakdown += `\nSecurity Deposit: ₱${adminSecurityDeposit.toLocaleString()}`;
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
            securityDeposit: adminSecurityDeposit,
            breakdown: breakdown 
        };
    };
    
    console.log('✅ Rate calculation updated to use admin settings');
}

// Update pricing display on the main website
function updateMainWebsitePricing(settings) {
    // Update 6h pricing display
    const pricing6h = document.querySelector('.stay-type-wrapper input[value="6h"]')?.parentElement.querySelector('.text-xs.text-gray-600');
    if (pricing6h && settings.rates['6h']) {
        pricing6h.textContent = `₱${settings.rates['6h'].price.toLocaleString()}`;
    }
    
    // Update 10h pricing display
    const pricing10h = document.querySelector('.stay-type-wrapper input[value="10h"]')?.parentElement.querySelector('.text-xs.text-gray-600');
    if (pricing10h && settings.rates['10h']) {
        pricing10h.textContent = `₱${settings.rates['10h'].price.toLocaleString()}`;
    }
    
    // Update 21h pricing display
    const pricing21hWeekday = document.querySelector('.weekday-pricing');
    const pricing21hWeekend = document.querySelector('.weekend-pricing');
    if (pricing21hWeekday && settings.rates['21h']) {
        pricing21hWeekday.textContent = `₱${settings.rates['21h'].weekday.toLocaleString()} weekdays`;
    }
    if (pricing21hWeekend && settings.rates['21h']) {
        pricing21hWeekend.textContent = `₱${settings.rates['21h'].weekend.toLocaleString()} Fri-Sat`;
    }
}

// Initialize admin settings bridge
function initializeAdminSettingsBridge() {
    // Load settings immediately
    const loaded = loadAdminSettings();
    
    // Set up periodic refresh every 5 seconds to catch admin updates
    setInterval(() => {
        loadAdminSettings();
    }, 5000);
    
    // Listen for storage changes (when admin saves settings)
    window.addEventListener('storage', function(e) {
        if (e.key === 'staycation_website_settings') {
            console.log('🔄 Admin settings changed, reloading...');
            loadAdminSettings();
        }
    });
    
    console.log('🚀 Admin Settings Bridge initialized');
}

// Auto-initialize when script loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAdminSettingsBridge);
} else {
    initializeAdminSettingsBridge();
}