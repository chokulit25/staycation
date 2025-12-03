// Guest Counter Logic
let guests = {
    adults: 1,
    children: 0,
    infants: 0
};

// Store booked dates for the selected haven
let bookedDates = [];
let partiallyBookedDates = [];

// Stay type selection - initialize with no selection for sequential flow
let selectedStayType = null;

// Manual update function for testing
function manualUpdate21hModal() {
    console.log('🔧 Manual update starting...');
    const select = document.getElementById('schedule-21h');
    const scheduleDisplay = document.getElementById('schedule-display-21h');
    const selectedHaven = document.getElementById('whereSelect')?.value;
    
    if (!select || !scheduleDisplay) {
        console.log('❌ Elements not found');
        return;
    }
    
    console.log('Selected haven:', selectedHaven);
    
    if (selectedHaven && schedule21h[selectedHaven]) {
        const schedule = schedule21h[selectedHaven];
        
        // Force clear and rebuild
        select.innerHTML = '';
        const option = document.createElement('option');
        option.value = `${schedule.checkin}-${schedule.checkout}`;
        option.textContent = `Confirm: ${schedule.checkin} to ${schedule.checkout} (next day)`;
        option.selected = true;
        select.appendChild(option);
        
        // Update display
        scheduleDisplay.innerHTML = `
            <div style="text-align: center;">
                <div style="font-size: 18px; font-weight: 700; color: #059669; margin-bottom: 8px;">
                    🏠 Haven ${selectedHaven} Schedule
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; background: white; border-radius: 8px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <div style="text-align: center; flex: 1;">
                        <div style="font-size: 12px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px;">Check-in</div>
                        <div style="font-size: 16px; font-weight: 600; color: #059669;">📥 ${schedule.checkin}</div>
                    </div>
                    <div style="color: #D97706; font-size: 20px;">→</div>
                    <div style="text-align: center; flex: 1;">
                        <div style="font-size: 12px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px;">Check-out</div>
                        <div style="font-size: 16px; font-weight: 600; color: #DC2626;">📤 ${schedule.checkout}</div>
                        <div style="font-size: 10px; color: #6B7280;">(next day)</div>
                    </div>
                </div>
            </div>
        `;
        
        console.log('✅ Manual update complete!');
        return 'Updated successfully';
    } else {
        console.log('❌ No haven selected or no schedule found');
        return 'No haven selected';
    }
}

// Test function for debugging
function testHavenSelection() {
    const whereDropdown = document.getElementById('whereSelect');
    console.log('Where dropdown:', whereDropdown);
    console.log('Selected value:', whereDropdown?.value);
    console.log('All options:', whereDropdown?.options);
    return {
        element: whereDropdown,
        value: whereDropdown?.value,
        options: Array.from(whereDropdown?.options || []).map(opt => ({value: opt.value, text: opt.text}))
    };
}

// Time calculation and overlap prevention functions
function calculateStayTimes(stayType, havenId, checkinDate, checkoutDate) {
    const result = {
        checkinDate: checkinDate,
        checkoutDate: checkoutDate,
        checkinTime: '',
        checkoutTime: '',
        stayType: stayType,
        havenId: havenId,
        duration: '',
        nextDay: false,
        valid: true,
        errorMessage: ''
    };
    
    // Validate date logic first
    const checkin = new Date(checkinDate);
    const checkout = new Date(checkoutDate);
    const daysDifference = Math.ceil((checkout - checkin) / (1000 * 60 * 60 * 24));
    
    switch(stayType) {
        case '6h':
            // 6 hours MUST be same day only
            if (daysDifference !== 0) {
                result.valid = false;
                result.errorMessage = '6 Hours stay must be on the same day. Please select the same check-in and check-out date.';
                return result;
            }
            result.checkinTime = '9:00 AM';
            result.checkoutTime = '3:00 PM';
            result.duration = '6 hours';
            result.nextDay = false;
            break;
            
        case '10h':
            // 10 hours MUST be same day only
            if (daysDifference !== 0) {
                result.valid = false;
                result.errorMessage = '10 Hours stay must be on the same day. Please select the same check-in and check-out date.';
                return result;
            }
            result.checkinTime = '10:00 AM';
            result.checkoutTime = '8:00 PM';
            result.duration = '10 hours';
            result.nextDay = false;
            break;
            
        case '21h':
            // 21 hours MUST be exactly 1 day (overnight)
            if (daysDifference !== 1) {
                result.valid = false;
                result.errorMessage = '21 Hours stay must be exactly 1 night (check-out the next day). Please select consecutive dates.';
                return result;
            }
            // Use haven-specific 21h schedule
            if (schedule21h[havenId]) {
                const schedule = schedule21h[havenId];
                result.checkinTime = schedule.checkin;
                result.checkoutTime = schedule.checkout;
                result.duration = '21 hours';
                result.nextDay = true;
            }
            break;
            
        case 'multiday':
            // Multi-day MUST be 2+ days
            if (daysDifference < 2) {
                result.valid = false;
                result.errorMessage = 'Multi-Day stay must be at least 2 nights. Please select dates with 2+ days difference or choose a shorter stay type.';
                return result;
            }
            result.checkinTime = '3:00 PM';
            result.checkoutTime = '11:00 AM';
            result.duration = `${daysDifference} nights`;
            result.nextDay = true;
            break;
    }
    
    return result;
}

function calculateNightsBetween(checkin, checkout) {
    if (!checkin || !checkout) return 0;
    const checkinDate = new Date(checkin);
    const checkoutDate = new Date(checkout);
    const diffTime = checkoutDate - checkinDate;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
}

function checkTimeOverlap(newBooking, existingBookings) {
    // Convert times to comparable format
    function timeToMinutes(timeStr) {
        const [time, period] = timeStr.split(' ');
        const [hours, minutes] = time.split(':').map(Number);
        let totalMinutes = (hours % 12) * 60 + (minutes || 0);
        if (period === 'PM' && hours !== 12) totalMinutes += 12 * 60;
        if (period === 'AM' && hours === 12) totalMinutes = minutes || 0;
        return totalMinutes;
    }
    
    const newStart = timeToMinutes(newBooking.checkinTime);
    const newEnd = newBooking.nextDay ? 
        timeToMinutes(newBooking.checkoutTime) + 24 * 60 : 
        timeToMinutes(newBooking.checkoutTime);
    
    for (const existing of existingBookings) {
        if (existing.havenId !== newBooking.havenId) continue;
        
        // Check if dates overlap
        const existingCheckin = new Date(existing.checkinDate);
        const existingCheckout = new Date(existing.checkoutDate);
        const newCheckin = new Date(newBooking.checkinDate);
        const newCheckout = new Date(newBooking.checkoutDate);
        
        // If dates don't overlap, no time conflict
        if (newCheckout <= existingCheckin || newCheckin >= existingCheckout) {
            continue;
        }
        
        // Dates overlap, check times
        const existingStart = timeToMinutes(existing.checkinTime);
        const existingEnd = existing.nextDay ? 
            timeToMinutes(existing.checkoutTime) + 24 * 60 : 
            timeToMinutes(existing.checkoutTime);
        
        // Check for time overlap
        if ((newStart < existingEnd) && (newEnd > existingStart)) {
            return {
                overlap: true,
                conflictWith: existing,
                message: `Time conflict with existing booking: ${existing.checkinTime} - ${existing.checkoutTime}${existing.nextDay ? ' (next day)' : ''}`
            };
        }
    }
    
    return { overlap: false };
}

// 21h schedule rules by haven
const schedule21h = {
    '1': { checkin: '12:00 PM', checkout: '9:00 AM', label: 'Haven 1: Check-in 12:00 PM, Check-out 9:00 AM (next day)' },
    '2': { checkin: '12:00 PM', checkout: '9:00 AM', label: 'Haven 2: Check-in 12:00 PM, Check-out 9:00 AM (next day)' },
    '3': { checkin: '12:00 PM', checkout: '9:00 AM', label: 'Haven 3: Check-in 12:00 PM, Check-out 9:00 AM (next day)' },
    '4': { checkin: '3:00 PM', checkout: '12:00 PM', label: 'Haven 4: Check-in 3:00 PM, Check-out 12:00 PM (next day)' },
    '5': { checkin: '3:00 PM', checkout: '12:00 PM', label: 'Haven 5: Check-in 3:00 PM, Check-out 12:00 PM (next day)' },
    '7': { checkin: '3:00 PM', checkout: '12:00 PM', label: 'Haven 7: Check-in 3:00 PM, Check-out 12:00 PM (next day)' },
    '8': { checkin: '6:00 PM', checkout: '3:00 PM', label: 'Haven 8: Check-in 6:00 PM, Check-out 3:00 PM (next day)' },
    '9': { checkin: '6:00 PM', checkout: '3:00 PM', label: 'Haven 9: Check-in 6:00 PM, Check-out 3:00 PM (next day)' }
};

// Booking Data Storage - load from database
// Note: bookedDates array is declared at top of file (line 9) for date picker blocking

// Rate Structure
const rates = {
    '6h': {
        price: 999
    },
    '10h': {
        price: 1599
    },
    '21h': {
        weekday: 1799,
        weekend: 1999  // Friday and Saturday
    },
    'multiday': {
        weekday: 1799,
        weekend: 1999,  // Friday and Saturday
        discountThreshold: 3,
        weekdayDiscount: 1599,
        weekendDiscount: 1799
    }
};


// Update guest counts with auto-apply feedback
function updateGuests(type, change) {
    const currentValue = guests[type];
    const newValue = Math.max(0, currentValue + change);
    
    // Minimum 1 adult required (18+ to book)
    if (type === 'adults' && newValue < 1) {
        return;
    }
    
    // Maximum 4 guests total (adults + children, excluding infants)
    const currentTotal = guests.adults + guests.children;
    if (type === 'adults' || type === 'children') {
        const otherType = type === 'adults' ? 'children' : 'adults';
        const newTotal = newValue + guests[otherType];
        
        if (newTotal > 4) {
            return;
        }
    }
    
    guests[type] = newValue;
    document.getElementById(type + 'Count').textContent = newValue;
    
    // Add visual feedback for auto-apply
    const guestRow = document.querySelector(`[data-guest-type="${type}"]`);
    if (guestRow) {
        guestRow.classList.add('auto-apply-feedback');
        setTimeout(() => {
            guestRow.classList.remove('auto-apply-feedback');
        }, 600);
    }
    
    updateGuestButtonStates();
    updateGuestSummary();
    updateExtraPaxDisplay();
    updatePreviewPrice();
    updateRateDisplay();
}

