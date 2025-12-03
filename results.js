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

// Convert API haven data to display format for compatibility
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

// Default haven data as fallback (will be updated from admin portal)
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
    },
    '5': {
        name: 'Tower D - Haven 5',
        tower: 'Tower A',
        floor: '20th Floor',
        view: 'Skyline View',
        image: 'assets/images/haven5.jpg',
        fallbackImage: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&h=600&fit=crop',
        amenities: ['WiFi', 'Netflix', 'Glow Bed', 'Balcony'],
        basePrice: 1799,
        weekendPrice: 1999
    },
    '7': {
        name: 'Tower D - Haven 7',
        tower: 'Tower A',
        floor: '25th Floor',
        view: 'Premium City View',
        image: 'assets/images/haven7.jpg',
        fallbackImage: 'https://images.unsplash.com/photo-1540518614846-7eded47ee09f?w=800&h=600&fit=crop',
        amenities: ['WiFi', 'Netflix', 'PS4', 'Glow Bed', 'Balcony'],
        basePrice: 1799,
        weekendPrice: 1999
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
        weekendPrice: 1999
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
        weekendPrice: 1999
    }
};

// Get combined haven data (admin + defaults)
// Initialize haven data - will be loaded from API
let havenData = {};

// Parse URL parameters
function getURLParams() {
    const params = new URLSearchParams(window.location.search);
    return {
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
}

// Calculate price based on dates and stay type
function calculatePrice(haven, checkinDate, stayType) {
    const havenInfo = havenData[haven];
    if (!havenInfo) return 0;
    
    const date = new Date(checkinDate);
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
    
    if (stayType === '6h') return 999;
    if (stayType === '10h') return 1599;
    if (stayType === '21h') return isWeekend ? havenInfo.weekendPrice : havenInfo.basePrice;
    
    return havenInfo.basePrice; // Default for multiday
}

// Create haven card HTML
function createHavenCard(havenId, searchParams) {
    const haven = havenData[havenId];
    if (!haven) return '';
    
    const price = calculatePrice(havenId, searchParams.checkin, searchParams.stayType);
    const hasPS4 = haven.amenities.includes('PS4');
    
    // Photo grid will be populated after fetching photo tour images
    const photoGridId = `photoGrid_${havenId}`;

    return `
        <div class="haven-card bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
            <div class="relative overflow-hidden group cursor-pointer" style="height: 300px;">
                <!-- Desktop: Photo Grid -->
                <div id="${photoGridId}" class="hidden md:grid grid-cols-4 h-full gap-0.5">
                    <!-- Photo grid will be inserted here -->
                    <div class="col-span-2 row-span-2 bg-gray-200 flex items-center justify-center">
                        <i class="fas fa-image text-gray-400 text-4xl"></i>
                    </div>
                    <div class="bg-gray-200 flex items-center justify-center">
                        <i class="fas fa-image text-gray-400 text-2xl"></i>
                    </div>
                    <div class="bg-gray-200 flex items-center justify-center">
                        <i class="fas fa-image text-gray-400 text-2xl"></i>
                    </div>
                    <div class="bg-gray-200 flex items-center justify-center">
                        <i class="fas fa-image text-gray-400 text-2xl"></i>
                    </div>
                    <div class="bg-gray-200 flex items-center justify-center">
                        <i class="fas fa-image text-gray-400 text-2xl"></i>
                    </div>
                </div>

                <!-- Mobile: Swipeable Carousel -->
                <div id="${photoGridId}_mobile" class="md:hidden relative h-full">
                    <div class="swiper-container h-full">
                        <div class="swiper-wrapper h-full">
                            <!-- Carousel slides will be inserted here -->
                            <div class="swiper-slide bg-gray-200 flex items-center justify-center">
                                <i class="fas fa-image text-gray-400 text-4xl"></i>
                            </div>
                        </div>
                        <!-- Navigation buttons -->
                        <div class="swiper-button-prev"></div>
                        <div class="swiper-button-next"></div>
                        <!-- Pagination dots -->
                        <div class="swiper-pagination"></div>
                    </div>
                </div>

                ${hasPS4 ? '<div class="absolute top-3 right-3 bg-blue-600 text-white text-xs px-2 py-1 rounded-full font-medium z-10">PS4</div>' : ''}
                <div class="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm rounded-lg px-2 py-1 z-10">
                    <div class="text-xs font-semibold text-gray-800">${haven.tower}</div>
                    <div class="text-xs text-gray-600">${haven.floor}</div>
                </div>
                <button onclick="event.stopPropagation(); openPhotoGallery('${havenId}')"
                        class="absolute bottom-3 right-3 bg-white hover:bg-gray-100 text-gray-800 text-sm px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-all shadow-lg z-10">
                    <i class="fas fa-th"></i>
                    Show all photos
                </button>
            </div>
            
            <div class="p-6">
                <div class="flex justify-between items-start mb-3">
                    <div>
                        <h3 class="text-xl font-bold text-gray-800">${haven.name}</h3>
                        <p class="text-sm text-gray-600">${haven.view} • ${haven.tower}</p>
                    </div>
                    <div class="text-right">
                        <div class="text-2xl font-bold text-amber-600">₱${price.toLocaleString()}</div>
                        <div class="text-xs text-gray-500">per night</div>
                    </div>
                </div>
                
                <div class="flex flex-wrap gap-2 mb-4">
                    ${haven.amenities.map(amenity => 
                        `<span class="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">${amenity}</span>`
                    ).join('')}
                </div>
                
                <div class="flex justify-between items-center">
                    <div class="text-sm text-gray-600">
                        <i class="fas fa-users mr-1"></i>
                        Up to 4 guests
                    </div>
                    <button onclick="selectHaven('${havenId}')" 
                            class="bg-gradient-to-r from-amber-500 to-yellow-500 text-white px-6 py-2 rounded-lg hover:shadow-lg transition-all duration-300 transform hover:scale-105">
                        Select
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Load photo tour images for a haven and populate the grid
async function loadHavenPhotoGrid(havenId, photoGridId) {
    try {
        const response = await fetch(`php/api/havens.php?action=get_photo_tour&haven_id=${havenId}`);
        const result = await response.json();

        console.log('📡 API Response for haven', havenId, ':', result);

        if (result.success && result.images && result.images.length > 0) {
            // Group images by category
            const imagesByCategory = {};
            result.images.forEach(img => {
                const category = img.category || 'Additional Photos';
                if (!imagesByCategory[category]) {
                    imagesByCategory[category] = [];
                }
                imagesByCategory[category].push(img);
            });

            // Define the categories we need in order: Living Area, Bedroom, Dining Area, Full Bathroom, Kitchenette
            const categories = ['Living Area', 'Bedroom', 'Dining Area', 'Full Bathroom', 'Kitchenette'];
            const gridImages = [];

            // Get first image from each category
            categories.forEach(category => {
                if (imagesByCategory[category] && imagesByCategory[category].length > 0) {
                    gridImages.push(imagesByCategory[category][0]);
                } else {
                    gridImages.push(null); // Placeholder for missing category
                }
            });

            console.log('📸 Grid Images for haven', havenId, ':', gridImages);
            if (gridImages[0]) {
                console.log('🖼️ Living Area image data:', gridImages[0].data);
            }

            // Build the grid HTML
            const photoGrid = document.getElementById(photoGridId);
            if (photoGrid) {
                const haven = havenData[havenId];
                const fallbackImage = haven.allImages && haven.allImages.length > 0
                    ? haven.allImages[0].data
                    : haven.fallbackImage;

                console.log('🏗️ Building grid. gridImages[0]?', !!gridImages[0], 'Path:', gridImages[0]?.data);

                photoGrid.innerHTML = `
                    <!-- Large left tile: Living Area -->
                    <div class="col-span-2 row-span-2 relative overflow-hidden cursor-pointer hover:opacity-90 transition" onclick="window.location.href='photo-gallery.html?haven=${havenId}'">
                        ${gridImages[0] ? `
                            <img src="${gridImages[0].data}" alt="Living Area" class="absolute inset-0 w-full h-full object-cover">
                        ` : `
                            <div class="absolute inset-0 bg-gray-200 flex items-center justify-center">
                                <i class="fas fa-couch text-gray-400 text-4xl"></i>
                            </div>
                        `}
                    </div>

                    <!-- Top right: Bedroom -->
                    <div class="relative overflow-hidden cursor-pointer hover:opacity-90 transition" onclick="window.location.href='photo-gallery.html?haven=${havenId}'">
                        ${gridImages[1] ? `
                            <img src="${gridImages[1].data}" alt="Bedroom" class="absolute inset-0 w-full h-full object-cover">
                        ` : `
                            <div class="absolute inset-0 bg-gray-200 flex items-center justify-center">
                                <i class="fas fa-bed text-gray-400 text-2xl"></i>
                            </div>
                        `}
                    </div>

                    <!-- Second right: Dining Area -->
                    <div class="relative overflow-hidden cursor-pointer hover:opacity-90 transition" onclick="window.location.href='photo-gallery.html?haven=${havenId}'">
                        ${gridImages[2] ? `
                            <img src="${gridImages[2].data}" alt="Dining Area" class="absolute inset-0 w-full h-full object-cover">
                        ` : `
                            <div class="absolute inset-0 bg-gray-200 flex items-center justify-center">
                                <i class="fas fa-utensils text-gray-400 text-2xl"></i>
                            </div>
                        `}
                    </div>

                    <!-- Third right: Full Bathroom -->
                    <div class="relative overflow-hidden cursor-pointer hover:opacity-90 transition" onclick="window.location.href='photo-gallery.html?haven=${havenId}'">
                        ${gridImages[3] ? `
                            <img src="${gridImages[3].data}" alt="Full Bathroom" class="absolute inset-0 w-full h-full object-cover">
                        ` : `
                            <div class="absolute inset-0 bg-gray-200 flex items-center justify-center">
                                <i class="fas fa-bath text-gray-400 text-2xl"></i>
                            </div>
                        `}
                    </div>

                    <!-- Bottom right: Kitchenette -->
                    <div class="relative overflow-hidden cursor-pointer hover:opacity-90 transition" onclick="window.location.href='photo-gallery.html?haven=${havenId}'">
                        ${gridImages[4] ? `
                            <img src="${gridImages[4].data}" alt="Kitchenette" class="absolute inset-0 w-full h-full object-cover">
                        ` : `
                            <div class="absolute inset-0 bg-gray-200 flex items-center justify-center">
                                <i class="fas fa-fire text-gray-400 text-2xl"></i>
                            </div>
                        `}
                    </div>
                `;
            }

            // Populate mobile carousel
            const mobileCarousel = document.getElementById(`${photoGridId}_mobile`);
            if (mobileCarousel) {
                const swiperWrapper = mobileCarousel.querySelector('.swiper-wrapper');
                if (swiperWrapper) {
                    swiperWrapper.innerHTML = gridImages.map((img, index) => {
                        if (img) {
                            return `<div class="swiper-slide cursor-pointer" onclick="window.location.href='photo-gallery.html?haven=${havenId}'"><img src="${img.data}" alt="${categories[index]}" class="w-full h-full object-cover"></div>`;
                        } else {
                            return `<div class="swiper-slide bg-gray-200 flex items-center justify-center"><i class="fas fa-image text-gray-400 text-4xl"></i></div>`;
                        }
                    }).join('');

                    // Initialize Swiper for this carousel
                    setTimeout(() => {
                        new Swiper(mobileCarousel.querySelector('.swiper-container'), {
                            slidesPerView: 1,
                            spaceBetween: 0,
                            loop: gridImages.filter(img => img !== null).length > 1,
                            pagination: {
                                el: mobileCarousel.querySelector('.swiper-pagination'),
                                clickable: true,
                            },
                            navigation: {
                                nextEl: mobileCarousel.querySelector('.swiper-button-next'),
                                prevEl: mobileCarousel.querySelector('.swiper-button-prev'),
                            },
                        });
                    }, 100);
                }
            }
        } else {
            // No photo tour available, use haven's regular images
            const photoGrid = document.getElementById(photoGridId);
            if (photoGrid) {
                const haven = havenData[havenId];
                const images = haven.allImages && haven.allImages.length > 0
                    ? haven.allImages
                    : [{ data: haven.fallbackImage }];

                // Display up to 5 images in grid format
                photoGrid.innerHTML = `
                    <div class="col-span-2 row-span-2 relative overflow-hidden">
                        <img src="${images[0].data}" alt="Haven" class="absolute inset-0 w-full h-full object-cover">
                    </div>
                    ${[1, 2, 3, 4].map(i => `
                        <div class="relative overflow-hidden">
                            ${images[i] ? `
                                <img src="${images[i].data}" alt="Haven" class="absolute inset-0 w-full h-full object-cover">
                            ` : `
                                <div class="absolute inset-0 bg-gray-200 flex items-center justify-center">
                                    <i class="fas fa-image text-gray-400 text-2xl"></i>
                                </div>
                            `}
                        </div>
                    `).join('')}
                `;
            }

            // Populate mobile carousel with regular images
            const mobileCarousel = document.getElementById(`${photoGridId}_mobile`);
            if (mobileCarousel) {
                const swiperWrapper = mobileCarousel.querySelector('.swiper-wrapper');
                if (swiperWrapper) {
                    swiperWrapper.innerHTML = images.map((img, index) => {
                        return `<div class="swiper-slide"><img src="${img.data}" alt="Haven Image ${index + 1}" class="w-full h-full object-cover"></div>`;
                    }).join('');

                    // Initialize Swiper for this carousel
                    setTimeout(() => {
                        new Swiper(mobileCarousel.querySelector('.swiper-container'), {
                            slidesPerView: 1,
                            spaceBetween: 0,
                            loop: images.length > 1,
                            pagination: {
                                el: mobileCarousel.querySelector('.swiper-pagination'),
                                clickable: true,
                            },
                            navigation: {
                                nextEl: mobileCarousel.querySelector('.swiper-button-next'),
                                prevEl: mobileCarousel.querySelector('.swiper-button-prev'),
                            },
                        });
                    }, 100);
                }
            }
        }
    } catch (error) {
        console.error('Error loading photo grid:', error);
        // Keep placeholder grid on error
    }
}

// Update search summary
function updateSearchSummary(params) {
    const summary = document.getElementById('searchSummary');
    const hasSearchParams = params.checkin || params.checkout || params.stayType || params.haven;

    // If no search parameters, show "All Havens" message
    if (!hasSearchParams) {
        summary.textContent = 'Showing all available havens from admin portal';
        return;
    }

    // Otherwise, show booking search criteria
    const parts = [];

    if (params.checkin) parts.push(`Check-in: ${new Date(params.checkin).toLocaleDateString()}`);
    if (params.checkout) parts.push(`Check-out: ${new Date(params.checkout).toLocaleDateString()}`);
    if (params.stayType) {
        const stayTypeLabels = {
            '6h': '6 Hours',
            '10h': '10 Hours',
            '21h': '21 Hours',
            'multiday': 'Multi-Day'
        };
        parts.push(`Stay: ${stayTypeLabels[params.stayType]}`);
    }

    // Remove guest count display
    // const totalGuests = params.adults + params.children + params.infants;
    // if (totalGuests > 0) parts.push(`${totalGuests} guest${totalGuests > 1 ? 's' : ''}`);

    summary.textContent = parts.join(' • ');
}

// Filter havens based on search criteria
function filterHavens(params) {
    // If no search parameters provided, show ALL admin uploaded havens (regardless of status)
    const hasSearchParams = params.checkin || params.checkout || params.stayType || params.haven;
    
    let availableHavens = Object.keys(havenData).filter(id => {
        const haven = havenData[id];
        
        // If coming from "Search Available Havens" (no search params), show all units
        if (!hasSearchParams) {
            return true; // Show all admin uploaded units
        }
        
        // If coming from booking form with search params, only show available units
        return haven.status === 'available';
    });
    
    // If specific haven was selected from booking form, show only that one
    if (params.haven) {
        availableHavens = availableHavens.filter(id => id === params.haven);
    }
    
    // Add date availability filtering here (check against booked dates)
    // This would integrate with the booking system from the main page
    
    return availableHavens;
}

// Handle haven selection
function selectHaven(havenId) {
    const params = getURLParams();
    const hasSearchParams = params.checkin || params.checkout || params.stayType;
    
    // Open booking modal instead of redirecting
    if (window.bookingSystem) {
        // Pre-populate haven in booking modal
        const selectedHavenId = document.getElementById('selectedHavenId');
        const selectedHavenDisplay = document.getElementById('selectedHavenDisplay');

        if (selectedHavenId) {
            selectedHavenId.value = havenId;
            window.bookingSystem.selectedHaven = havenId;
        }

        if (selectedHavenDisplay) {
            selectedHavenDisplay.textContent = `${havenData[havenId].name} - ${havenData[havenId].tower}`;
        }

        // If coming from booking search with dates, pre-populate dates
        if (hasSearchParams) {
            // Pre-fill the booking form with search parameters
            if (params.checkin) {
                const checkInDateInput = document.getElementById('checkInDate');
                if (checkInDateInput) checkInDateInput.value = params.checkin;
            }
            if (params.checkout) {
                const checkOutDateInput = document.getElementById('checkOutDate');
                if (checkOutDateInput) checkOutDateInput.value = params.checkout;
            }
            if (params.checkinTime) {
                const checkInTimeInput = document.getElementById('checkInTime');
                if (checkInTimeInput) checkInTimeInput.value = params.checkinTime;
            }
            if (params.checkoutTime) {
                const checkOutTimeInput = document.getElementById('checkOutTime');
                if (checkOutTimeInput) checkOutTimeInput.value = params.checkoutTime;
            }
            if (params.stayType) {
                const stayTypeSelect = document.getElementById('bookingStayType');
                if (stayTypeSelect) stayTypeSelect.value = params.stayType;
            }
        }

        // Open the modal
        window.bookingSystem.openBookingModal();
    } else {
        console.error('Booking system not loaded');
    }
}

// Map variables
let map = null;
let markers = [];

// MPlace South Triangle coordinates on Mother Ignacia Ave, Diliman (Quezon City, Philippines)
const MPLACE_COORDINATES = {
    towerA: [14.6386, 121.0318], // MPlace Tower A coordinates on Mother Ignacia Ave, Diliman
    towerD: [14.6386, 121.0318], // MPlace Tower D coordinates (same as Tower A)
    center: [14.6386, 121.0318]  // Center point - MPlace South Triangle, Mother Ignacia Ave, Diliman
};

// Initialize interactive map
function initializeMap() {
    try {
        // Remove loading indicator
        const loadingElement = document.getElementById('mapLoading');
        if (loadingElement) {
            loadingElement.style.display = 'none';
        }
        
        // Initialize map centered on MPlace Towers
        map = L.map('mapView', {
            center: MPLACE_COORDINATES.center,
            zoom: 16,
            zoomControl: true,
            scrollWheelZoom: false // Disable scroll zoom for better UX
        });
        
        // Add tile layer (using OpenStreetMap)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(map);
        
        // Add custom controls
        map.scrollWheelZoom.enable();
        
        // Add markers for available havens
        addHavenMarkers();
        
    } catch (error) {
        console.error('Error initializing map:', error);
        // Show fallback content
        document.getElementById('mapView').innerHTML = `
            <div class="h-full flex items-center justify-center bg-gray-100 text-gray-500">
                <div class="text-center">
                    <i class="fas fa-map-marker-alt text-4xl mb-2"></i>
                    <p>Map unavailable</p>
                    <p class="text-xs">MPlace South Triangle<br>Mother Ignacia Ave, Diliman<br>Quezon City</p>
                </div>
            </div>
        `;
    }
}

// Add markers for havens on the map
function addHavenMarkers() {
    if (!map) return;

    // Clear existing markers
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];

    const params = getURLParams();
    const availableHavens = filterHavens(params);

    // Update location text dynamically based on filtered havens
    if (availableHavens.length === 1) {
        const haven = havenData[availableHavens[0]];
        if (haven) {
            document.getElementById('locationName').textContent = `${haven.name} - ${haven.tower}`;
            document.getElementById('locationAddress').textContent = `Floor ${haven.floor}, MPlace South Triangle, Mother Ignacia Ave, Diliman, Quezon City`;
        }
    } else {
        document.getElementById('locationName').textContent = 'MPlace South Triangle';
        document.getElementById('locationAddress').textContent = 'Mother Ignacia Ave, Diliman, Quezon City';
    }
    
    availableHavens.forEach(havenId => {
        const haven = havenData[havenId];
        if (!haven) return;
        
        // Determine coordinates based on tower
        // Use fixed offset (same as Haven 9) so all havens appear at same MPlace location
        let coordinates;
        const fixedOffset = 0.0009; // Same offset as Haven 9 (correct location)
        if (haven.tower === 'Tower A') {
            coordinates = [
                MPLACE_COORDINATES.towerA[0] + fixedOffset,
                MPLACE_COORDINATES.towerA[1] + fixedOffset
            ];
        } else {
            // Tower D - use same fixed offset
            coordinates = [
                MPLACE_COORDINATES.towerD[0] + fixedOffset,
                MPLACE_COORDINATES.towerD[1] + fixedOffset
            ];
        }
        
        // Create custom icon
        const customIcon = L.divIcon({
            className: 'custom-marker',
            html: havenId,
            iconSize: [30, 30],
            iconAnchor: [15, 15],
            popupAnchor: [0, -15]
        });
        
        // Calculate price for popup
        const price = calculatePrice(havenId, params.checkin, params.stayType);
        
        // Create marker
        const marker = L.marker(coordinates, { icon: customIcon })
            .bindPopup(`
                <div class="text-center min-w-[200px]">
                    <img src="${haven.image}" alt="${haven.name}" 
                         class="w-full h-24 object-cover rounded-lg mb-2"
                         onerror="this.src='${haven.fallbackImage}'">
                    <h4 class="font-bold text-gray-800 mb-1">${haven.name}</h4>
                    <p class="text-sm text-gray-600 mb-2">${haven.view} • ${haven.floor}</p>
                    <div class="text-lg font-bold text-amber-600 mb-2">₱${price.toLocaleString()}</div>
                    <div class="flex flex-wrap gap-1 mb-3">
                        ${haven.amenities.slice(0, 3).map(amenity => 
                            `<span class="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">${amenity}</span>`
                        ).join('')}
                        ${haven.amenities.length > 3 ? '<span class="text-xs text-gray-500">+more</span>' : ''}
                    </div>
                    <button onclick="selectHaven('${havenId}')" 
                            class="bg-gradient-to-r from-amber-500 to-yellow-500 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:shadow-lg transition">
                        Select Haven
                    </button>
                </div>
            `, {
                maxWidth: 250,
                className: 'custom-popup'
            });
        
        // Add click event to highlight corresponding card
        marker.on('click', function() {
            // Scroll to and highlight the corresponding haven card
            highlightHavenCard(havenId);
        });
        
        marker.addTo(map);
        markers.push(marker);
    });
    
    // Fit map to show all markers if there are any
    if (markers.length > 0) {
        const group = new L.featureGroup(markers);
        map.fitBounds(group.getBounds().pad(0.1));
    }
}

// Highlight haven card when marker is clicked
function highlightHavenCard(havenId) {
    // Remove previous highlights
    document.querySelectorAll('.haven-card').forEach(card => {
        card.classList.remove('ring-4', 'ring-amber-500', 'ring-opacity-50');
    });
    
    // Find and highlight the corresponding card
    const cards = document.querySelectorAll('.haven-card');
    const havenIds = Object.keys(havenData);
    const cardIndex = havenIds.indexOf(havenId);
    
    if (cardIndex >= 0 && cards[cardIndex]) {
        const card = cards[cardIndex];
        card.classList.add('ring-4', 'ring-amber-500', 'ring-opacity-50');
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Remove highlight after 3 seconds
        setTimeout(() => {
            card.classList.remove('ring-4', 'ring-amber-500', 'ring-opacity-50');
        }, 3000);
    }
}


// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    try {
        // Load haven data from database API
        const apiHavens = await loadHavensFromAPI();
        havenData = convertAPIToDisplayData(apiHavens);

        const params = getURLParams();
        const availableHavens = filterHavens(params);

        // Update page title based on haven
        if (params.haven && availableHavens.length === 1) {
            const haven = havenData[params.haven];
            if (haven) {
                document.title = `Haven ${params.haven} - Staycation Haven`;
            }
        }

        // Update search summary
        updateSearchSummary(params);

        // Show results
        const resultsContainer = document.getElementById('havenResults');
        const noResults = document.getElementById('noResults');
        const resultsCount = document.getElementById('resultsCount');

        if (availableHavens.length > 0) {
            resultsContainer.innerHTML = availableHavens
                .map(havenId => createHavenCard(havenId, params))
                .join('');
            noResults.classList.add('hidden');
            resultsCount.textContent = availableHavens.length;

            // LAZY LOAD photo grids - only when visible!
            setTimeout(() => {
                setupLazyLoadingForResults(availableHavens);
            }, 100);
        } else {
            resultsContainer.innerHTML = '';
            noResults.classList.remove('hidden');
            resultsCount.textContent = 0;
        }

        // Initialize the interactive map
        setTimeout(initializeMap, 100); // Small delay to ensure DOM is ready

    } catch (error) {
        console.error('❌ Error initializing results page:', error);
        // Show error message instead of fallback data
        const resultsContainer = document.getElementById('havenResults');
        const noResults = document.getElementById('noResults');
        const resultsCount = document.getElementById('resultsCount');

        resultsContainer.innerHTML = '';
        noResults.classList.remove('hidden');
        resultsCount.textContent = 0;

        // Update the no results message to indicate database error
        const noResultsDiv = document.getElementById('noResults');
        if (noResultsDiv) {
            noResultsDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-gray-300 text-6xl mb-4"></i>
                <h3 class="text-xl font-semibold text-gray-600 mb-2">Unable to Load Havens</h3>
                <p class="text-gray-500 mb-6">There was an error connecting to the database. Please try again later.</p>
                <a href="index.html" class="bg-gradient-to-r from-amber-500 to-yellow-500 text-white px-6 py-3 rounded-lg hover:shadow-lg transition">
                    Back to Search
                </a>
            `;
        }

        setTimeout(initializeMap, 100);
    }
});

// Photo Gallery Functions
function openPhotoGallery(havenId) {
    // Navigate to photo gallery page
    window.location.href = `photo-gallery.html?haven=${havenId}`;
}

/**
 * LAZY LOADING for Results Page
 * Only loads images when haven cards become visible!
 */
function setupLazyLoadingForResults(availableHavens) {
    const observerOptions = {
        root: null,
        rootMargin: '100px', // Start loading 100px before visible
        threshold: 0.1
    };

    const cardObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const card = entry.target;
                const havenId = card.dataset.havenId;

                if (havenId) {
                    const photoGridId = `photoGrid_${havenId}`;
                    console.log(`🖼️ Loading images for Haven ${havenId}...`);
                    loadHavenPhotoGrid(havenId, photoGridId);
                    observer.unobserve(card); // Stop observing after loading
                }
            }
        });
    }, observerOptions);

    // Observe all haven cards
    const havenCards = document.querySelectorAll('.haven-card');
    havenCards.forEach((card, index) => {
        const havenId = availableHavens[index];
        card.dataset.havenId = havenId;
        cardObserver.observe(card);
    });

    console.log(`🚀 Lazy loading initialized for ${havenCards.length} haven cards on results page`);
}