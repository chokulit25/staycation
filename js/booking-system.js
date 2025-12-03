// Database-connected booking system for StaycationHaven
class BookingSystem {
    constructor() {
        this.selectedDates = null;
        this.selectedHaven = null;
        this.selectedDuration = null;
        this.bookingGuests = {
            adults: 1,
            children: 0,
            infants: 0
        };
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadAvailableHavens();
    }

    setupEventListeners() {
        // Book Now buttons
        document.querySelectorAll('.book-now-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const duration = e.target.dataset.duration;
                this.openBookingModal(duration);
            });
        });

        // Booking form submission
        const bookingForm = document.getElementById('bookingForm');
        if (bookingForm) {
            bookingForm.addEventListener('submit', (e) => this.handleBookingSubmission(e));
        }

        // Guest count controls - Adults
        const adultsMinus = document.getElementById('bookingAdultsMinus');
        const adultsPlus = document.getElementById('bookingAdultsPlus');
        if (adultsMinus) adultsMinus.addEventListener('click', () => this.updateBookingGuests('adults', -1));
        if (adultsPlus) adultsPlus.addEventListener('click', () => this.updateBookingGuests('adults', 1));

        // Guest count controls - Children
        const childrenMinus = document.getElementById('bookingChildrenMinus');
        const childrenPlus = document.getElementById('bookingChildrenPlus');
        if (childrenMinus) childrenMinus.addEventListener('click', () => this.updateBookingGuests('children', -1));
        if (childrenPlus) childrenPlus.addEventListener('click', () => this.updateBookingGuests('children', 1));

        // Guest count controls - Infants
        const infantsMinus = document.getElementById('bookingInfantsMinus');
        const infantsPlus = document.getElementById('bookingInfantsPlus');
        if (infantsMinus) infantsMinus.addEventListener('click', () => this.updateBookingGuests('infants', -1));
        if (infantsPlus) infantsPlus.addEventListener('click', () => this.updateBookingGuests('infants', 1));

        // Haven selection (for compatibility with both modal and form)
        document.addEventListener('change', (e) => {
            if (e.target.name === 'haven' || e.target.id === 'selectedHavenId') {
                this.selectedHaven = e.target.value;
                this.updatePricing();
            }
        });

        // Stay type selection - auto-set times
        const stayTypeSelect = document.getElementById('bookingStayType');
        if (stayTypeSelect) {
            stayTypeSelect.addEventListener('change', (e) => {
                this.selectedDuration = e.target.value;
                this.handleStayTypeChange(e.target.value);
                this.updatePricing();
            });
        }

        // Date selection
        const checkInDate = document.getElementById('checkInDate');
        const checkOutDate = document.getElementById('checkOutDate');

        if (checkInDate) {
            checkInDate.addEventListener('change', () => {
                this.validateDates();
                this.updatePricing();
            });
        }
        if (checkOutDate) {
            checkOutDate.addEventListener('change', () => {
                this.validateDates();
                this.updatePricing();
            });
        }

        // Time selection - auto-adjust check-out time when check-in time changes
        const checkInTime = document.getElementById('checkInTime');
        if (checkInTime) {
            checkInTime.addEventListener('change', () => this.adjustCheckOutTime());
        }
    }

    async loadAvailableHavens() {
        try {
            const url = 'php/api/bookings.php?action=available&check_in=' + this.getTodayDate() + '&check_out=' + this.getTomorrowDate();
            console.log('Loading havens from:', url);

            const response = await fetch(url);
            console.log('Response status:', response.status);

            const result = await response.json();
            console.log('API Result:', result);

            if (result.success) {
                this.populateHavenOptions(result.havens);
            } else {
                console.error('API returned error:', result.message);
                // Show a fallback message
                this.showHavenLoadError();
            }
        } catch (error) {
            console.error('Error loading havens:', error);
            this.showHavenLoadError();
        }
    }

    populateHavenOptions(havens) {
        console.log('Populating options with', havens.length, 'havens');
        const havenSelects = document.querySelectorAll('select[name="haven"]');
        console.log('Found', havenSelects.length, 'select elements');

        havenSelects.forEach(select => {
            select.innerHTML = '<option value="">Select Haven</option>';

            havens.forEach(haven => {
                const option = document.createElement('option');
                option.value = haven.id;
                option.textContent = `${haven.name} - ${haven.tower}`;
                option.dataset.weekdayRate21h = haven.weekday_rate_21h;
                option.dataset.weekendRate21h = haven.weekend_rate_21h;
                option.dataset.weekdayRate6h = haven.weekday_rate_6h;
                option.dataset.weekdayRate10h = haven.weekday_rate_10h;
                select.appendChild(option);
            });
        });
    }

    showHavenLoadError() {
        const havenSelects = document.querySelectorAll('select[name="haven"]');
        havenSelects.forEach(select => {
            select.innerHTML = '<option value="">Unable to load havens - please refresh</option>';
        });
    }

    openBookingModal(duration) {
        this.selectedDuration = duration;

        // Reset guest counts to defaults
        this.bookingGuests = {
            adults: 1,
            children: 0,
            infants: 0
        };

        // Update guest count displays
        const adultsCount = document.getElementById('bookingAdultsCount');
        const childrenCount = document.getElementById('bookingChildrenCount');
        const infantsCount = document.getElementById('bookingInfantsCount');

        if (adultsCount) adultsCount.textContent = '1';
        if (childrenCount) childrenCount.textContent = '0';
        if (infantsCount) infantsCount.textContent = '0';

        // Update button states
        this.updateBookingGuestButtons();

        // Update modal title and pricing
        const modalTitle = document.getElementById('modalTitle');
        if (modalTitle) {
            modalTitle.textContent = `Book ${duration} Stay`;
        }

        // Set default dates
        this.setDefaultDates();

        // Update pricing
        this.updatePricing();

        // Show modal
        const modal = document.getElementById('bookingModal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.classList.add('show');
        }
    }

    setDefaultDates() {
        const checkInDate = document.getElementById('checkInDate');
        const checkOutDate = document.getElementById('checkOutDate');

        if (checkInDate && checkOutDate) {
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);

            checkInDate.value = this.formatDate(today);
            checkOutDate.value = this.formatDate(tomorrow);

            // Set minimum dates
            checkInDate.min = this.formatDate(today);
            checkOutDate.min = this.formatDate(tomorrow);
        }
    }

    validateDates() {
        const checkInDate = document.getElementById('checkInDate');
        const checkOutDate = document.getElementById('checkOutDate');
        const stayTypeSelect = document.getElementById('bookingStayType');

        if (checkInDate && checkOutDate && checkInDate.value && checkOutDate.value) {
            const checkIn = new Date(checkInDate.value);
            const checkOut = new Date(checkOutDate.value);
            const stayType = stayTypeSelect ? stayTypeSelect.value : this.selectedDuration;

            const daysDifference = Math.floor((checkOut - checkIn) / (1000 * 60 * 60 * 24));

            // Enforce date rules based on stay type
            switch(stayType) {
                case '10h':
                    // 10 Hours must be same day
                    if (daysDifference !== 0) {
                        checkOutDate.value = checkInDate.value;
                        console.log('⚠️ 10h stay must be same day - adjusted check-out date');
                    }
                    break;

                case '21h':
                    // 21 Hours must be overnight (exactly 1 day)
                    if (daysDifference !== 1) {
                        const nextDay = new Date(checkIn);
                        nextDay.setDate(nextDay.getDate() + 1);
                        checkOutDate.value = this.formatDate(nextDay);
                        console.log('⚠️ 21h stay must be overnight - adjusted check-out date');
                    }
                    break;

                case 'multiday':
                    // Multi-Day requires at least 2 days
                    if (daysDifference < 2) {
                        const twoDaysLater = new Date(checkIn);
                        twoDaysLater.setDate(twoDaysLater.getDate() + 2);
                        checkOutDate.value = this.formatDate(twoDaysLater);
                        console.log('⚠️ Multi-day stay requires at least 2 days - adjusted check-out date');
                    }
                    break;

                default:
                    // For unselected stay type, just ensure check-out is not before check-in
                    if (checkOut < checkIn) {
                        checkOutDate.value = checkInDate.value;
                    }
                    break;
            }

            this.updatePricing();
        }
    }

    handleStayTypeChange(stayType) {
        const checkInTime = document.getElementById('checkInTime');
        const checkOutTime = document.getElementById('checkOutTime');
        const checkInDateInput = document.getElementById('checkInDate');
        const checkOutDateInput = document.getElementById('checkOutDate');

        if (!checkInTime || !checkOutTime) return;

        // Store the selected stay type for later use
        this.selectedStayType = stayType;

        // Set default check-in time to 8:00 AM
        checkInTime.value = '08:00';

        // Calculate check-out time based on stay type
        this.adjustCheckOutTime();

        console.log(`✅ Stay type set to ${stayType}: Check-in ${checkInTime.value}, Check-out ${checkOutTime.value}`);
    }

    adjustCheckOutTime() {
        const checkInTime = document.getElementById('checkInTime');
        const checkOutTime = document.getElementById('checkOutTime');
        const checkInDateInput = document.getElementById('checkInDate');
        const checkOutDateInput = document.getElementById('checkOutDate');
        const stayTypeSelect = document.getElementById('bookingStayType');

        if (!checkInTime || !checkOutTime || !checkInTime.value) return;

        const stayType = stayTypeSelect ? stayTypeSelect.value : this.selectedStayType;
        if (!stayType) return;

        // Parse check-in time
        const [checkInHour, checkInMinute] = checkInTime.value.split(':').map(Number);

        let hoursToAdd = 0;
        let minutesToAdd = 0;

        // Calculate duration based on stay type
        switch(stayType) {
            case '6h':
                hoursToAdd = 6;
                break;
            case '10h':
                hoursToAdd = 10;
                break;
            case '21h':
                hoursToAdd = 21;
                break;
            case 'multiday':
                // For multi-day, use standard hotel times
                checkInTime.value = checkInTime.value || '14:00';
                checkOutTime.value = '12:00';
                return;
            default:
                return;
        }

        // Calculate check-out time
        let checkOutHour = checkInHour + hoursToAdd;
        let checkOutMinute = checkInMinute + minutesToAdd;
        let daysToAdd = 0;

        // Handle minute overflow
        if (checkOutMinute >= 60) {
            checkOutHour += Math.floor(checkOutMinute / 60);
            checkOutMinute = checkOutMinute % 60;
        }

        // Handle hour overflow (next day)
        if (checkOutHour >= 24) {
            daysToAdd = Math.floor(checkOutHour / 24);
            checkOutHour = checkOutHour % 24;
        }

        // Format time as HH:MM
        const formattedCheckOutTime = `${String(checkOutHour).padStart(2, '0')}:${String(checkOutMinute).padStart(2, '0')}`;
        checkOutTime.value = formattedCheckOutTime;

        // Adjust check-out date if needed
        if (checkInDateInput && checkOutDateInput && checkInDateInput.value) {
            const checkInDate = new Date(checkInDateInput.value);
            checkInDate.setDate(checkInDate.getDate() + daysToAdd);
            checkOutDateInput.value = this.formatDate(checkInDate);
        }

        console.log(`⏰ Check-in: ${checkInTime.value}, Check-out: ${formattedCheckOutTime} (+${daysToAdd} days)`);
    }

    updateBookingGuests(type, change) {
        const currentValue = this.bookingGuests[type];
        const newValue = Math.max(0, currentValue + change);

        // Minimum 1 adult required (18+ to book)
        if (type === 'adults' && newValue < 1) {
            return;
        }

        // Maximum 4 guests total (adults + children, excluding infants)
        const currentTotal = this.bookingGuests.adults + this.bookingGuests.children;
        if (type === 'adults' || type === 'children') {
            const otherType = type === 'adults' ? 'children' : 'adults';
            const newTotal = newValue + this.bookingGuests[otherType];

            if (newTotal > 4) {
                return;
            }
        }

        // Update the value
        this.bookingGuests[type] = newValue;

        // Update display
        const countDisplay = document.getElementById(`booking${type.charAt(0).toUpperCase() + type.slice(1)}Count`);
        if (countDisplay) {
            countDisplay.textContent = newValue;
        }

        // Update button states
        this.updateBookingGuestButtons();

        // Update pricing
        this.updatePricing();
    }

    updateBookingGuestButtons() {
        const totalGuests = this.bookingGuests.adults + this.bookingGuests.children;

        // Disable adults minus button if only 1 adult
        const adultsMinus = document.getElementById('bookingAdultsMinus');
        if (adultsMinus) adultsMinus.disabled = this.bookingGuests.adults <= 1;

        // Disable adults plus button if total guests would exceed 4
        const adultsPlus = document.getElementById('bookingAdultsPlus');
        if (adultsPlus) adultsPlus.disabled = totalGuests >= 4;

        // Disable children minus button if 0 children
        const childrenMinus = document.getElementById('bookingChildrenMinus');
        if (childrenMinus) childrenMinus.disabled = this.bookingGuests.children <= 0;

        // Disable children plus button if total guests would exceed 4
        const childrenPlus = document.getElementById('bookingChildrenPlus');
        if (childrenPlus) childrenPlus.disabled = totalGuests >= 4;

        // Disable infants minus button if 0 infants
        const infantsMinus = document.getElementById('bookingInfantsMinus');
        if (infantsMinus) infantsMinus.disabled = this.bookingGuests.infants <= 0;
    }

    updatePricing() {
        if (!this.selectedHaven || !this.selectedDuration) return;

        // Try to get haven data from hidden input (gallery modal) or select dropdown
        const havenHiddenInput = document.getElementById('selectedHavenId');
        const havenSelect = document.querySelector('select[name="haven"]');

        let havenData = null;

        if (havenHiddenInput && havenHiddenInput.value === this.selectedHaven) {
            // Use hidden input data (from gallery modal)
            havenData = havenHiddenInput.dataset;
        } else if (havenSelect) {
            // Use select dropdown data
            const selectedOption = havenSelect.querySelector(`option[value="${this.selectedHaven}"]`);
            if (selectedOption) {
                havenData = selectedOption.dataset;
            }
        }

        if (!havenData) return;

        let baseRate = 0;
        const checkInDate = document.getElementById('checkInDate');
        const checkOutDate = document.getElementById('checkOutDate');
        const isWeekend = checkInDate ? this.isWeekend(checkInDate.value) : false;

        switch (this.selectedDuration) {
            case '6h':
                baseRate = parseFloat(havenData.weekday_rate_6h || havenData.weekdayRate6h || 999);
                break;
            case '10h':
                baseRate = parseFloat(havenData.weekday_rate_10h || havenData.weekdayRate10h || 1599);
                break;
            case '21h':
                baseRate = isWeekend ?
                    parseFloat(havenData.weekend_rate_21h || havenData.weekendRate21h || 1999) :
                    parseFloat(havenData.weekday_rate_21h || havenData.weekdayRate21h || 1799);
                break;
            case 'multiday':
                // For multi-day, calculate based on number of nights
                if (checkInDate && checkOutDate && checkInDate.value && checkOutDate.value) {
                    const checkin = new Date(checkInDate.value);
                    const checkout = new Date(checkOutDate.value);
                    const diffTime = Math.abs(checkout - checkin);
                    const nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                    // Use 21h rate as base for multi-day calculation
                    const dailyRate = isWeekend ?
                        parseFloat(havenData.weekend_rate_21h || havenData.weekendRate21h || 1999) :
                        parseFloat(havenData.weekday_rate_21h || havenData.weekdayRate21h || 1799);
                    baseRate = dailyRate * nights;
                }
                break;
        }

        // Calculate extra guest fee
        // Only adults count towards extra pax fee (base rate includes 2 guests)
        // Children under 10 and infants are FREE
        const payingGuests = this.bookingGuests.adults;
        const extraGuestFee = Math.max(0, payingGuests - 2) * 300;

        const securityDeposit = 1000;
        const totalAmount = baseRate + extraGuestFee;

        // Calculate downpayment based on nights (₱500 per night)
        let nights = 1; // Default for hour-based stays (6h, 10h)
        if ((this.selectedDuration === '21h' || this.selectedDuration === 'multiday') && checkInDate && checkOutDate) {
            if (checkInDate.value && checkOutDate.value) {
                const checkin = new Date(checkInDate.value);
                const checkout = new Date(checkOutDate.value);
                const diffTime = Math.abs(checkout - checkin);
                nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            }
        }
        const downpayment = nights * 500;

        // Update UI
        this.updatePricingDisplay({
            baseRate,
            extraGuestFee,
            securityDeposit,
            totalAmount,
            downpayment
        });
    }

    updatePricingDisplay(pricing) {
        // Update base rate (room rate)
        const baseRate = document.getElementById('baseRate');
        if (baseRate) {
            const rate = isNaN(pricing.baseRate) || pricing.baseRate === 0 ? 0 : pricing.baseRate;
            baseRate.textContent = `₱${rate.toLocaleString()}`;
        }

        // Show/hide extra guest fee row
        const extraGuestFeeRow = document.getElementById('extraGuestFeeRow');
        const extraGuestFee = document.getElementById('extraGuestFee');
        if (extraGuestFeeRow && extraGuestFee) {
            if (pricing.extraGuestFee > 0) {
                extraGuestFeeRow.style.display = 'flex';
                extraGuestFee.textContent = `₱${pricing.extraGuestFee.toLocaleString()}`;
            } else {
                extraGuestFeeRow.style.display = 'none';
            }
        }

        // Update security deposit
        const securityDeposit = document.getElementById('securityDeposit');
        if (securityDeposit) {
            securityDeposit.textContent = `₱${pricing.securityDeposit.toLocaleString()}`;
        }

        // Update downpayment (pay online)
        const downpayment = document.getElementById('downpayment');
        if (downpayment) {
            downpayment.textContent = `₱${pricing.downpayment.toLocaleString()}`;
        }

        // Calculate and update remaining balance (pay upon check-in)
        const remainingBalance = document.getElementById('remainingBalance');
        if (remainingBalance) {
            const total = isNaN(pricing.totalAmount) ? 0 : pricing.totalAmount;
            const deposit = isNaN(pricing.securityDeposit) ? 0 : pricing.securityDeposit;
            const down = isNaN(pricing.downpayment) ? 0 : pricing.downpayment;
            const balance = total + deposit - down;
            remainingBalance.textContent = `₱${balance.toLocaleString()}`;
        }
    }

    async handleBookingSubmission(e) {
        e.preventDefault();

        const submitButton = e.target.querySelector('button[type="submit"]');
        const originalText = submitButton.innerHTML;

        // Disable button and show loading
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Processing...';

        try {
            // Collect form data
            const formData = new FormData(e.target);

            // Validate required fields
            const requiredFields = {
                'haven': 'Haven',
                'guestFirstName': 'First Name',
                'guestLastName': 'Last Name',
                'guestEmail': 'Email',
                'guestPhone': 'Phone',
                'stayType': 'Stay Type',
                'checkInDate': 'Check-in Date',
                'checkOutDate': 'Check-out Date',
                'checkInTime': 'Check-in Time',
                'checkOutTime': 'Check-out Time'
            };

            for (const [field, label] of Object.entries(requiredFields)) {
                if (!formData.get(field)) {
                    throw new Error(`Please provide ${label}`);
                }
            }

            // Store booking data in sessionStorage for results page
            const bookingData = {
                havenId: formData.get('haven'),
                havenName: document.getElementById('selectedHavenDisplay')?.textContent,
                guestFirstName: formData.get('guestFirstName'),
                guestLastName: formData.get('guestLastName'),
                guestEmail: formData.get('guestEmail'),
                guestPhone: formData.get('guestPhone'),
                adults: this.bookingGuests.adults,
                children: this.bookingGuests.children,
                infants: this.bookingGuests.infants,
                stayType: formData.get('stayType'),
                checkInDate: formData.get('checkInDate'),
                checkOutDate: formData.get('checkOutDate'),
                checkInTime: formData.get('checkInTime'),
                checkOutTime: formData.get('checkOutTime'),
                baseRate: document.getElementById('baseRate')?.textContent,
                extraGuestFee: document.getElementById('extraGuestFee')?.textContent,
                securityDeposit: document.getElementById('securityDeposit')?.textContent,
                downpayment: document.getElementById('downpayment')?.textContent,
                remainingBalance: document.getElementById('remainingBalance')?.textContent
            };

            sessionStorage.setItem('bookingData', JSON.stringify(bookingData));

            // Build URL parameters for booking page
            const params = new URLSearchParams({
                haven: formData.get('haven'),
                checkin: formData.get('checkInDate'),
                checkout: formData.get('checkOutDate'),
                checkinTime: formData.get('checkInTime'),
                checkoutTime: formData.get('checkOutTime'),
                stayType: formData.get('stayType'),
                adults: this.bookingGuests.adults,
                children: this.bookingGuests.children,
                infants: this.bookingGuests.infants,
                stayTypeOption: formData.get('stayType') === '10h' ? '9am' : '9am' // placeholder
            });

            // Redirect to booking confirmation page
            window.location.href = `booking.html?${params.toString()}`;

        } catch (error) {
            console.error('Booking error:', error);
            alert(error.message || 'Please fill in all required fields.');

            // Re-enable button
            submitButton.disabled = false;
            submitButton.innerHTML = originalText;
        }
    }

    showBookingSuccess(result) {
        const message = `
            🎉 Booking Successful!

            Booking ID: ${result.booking_id}
            Total Amount: ₱${result.total_amount.toLocaleString()}
            Downpayment Required: ₱${result.downpayment.toLocaleString()}

            You will receive a confirmation email shortly.
            Please proceed with the downpayment to secure your booking.
        `;

        console.log(message);
    }

    closeBookingModal() {
        const modal = document.getElementById('bookingModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('show');
        }
        // Restore body scroll
        document.body.style.overflow = 'auto';
    }

    // Utility functions
    formatDate(date) {
        return date.toISOString().split('T')[0];
    }

    getTodayDate() {
        return this.formatDate(new Date());
    }

    getTomorrowDate() {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        return this.formatDate(tomorrow);
    }

    isWeekend(dateString) {
        const date = new Date(dateString);
        const day = date.getDay();
        return day === 5 || day === 6; // Friday or Saturday
    }
}

// Initialize booking system when page loads
document.addEventListener('DOMContentLoaded', function() {
    window.bookingSystem = new BookingSystem();
});

// Export for global access
window.BookingSystem = BookingSystem;