// Update guest summary display
function updateGuestSummary() {
    const totalGuests = guests.adults + guests.children;
    let summary = '';
    
    if (totalGuests === 0) {
        summary = 'Add guests';
    } else if (totalGuests === 1) {
        summary = '1 guest';
    } else {
        summary = `${totalGuests} guests`;
    }
    
    if (guests.infants > 0) {
        summary += `, ${guests.infants} infant${guests.infants > 1 ? 's' : ''}`;
    }
    
    document.getElementById('guestSummary').textContent = summary;
}

// Update extra pax fee display in modal
function updateExtraPaxDisplay() {
    const totalGuests = guests.adults + guests.children;
    const extraPax = Math.max(0, totalGuests - 2);
    const extraPaxFee = extraPax * 300;
    
    const display = document.getElementById('extraPaxDisplay');
    const description = document.getElementById('extraPaxDescription');
    const amount = document.getElementById('extraPaxAmount');
    
    if (display && description && amount) {
        if (extraPax > 0) {
            display.classList.remove('hidden');
            description.textContent = `${extraPax} extra guest${extraPax > 1 ? 's' : ''} × ₱300 each`;
            amount.textContent = `₱${extraPaxFee.toLocaleString()}`;
        } else {
            display.classList.add('hidden');
        }
    }
}

// Toggle guest modal
function toggleGuestDropdown() {
    const modal = document.getElementById('guestModal');
    const chevron = document.getElementById('guestChevron');
    
    if (modal.classList.contains('hidden')) {
        // Open modal
        modal.classList.remove('hidden');
        document.body.classList.add('modal-open');
        chevron.style.transform = 'rotate(180deg)';
        
        // Add show class after a brief delay for smooth animation
        setTimeout(() => {
            modal.classList.add('show');
        }, 10);
    } else {
        closeGuestModal();
    }
}

// Close guest modal
function closeGuestModal() {
    const modal = document.getElementById('guestModal');
    const chevron = document.getElementById('guestChevron');
    
    modal.classList.remove('show');
    chevron.style.transform = 'rotate(0deg)';
    
    setTimeout(() => {
        modal.classList.add('hidden');
        document.body.classList.remove('modal-open');
    }, 300);
}

// Set guest preset combinations
function setGuestPreset(adults, children, infants) {
    guests.adults = adults;
    guests.children = children;
    guests.infants = infants;
    
    // Update display
    document.getElementById('adultsCount').textContent = adults;
    document.getElementById('childrenCount').textContent = children;
    document.getElementById('infantsCount').textContent = infants;
    
    // Add visual feedback
    const allRows = document.querySelectorAll('[data-guest-type]');
    allRows.forEach(row => {
        row.classList.add('guest-row-updated');
        setTimeout(() => {
            row.classList.remove('guest-row-updated');
        }, 600);
    });
    
    updateGuestButtonStates();
    updateGuestSummary();
    updateExtraPaxDisplay();
    updatePreviewPrice();
    updateRateDisplay();
}

// Update price preview in dropdown
function updatePreviewPrice() {
    const previewElement = document.getElementById('previewPrice');
    if (previewElement) {
        const calculation = calculateRate();
        if (calculation && calculation.total > 0) {
            previewElement.classList.add('price-updating');
            previewElement.textContent = `₱${calculation.total.toLocaleString()}`;
            setTimeout(() => {
                previewElement.classList.remove('price-updating');
            }, 500);
        } else {
            previewElement.textContent = '₱0';
        }
    }
}


// Update guest button states (disable/enable buttons)
function updateGuestButtonStates() {
    const totalGuests = guests.adults + guests.children;
    
    // Disable adults minus button if only 1 adult (minimum required)
    const adultsMinusBtn = document.querySelector('button[onclick="updateGuests(\'adults\', -1)"]');
    if (adultsMinusBtn) adultsMinusBtn.disabled = guests.adults <= 1;
    
    // Disable adults plus button if total guests would exceed 4
    const adultsPlusBtn = document.querySelector('button[onclick="updateGuests(\'adults\', 1)"]');
    if (adultsPlusBtn) adultsPlusBtn.disabled = totalGuests >= 4;
    
    // Disable children minus button if 0 children
    const childrenMinusBtn = document.querySelector('button[onclick="updateGuests(\'children\', -1)"]');
    if (childrenMinusBtn) childrenMinusBtn.disabled = guests.children <= 0;
    
    // Disable children plus button if total guests would exceed 4
    const childrenPlusBtn = document.querySelector('button[onclick="updateGuests(\'children\', 1)"]');
    if (childrenPlusBtn) childrenPlusBtn.disabled = totalGuests >= 4;
    
    // Disable infants minus button if 0 infants
    const infantsMinusBtn = document.querySelector('button[onclick="updateGuests(\'infants\', -1)"]');
    if (infantsMinusBtn) infantsMinusBtn.disabled = guests.infants <= 0;
}


