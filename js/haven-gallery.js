// Haven Gallery - Dynamic loading of havens with images from database
class HavenGallery {
    constructor() {
        this.havens = [];
        this.init();
    }

    async init() {
        await this.loadHavens();
        this.renderHavens();
    }

    async loadHavens(checkinDate = null, checkoutDate = null) {
        try {
            console.log('🔍 Attempting to load havens from API...');

            // If dates are provided, check availability
            // Add cache-busting timestamp to force fresh data
            const timestamp = Date.now();
            let url = `php/api/havens.php?action=list&_=${timestamp}`;
            if (checkinDate && checkoutDate) {
                url = `php/api/havens.php?action=check_availability&checkin=${checkinDate}&checkout=${checkoutDate}&_=${timestamp}`;
                console.log('📅 Checking availability for:', checkinDate, 'to', checkoutDate);
            }

            console.log('📡 Fetching from:', url);

            const response = await fetch(url);
            console.log('📥 Response status:', response.status);
            console.log('📥 Response headers:', Object.fromEntries(response.headers.entries()));

            const text = await response.text();
            console.log('📝 Raw response:', text);

            let result;
            try {
                result = JSON.parse(text);
                console.log('✅ Parsed JSON result:', result);
            } catch (parseError) {
                console.error('❌ JSON parse error:', parseError);
                console.log('Raw response was:', text);
                throw new Error('Invalid JSON response from server');
            }

            if (result.success) {
                // If checking availability, filter out unavailable havens
                if (checkinDate && checkoutDate) {
                    this.havens = result.havens.filter(haven => haven.isAvailable !== false);
                    console.log('✅ Found', this.havens.length, 'available havens out of', result.havens.length, 'total');
                } else {
                    this.havens = result.havens;
                    console.log('✅ Successfully loaded', this.havens.length, 'havens');
                }
            } else {
                console.error('❌ API returned error:', result.message);
                this.havens = [];
            }
        } catch (error) {
            console.error('❌ Error loading havens:', error);
            this.havens = [];
        }
    }


    renderHavens() {
        const container = document.getElementById('haven-gallery');
        if (!container || this.havens.length === 0) {
            console.log('No container found or no havens to display');
            return;
        }

        // Clear existing content
        container.innerHTML = '';

        // Filter available havens and separate maintenance ones
        const availableHavens = this.havens.filter(haven => haven.status === 'available');
        const maintenanceHavens = this.havens.filter(haven => haven.status === 'maintenance');

        console.log(`📊 Haven status: ${availableHavens.length} available, ${maintenanceHavens.length} under maintenance`);

        // Render available havens first
        availableHavens.forEach((haven, index) => {
            const havenCard = this.createHavenCard(haven, index, false);
            container.appendChild(havenCard);
        });

        // Render maintenance havens with special styling (disabled)
        maintenanceHavens.forEach((haven, index) => {
            const havenCard = this.createHavenCard(haven, index, true);
            container.appendChild(havenCard);
        });

        // Show message if no available havens
        if (availableHavens.length === 0) {
            const noHavensMessage = document.createElement('div');
            noHavensMessage.className = 'col-span-full text-center py-8';
            noHavensMessage.innerHTML = `
                <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                    <i class="fas fa-exclamation-triangle text-yellow-600 text-3xl mb-4"></i>
                    <h3 class="text-lg font-semibold text-yellow-800 mb-2">No Havens Available</h3>
                    <p class="text-yellow-700">All havens are currently under maintenance. Please check back later.</p>
                </div>
            `;
            container.appendChild(noHavensMessage);
        }

        // Start promo countdown timers now that havens are rendered
        startPromoCountdowns();
    }

