// Marketing Dashboard Functions

let currentCampaignId = null;

// Chart instances storage
let roasChart = null;
let spendRevenueChart = null;
let marketingChartsInitialized = false;

// Disable Chart.js global resize observer to prevent loops
if (typeof Chart !== 'undefined' && Chart.defaults) {
    Chart.defaults.responsive = false;
    Chart.defaults.maintainAspectRatio = false;
    Chart.defaults.animation = false;
}

// Initialize marketing dashboard
document.addEventListener('DOMContentLoaded', function() {
    // No authentication check needed - user is already authenticated from owner dashboard
    // Just initialize the page directly

    // Add delay to ensure DOM is fully ready
    setTimeout(() => {
        // Initialize dashboard
        loadMarketingData();
        generateAIInsights();
        initializeCharts();
        setupEventListeners();
    }, 100);
});

// Cleanup charts on page unload
window.addEventListener('beforeunload', function() {
    destroyMarketingCharts();
});

// Function to destroy marketing charts and reset flags
function destroyMarketingCharts() {
    if (roasChart) {
        roasChart.destroy();
        roasChart = null;
    }
    if (spendRevenueChart) {
        spendRevenueChart.destroy();
        spendRevenueChart = null;
    }
    marketingChartsInitialized = false;
    console.log('Marketing charts destroyed');
}

// Setup event listeners
function setupEventListeners() {
    // Platform filter
    document.getElementById('platformFilter').addEventListener('change', function() {
        loadCampaignsTable();
    });
    
    // Add campaign form
    document.getElementById('addCampaignForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addNewCampaign(this);
    });
}

// Load marketing data
function loadMarketingData() {
    const finances = StaycationData.loadData('finances') || { marketing: [] };
    const marketing = finances.marketing || [];
    
    // Calculate totals
    const totalSpend = marketing.reduce((sum, m) => sum + m.spend, 0);
    const totalRevenue = marketing.reduce((sum, m) => sum + m.revenue, 0);
    const averageRoas = totalSpend > 0 ? (totalRevenue / totalSpend) : 0;
    const activeCampaigns = marketing.length;
    
    // Update stats
    document.getElementById('totalSpend').textContent = StaycationData.formatCurrency(totalSpend);
    document.getElementById('totalRevenue').textContent = StaycationData.formatCurrency(totalRevenue);
    document.getElementById('averageRoas').textContent = averageRoas.toFixed(1) + 'x';
    document.getElementById('activeCampaigns').textContent = activeCampaigns;
    
    // Load campaigns table
    loadCampaignsTable();
}