// Calculate rate based on selection
function calculateRate() {
    const selectedHaven = document.getElementById('whereSelect').value;
    const checkinDate = document.getElementById('checkinDate').value;
    const checkoutDate = document.getElementById('checkoutDate').value;
    
    if (!selectedHaven || !checkinDate || !selectedStayType) {
        return null;
    }
    
    let totalRate = 0;
    let breakdown = '';
    
    if (selectedStayType === '6h') {
        totalRate = rates['6h'].price;
        breakdown = '6 Hours Stay: ₱999';
    } else if (selectedStayType === '10h') {
        totalRate = rates['10h'].price;
        breakdown = '10 Hours Stay: ₱1,599';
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
        
        if (selectedStayType === 'multiday' && diffDays >= rates.multiday.discountThreshold) {
            dailyRate += weekdayCount * rates.multiday.weekdayDiscount;
            dailyRate += weekendCount * rates.multiday.weekendDiscount;
            breakdown = `Multi-day Stay (${diffDays} ${diffDays > 1 ? 'days' : 'day'}) - Bulk Discount Applied`;
        } else {
            dailyRate += weekdayCount * rates['21h'].weekday;
            dailyRate += weekendCount * rates['21h'].weekend;
            breakdown = `${selectedStayType === '21h' ? '21 Hours' : 'Multi-day'} Stay (${diffDays} ${diffDays > 1 ? 'days' : 'day'})`;
        }
        
        totalRate = dailyRate;
        
        if (weekdayCount > 0 && weekendCount > 0) {
            breakdown += ` • ${weekdayCount} weekday${weekdayCount > 1 ? 's' : ''}, ${weekendCount} weekend${weekendCount > 1 ? 's' : ''}`;
        }
    }
    
    // Add extra pax fee (beyond 2 guests, excluding infants)
    const totalGuests = guests.adults + guests.children;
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
    if (selectedStayType === '21h' || selectedStayType === 'multiday') {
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
    
    // Update breakdown to match plan format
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

// Check if multiple dates are selected
function isMultipleDaySelection() {
    const checkinInput = document.getElementById('checkinDate');
    const checkoutInput = document.getElementById('checkoutDate');
    
    if (!checkinInput?.value || !checkoutInput?.value) return false;
    
    const checkinDate = new Date(checkinInput.value);
    const checkoutDate = new Date(checkoutInput.value);
    const timeDiff = checkoutDate.getTime() - checkinDate.getTime();
    const daysDiff = timeDiff / (1000 * 3600 * 24);
    
    return daysDiff > 1; // More than 1 day difference
}

// Update stay type options based on date selection
function updateStayTypeOptions() {
    const isMultiDay = isMultipleDaySelection();
    const stayTypeOptions = document.querySelectorAll('input[name="stayType"]');
    const stayTypeLabels = document.querySelectorAll('.stay-type-option');
    
    stayTypeOptions.forEach((option, index) => {
        const label = stayTypeLabels[index];
        const isHourBased = ['6h', '10h', '21h'].includes(option.value);
        
        if (isMultiDay && isHourBased) {
            // Disable hour-based options for multi-day selections
            option.disabled = true;
            option.checked = false;
            label.classList.add('opacity-50', 'cursor-not-allowed', 'bg-gray-100');
            label.classList.remove('hover:border-amber-300', 'cursor-pointer');
            
            // Add disabled tooltip
            if (!label.querySelector('.disabled-tooltip')) {
                const tooltip = document.createElement('div');
                tooltip.className = 'disabled-tooltip absolute -top-10 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 transition-opacity z-50';
                tooltip.textContent = 'Not available for multi-day stays';
                label.style.position = 'relative';
                label.appendChild(tooltip);
                
                // Show tooltip on hover
                label.addEventListener('mouseenter', () => {
                    tooltip.classList.remove('opacity-0');
                });
                label.addEventListener('mouseleave', () => {
                    tooltip.classList.add('opacity-0');
                });
            }
        } else {
            // Enable all options for single day or no selection
            option.disabled = false;
            label.classList.remove('opacity-50', 'cursor-not-allowed', 'bg-gray-100');
            label.classList.add('hover:border-amber-300', 'cursor-pointer');
            
            // Remove disabled tooltip
            const tooltip = label.querySelector('.disabled-tooltip');
            if (tooltip) {
                tooltip.remove();
            }
        }
    });
    
    // If multi-day and no valid selection, auto-select multi-day
    const currentSelection = document.querySelector('input[name="stayType"]:checked');
    if (isMultiDay && (!currentSelection || ['6h', '10h', '21h'].includes(currentSelection?.value))) {
        const multidayOption = document.querySelector('input[name="stayType"][value="multiday"]');
        if (multidayOption) {
            multidayOption.checked = true;
            setStayType('multiday');
        }
    }
}

// Update search button state based on completion
function updateSearchButtonState() {
    const searchButton = document.getElementById('searchButton');
    const where = document.getElementById('whereSelect').value;
    const checkin = document.getElementById('checkinDate').value;
    const checkout = document.getElementById('checkoutDate').value;
    const totalGuests = guests.adults + guests.children;
    
    // Check if modal selection is also complete
    const hasModalSelection = window.stayTypeSelection && window.stayTypeSelection.option;
    
    // Validate that selected stay type matches the selected dates
    let isValidStayTypeCombo = false;
    if (selectedStayType && checkin && checkout) {
        const checkinDate = new Date(checkin);
        const checkoutDate = new Date(checkout);
        
        // Fix same-day calculation
        const isSameDay = checkin === checkout;
        let daysDifference;
        
        if (isSameDay) {
            daysDifference = 0; // Same day booking
        } else {
            daysDifference = Math.ceil((checkoutDate - checkinDate) / (1000 * 60 * 60 * 24));
        }
        
        switch(selectedStayType) {
            case '6h':
            case '10h':
                isValidStayTypeCombo = daysDifference === 0;
                break;
            case '21h':
                isValidStayTypeCombo = daysDifference === 1;
                break;
            case 'multiday':
                isValidStayTypeCombo = daysDifference >= 2;
                break;
        }
        
        console.log('🔍 Search button validation:', {
            selectedStayType,
            daysDifference,
            isValidStayTypeCombo,
            hasModalSelection
        });
    }
    
    const allComplete = where && checkin && checkout && totalGuests > 0 && selectedStayType && hasModalSelection && isValidStayTypeCombo;
    
    if (searchButton) {
        if (allComplete) {
            searchButton.disabled = false;
            searchButton.className = 'bg-gradient-to-r from-green-500 to-emerald-600 text-white p-3 rounded-full hover:shadow-xl transition-all duration-300 transform hover:scale-105 cursor-pointer';
            searchButton.title = `Ready to search! Stay type: ${window.stayTypeSelection.text}`;
        } else {
            searchButton.disabled = true;
            searchButton.className = 'bg-gradient-to-r from-gray-400 to-gray-500 text-white p-3 rounded-full transition-all duration-300 cursor-not-allowed';
            
            // Show what's missing
            const missing = [];
            if (!where) missing.push('Haven');
            if (!checkin) missing.push('Check-in');
            if (!checkout) missing.push('Check-out');
            if (totalGuests === 0) missing.push('Guests');
            if (!selectedStayType) {
                missing.push('Stay Type');
            } else if (!isValidStayTypeCombo) {
                missing.push('Valid Stay Type for Selected Dates');
            }
            if (!hasModalSelection) missing.push('Complete Modal Selection');
            
            searchButton.title = `Missing: ${missing.join(', ')}`;
        }
    }
}

// Check if selected dates include Friday or Saturday
function checkWeekendDates() {
    const checkinDate = document.getElementById('checkinDate').value;
    const checkoutDate = document.getElementById('checkoutDate').value;
    
    if (!checkinDate) return false;
    
    // For single day bookings (21h or other hour-based stays)
    const checkin = new Date(checkinDate);
    const dayOfWeek = checkin.getDay(); // 0 = Sunday, 5 = Friday, 6 = Saturday
    
    if (dayOfWeek === 5 || dayOfWeek === 6) { // Friday or Saturday
        return true;
    }
    
    // For multi-day bookings, check if any day in the range is Friday or Saturday
    if (checkoutDate) {
        const checkout = new Date(checkoutDate);
        for (let d = new Date(checkin); d <= checkout; d.setDate(d.getDate() + 1)) {
            const currentDay = d.getDay();
            if (currentDay === 5 || currentDay === 6) {
                return true;
            }
        }
    }
    
    return false;
}

// Update weekend pricing highlight
function updateWeekendHighlight() {
    const hasWeekendDates = checkWeekendDates();
    const weekdayPricing = document.querySelector('.weekday-pricing');
    const weekendPricing = document.querySelector('.weekend-pricing');
    
    if (weekendPricing) {
        if (hasWeekendDates) {
            // Highlight weekend pricing
            weekendPricing.classList.add('text-amber-600', 'font-bold');
            weekendPricing.classList.remove('text-gray-500');
        } else {
            // Reset to normal styling
            weekendPricing.classList.remove('text-amber-600', 'font-bold');
            weekendPricing.classList.add('text-gray-500');
        }
    }
}

// Update rate display
function updateRateDisplay() {
    const calculation = calculateRate();
    const priceDisplay = document.getElementById('priceDisplay');
    const pricePlaceholder = document.getElementById('pricePlaceholder');
    
    if (calculation && calculation.total > 0) {
        document.getElementById('displayPrice').textContent = `₱${calculation.downpayment.toLocaleString()}`;
        if (priceDisplay) {
            priceDisplay.classList.remove('hidden');
            priceDisplay.classList.add('show');
        }
        if (pricePlaceholder) {
            pricePlaceholder.classList.add('hidden');
        }
    } else {
        if (priceDisplay) {
            priceDisplay.classList.add('hidden');
            priceDisplay.classList.remove('show');
        }
        if (pricePlaceholder) {
            pricePlaceholder.classList.remove('hidden');
        }
    }
    
    // Update search button state
    updateSearchButtonState();
}

// Date availability checking
function checkDateAvailability(checkinDate, checkoutDate, havenBookedDates) {
    if (!checkinDate || !checkoutDate) return;
    
    const checkin = new Date(checkinDate);
    const checkout = new Date(checkoutDate);
    const selectedDates = [];
    
    for (let d = new Date(checkin); d < checkout; d.setDate(d.getDate() + 1)) {
        selectedDates.push(d.toISOString().split('T')[0]);
    }
    
    const conflictingDates = selectedDates.filter(date => havenBookedDates.includes(date));
    
    if (conflictingDates.length > 0) {
        console.log(`Selected dates conflict with existing bookings: ${conflictingDates.join(', ')}`);
        return false;
    }
    return true;
}

// Validate steps before opening modal via button click
function openModalWithValidation(type) {
    console.log('🔍 openModalWithValidation called for:', type);
    
    // Check if previous steps are completed in sequence
    if (!validateSequentialStep('staytype')) {
        console.log('⚠️ VALIDATION FAILED - cannot open modal');
        return;
    }
    
    // Check if this stay type is valid for selected dates
    const stayTypeInput = document.querySelector(`input[name="stayType"][value="${type}"]`);
    if (stayTypeInput && stayTypeInput.disabled) {
        const label = stayTypeInput.closest('.stay-type-option');
        const reason = label?.title || 'This stay type is not available for the selected dates';
        console.log(`❌ ${reason.charAt(0).toUpperCase() + reason.slice(1)}`);
        return;
    }
    
    // Set the radio button as selected first
    if (stayTypeInput) {
        stayTypeInput.checked = true;
        simpleSetStayType(type);
    }
    
    // Open the modal
    console.log('✅ Validation passed, opening modal for:', type);
    showConditionalDropdown(type);
}

// Simple approach - handle stay type change with direct DOM control
function handleStayTypeChange(inputElement, type) {
    console.log('🔍 handleStayTypeChange called with:', type, 'currently selected:', selectedStayType);
    console.log('🔍 Input element checked:', inputElement.checked, 'disabled:', inputElement.disabled);
    
    // FORCE: Ensure only one radio button can be checked at a time
    if (inputElement.checked) {
        const allOtherInputs = document.querySelectorAll(`input[name="stayType"]:not([value="${type}"])`);
        allOtherInputs.forEach(input => {
            if (input.checked) {
                console.log('🔄 Force unchecking other radio button:', input.value);
                input.checked = false;
            }
        });
    }
    
    // Block disabled inputs immediately and show reason
    if (inputElement.disabled) {
        console.log('SIMPLE: Input disabled, blocking');
        inputElement.checked = false;
        const label = inputElement.closest('.stay-type-option');
        const reason = label?.title || 'This stay type is not available for the selected dates';
        console.log(`❌ ${reason.charAt(0).toUpperCase() + reason.slice(1)}`);
        return false;
    }
    
    // Basic validation
    if (!validateSequentialStep('staytype')) {
        console.log('⚠️ VALIDATION FAILED - you need to complete the form first');
        inputElement.checked = false;
        return false;
    }
    console.log('✅ Validation passed, proceeding to show modal');
    
    // Check if this is the same type being clicked again (toggle off)
    if (selectedStayType === type) {
        console.log('SIMPLE: Same type clicked, toggling OFF');
        // Force clear everything
        const clearInputs = document.querySelectorAll('input[name="stayType"]');
        clearInputs.forEach(input => {
            input.checked = false;
        });
        simpleResetAllStayTypes();
        updateRateDisplay();
        return true;
    }
    
    // If radio button is checked (selected), immediately show modal
    if (inputElement.checked) {
        // Clear any existing selection first
        if (selectedStayType && selectedStayType !== type) {
            console.log('SIMPLE: Clearing previous selection and setting new one');
            simpleResetAllStayTypes();
        }
        
        // Set new selection
        console.log('SIMPLE: Setting new type and showing modal:', type);
        simpleSetStayType(type);
        
        // Show modal immediately when radio button is selected
        console.log('📱 Radio button selected, showing modal for:', type);
        showConditionalDropdown(type);
        console.log('📱 Modal displayed for radio button selection');
        
        // Update search button state to show modal completion is required
        updateSearchButtonState();
        
        return true;
    } else {
        // If radio button is unchecked, clear selection
        console.log('SIMPLE: Radio button unchecked, clearing selection');
        simpleResetAllStayTypes();
        updateRateDisplay();
        return true;
    }
}

// Reset all stay type buttons to their original state
function resetAllStayTypeButtons() {
    // Reset all stay type buttons by finding them within stay-type-wrapper elements
    const stayTypeWrappers = document.querySelectorAll('.stay-type-wrapper');
    
    stayTypeWrappers.forEach(wrapper => {
        const button = wrapper.querySelector('button');
        const input = wrapper.querySelector('input[name="stayType"]');
        
        if (button && input) {
            const stayType = input.value;
            
            // Reset button based on stay type
            switch(stayType) {
                case '6h':
                case '10h':
                    button.innerHTML = '⏰ Select Time';
                    break;
                case '21h':
                    button.innerHTML = '🌙 Select Schedule';
                    break;
                case 'multiday':
                    button.innerHTML = '📅 Select Options';
                    break;
            }
            
            button.style.background = 'linear-gradient(135deg, #F59E0B, #D97706)';
            button.title = '';
        }
    });
    
    console.log('🔄 Reset all stay type buttons to original state');
}

// Simple reset - just enable everything and clear selection
function simpleResetAllStayTypes() {
    console.log('SIMPLE: Resetting all stay types');
    
    selectedStayType = null;
    window.stayTypeSelection = null;
    resetAllStayTypeButtons();
    
    const allInputs = document.querySelectorAll('input[name="stayType"]');
    const allLabels = document.querySelectorAll('.stay-type-option');
    
    allInputs.forEach((input, index) => {
        const label = allLabels[index];
        
        // Reset input
        input.checked = false;
        // DON'T reset disabled state here - let validation handle it
        
        // Reset label
        if (label) {
            // Remove selection styling but keep validation styling
            label.classList.remove('selected', 'border-amber-400', 'bg-amber-50');
            // Don't remove 'opacity-50' here as it might be from validation
            
            // Only reset non-validation styles
            if (!input.disabled) {
                label.classList.add('border-gray-200');
                label.style.pointerEvents = '';
                label.style.cursor = '';
            }
            
            label.removeAttribute('title');
            
            // Re-enable the modal button for this stay type
            const modalButton = label.parentElement.querySelector(`button[onclick*="modal-${input.value}"]`);
            if (modalButton) {
                modalButton.disabled = false;
                modalButton.style.opacity = '1';
                modalButton.style.pointerEvents = '';
                modalButton.style.cursor = '';
            }
            
            // Reset text colors
            const textElements = label.querySelectorAll('div');
            textElements.forEach(el => {
                el.classList.remove('text-amber-800', 'text-amber-700', 'text-gray-400');
                if (el.classList.contains('font-semibold')) {
                    el.classList.add('text-gray-800');
                } else {
                    el.classList.add('text-gray-600');
                }
            });
        }
    });
    
    // Hide all conditional dropdowns
    hideAllConditionalDropdowns();
    
    // Re-run date validation to properly disable invalid stay types
    validateDateStayTypeCombinations();
    
    console.log('SIMPLE: Reset complete');
}

// Simple set stay type
function simpleSetStayType(type) {
    console.log('SIMPLE: Setting stay type to:', type);
    
    // Force clear ALL radio buttons and selections first
    const resetInputs = document.querySelectorAll('input[name="stayType"]');
    resetInputs.forEach(input => {
        input.checked = false;
        input.disabled = false;
    });
    
    // Clear all visual selections
    const allLabels = document.querySelectorAll('.stay-type-option');
    allLabels.forEach(label => {
        label.classList.remove('selected', 'border-amber-400', 'bg-amber-50');
        label.classList.add('border-gray-200');
        label.style.opacity = '';
        label.style.pointerEvents = '';
        label.style.cursor = '';
    });
    
    // Clear global state
    selectedStayType = null;
    window.stayTypeSelection = null;
    resetAllStayTypeButtons();
    
    // Now set the new selection
    selectedStayType = type;
    
    const selectedInput = document.querySelector(`input[name="stayType"][value="${type}"]`);
    const selectedLabel = selectedInput?.closest('.stay-type-option');
    
    if (selectedInput && selectedLabel) {
        selectedInput.checked = true;
        
        // Style the selected option
        selectedLabel.classList.add('selected', 'border-amber-400', 'bg-amber-50');
        selectedLabel.classList.remove('border-gray-200');
        
        const textElements = selectedLabel.querySelectorAll('div > div');
        if (textElements.length >= 2) {
            textElements[0].classList.add('text-amber-800');
            textElements[0].classList.remove('text-gray-800');
            textElements[1].classList.add('text-amber-700');
            textElements[1].classList.remove('text-gray-600');
        }
    }
    
    // Apply mutual exclusivity ONLY if we have a selection
    if (type === 'multiday') {
        // Disable hourly options
        ['6h', '10h', '21h'].forEach(value => {
            const input = document.querySelector(`input[name="stayType"][value="${value}"]`);
            const label = input?.closest('.stay-type-option');
            
            if (input && label) {
                input.disabled = true;
                label.classList.add('opacity-50');
                label.style.pointerEvents = 'none';
            }
        });
    } else if (['6h', '10h', '21h'].includes(type)) {
        // Disable multiday
        const multidayInput = document.querySelector('input[name="stayType"][value="multiday"]');
        const multidayLabel = multidayInput?.closest('.stay-type-option');
        
        if (multidayInput && multidayLabel) {
            multidayInput.disabled = true;
            multidayLabel.classList.add('opacity-50');
            multidayLabel.style.pointerEvents = 'none';
        }
    }
    
    // Disable all other stay type options and their modal buttons
    const stayTypeInputs = document.querySelectorAll('input[name="stayType"]');
    const stayTypeLabels = document.querySelectorAll('.stay-type-option');
    
    stayTypeInputs.forEach((input, index) => {
        if (input.value !== type) {
            input.disabled = true;
            const label = stayTypeLabels[index];
            if (label) {
                label.classList.add('opacity-50');
                label.style.pointerEvents = 'none';
                label.style.cursor = 'default';
                
                // Also disable the modal button for this stay type
                const modalButton = label.parentElement.querySelector(`button[onclick*="modal-${input.value}"]`);
                if (modalButton) {
                    modalButton.disabled = true;
                    modalButton.style.opacity = '0.5';
                    modalButton.style.pointerEvents = 'none';
                    modalButton.style.cursor = 'default';
                }
            }
        }
    });
    
    updateRateDisplay();
    console.log('SIMPLE: Set stay type complete and disabled others');
}

// Set stay type - simplified version
function setStayType(type) {
    console.log('=== setStayType called with:', type);
    
    // Safety check: don't allow setting disabled options
    const optionInput = document.querySelector(`input[name="stayType"][value="${type}"]`);
    if (optionInput && optionInput.disabled) {
        console.log('Option is disabled, rejecting selection');
        if (optionInput.checked) {
            optionInput.checked = false;
        }
        return;
    }
    
    // Set the new selection
    selectedStayType = type;
    console.log('Stay type set to:', selectedStayType);
    
    // Let updateStayTypeAvailability handle all UI updates
    updateStayTypeAvailability();
    updateRateDisplay();
}

// Complete state reset - nuclear option that ensures clean slate
function forceResetAllStayTypes() {
    console.log('=== forceResetAllStayTypes - NUCLEAR RESET');
    
    // Clear the global state
    selectedStayType = null;
    
    // Get all stay type elements
    const allInputs = document.querySelectorAll('input[name="stayType"]');
    const allLabels = document.querySelectorAll('.stay-type-option');
    
    // Reset every single input and label to default state
    allInputs.forEach((input, index) => {
        const label = allLabels[index];
        
        // Reset input
        input.checked = false;
        input.disabled = false;
        
        // Reset label completely
        if (label) {
            // Remove ALL possible classes
            label.classList.remove(
                'selected', 'border-amber-400', 'bg-amber-50', 
                'opacity-50', 'cursor-not-allowed'
            );
            
            // Add default classes
            label.classList.add('border-gray-200', 'cursor-pointer', 'hover:border-amber-300');
            
            // Reset inline styles
            label.style.pointerEvents = '';
            label.onclick = null;
            label.removeAttribute('title');
            
            // Reset text colors completely
            const allTextElements = label.querySelectorAll('div, span');
            allTextElements.forEach(el => {
                // Remove all color classes
                el.classList.remove(
                    'text-amber-800', 'text-amber-700', 'text-gray-400'
                );
                
                // Add appropriate default colors
                if (el.classList.contains('font-semibold')) {
                    el.classList.add('text-gray-800');
                } else {
                    el.classList.add('text-gray-600');
                }
            });
        }
    });
    
    console.log('=== Nuclear reset complete - all options enabled');
}

// Clear stay type selection - simple version
function clearStayTypeSelection() {
    console.log('SIMPLE: clearStayTypeSelection called');
    simpleResetAllStayTypes();
    updateRateDisplay();
    console.log('SIMPLE: clearStayTypeSelection complete');
}


// Apply only the restrictions that are absolutely necessary
function applyOnlyNecessaryRestrictions() {
    console.log('=== applyOnlyNecessaryRestrictions called');
    const isActuallyMultiDay = isMultipleDaySelection();
    console.log('Date selection is multi-day:', isActuallyMultiDay);
    
    // ONLY disable Multi-Day if the dates selected are actually 1-day
    if (!isActuallyMultiDay) {
        const multidayOption = document.querySelector('input[name="stayType"][value="multiday"]');
        const multidayLabel = multidayOption?.closest('.stay-type-option');
        
        if (multidayOption && multidayLabel) {
            multidayOption.disabled = true;
            multidayLabel.classList.add('opacity-50', 'cursor-not-allowed');
            multidayLabel.classList.remove('cursor-pointer', 'hover:border-amber-300');
            multidayLabel.style.pointerEvents = 'none';
            multidayLabel.title = 'Multi-Day requires multiple days to be selected';
            
            // Gray out the text
            const textElements = multidayLabel.querySelectorAll('div');
            textElements.forEach(el => {
                if (el.classList.contains('font-semibold')) {
                    el.classList.add('text-gray-400');
                    el.classList.remove('text-gray-800');
                }
            });
            
            console.log('Disabled Multi-Day due to 1-day date selection');
        }
    }
    
    console.log('=== applyOnlyNecessaryRestrictions complete');
}

// Apply mutual exclusivity restrictions based on current selection
function applyMutualExclusivityRestrictions() {
    console.log('=== applyMutualExclusivityRestrictions for:', selectedStayType);
    
    if (!selectedStayType) {
        console.log('No selection, no mutual exclusivity needed');
        return;
    }
    
    if (selectedStayType === 'multiday') {
        // Disable hourly options
        ['6h', '10h', '21h'].forEach(value => {
            const option = document.querySelector(`input[name="stayType"][value="${value}"]`);
            const label = option?.closest('.stay-type-option');
            
            if (option && label) {
                option.disabled = true;
                label.classList.add('opacity-50', 'cursor-not-allowed');
                label.classList.remove('cursor-pointer', 'hover:border-amber-300');
                label.style.pointerEvents = 'none';
                label.title = 'Cannot select hourly rates when Multi-Day is selected';
                
                const textElements = label.querySelectorAll('div');
                textElements.forEach(el => {
                    if (el.classList.contains('font-semibold')) {
                        el.classList.add('text-gray-400');
                        el.classList.remove('text-gray-800');
                    }
                });
            }
        });
        console.log('Disabled hourly options due to Multi-Day selection');
    } else if (['6h', '10h', '21h'].includes(selectedStayType)) {
        // Disable multiday
        const multidayOption = document.querySelector('input[name="stayType"][value="multiday"]');
        const multidayLabel = multidayOption?.closest('.stay-type-option');
        
        if (multidayOption && multidayLabel) {
            multidayOption.disabled = true;
            multidayLabel.classList.add('opacity-50', 'cursor-not-allowed');
            multidayLabel.classList.remove('cursor-pointer', 'hover:border-amber-300');
            multidayLabel.style.pointerEvents = 'none';
            multidayLabel.title = 'Cannot select Multi-Day when hourly rate is selected';
            
            const textElements = multidayLabel.querySelectorAll('div');
            textElements.forEach(el => {
                if (el.classList.contains('font-semibold')) {
                    el.classList.add('text-gray-400');
                    el.classList.remove('text-gray-800');
                }
            });
        }
        console.log('Disabled Multi-Day due to hourly selection');
    }
    
    console.log('=== applyMutualExclusivityRestrictions complete');
}

// New simplified availability update
function updateStayTypeAvailability() {
    console.log('=== updateStayTypeAvailability called with selection:', selectedStayType);
    
    // Preserve the current selection before reset
    const currentSelection = selectedStayType;
    
    // ALWAYS start with a complete reset
    forceResetAllStayTypes();
    
    // Restore the current selection if there is one
    selectedStayType = currentSelection; // Restore after nuclear reset
    if (selectedStayType) {
        const selectedInput = document.querySelector(`input[name="stayType"][value="${selectedStayType}"]`);
        const selectedLabel = selectedInput?.closest('.stay-type-option');
        
        if (selectedInput && selectedLabel) {
            selectedInput.checked = true;
            selectedStayType = selectedStayType; // Restore the value (nuclear reset cleared it)
            
            // Apply selection styling
            selectedLabel.classList.add('selected', 'border-amber-400', 'bg-amber-50');
            selectedLabel.classList.remove('border-gray-200');
            
            const textElements = selectedLabel.querySelectorAll('div > div');
            if (textElements.length >= 2) {
                textElements[0].classList.remove('text-gray-800');
                textElements[0].classList.add('text-amber-800');
                textElements[1].classList.remove('text-gray-600');
                textElements[1].classList.add('text-amber-700');
            }
            
            console.log('Restored selection for:', selectedStayType);
        }
    }
    
    // Apply date-based restrictions
    applyOnlyNecessaryRestrictions();
    
    // Apply mutual exclusivity restrictions
    applyMutualExclusivityRestrictions();
    
    console.log('=== updateStayTypeAvailability complete');
}

// Check if stay type selection is allowed
function isStayTypeSelectionAllowed(type) {
    const isHourBased = ['6h', '10h', '21h'].includes(type);
    const isMultiday = type === 'multiday';
    
    // Check if the option is currently disabled in the DOM
    const optionInput = document.querySelector(`input[name="stayType"][value="${type}"]`);
    if (optionInput && optionInput.disabled) {
        return false;
    }
    
    // If trying to select hour-based when multiday is selected
    if (isHourBased && selectedStayType === 'multiday') {
        return false;
    }
    
    // If trying to select multiday when hour-based is selected
    if (isMultiday && ['6h', '10h', '21h'].includes(selectedStayType)) {
        return false;
    }
    
    // If trying to select multiday but the date range is only 1 day
    if (isMultiday && !isMultipleDaySelection()) {
        return false;
    }
    
    return true;
}

// Validation steps for sequential flow
function validateSequentialStep(step) {
    const where = document.getElementById('whereSelect').value;
    const checkin = document.getElementById('checkinDate').value;
    const checkout = document.getElementById('checkoutDate').value;
    const totalGuests = guests.adults + guests.children;

    switch(step) {
        case 'checkout':
            if (!checkin) {
                alert('⚠️ Please select check-in date first.');
                return false;
            }
            break;
        case 'where':
            if (!checkin || !checkout) {
                alert('⚠️ Please select check-in and check-out dates first.');
                return false;
            }
            break;
        case 'who':
            if (!checkin || !checkout || !where) {
                alert('⚠️ Please select dates and haven first.');
                return false;
            }
            break;
        case 'staytype':
            if (!checkin || !checkout || !where || totalGuests === 0) {
                const missing = [];
                if (!checkin) missing.push('Check-in date');
                if (!checkout) missing.push('Check-out date');
                if (!where) missing.push('Haven selection');
                if (totalGuests === 0) missing.push('Guest count');

                alert(`⚠️ Please complete the following steps first:\n\n${missing.map(item => '• ' + item).join('\n')}`);
                return false;
            }
            // Validate date combinations when accessing stay types
            validateDateStayTypeCombinations();
            break;
        case 'search':
            if (!checkin || !checkout || !where || totalGuests === 0 || !selectedStayType) {
                alert('⚠️ Please complete all steps before searching.');
                return false;
            }
            
            // Check if modal selection is completed (mandatory step after stay type)
            const hasModalSelection = window.stayTypeSelection && window.stayTypeSelection.option;
            if (!hasModalSelection) {
                alert('⚠️ Please complete your stay type selection by choosing an option in the modal first.');
                return false;
            }
            
            // Check if selected stay type is valid for the selected dates
            const checkinDate = new Date(checkin);
            const checkoutDate = new Date(checkout);
            
            // Fix same-day calculation
            const isSameDay = checkin === checkout;
            let daysDifference;
            
            if (isSameDay) {
                daysDifference = 0; // Same day booking
            } else {
                daysDifference = Math.ceil((checkoutDate - checkinDate) / (1000 * 60 * 60 * 24));
            }
            
            let isValidStayType = false;
            let stayTypeError = '';
            
            switch(selectedStayType) {
                case '6h':
                case '10h':
                    isValidStayType = daysDifference === 0;
                    stayTypeError = 'Same day booking required for hourly stays';
                    break;
                case '21h':
                    isValidStayType = daysDifference === 1;
                    stayTypeError = 'Exactly 1 night required for 21-hour stays';
                    break;
                case 'multiday':
                    isValidStayType = daysDifference >= 2;
                    stayTypeError = 'At least 2 nights required for multi-day stays';
                    break;
            }
            
            if (!isValidStayType) {
                alert(`❌ Invalid stay type selection!\n\n${stayTypeError}.\n\nPlease adjust your dates or select a different stay type.`);
                return false;
            }
            
            // Check date availability
            const havenBookedDates = bookedDates[where] || [];
            if (!checkDateAvailability(checkin, checkout, havenBookedDates)) {
                return false;
            }
            break;
    }
    return true;
}

// Validate date and stay type combinations
function validateDateStayTypeCombinations() {
    const checkin = document.getElementById('checkinDate').value;
    const checkout = document.getElementById('checkoutDate').value;
    
    if (!checkin || !checkout) return;
    
    const checkinDate = new Date(checkin);
    const checkoutDate = new Date(checkout);
    
    // Fix same-day calculation
    const isSameDay = checkin === checkout;
    let daysDifference;
    
    if (isSameDay) {
        daysDifference = 0; // Same day booking
    } else {
        daysDifference = Math.ceil((checkoutDate - checkinDate) / (1000 * 60 * 60 * 24));
    }
    
    console.log('🗓️ Date validation:', {
        checkin,
        checkout,
        isSameDay,
        checkinDate: checkinDate.toDateString(),
        checkoutDate: checkoutDate.toDateString(),
        daysDifference
    });
    
    // Disable inappropriate stay types based on date selection
    const stayTypes = ['6h', '10h', '21h', 'multiday'];
    
    stayTypes.forEach(stayType => {
        const input = document.querySelector(`input[name="stayType"][value="${stayType}"]`);
        const label = input?.closest('.stay-type-option');
        
        if (!input || !label) return;
        
        let shouldDisable = false;
        let reason = '';
        
        switch(stayType) {
            case '6h':
            case '10h':
                if (daysDifference !== 0) {
                    shouldDisable = true;
                    reason = 'Same day required';
                } else {
                    // Check if check-in date is Saturday (day 6)
                    const checkinDay = checkinDate.getDay();
                    if (checkinDay === 6) {
                        shouldDisable = true;
                        reason = 'Not available on Saturdays';
                    }
                }
                break;
            case '21h':
                if (daysDifference !== 1) {
                    shouldDisable = true;
                    reason = 'Exactly 1 night required';
                }
                break;
            case 'multiday':
                if (daysDifference < 2) {
                    shouldDisable = true;
                    reason = 'At least 2 nights required';
                }
                break;
        }
        
        if (shouldDisable) {
            input.disabled = true;
            input.checked = false; // Clear any existing selection of disabled stay type
            label.classList.add('opacity-50');
            label.style.pointerEvents = 'none';
            label.title = reason;

            // Disable the corresponding button
            const button = label.parentElement.querySelector(`button[data-duration="${stayType}"], button[onclick*="${stayType}"]`);
            if (button) {
                button.disabled = true;
                button.style.opacity = '0.5';
                button.style.cursor = 'not-allowed';
                button.style.background = '#9CA3AF'; // Gray background when disabled
                button.onclick = null; // Remove click handler
            }

            // If this was the currently selected stay type, clear it
            if (selectedStayType === stayType) {
                selectedStayType = '';
                simpleResetAllStayTypes();
                updateSearchButtonState();
            }
        } else {
            input.disabled = false;
            label.classList.remove('opacity-50');
            label.style.pointerEvents = '';
            label.title = '';

            // Re-enable the corresponding button
            const button = label.parentElement.querySelector(`button[data-duration="${stayType}"], button[onclick*="${stayType}"]`);
            if (button) {
                button.disabled = false;
                button.style.opacity = '1';
                button.style.cursor = 'pointer';
                button.style.background = 'linear-gradient(135deg, #F59E0B, #D97706)'; // Restore original gradient

                // Restore appropriate click handler based on stay type
                if (stayType === '6h') {
                    button.onclick = () => document.getElementById('modal-6h').style.display = 'flex';
                } else if (stayType === '10h') {
                    button.onclick = () => document.getElementById('modal-10h').style.display = 'flex';
                } else if (stayType === '21h') {
                    button.onclick = () => document.getElementById('modal-21h').style.display = 'flex';
                } else if (stayType === 'multiday') {
                    button.onclick = () => openModalWithValidation('multiday');
                }
            }
        }
    });
}

// Fetch booked dates for a haven and update date picker
async function updateDisabledDates(havenId) {
    try {
        // Get current year and next year to fetch bookings
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth() + 1;

        // Fetch bookings for current and next 12 months
        const bookingsPromises = [];
        for (let i = 0; i < 12; i++) {
            let month = currentMonth + i;
            let year = currentYear;
            if (month > 12) {
                month -= 12;
                year++;
            }
            bookingsPromises.push(
                fetch(`php/api/bookings.php?action=haven_bookings&haven_id=${havenId}&month=${month}&year=${year}`)
                    .then(res => res.json())
            );
        }

        const results = await Promise.all(bookingsPromises);

        // Reset arrays
        bookedDates = [];
        partiallyBookedDates = [];

        // Process all bookings
        results.forEach(result => {
            if (result.success && result.bookings) {
                // Group bookings by date
                const bookingsByDate = {};
                result.bookings.forEach(booking => {
                    const status = (booking.status || '').toLowerCase();
                    // Skip rejected/cancelled
                    if (status === 'rejected' || status === 'cancelled') return;

                    const date = booking.check_in;
                    if (!bookingsByDate[date]) {
                        bookingsByDate[date] = [];
                    }
                    bookingsByDate[date].push(booking);
                });

                // Determine availability for each date
                Object.keys(bookingsByDate).forEach(date => {
                    const bookings = bookingsByDate[date];

                    // Check for 21h booking (fully blocks the day)
                    const has21h = bookings.some(b => b.duration_type === '21h');
                    if (has21h) {
                        bookedDates.push(date);
                        return;
                    }

                    // Check if all time slots are taken (max 3 slots for 6h/10h)
                    if (bookings.length >= 3) {
                        bookedDates.push(date);
                    } else if (bookings.length > 0) {
                        partiallyBookedDates.push(date);
                    }
                });
            }
        });

        console.log('📅 Booked dates:', bookedDates);
        console.log('🟠 Partially booked dates:', partiallyBookedDates);

        // Update date input restrictions
        updateDatePickerRestrictions();

    } catch (error) {
        console.error('Error fetching booked dates:', error);
    }
}

// Update date picker to disable fully booked dates
function updateDatePickerRestrictions() {
    const checkinInput = document.getElementById('checkinDate');
    const checkoutInput = document.getElementById('checkoutDate');

    if (!checkinInput) return;

    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    checkinInput.setAttribute('min', today);
    if (checkoutInput) {
        checkoutInput.setAttribute('min', today);
    }

    // Add event listener to validate selected dates
    checkinInput.addEventListener('input', function() {
        const selectedDate = this.value;
        if (bookedDates.includes(selectedDate)) {
            alert('⚠️ This date is fully booked!\n\nPlease select another date.');
            this.value = '';
        } else if (partiallyBookedDates.includes(selectedDate)) {
            // Show info but allow selection
            console.log('ℹ️ This date has partial availability');
        }
    });
}

// Check if requested time slot is available in database
async function checkDatabaseAvailability(havenId, checkInDate, checkInTime, durationType) {
    try {
        const date = new Date(checkInDate);
        const month = date.getMonth() + 1;
        const year = date.getFullYear();

        const response = await fetch(`php/api/bookings.php?action=haven_bookings&haven_id=${havenId}&month=${month}&year=${year}`);
        const result = await response.json();

        if (!result.success) {
            console.warn('Could not check availability, allowing booking to proceed');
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

        // Parse requested check-in time (format: HH:MM or HH:MM:SS)
        const timeMatch = checkInTime.match(/(\d{1,2}):(\d{2})/);
        if (!timeMatch) {
            console.warn('Invalid check-in time format, allowing booking');
            return { available: true, message: '' };
        }

        const reqHour = parseInt(timeMatch[1]);
        const reqMin = parseInt(timeMatch[2]);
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
            const existTime = booking.check_in_time || '14:00:00';
            const existMatch = existTime.match(/(\d{1,2}):(\d{2})/);
            if (!existMatch) continue;

            const existHour = parseInt(existMatch[1]);
            const existMin = parseInt(existMatch[2]);
            const existingStart = existHour * 60 + existMin;

            let existingDuration = 0;
            if (booking.duration_type === '6h') existingDuration = 6 * 60;
            else if (booking.duration_type === '10h') existingDuration = 10 * 60;
            else if (booking.duration_type === '21h') existingDuration = 21 * 60;

            const existingEnd = existingStart + existingDuration;

            // Check if time slots overlap
            const overlaps = (requestedStart < existingEnd && requestedEnd > existingStart);

            if (overlaps) {
                const existingCheckOut = `${Math.floor(existingEnd / 60).toString().padStart(2, '0')}:${(existingEnd % 60).toString().padStart(2, '0')}`;
                return {
                    available: false,
                    message: `Time slot conflict! This haven is already booked from ${existTime.substring(0, 5)} to ${existingCheckOut} on this date.`
                };
            }
        }

        return { available: true, message: '' };

    } catch (error) {
        console.error('Error checking database availability:', error);
        return { available: true, message: '' }; // Allow booking if check fails
    }
}

// Search function - goes to haven selection page with all parameters
async function searchHavens() {
    if (!validateSequentialStep('search')) {
        return;
    }

    const where = document.getElementById('whereSelect').value;
    const checkin = document.getElementById('checkinDate').value;
    const checkout = document.getElementById('checkoutDate').value;

    // Calculate stay times based on selected stay type
    const stayTimes = calculateStayTimes(selectedStayType, where, checkin, checkout);

    // This validation should not be needed as disabled stay types can't be selected
    // The validateDateStayTypeCombinations() function already handles disabling inappropriate options

    // Check availability against database
    const availability = await checkDatabaseAvailability(where, checkin, stayTimes.checkinTime, selectedStayType);

    if (!availability.available) {
        alert(`⚠️ Booking Not Available!\n\n${availability.message}\n\nPlease choose different dates or times.`);
        return;
    }

    // Check for time overlaps (load existing bookings from localStorage as backup)
    const existingBookings = JSON.parse(localStorage.getItem('staycation_bookings') || '[]');
    const overlapCheck = checkTimeOverlap(stayTimes, existingBookings);

    if (overlapCheck.overlap) {
        alert(`⚠️ Booking Conflict!\n\n${overlapCheck.message}\n\nPlease choose different dates or times.`);
        return;
    }
    
    // Build search parameters with all the original functionality
    const searchParams = new URLSearchParams();
    
    if (where) searchParams.set('haven', where);
    if (checkin) searchParams.set('checkin', checkin);
    if (checkout) searchParams.set('checkout', checkout);
    if (selectedStayType) searchParams.set('stayType', selectedStayType);
    searchParams.set('adults', guests.adults);
    searchParams.set('children', guests.children);
    searchParams.set('infants', guests.infants);
    
    // Include modal selection data if available
    if (window.stayTypeSelection) {
        searchParams.set('stayTypeOption', window.stayTypeSelection.option);
        searchParams.set('stayTypeText', encodeURIComponent(window.stayTypeSelection.text));
    }
    
    // Include calculated times
    searchParams.set('checkinTime', stayTimes.checkinTime);
    searchParams.set('checkoutTime', stayTimes.checkoutTime);
    searchParams.set('duration', stayTimes.duration);
    searchParams.set('nextDay', stayTimes.nextDay);
    
    console.log('🕐 Booking times calculated:', stayTimes);
    
    // Redirect to results page with search parameters
    window.location.href = `results.html?${searchParams.toString()}`;
}


// Add direct click handlers for modal buttons to ensure population
function addModalButtonListeners() {
    // Find the 21h modal button and add a direct listener
    const modal21hButtons = document.querySelectorAll('button[onclick*="modal-21h"]');
    modal21hButtons.forEach(button => {
        button.addEventListener('click', function() {
            console.log('🔴 Direct 21h button clicked, will populate in 400ms');
            setTimeout(() => {
                console.log('🔴 Direct button timeout - populating now');
                populate21hModal();
            }, 400);
        });
    });
}

// Update multiple dropdowns with havens
function updateHavenDropdowns(havens) {
    const dropdowns = [
        { id: 'whereSelect', placeholder: 'Search destinations' },
        { selector: 'select[name="haven"]', placeholder: 'Select a haven' }
    ];

    dropdowns.forEach(dropdown => {
        let selectElement;
        if (dropdown.id) {
            selectElement = document.getElementById(dropdown.id);
        } else if (dropdown.selector) {
            selectElement = document.querySelector(dropdown.selector);
        }

        if (selectElement) {
            // CRITICAL FIX: Save the current selection before rebuilding
            const currentValue = selectElement.value;
            console.log('💾 Saving dropdown selection before rebuild:', currentValue);

            // Clear loading message
            selectElement.innerHTML = `<option value="">${dropdown.placeholder}</option>`;

            // Add each haven to dropdown
            havens.forEach(haven => {
                const option = document.createElement('option');
                option.value = haven.id;
                option.textContent = `${haven.tower} - ${haven.name}`;
                selectElement.appendChild(option);
            });

            // CRITICAL FIX: Restore the previous selection
            if (currentValue && selectElement.querySelector(`option[value="${currentValue}"]`)) {
                selectElement.value = currentValue;
                console.log('🔄 Restored dropdown selection:', currentValue);
            }
        }
    });
}

// Load havens from database and populate all dropdowns
async function loadHavensDropdown() {
    try {
        console.log('🔍 Loading havens for dropdowns...');
        const response = await fetch('php/api/havens.php?action=list');
        const result = await response.json();

        if (result.success && result.havens && result.havens.length > 0) {
            updateHavenDropdowns(result.havens);
            console.log('✅ Successfully loaded', result.havens.length, 'havens to all dropdowns');
        } else {
            // Fallback if API fails
            const fallbackHavens = [
                { id: '1', name: 'Haven 1', tower: 'Tower D' },
                { id: '2', name: 'Haven 2', tower: 'Tower D' },
                { id: '3', name: 'Haven 3', tower: 'Tower D' },
                { id: '4', name: 'Haven 4', tower: 'Tower D' },
                { id: '5', name: 'Haven 5', tower: 'Tower D' },
                { id: '7', name: 'Haven 7', tower: 'Tower D' },
                { id: '8', name: 'Haven 8', tower: 'Tower D' },
                { id: '9', name: 'Haven 9', tower: 'Tower A' }
            ];
            updateHavenDropdowns(fallbackHavens);
            console.log('⚠️ API failed, using fallback havens');
        }
    } catch (error) {
        console.error('❌ Error loading havens:', error);
        // Fallback if request fails
        const fallbackHavens = [
            { id: '1', name: 'Haven 1', tower: 'Tower D' },
            { id: '2', name: 'Haven 2', tower: 'Tower D' },
            { id: '3', name: 'Haven 3', tower: 'Tower D' },
            { id: '4', name: 'Haven 4', tower: 'Tower D' },
            { id: '5', name: 'Haven 5', tower: 'Tower D' },
            { id: '7', name: 'Haven 7', tower: 'Tower D' },
            { id: '8', name: 'Haven 8', tower: 'Tower D' },
            { id: '9', name: 'Haven 9', tower: 'Tower A' }
        ];
        updateHavenDropdowns(fallbackHavens);
    }
}

// Initialize minimum date constraints and event listeners
document.addEventListener('DOMContentLoaded', function() {
    const today = new Date().toISOString().split('T')[0];
    const checkinInput = document.getElementById('checkinDate');
    const checkoutInput = document.getElementById('checkoutDate');
    const whereSelect = document.getElementById('whereSelect');
    
    if (checkinInput) {
        checkinInput.min = today;
        checkinInput.addEventListener('change', function() {
            const checkinDate = this.value;
            if (checkoutInput) {
                checkoutInput.min = checkinDate;
            }
            // Filter havens based on selected dates
            filterHavensByAvailability();
            updateStayTypeOptions();
            updateRateDisplay();
            updateWeekendHighlight();
            simpleResetAllStayTypes(); // Use simple approach
            validateDateStayTypeCombinations(); // Validate stay type availability
            updateSearchButtonState();
        });
    }

    if (checkoutInput) {
        checkoutInput.addEventListener('change', function() {
            // Filter havens based on selected dates
            filterHavensByAvailability();
            updateStayTypeOptions();
            updateRateDisplay();
            updateWeekendHighlight();
            simpleResetAllStayTypes(); // Use simple approach
            validateDateStayTypeCombinations(); // Validate stay type availability
            updateSearchButtonState();
        });
    }
    
    if (whereSelect) {
        whereSelect.addEventListener('change', async function() {
            updateRateDisplay();
            updateSearchButtonState();

            // Fetch and disable booked dates for selected haven
            const havenId = this.value;
            if (havenId) {
                await updateDisabledDates(havenId);
            }
        });
    }
    
    // Close modal when clicking outside
    document.addEventListener('click', function(e) {
        const modal = document.getElementById('guestModal');
        const modalContent = e.target.closest('.bg-white');
        const clickArea = e.target.closest('.relative');
        
        // Close modal if clicking on backdrop (not modal content) and modal is open
        if (modal && !modal.classList.contains('hidden') && !modalContent && !clickArea) {
            closeGuestModal();
        }
    });
    
    // Load havens into dropdown
    loadHavensDropdown();

    // Initialize guest button states
    updateGuestButtonStates();
    updateGuestSummary();
    updatePreviewPrice();
    updateSearchButtonState();
    simpleResetAllStayTypes(); // Initialize with simple approach
    
    // Add click listeners to stay type labels for toggle functionality
    setupStayTypeToggleListeners();
    
    // Setup haven selection listener for 21h dropdown updates
    setupHavenSelectionListener();
    
    // Setup modal click-outside-to-close functionality
    setupModalClickOutside();
    
    // Add direct modal button listeners
    addModalButtonListeners();
    
    // Debug: Check if modal elements exist
    console.log('🔍 Checking if modal elements exist in DOM:');
    const modalIds = ['modal-6h', 'modal-10h', 'modal-21h', 'modal-multiday'];
    modalIds.forEach(id => {
        const modal = document.getElementById(id);
        console.log(`Modal ${id}:`, modal ? '✅ EXISTS' : '❌ NOT FOUND');
    });
    
    // Create a test function you can call from console
    window.testModal = function() {
        console.log('🧪 Testing modal manually...');
        showConditionalDropdown('10h');
    };
    
    // Create a simple test function for basic modal
    window.showTestModal = function() {
        console.log('🧪 Showing simple test modal...');
        document.getElementById('test-modal').style.display = 'block';
    };
    
    console.log('🧪 Created window.testModal() and window.showTestModal()');
    console.log('🧪 Type showTestModal() in console to test basic modal');
    
});

// Setup click-outside-to-close for modals
function setupModalClickOutside() {
    const modalIds = ['modal-6h', 'modal-10h', 'modal-21h', 'modal-multiday'];
    
    modalIds.forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.addEventListener('click', function(e) {
                // Only close if clicking on the backdrop (not the modal content)
                if (e.target === modal) {
                    closeStayTypeModal();
                }
            });
        }
    });
}