    createHavenCard(haven, index, isMaintenance = false) {
        // DEBUG: Log promo data for each haven
        console.log(`Haven ${haven.id} (${haven.name}):`, {
            promo_active: haven.promo_active,
            type: typeof haven.promo_active,
            promo_original_price: haven.promo_original_price,
            promo_end_time: haven.promo_end_time
        });

        const card = document.createElement('div');

        // Different styling for maintenance havens
        if (isMaintenance) {
            card.className = 'haven-card relative bg-gray-100 rounded-2xl shadow-lg overflow-hidden opacity-60 cursor-not-allowed';
        } else {
            card.className = 'haven-card group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-500 hover:scale-110 hover:z-50 relative cursor-pointer';
        }

        // Get all images or use a fallback - LIMIT TO 2 IMAGES FOR FASTER LOADING
        const hasImages = haven.images && haven.images.length > 0;
        const allImages = hasImages ? haven.images : [{ data: this.getFallbackImage(index) }];
        // Only load first 2 images for performance - guests can see all in photo gallery
        const images = allImages.slice(0, 2);

        // Format amenities for display
        const amenitiesDisplay = haven.amenities.slice(0, 3).join(' • ');

        // Add badge logic
        const badges = this.getBadges(haven, index);

        // Create carousel HTML with BLUR-UP LAZY LOADING
        const carouselId = `carousel-${haven.id}-${index}`;

        const carouselHTML = images.length > 1 ? `
            <div class="swiper-container relative aspect-square overflow-hidden lazy-load-container" id="${carouselId}" data-haven-index="${index}">
                <div class="swiper-wrapper">
                    ${images.map((image, imgIndex) => `
                        <div class="swiper-slide">
                            <div class="h-full bg-cover bg-center"
                                 style="background-image: url('${image.data}');">
                            </div>
                        </div>
                    `).join('')}
                </div>
                <div class="absolute inset-0 bg-black ${isMaintenance ? 'bg-opacity-60' : 'bg-opacity-20'} pointer-events-none"></div>

                <!-- Swiper Navigation Arrows -->
                <div class="swiper-button-prev"></div>
                <div class="swiper-button-next"></div>

                <!-- Swiper Pagination Dots -->
                <div class="swiper-pagination !bottom-3"></div>
            </div>
        ` : `
            <div class="relative aspect-square lazy-load-container bg-cover bg-center"
                 data-lazy-bg="${images[0].data}"
                 style="background-image: url('${images[0].data}'); background-size: cover; background-position: center;">
                <div class="absolute inset-0 bg-black ${isMaintenance ? 'bg-opacity-60' : 'bg-opacity-20'}"></div>
            </div>
        `;

        card.innerHTML = `
            ${carouselHTML}
            <div class="absolute top-0 left-0 right-0 aspect-square">
                ${isMaintenance ? `
                    <div class="absolute inset-0 flex items-center justify-center z-20">
                        <div class="bg-yellow-500 text-white px-4 py-2 rounded-full text-sm font-bold flex items-center">
                            <i class="fas fa-wrench mr-2"></i>Under Maintenance
                        </div>
                    </div>
                ` : `
                    <div class="absolute top-3 right-3 bg-amber-500 text-white px-3 py-1 rounded-full text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
                        Click to Select
                    </div>
                `}
                ${!isMaintenance && !hasImages ? `
                    <div class="absolute inset-0 flex items-center justify-center z-10">
                        <p class="font-semibold text-sm bg-black bg-opacity-40 px-2 py-1 rounded text-white">Default Image</p>
                    </div>
                ` : ''}
                ${!isMaintenance ? `<div class="absolute top-3 left-3 z-20">${badges}</div>` : ''}
                ${!isMaintenance && images.length > 1 ? `
                    <div class="absolute bottom-3 right-3 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-xs z-20">
                        <i class="fas fa-images mr-1"></i>${images.length} photos
                    </div>
                ` : ''}
            </div>
            <div class="p-3">
                <h3 class="text-sm font-semibold ${isMaintenance ? 'text-gray-500' : 'text-gray-800'} mb-1">
                    ${haven.name}
                    ${isMaintenance ? '<span class="text-yellow-600 text-xs ml-1"><i class="fas fa-wrench"></i></span>' : ''}
                </h3>
                <p class="${isMaintenance ? 'text-gray-500' : 'text-gray-500'} mb-1 text-xs">${haven.tower} • Floor ${haven.floor} • ${haven.view_type || 'Standard View'}</p>
                ${amenitiesDisplay ? `<p class="${isMaintenance ? 'text-gray-500' : 'text-gray-600'} mb-2 text-xs">${amenitiesDisplay}</p>` : ''}
                ${isMaintenance ? `
                    <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-2 mb-2">
                        <div class="flex items-center text-yellow-800">
                            <i class="fas fa-exclamation-triangle mr-1 text-xs"></i>
                            <span class="text-xs font-medium">This haven is currently under maintenance and cannot be booked.</span>
                        </div>
                    </div>
                ` : `
                    <div class="flex items-center justify-end mt-1">
                        <div class="text-right">
                            ${haven.promo_active ? `
                                <div class="flex items-center gap-2 justify-end">
                                    <div class="text-xs text-gray-400 line-through">₱${parseFloat(haven.promo_original_price || 2000).toLocaleString()}</div>
                                    <div class="text-sm font-bold text-red-600">₱${parseFloat(haven.weekday_rate_21h).toLocaleString()}</div>
                                </div>
                                <div class="text-xs text-red-500 font-semibold flex items-center justify-end gap-1">
                                    <i class="fas fa-tag"></i>
                                    <span>Limited Promo</span>
                                </div>
                                <div id="promo-timer-${haven.id}" class="text-xs text-orange-600 font-mono" data-end-time="${haven.promo_end_time}">
                                    Loading...
                                </div>
                            ` : `
                                <div class="text-sm font-bold text-gray-800">₱${parseFloat(haven.weekday_rate_21h).toLocaleString()}</div>
                                <div class="text-xs text-gray-500">21h stay</div>
                            `}
                        </div>
                    </div>
                    <div class="mt-2 grid grid-cols-3 gap-1 text-xs text-gray-600">
                        <div class="text-center">
                            <div class="font-semibold text-xs">6h</div>
                            <div class="text-xs">₱${parseFloat(haven.weekday_rate_6h).toLocaleString()}</div>
                        </div>
                        <div class="text-center">
                            <div class="font-semibold text-xs">10h</div>
                            <div class="text-xs">₱${parseFloat(haven.weekday_rate_10h).toLocaleString()}</div>
                        </div>
                        <div class="text-center">
                            <div class="font-semibold text-xs">Weekend</div>
                            <div class="text-xs">₱${parseFloat(haven.weekend_rate_21h).toLocaleString()}</div>
                        </div>
                    </div>
                    ${haven.video_url ? `
                        <div class="mt-2">
                            <button class="view-video-btn w-full bg-red-600 hover:bg-red-700 text-white py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center">
                                <i class="fab fa-youtube mr-1 text-xs"></i>Watch Video Tour
                            </button>
                        </div>
                    ` : ''}
                `}
            </div>
        `;

        // Initialize Swiper for carousel if there are multiple images
        if (images.length > 1 && !isMaintenance) {
            setTimeout(() => {
                const swiperContainer = card.querySelector('.swiper-container');
                if (swiperContainer) {
                    // Add event listeners to navigation buttons to prevent card click
                    const prevBtn = swiperContainer.querySelector('.swiper-button-prev');
                    const nextBtn = swiperContainer.querySelector('.swiper-button-next');
                    const pagination = swiperContainer.querySelector('.swiper-pagination');

                    if (prevBtn) {
                        prevBtn.addEventListener('click', (e) => {
                            e.stopPropagation();
                        });
                    }

                    if (nextBtn) {
                        nextBtn.addEventListener('click', (e) => {
                            e.stopPropagation();
                        });
                    }

                    if (pagination) {
                        pagination.addEventListener('click', (e) => {
                            e.stopPropagation();
                        });
                    }

                    new Swiper(swiperContainer, {
                        slidesPerView: 1,
                        spaceBetween: 0,
                        loop: true,
                        lazy: {
                            loadPrevNext: true,
                            loadPrevNextAmount: 1,
                        },
                        preloadImages: false,
                        autoplay: {
                            delay: 3000,
                            disableOnInteraction: false,
                        },
                        pagination: {
                            el: pagination,
                            clickable: true,
                            bulletActiveClass: 'swiper-pagination-bullet-active',
                        },
                        navigation: {
                            nextEl: nextBtn,
                            prevEl: prevBtn,
                        },
                        on: {
                            touchStart: function() {
                                card.isSwiping = true;
                            },
                            touchEnd: function() {
                                setTimeout(() => {
                                    card.isSwiping = false;
                                }, 100);
                            }
                        }
                    });
                }
            }, 100);
        }

        // Add video button click handler if video exists
        if (haven.video_url && !isMaintenance) {
            const videoBtn = card.querySelector('.view-video-btn');
            if (videoBtn) {
                videoBtn.addEventListener('click', (e) => {
                    e.stopPropagation(); // Prevent card click event
                    this.openVideoModal(haven);
                });
            }
        }

        // Add click handler to redirect to results page
        card.addEventListener('click', (e) => {
            // Don't trigger click if user was swiping
            if (card.isSwiping) {
                return;
            }

            // Prevent default behavior
            e.preventDefault();

            // If haven is under maintenance, show warning and don't allow selection
            if (isMaintenance) {
                alert(`Sorry, ${haven.name} is currently under maintenance and cannot be booked.\n\nPlease choose another haven or check back later when maintenance is complete.`);
                return;
            }

            // If clicking on the photo count badge, show gallery
            if (haven.images && haven.images.length > 1 && e.target.closest('[class*="fa-images"]')) {
                this.openImageGallery(haven);
                return;
            }

            // If clicking video button, open video modal
            if (e.target.closest('.view-video-btn')) {
                this.openVideoModal(haven);
                return;
            }

            // Open results page in new tab with only this haven ID
            window.open(`results.html?haven=${haven.id}`, '_blank');
        });

        return card;
    }