// Load campaigns table
function loadCampaignsTable() {
    const finances = StaycationData.loadData('finances') || { marketing: [] };
    const marketing = finances.marketing || [];
    const platformFilter = document.getElementById('platformFilter').value;
    
    const filteredCampaigns = platformFilter ? 
        marketing.filter(m => m.platform === platformFilter) : marketing;
    
    const tableBody = document.getElementById('campaignsTable');
    tableBody.innerHTML = '';
    
    filteredCampaigns.forEach(campaign => {
        const roasClass = campaign.roas >= 3 ? 'text-green-400' : 
                         campaign.roas >= 1.5 ? 'text-yellow-400' : 'text-red-400';
        
        const statusClass = campaign.roas >= 3 ? 'status-approved' : 
                           campaign.roas >= 1.5 ? 'status-pending' : 'status-rejected';
        
        const status = campaign.roas >= 3 ? 'Excellent' : 
                      campaign.roas >= 1.5 ? 'Good' : 'Needs Attention';
        
        const row = document.createElement('tr');
        row.className = 'hover:bg-slate-700/50';
        row.innerHTML = `
            <td class="p-4 text-white">${campaign.campaign}</td>
            <td class="p-4 text-slate-300">${campaign.platform}</td>
            <td class="p-4 text-white">${StaycationData.formatCurrency(campaign.spend)}</td>
            <td class="p-4 text-white">${StaycationData.formatCurrency(campaign.revenue)}</td>
            <td class="p-4 ${roasClass} font-semibold">${campaign.roas.toFixed(1)}x</td>
            <td class="p-4">
                <span class="${statusClass} px-3 py-1 rounded-full text-xs font-semibold">${status}</span>
            </td>
            <td class="p-4">
                <button onclick="viewCampaignDetails('${campaign.id}')" 
                        class="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition">
                    <i class="fas fa-eye mr-1"></i>View
                </button>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

// Generate AI insights
function generateAIInsights() {
    const finances = StaycationData.loadData('finances') || { marketing: [] };
    const marketing = finances.marketing || [];
    
    const insights = [];
    
    // ROAS Analysis
    const highPerformers = marketing.filter(m => m.roas > 3);
    const lowPerformers = marketing.filter(m => m.roas < 1.5);
    
    if (highPerformers.length > 0) {
        insights.push({
            type: 'success',
            icon: 'fa-rocket',
            title: 'Scale Opportunity',
            message: `${highPerformers.length} campaign(s) with ROAS > 3.0. Consider increasing budget for: ${highPerformers[0].campaign}`,
            action: 'Scale Budget'
        });
    }
    
    if (lowPerformers.length > 0) {
        insights.push({
            type: 'warning',
            icon: 'fa-exclamation-triangle',
            title: 'Optimization Needed',
            message: `${lowPerformers.length} campaign(s) with ROAS < 1.5. Review creative and targeting for: ${lowPerformers[0].campaign}`,
            action: 'Optimize Creative'
        });
    }
    
    // Platform Performance
    const platformPerformance = {};
    marketing.forEach(m => {
        if (!platformPerformance[m.platform]) {
            platformPerformance[m.platform] = { spend: 0, revenue: 0, count: 0 };
        }
        platformPerformance[m.platform].spend += m.spend;
        platformPerformance[m.platform].revenue += m.revenue;
        platformPerformance[m.platform].count += 1;
    });
    
    const bestPlatform = Object.entries(platformPerformance)
        .map(([platform, data]) => ({
            platform,
            roas: data.revenue / data.spend
        }))
        .sort((a, b) => b.roas - a.roas)[0];
    
    if (bestPlatform) {
        insights.push({
            type: 'info',
            icon: 'fa-chart-line',
            title: 'Top Platform',
            message: `${bestPlatform.platform} is your best performing platform with ${bestPlatform.roas.toFixed(1)}x ROAS`,
            action: 'Increase Investment'
        });
    }
    
    // Seasonal insights
    insights.push({
        type: 'tip',
        icon: 'fa-lightbulb',
        title: 'Timing Optimization',
        message: 'Weekend campaigns typically perform 15% better for staycations. Consider scheduling more ads on Friday-Sunday.',
        action: 'Schedule Weekend Ads'
    });
    
    // Render insights
    const insightsDiv = document.getElementById('aiInsights');
    insightsDiv.innerHTML = '';
    
    insights.forEach(insight => {
        const typeColors = {
            success: 'border-green-500 bg-green-500/10',
            warning: 'border-yellow-500 bg-yellow-500/10',
            info: 'border-blue-500 bg-blue-500/10',
            tip: 'border-purple-500 bg-purple-500/10'
        };
        
        const iconColors = {
            success: 'text-green-400',
            warning: 'text-yellow-400',
            info: 'text-blue-400',
            tip: 'text-purple-400'
        };
        
        const insightCard = document.createElement('div');
        insightCard.className = `border-l-4 ${typeColors[insight.type]} rounded-lg p-4`;
        insightCard.innerHTML = `
            <div class="flex items-start space-x-3">
                <i class="fas ${insight.icon} ${iconColors[insight.type]} text-xl mt-1"></i>
                <div class="flex-1">
                    <h4 class="font-semibold text-white mb-1">${insight.title}</h4>
                    <p class="text-slate-300 text-sm mb-3">${insight.message}</p>
                    <button class="bg-slate-700 hover:bg-slate-600 text-white px-3 py-1 rounded text-xs transition">
                        ${insight.action}
                    </button>
                </div>
            </div>
        `;
        insightsDiv.appendChild(insightCard);
    });
}

// Initialize charts
function initializeCharts() {
    // Prevent multiple initializations
    if (marketingChartsInitialized) {
        console.log('Marketing charts already initialized, skipping...');
        return;
    }
    
    try {
        // Destroy existing charts if they exist
        if (roasChart) {
            roasChart.destroy();
            roasChart = null;
        }
        if (spendRevenueChart) {
            spendRevenueChart.destroy();
            spendRevenueChart = null;
        }
        
        console.log('Initializing marketing charts...');
        
        const finances = StaycationData.loadData('finances') || { marketing: [] };
        const marketing = finances.marketing || [];
        
        // Check if canvas elements exist and set explicit sizes
        const roasCanvas = document.getElementById('roasChart');
        const spendRevenueCanvas = document.getElementById('spendRevenueChart');
        
        if (!roasCanvas || !spendRevenueCanvas) {
            console.error('Marketing chart canvas elements not found');
            return;
        }
        
        // Set explicit canvas sizes to prevent resize loops
        roasCanvas.style.width = '100%';
        roasCanvas.style.height = '300px';
        spendRevenueCanvas.style.width = '100%';
        spendRevenueCanvas.style.height = '300px';
    
    // ROAS Chart
    const roasCtx = roasCanvas.getContext('2d');
    roasChart = new Chart(roasCtx, {
        type: 'bar',
        data: {
            labels: marketing.map(m => m.campaign),
            datasets: [{
                label: 'ROAS',
                data: marketing.map(m => m.roas),
                backgroundColor: marketing.map(m => 
                    m.roas >= 3 ? '#10b981' : 
                    m.roas >= 1.5 ? '#f59e0b' : '#ef4444'
                ),
                borderWidth: 0
            }]
        },
        options: {
            responsive: false,
            maintainAspectRatio: false,
            animation: false,
            events: [],
            plugins: {
                legend: {
                    labels: {
                        color: '#e2e8f0'
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#94a3b8',
                        maxRotation: 45
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                },
                y: {
                    ticks: {
                        color: '#94a3b8',
                        callback: function(value) {
                            return value.toFixed(1) + 'x';
                        }
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                }
            }
        }
    });
    
    // Spend vs Revenue Chart
    const spendRevenueCtx = spendRevenueCanvas.getContext('2d');
    spendRevenueChart = new Chart(spendRevenueCtx, {
        type: 'line',
        data: {
            labels: marketing.map(m => m.campaign),
            datasets: [
                {
                    label: 'Spend',
                    data: marketing.map(m => m.spend),
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4
                },
                {
                    label: 'Revenue',
                    data: marketing.map(m => m.revenue),
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: false,
            maintainAspectRatio: false,
            animation: false,
            events: [],
            plugins: {
                legend: {
                    labels: {
                        color: '#e2e8f0'
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#94a3b8',
                        maxRotation: 45
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                },
                y: {
                    ticks: {
                        color: '#94a3b8',
                        callback: function(value) {
                            return '₱' + value.toLocaleString();
                        }
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                }
            }
        }
    });
    
        // Mark charts as initialized
        marketingChartsInitialized = true;
        console.log('Marketing charts initialized successfully');
        
    } catch (error) {
        console.error('Error initializing marketing charts:', error);
        marketingChartsInitialized = false;
    }
}

// Add new campaign
function addNewCampaign(form) {
    const formData = new FormData(form);
    
    const spend = parseFloat(formData.get('spend'));
    const revenue = parseFloat(formData.get('revenue'));
    const roas = spend > 0 ? revenue / spend : 0;
    
    const newCampaign = {
        id: 'M' + String(Date.now()).slice(-3),
        platform: formData.get('platform'),
        campaign: formData.get('campaignName'),
        spend: spend,
        revenue: revenue,
        roas: roas,
        date: formData.get('date')
    };
    
    // Load existing marketing data
    const finances = StaycationData.loadData('finances') || { marketing: [] };
    if (!finances.marketing) {
        finances.marketing = [];
    }
    finances.marketing.push(newCampaign);
    
    // Save updated data
    StaycationData.saveData('finances', finances);
    
    // Close modal and show success
    StaycationData.closeModal('addCampaignModal');
    showSuccess('Campaign added successfully!');
    
    // Reset form
    form.reset();
    
    // Refresh dashboard data without full page reload
    setTimeout(() => {
        loadMarketingData();
        generateAIInsights();
        // Only reinitialize if charts haven't been initialized
        if (!marketingChartsInitialized) {
            initializeCharts();
        }
    }, 1500);
}

// View campaign details
function viewCampaignDetails(campaignId) {
    const finances = StaycationData.loadData('finances') || { marketing: [] };
    const campaign = finances.marketing.find(m => m.id === campaignId);
    
    if (!campaign) return;
    
    currentCampaignId = campaignId;
    
    const detailsDiv = document.getElementById('campaignDetails');
    detailsDiv.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="space-y-4">
                <div>
                    <h4 class="text-slate-300 text-sm font-semibold mb-2">Campaign Information</h4>
                    <div class="bg-slate-700/50 rounded-lg p-4 space-y-2">
                        <p class="text-white"><strong>Name:</strong> ${campaign.campaign}</p>
                        <p class="text-white"><strong>Platform:</strong> ${campaign.platform}</p>
                        <p class="text-white"><strong>Date:</strong> ${StaycationData.formatDate(campaign.date)}</p>
                    </div>
                </div>
            </div>
            
            <div class="space-y-4">
                <div>
                    <h4 class="text-slate-300 text-sm font-semibold mb-2">Performance Metrics</h4>
                    <div class="bg-slate-700/50 rounded-lg p-4 space-y-2">
                        <p class="text-white"><strong>Spend:</strong> ${StaycationData.formatCurrency(campaign.spend)}</p>
                        <p class="text-white"><strong>Revenue:</strong> ${StaycationData.formatCurrency(campaign.revenue)}</p>
                        <p class="text-white"><strong>ROAS:</strong> <span class="${campaign.roas >= 3 ? 'text-green-400' : campaign.roas >= 1.5 ? 'text-yellow-400' : 'text-red-400'}">${campaign.roas.toFixed(2)}x</span></p>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="mt-6">
            <h4 class="text-slate-300 text-sm font-semibold mb-4">AI Recommendations</h4>
            <div class="space-y-3">
                ${generateCampaignRecommendations(campaign)}
            </div>
        </div>
    `;
    
    StaycationData.openModal('campaignDetailModal');
}

// Generate campaign-specific recommendations
function generateCampaignRecommendations(campaign) {
    const recommendations = [];
    
    if (campaign.roas > 3) {
        recommendations.push(`
            <div class="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                <div class="flex items-center">
                    <i class="fas fa-rocket text-green-400 mr-2"></i>
                    <span class="text-green-400 font-semibold">Scale Up</span>
                </div>
                <p class="text-slate-300 text-sm mt-1">This campaign is performing excellently. Consider increasing the budget by 25-50%.</p>
            </div>
        `);
    } else if (campaign.roas < 1.5) {
        recommendations.push(`
            <div class="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                <div class="flex items-center">
                    <i class="fas fa-exclamation-triangle text-red-400 mr-2"></i>
                    <span class="text-red-400 font-semibold">Needs Optimization</span>
                </div>
                <p class="text-slate-300 text-sm mt-1">ROAS is below target. Try new ad creatives, adjust targeting, or pause if performance doesn't improve.</p>
            </div>
        `);
    } else {
        recommendations.push(`
            <div class="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
                <div class="flex items-center">
                    <i class="fas fa-chart-line text-yellow-400 mr-2"></i>
                    <span class="text-yellow-400 font-semibold">Monitor & Optimize</span>
                </div>
                <p class="text-slate-300 text-sm mt-1">Performance is decent but could be improved. Test new ad variations and monitor closely.</p>
            </div>
        `);
    }
    
    // Platform-specific recommendations
    if (campaign.platform === 'Facebook Ads') {
        recommendations.push(`
            <div class="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                <div class="flex items-center">
                    <i class="fab fa-facebook text-blue-400 mr-2"></i>
                    <span class="text-blue-400 font-semibold">Facebook Tip</span>
                </div>
                <p class="text-slate-300 text-sm mt-1">Try targeting users interested in staycations, weekend getaways, and nearby travelers.</p>
            </div>
        `);
    }
    
    return recommendations.join('');
}

// Export functions for global access
window.Marketing = {
    addNewCampaign,
    viewCampaignDetails
};