// Setup click listeners for stay type toggle functionality
function setupStayTypeToggleListeners() {
    console.log('SIMPLE: Setting up toggle listeners');
    
    const stayTypeLabels = document.querySelectorAll('.stay-type-option');
    
    stayTypeLabels.forEach(label => {
        const input = label.querySelector('input[name="stayType"]');
        if (input) {
            const type = input.value;
            
            // Add click listener to the label
            label.addEventListener('click', function(e) {
                console.log('SIMPLE: Label clicked for type:', type);
                
                // Prevent the default label click behavior
                e.preventDefault();
                
                // Check if input is disabled
                if (input.disabled) {
                    console.log('SIMPLE: Input disabled, ignoring click');
                    return;
                }
                
                // Validate sequential step
                if (!validateSequentialStep('staytype')) {
                    console.log('SIMPLE: Validation failed');
                    return;
                }
                
                // Check if this is the currently selected type (toggle off)
                if (selectedStayType === type) {
                    console.log('SIMPLE: Same type clicked, toggling off');
                    input.checked = false;
                    simpleResetAllStayTypes();
                    updateRateDisplay();
                } else {
                    console.log('SIMPLE: Different type clicked, selecting:', type);
                    input.checked = true;
                    simpleSetStayType(type);
                }
            });
        }
    });
    
    console.log('SIMPLE: Toggle listeners setup complete');
}