    getBadges(haven, index) {
        const badges = [];

        // Status-based badges
        if (haven.status === 'available') {
            if (index < 2) badges.push('<div class="absolute top-3 left-3 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-semibold">Popular</div>');
            if (index >= 6) badges.push('<div class="absolute top-3 left-3 bg-blue-500 text-white px-2 py-1 rounded-full text-xs font-semibold">New</div>');
        }

        return badges.join('');
    }

    getFallbackImage(index) {
        const fallbackImages = [
            'https://images.unsplash.com/photo-1586105251261-72a756497a11?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
            'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
            'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
            'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
            'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
        ];
        return fallbackImages[index % fallbackImages.length];
    }


    selectHavenInForm(haven) {
        const whereSelect = document.getElementById('whereSelect');
        if (!whereSelect) {
            console.error('whereSelect dropdown not found');
            return;
        }

        // Set the selected value to the haven ID (which is what the dropdown uses as value)
        whereSelect.value = haven.id;

        // Trigger change event to update the form validation and styling
        const changeEvent = new Event('change', { bubbles: true });
        whereSelect.dispatchEvent(changeEvent);

        // If there's a global validation function, call it
        if (typeof validateSequentialStep === 'function') {
            validateSequentialStep('checkin');
        }

        // Highlight the dropdown briefly to show it was selected
        whereSelect.style.backgroundColor = '#fef3c7'; // amber-100
        setTimeout(() => {
            whereSelect.style.backgroundColor = '';
        }, 1000);

        console.log(`🏠 Selected haven: ${haven.name} (ID: ${haven.id}) in the form`);
    }