// Conditional modal management functions - SIMPLIFIED LIKE TEST BUTTONS
function showConditionalDropdown(stayType) {
    console.log('🎯 showConditionalDropdown called for:', stayType);
    
    // Hide all modals first
    hideAllConditionalDropdowns();
    
    // Show the modal for the selected stay type - EXACT SAME AS TEST BUTTONS
    const modalId = `modal-${stayType}`;
    console.log('🔍 Looking for modal ID:', modalId);
    const modal = document.getElementById(modalId);
    console.log('🔍 Found modal:', modal ? 'YES' : 'NO');
    
    if (modal) {
        console.log('✅ Showing modal for:', stayType);
        // EXACT SAME LINE AS TEST BUTTONS
        modal.style.display = 'flex';
        console.log('📱 Modal display set to flex - SAME AS TEST BUTTONS');
        
        // Special handling for 21h modal - populate with haven-specific schedules
        if (stayType === '21h') {
            console.log('🕐 Will populate 21h modal after render');
            setTimeout(() => {
                console.log('🕐 Now populating 21h modal...');
                populate21hModal();
            }, 300); // Longer delay to ensure modal is fully rendered and visible
        }
        
        // Auto-focus the selection dropdown for better UX
        setTimeout(() => {
            const selectElement = modal.querySelector('select');
            if (selectElement && selectElement.options.length > 1) {
                selectElement.focus();
            }
        }, 100);
        
        console.log('🎉 Modal should now be visible just like test buttons!');
    } else {
        console.error('❌ Modal not found for ID:', modalId);
    }
}

function hideAllConditionalDropdowns() {
    const modals = ['modal-6h', 'modal-10h', 'modal-21h', 'modal-multiday'];
    modals.forEach(id => {
        const modal = document.getElementById(id);
        if (modal) {
            modal.style.display = 'none';
        }
    });
}

function populate21hModal() {
    const whereDropdown = document.getElementById('whereSelect');
    const selectedHaven = whereDropdown?.value;
    const select = document.getElementById('schedule-21h');
    const scheduleDisplay = document.getElementById('schedule-display-21h');
    
    console.log('🔍 populate21hModal called');
    console.log('🔍 whereDropdown element:', whereDropdown);
    console.log('🔍 selectedHaven value:', selectedHaven);
    console.log('🔍 selectedHaven type:', typeof selectedHaven);
    console.log('🔍 schedule21h object keys:', Object.keys(schedule21h));
    console.log('🔍 schedule21h object:', schedule21h);
    console.log('🔍 schedule for this haven:', schedule21h[selectedHaven]);
    console.log('🔍 Direct key check:', schedule21h['1'], schedule21h['7'], schedule21h['8'], schedule21h['9']);
    
    if (!select) {
        console.log('❌ schedule-21h select element not found');
        return;
    }
    
    if (!scheduleDisplay) {
        console.log('❌ schedule-display-21h element not found');
        return;
    }
    
    console.log('🧹 Ready to populate modal');
    
    if (!selectedHaven) {
        console.log('❌ No haven selected, showing default message');
        if (scheduleDisplay) {
            scheduleDisplay.innerHTML = '<div style="text-align: center; color: #64748B; font-size: 14px;">Please select a haven to see schedule</div>';
        }
        return;
    }
    
    console.log('✅ Haven selected, checking for schedule...');
    
    // Add haven-specific schedule if available
    if (schedule21h[selectedHaven]) {
        console.log('✅ Found schedule for haven', selectedHaven);
        const schedule = schedule21h[selectedHaven];
        console.log('📋 Schedule data:', schedule);
        
        // Use the same approach as the working manual function
        // Force clear and rebuild completely
        select.innerHTML = '';
        
        const option = document.createElement('option');
        option.value = `${schedule.checkin}-${schedule.checkout}`;
        option.textContent = `Confirm: ${schedule.checkin} to ${schedule.checkout} (next day)`;
        option.selected = true;
        select.appendChild(option);
        
        console.log('✅ Applied working manual approach');
        
        // Update the visual schedule display - exact same as working manual function
        scheduleDisplay.innerHTML = `
            <div style="text-align: center;">
                <div style="font-size: 18px; font-weight: 700; color: #059669; margin-bottom: 8px;">
                    🏠 Haven ${selectedHaven} Schedule
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; background: white; border-radius: 8px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <div style="text-align: center; flex: 1;">
                        <div style="font-size: 12px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px;">Check-in</div>
                        <div style="font-size: 16px; font-weight: 600; color: #059669;">📥 ${schedule.checkin}</div>
                    </div>
                    <div style="color: #D97706; font-size: 20px;">→</div>
                    <div style="text-align: center; flex: 1;">
                        <div style="font-size: 12px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px;">Check-out</div>
                        <div style="font-size: 16px; font-weight: 600; color: #DC2626;">📤 ${schedule.checkout}</div>
                        <div style="font-size: 10px; color: #6B7280;">(next day)</div>
                    </div>
                </div>
            </div>
        `;
        
        console.log('✅ Updated visual display to match working manual function');
    } else {
        // Add default schedule options if no haven-specific schedule
        const defaultSchedules = [
            { value: '12:00PM-9:00AM', text: 'Check-in 12:00 PM, Check-out 9:00 AM (next day)' },
            { value: '3:00PM-12:00PM', text: 'Check-in 3:00 PM, Check-out 12:00 PM (next day)' },
            { value: '6:00PM-3:00PM', text: 'Check-in 6:00 PM, Check-out 3:00 PM (next day)' }
        ];
        
        defaultSchedules.forEach(schedule => {
            const option = document.createElement('option');
            option.value = schedule.value;
            option.textContent = schedule.text;
            select.appendChild(option);
        });
        
        if (scheduleDisplay) {
            scheduleDisplay.innerHTML = '<div style="text-align: center; color: #EF4444; font-size: 14px;">⚠️ No specific schedule found for this haven</div>';
        }
    }
}