    openImageGallery(haven) {
        if (!haven.images || haven.images.length <= 1) return;

        // Create and show image gallery modal
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4';
        modal.innerHTML = `
            <div class="bg-white rounded-lg max-w-4xl max-h-full overflow-hidden">
                <div class="flex justify-between items-center p-4 border-b">
                    <h3 class="text-xl font-bold">${haven.name} - Photo Gallery</h3>
                    <button onclick="this.closest('.fixed').remove()" class="text-gray-500 hover:text-gray-700">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>
                <div class="p-4">
                    <div class="grid grid-cols-2 md:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
                        ${haven.images.map(image => `
                            <div class="aspect-square">
                                <img src="${image.data}" alt="${image.name}"
                                     class="w-full h-full object-cover rounded-lg hover:scale-105 transition-transform cursor-pointer"
                                     onclick="window.open('${image.data}', '_blank')">
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    openVideoModal(haven) {
        if (!haven.video_url) return;

        // Extract YouTube video ID
        const videoId = this.extractYouTubeId(haven.video_url);
        if (!videoId) {
            alert('Invalid YouTube URL');
            return;
        }

        // Create and show video modal
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4';
        modal.innerHTML = `
            <div class="bg-white rounded-lg max-w-4xl w-full overflow-hidden">
                <div class="flex justify-between items-center p-4 border-b">
                    <h3 class="text-xl font-bold"><i class="fab fa-youtube text-red-600 mr-2"></i>${haven.name} - Video Tour</h3>
                    <button onclick="this.closest('.fixed').remove()" class="text-gray-500 hover:text-gray-700">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>
                <div class="p-4">
                    <div class="relative aspect-video bg-black rounded-lg overflow-hidden">
                        <iframe
                            width="100%"
                            height="100%"
                            src="https://www.youtube.com/embed/${videoId}?autoplay=1"
                            frameborder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowfullscreen
                            class="absolute inset-0">
                        </iframe>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    extractYouTubeId(url) {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    }

    openBookingModalWithHaven(haven) {
        console.log('🏨 Opening booking modal for haven:', haven.name);

        // Show the modal
        const modal = document.getElementById('bookingModal');
        if (!modal) {
            console.error('Booking modal not found');
            return;
        }

        // Display the selected haven name (read-only)
        const havenDisplay = document.getElementById('selectedHavenDisplay');
        const havenIdInput = document.getElementById('selectedHavenId');

        if (havenDisplay && havenIdInput) {
            havenDisplay.textContent = `${haven.name} - ${haven.tower}`;
            havenIdInput.value = haven.id;

            // Store haven data for pricing calculations
            havenIdInput.dataset.weekdayRate21h = haven.weekday_rate_21h;
            havenIdInput.dataset.weekendRate21h = haven.weekend_rate_21h;
            havenIdInput.dataset.weekdayRate6h = haven.weekday_rate_6h;
            havenIdInput.dataset.weekdayRate10h = haven.weekday_rate_10h;

            // Set the selected haven in booking system
            if (window.bookingSystem) {
                window.bookingSystem.selectedHaven = haven.id;
            }

            console.log('✅ Haven pre-selected:', haven.name);
        }

        // Set default dates (today and tomorrow)
        const checkInDate = document.querySelector('#bookingModal #checkInDate');
        const checkOutDate = document.querySelector('#bookingModal #checkOutDate');

        if (checkInDate && checkOutDate) {
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);

            const formatDate = (date) => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };

            checkInDate.value = formatDate(today);
            checkOutDate.value = formatDate(tomorrow);
            checkInDate.min = formatDate(today);
            checkOutDate.min = formatDate(tomorrow);
        }

        // Update modal title
        const modalTitle = document.getElementById('modalTitle');
        if (modalTitle) {
            modalTitle.innerHTML = `<i class="fas fa-calendar-check mr-3"></i>Book ${haven.name}`;
        }

        // Display the modal
        modal.classList.remove('hidden');

        // Prevent body scroll when modal is open
        document.body.style.overflow = 'hidden';

        console.log('✅ Booking modal opened successfully');
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.havenGallery = new HavenGallery();
});

/**
 * Setup Intersection Observer for lazy loading images
 * This makes the page load INSTANTLY by only loading images when visible!
 */
function setupLazyLoading() {
    // Options for Intersection Observer
    const observerOptions = {
        root: null,
        rootMargin: '50px', // Start loading 50px before visible
        threshold: 0.01     // Trigger when 1% visible
    };

    // Create observer
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const container = entry.target;
                loadImage(container);
                observer.unobserve(container); // Stop observing after loading
            }
        });
    }, observerOptions);

    // Observe all lazy-load containers
    const lazyContainers = document.querySelectorAll('.lazy-load-container');
    lazyContainers.forEach(container => imageObserver.observe(container));

    console.log(`🚀 Lazy loading initialized for ${lazyContainers.length} haven cards`);
}

/**
 * Load image when it becomes visible - INSTANT DISPLAY (NO BLUR)
 */
function loadImage(container) {
    const havenIndex = container.dataset.havenIndex;
    console.log(`✅ Images already visible for haven ${havenIndex} - no loading needed`);
}

// Export for global access
window.HavenGallery = HavenGallery;

/**
 * Promotional Countdown Timer
 * Updates every second to show time remaining until promo ends
 */
function startPromoCountdowns() {
    const timerElements = document.querySelectorAll('[id^="promo-timer-"]');

    if (timerElements.length === 0) return;

    // Update all timers
    function updateTimers() {
        timerElements.forEach(timerEl => {
            const endTime = new Date(timerEl.dataset.endTime);
            const now = new Date();
            const timeLeft = endTime - now;

            if (timeLeft <= 0) {
                timerEl.textContent = 'Promo Ended';
                timerEl.classList.add('text-gray-400');
                timerEl.classList.remove('text-orange-600');
                return;
            }

            // Calculate hours, minutes, seconds
            const hours = Math.floor(timeLeft / (1000 * 60 * 60));
            const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

            // Format as HH:MM:SS
            timerEl.textContent = `⏰ ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} left`;
        });
    }

    // Initial update
    updateTimers();

    // Update every second
    setInterval(updateTimers, 1000);
}

// Promo countdown timers are started automatically after havens are rendered
// (See renderHavens() method)