// Keep the old function for backward compatibility
function populate21hDropdown() {
    populate21hModal();
}

// Haven selection listener for 21h schedule updates
function setupHavenSelectionListener() {
    const havenSelect = document.querySelector('select[name="where"]');
    if (havenSelect) {
        havenSelect.addEventListener('change', function() {
            // If 21h modal is currently open, update its options
            const modal21h = document.getElementById('modal-21h');
            if (modal21h && !modal21h.classList.contains('hidden')) {
                populate21hModal();
            }
        });
    }
}

// Modal control functions
function closeStayTypeModal() {
    hideAllConditionalDropdowns();
}

function confirmStayTypeSelection(stayType) {
    // CRITICAL FIX: Save the haven selection BEFORE any operations
    const whereSelect = document.getElementById('whereSelect');
    const savedHavenValue = whereSelect?.value || '';
    console.log('💾 Saving haven selection:', savedHavenValue);

    let selectedValue = '';
    let selectedText = '';

    // Get the selected value and text from the appropriate modal
    switch(stayType) {
        case '6h':
            const time6h = document.getElementById('time-6h');
            selectedValue = time6h?.value || '';
            // For time input, the value is the text (e.g., "08:00")
            selectedText = selectedValue ? `Check-in at ${selectedValue}` : '';
            break;
        case '10h':
            const time10h = document.getElementById('time-10h');
            selectedValue = time10h?.value || '';
            // For time input, the value is the text (e.g., "08:00")
            selectedText = selectedValue ? `Check-in at ${selectedValue}` : '';
            break;
        case '21h':
            const schedule21h = document.getElementById('schedule-21h');
            selectedValue = schedule21h?.value || '';
            // Check if it's a select element or time input
            if (schedule21h && schedule21h.tagName === 'SELECT' && schedule21h.options) {
                selectedText = schedule21h.options[schedule21h.selectedIndex]?.text || selectedValue;
            } else {
                selectedText = selectedValue;
            }
            break;
        case 'multiday':
            const scheduleMultiday = document.getElementById('schedule-multiday');
            selectedValue = scheduleMultiday?.value || '';
            // Check if it's a select element
            if (scheduleMultiday && scheduleMultiday.tagName === 'SELECT' && scheduleMultiday.options) {
                selectedText = scheduleMultiday.options[scheduleMultiday.selectedIndex]?.text || selectedValue;
            } else {
                selectedText = selectedValue;
            }
            break;
    }
    
    // Validate that a selection was made
    if (!selectedValue) {
        alert('⚠️ Please select an option before confirming.');
        return;
    }
    
    // Store the selection globally
    window.stayTypeSelection = {
        type: stayType,
        option: selectedValue,
        text: selectedText,
        timestamp: new Date().toISOString()
    };
    
    // Update the UI to show the selection was made
    updateStayTypeDisplay(stayType, selectedText);
    
    // Close the modal
    closeStayTypeModal();
    
    // Update rate display and other UI elements
    updateRateDisplay();
    updateSearchButtonState();

    // CRITICAL FIX: Restore the haven selection after all operations
    if (savedHavenValue && whereSelect) {
        whereSelect.value = savedHavenValue;
        console.log('🔄 Restored haven selection:', savedHavenValue);
    }

    console.log('Stay type selection confirmed:', window.stayTypeSelection);
}

// Update UI to show stay type selection confirmation
function updateStayTypeDisplay(stayType, selectedText) {
    // Find the button that was used to open the modal
    const stayTypeWrapper = document.querySelector(`input[value="${stayType}"]`)?.closest('.stay-type-wrapper');
    const buttons = stayTypeWrapper ? stayTypeWrapper.querySelectorAll('button') : [];
    
    buttons.forEach(button => {
        if (button.textContent.includes('Select')) {
            // Change button text to show confirmation
            const icons = {
                '6h': '✅',
                '10h': '✅', 
                '21h': '✅',
                'multiday': '✅'
            };
            
            button.innerHTML = `${icons[stayType]} Selected`;
            button.style.background = 'linear-gradient(135deg, #10B981, #059669)';
            button.title = selectedText;
            
            // Add a subtle animation
            button.style.transform = 'scale(1.05)';
            setTimeout(() => {
                button.style.transform = 'scale(1)';
            }, 200);
        }
    });
    
    // Also update the radio button to ensure it's checked
    const radioButton = document.querySelector(`input[name="stayType"][value="${stayType}"]`);
    if (radioButton) {
        radioButton.checked = true;
    }
}


// Filter havens based on selected dates
async function filterHavensByAvailability() {
    console.log('🎯 filterHavensByAvailability() called');
    const checkinDate = document.getElementById('checkinDate')?.value;
    const checkoutDate = document.getElementById('checkoutDate')?.value;
    console.log('📅 Dates:', checkinDate, checkoutDate);

    // If no dates selected, show all havens
    if (!checkinDate || !checkoutDate) {
        console.log('⚠️ No dates selected, loading all havens');
        await loadHavensDropdown();
        if (window.havenGallery) {
            await window.havenGallery.loadHavens(); // Reload all havens
            window.havenGallery.renderHavens();
        }
        return;
    }

    try {
        console.log('🔍 Filtering havens for dates:', checkinDate, 'to', checkoutDate);

        // Fetch havens with availability check
        const response = await fetch(`php/api/havens.php?action=check_availability&checkin=${checkinDate}&checkout=${checkoutDate}`);
        const result = await response.json();

        if (result.success) {
            console.log('📋 All havens returned from API:', result.havens.map(h => ({
                id: h.id,
                name: `${h.tower} - ${h.name}`,
                isAvailable: h.isAvailable,
                blockedReason: h.blockedReason
            })));

            const availableHavens = result.havens.filter(haven => haven.isAvailable !== false);
            console.log('✅ Found', availableHavens.length, 'available havens out of', result.havens.length, 'total');
            console.log('🚫 Blocked havens:', result.havens.filter(h => h.isAvailable === false).map(h => h.name));

            // Update dropdown with only available havens
            updateHavenDropdowns(availableHavens);

            // Update haven gallery to show only available havens
            if (window.havenGallery) {
                await window.havenGallery.loadHavens(checkinDate, checkoutDate);
                window.havenGallery.renderHavens();
            }
        }
    } catch (error) {
        console.error('❌ Error filtering havens:', error);
        // If error, reload all havens
        await loadHavensDropdown();
        if (window.havenGallery) {
            await window.havenGallery.loadHavens();
            window.havenGallery.renderHavens();
        }
    }
}

// Function to validate and open stay type modal
function openStayTypeModal(stayType) {
    console.log('🔓 Opening modal for:', stayType);

    // Validate that required fields are filled
    const where = document.getElementById('whereSelect')?.value;
    const checkin = document.getElementById('checkinDate')?.value;
    const checkout = document.getElementById('checkoutDate')?.value;
    const totalGuests = guests.adults + guests.children;

    // Check if all required fields are filled
    if (!checkin || !checkout || !where || totalGuests === 0) {
        const missing = [];
        if (!checkin) missing.push('Check-in date');
        if (!checkout) missing.push('Check-out date');
        if (!where) missing.push('Haven selection');
        if (totalGuests === 0) missing.push('Guest count');

        alert(`⚠️ Please complete the following steps first:\n\n${missing.map(item => '• ' + item).join('\n')}`);
        return false;
    }

    // Check the corresponding radio button
    const radioButton = document.querySelector(`input[name="stayType"][value="${stayType}"]`);
    if (radioButton) {
        radioButton.checked = true;
    }

    // Open the appropriate modal
    const modalId = `modal-${stayType}`;
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'flex';
        console.log('✅ Modal opened:', modalId);
    } else {
        console.error('❌ Modal not found:', modalId);
    }
}

// Make function globally accessible
window.openStayTypeModal = openStayTypeModal;
