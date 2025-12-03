<?php
/**
 * Test Partner Profit Tracker
 *
 * This script tests the partner profit tracking functionality by:
 * 1. Setting up test data (partner and havens)
 * 2. Creating sample bookings and payments
 * 3. Testing the profit API endpoints
 */

require_once __DIR__ . '/php/config/database_mysql.php';

echo "<!DOCTYPE html>
<html lang='en'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Partner Profit Tracker Test</title>
    <script src='https://cdn.tailwindcss.com'></script>
    <link rel='stylesheet' href='https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css'>
</head>
<body class='bg-gray-100 p-8'>
    <div class='max-w-6xl mx-auto'>
        <h1 class='text-3xl font-bold mb-6 text-gray-800'>
            <i class='fas fa-chart-line text-green-500 mr-2'></i>
            Partner Profit Tracker Test
        </h1>";

$db = new MySQLCLI();
$results = [];

// ============================================
// STEP 1: Get Partner Information
// ============================================
echo "<div class='bg-white rounded-lg shadow p-6 mb-6'>
        <h2 class='text-xl font-bold mb-4 text-gray-700'>
            <i class='fas fa-user-tie text-blue-500 mr-2'></i>
            Step 1: Partner Information
        </h2>";

$partnerQuery = "SELECT * FROM users WHERE role = 'Partner' LIMIT 1";
$partner = $db->queryWithColumns($partnerQuery);

if ($partner && count($partner) > 0) {
    $partnerId = $partner[0]['id'];
    $partnerName = $partner[0]['full_name'];
    $partnerEmail = $partner[0]['email'];

    echo "<div class='bg-green-50 border border-green-200 rounded p-4 mb-4'>
            <p class='text-green-800'><strong>✓ Partner Found</strong></p>
            <ul class='mt-2 text-sm text-green-700'>
                <li><strong>ID:</strong> {$partnerId}</li>
                <li><strong>Name:</strong> {$partnerName}</li>
                <li><strong>Email:</strong> {$partnerEmail}</li>
            </ul>
          </div>";
} else {
    echo "<div class='bg-red-50 border border-red-200 rounded p-4'>
            <p class='text-red-800'><strong>✗ No Partner Found</strong></p>
            <p class='text-sm text-red-700 mt-2'>Please create a partner user first or run the setup below.</p>
          </div>";

    // Create a partner user
    echo "<div class='mt-4'>
            <h3 class='font-semibold mb-2'>Creating Test Partner...</h3>";

    $createPartnerQuery = "INSERT INTO users (email, password, full_name, phone, role, status)
                          VALUES ('testpartner@staycationhaven.com', '\$2y\$10\$AI6xyodkT7piMa30H0vnI.Qsnd6JofYlICcxI8rFtLlj0a1VNvCwq', 'Test Partner', '09123456789', 'Partner', 'active')";

    if ($db->execute($createPartnerQuery, [])) {
        $partnerId = $db->queryWithColumns("SELECT LAST_INSERT_ID() as id")[0]['id'];
        echo "<p class='text-green-600'>✓ Partner created with ID: {$partnerId}</p>";
    } else {
        echo "<p class='text-red-600'>✗ Failed to create partner</p>";
        exit;
    }
    echo "</div>";
}

echo "</div>";

// ============================================
// STEP 2: Check Partner's Havens
// ============================================
echo "<div class='bg-white rounded-lg shadow p-6 mb-6'>
        <h2 class='text-xl font-bold mb-4 text-gray-700'>
            <i class='fas fa-building text-purple-500 mr-2'></i>
            Step 2: Partner's Havens
        </h2>";

$havensQuery = "SELECT * FROM havens WHERE owner_id = ?";
$havens = $db->queryWithColumns($havensQuery, [$partnerId]);

if ($havens && count($havens) > 0) {
    echo "<div class='bg-green-50 border border-green-200 rounded p-4 mb-4'>
            <p class='text-green-800'><strong>✓ Found " . count($havens) . " Haven(s)</strong></p>
            <ul class='mt-2 text-sm text-green-700 space-y-1'>";

    foreach ($havens as $haven) {
        echo "<li>• <strong>{$haven['name']}</strong> (ID: {$haven['id']})</li>";
    }

    echo "</ul></div>";
} else {
    echo "<div class='bg-yellow-50 border border-yellow-200 rounded p-4 mb-4'>
            <p class='text-yellow-800'><strong>⚠ No Havens Assigned to Partner</strong></p>
            <p class='text-sm text-yellow-700 mt-2'>Assigning available havens to the partner...</p>
          </div>";

    // Assign some havens to the partner
    $availableHavens = $db->queryWithColumns("SELECT id, name FROM havens WHERE (owner_id IS NULL OR owner_id = 0) LIMIT 2");

    if ($availableHavens && count($availableHavens) > 0) {
        foreach ($availableHavens as $haven) {
            $updateQuery = "UPDATE havens SET owner_id = ?, owner_name = ? WHERE id = ?";
            $db->execute($updateQuery, [$partnerId, $partnerName, $haven['id']]);
            echo "<p class='text-green-600'>✓ Assigned {$haven['name']} to partner</p>";
        }

        // Re-fetch havens
        $havens = $db->queryWithColumns($havensQuery, [$partnerId]);
    } else {
        echo "<p class='text-red-600'>✗ No available havens to assign</p>";
    }
}

echo "</div>";

// ============================================
// STEP 3: Check Bookings and Payments
// ============================================
echo "<div class='bg-white rounded-lg shadow p-6 mb-6'>
        <h2 class='text-xl font-bold mb-4 text-gray-700'>
            <i class='fas fa-calendar-check text-amber-500 mr-2'></i>
            Step 3: Bookings & Payments
        </h2>";

if ($havens && count($havens) > 0) {
    $havenIds = array_column($havens, 'id');
    $havenIdsStr = implode(',', $havenIds);

    // Check bookings
    $bookingsQuery = "SELECT COUNT(*) as count FROM bookings WHERE haven_id IN ($havenIdsStr)";
    $bookingsResult = $db->queryWithColumns($bookingsQuery);
    $bookingsCount = ($bookingsResult && isset($bookingsResult[0]['count'])) ? $bookingsResult[0]['count'] : 0;

    // Check payments
    $paymentsQuery = "
        SELECT COUNT(*) as count, COALESCE(SUM(p.amount), 0) as total
        FROM payments p
        JOIN bookings b ON p.booking_id = b.id
        WHERE b.haven_id IN ($havenIdsStr) AND p.status = 'verified'
    ";
    $paymentsResult = $db->queryWithColumns($paymentsQuery);
    $paymentsData = ($paymentsResult && isset($paymentsResult[0])) ? $paymentsResult[0] : ['count' => 0, 'total' => 0];

    $totalAmount = isset($paymentsData['total']) ? $paymentsData['total'] : 0;
    $paymentCount = isset($paymentsData['count']) ? $paymentsData['count'] : 0;

    echo "<div class='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <div class='bg-blue-50 border border-blue-200 rounded p-4'>
                <p class='text-blue-800 font-semibold'>Total Bookings</p>
                <p class='text-3xl font-bold text-blue-600 mt-2'>{$bookingsCount}</p>
            </div>
            <div class='bg-green-50 border border-green-200 rounded p-4'>
                <p class='text-green-800 font-semibold'>Verified Payments</p>
                <p class='text-3xl font-bold text-green-600 mt-2'>₱" . number_format($totalAmount, 2) . "</p>
                <p class='text-sm text-green-700 mt-1'>{$paymentCount} payment(s)</p>
            </div>
          </div>";

    // Create sample test data if none exists
    if ($bookingsCount == 0) {
        echo "<div class='mt-4 bg-yellow-50 border border-yellow-200 rounded p-4'>
                <p class='text-yellow-800 font-semibold'>Creating Sample Test Data...</p>";

        // Get a guest user
        $guestQuery = "SELECT id FROM users WHERE email LIKE '%@gmail.com' LIMIT 1";
        $guestResult = $db->queryWithColumns($guestQuery);
        $userId = ($guestResult && isset($guestResult[0]['id'])) ? $guestResult[0]['id'] : 1;

        // Create sample bookings for today and this month
        $testBookings = [
            [
                'date' => date('Y-m-d'),
                'amount' => 2500.00,
                'label' => 'Today'
            ],
            [
                'date' => date('Y-m-01'), // First day of this month
                'amount' => 3500.00,
                'label' => 'Start of Month'
            ],
            [
                'date' => date('Y-m-15'), // Mid month
                'amount' => 1999.00,
                'label' => 'Mid Month'
            ]
        ];

        foreach ($testBookings as $index => $testBooking) {
            $havenId = $havens[0]['id']; // Use first haven

            $checkIn = $testBooking['date'];
            $checkOut = date('Y-m-d', strtotime($checkIn . ' +1 day'));
            $bookingIdStr = 'TEST' . date('Ymd') . sprintf('%04d', $index + 1);

            // Create booking with all required fields
            $bookingQuery = "INSERT INTO bookings (
                booking_id, user_id, haven_id, guest_name, guest_email, guest_phone,
                check_in_date, check_in_time, check_out_date, check_out_time,
                duration_type, guest_count, base_amount, total_amount, downpayment,
                remaining_balance, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

            $db->execute($bookingQuery, [
                $bookingIdStr,
                $userId,
                $havenId,
                'Test Guest',
                'test@guest.com',
                '09123456789',
                $checkIn,
                '14:00:00',
                $checkOut,
                '11:00:00',
                '21h',
                2,
                $testBooking['amount'],
                $testBooking['amount'],
                500.00,
                $testBooking['amount'] - 500.00,
                'approved',
                $testBooking['date'] . ' 12:00:00'
            ]);

            $bookingIdResult = $db->queryWithColumns("SELECT LAST_INSERT_ID() as id");
            $bookingId = ($bookingIdResult && isset($bookingIdResult[0]['id'])) ? $bookingIdResult[0]['id'] : null;

            if (!$bookingId) continue;

            // Create payment
            $paymentQuery = "INSERT INTO payments (booking_id, amount, payment_type, status, verified_at)
                            VALUES (?, ?, 'downpayment', 'verified', ?)";

            $db->execute($paymentQuery, [
                $bookingId,
                $testBooking['amount'],
                $testBooking['date'] . ' 14:00:00'
            ]);

            echo "<p class='text-green-600 text-sm mt-1'>✓ Created test booking for {$testBooking['label']} - ₱" . number_format($testBooking['amount'], 2) . "</p>";
        }

        echo "</div>";
    }
} else {
    echo "<p class='text-red-600'>No havens available to check bookings</p>";
}

echo "</div>";

// ============================================
// STEP 4: Test Profit API Endpoints
// ============================================
echo "<div class='bg-white rounded-lg shadow p-6 mb-6'>
        <h2 class='text-xl font-bold mb-4 text-gray-700'>
            <i class='fas fa-code text-red-500 mr-2'></i>
            Step 4: API Testing
        </h2>";

// Test profit_stats endpoint
echo "<h3 class='font-semibold text-gray-700 mb-3'>Testing: /php/api/partner_dashboard.php?action=profit_stats</h3>";

$apiUrl = "http://" . $_SERVER['HTTP_HOST'] . "/php/api/partner_dashboard.php?action=profit_stats&partner_id={$partnerId}";
$ch = curl_init($apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);

$data = json_decode($response, true);

if ($data && isset($data['success']) && $data['success']) {
    $stats = $data['data'];

    echo "<div class='bg-green-50 border border-green-200 rounded p-4 mb-4'>
            <p class='text-green-800 font-semibold mb-3'>✓ API Response Successful</p>
            <div class='grid grid-cols-2 md:grid-cols-4 gap-4 text-sm'>
                <div>
                    <p class='text-gray-600'>Today's Profit</p>
                    <p class='text-lg font-bold text-green-600'>₱" . number_format($stats['todayProfit'], 2) . "</p>
                </div>
                <div>
                    <p class='text-gray-600'>Month Profit</p>
                    <p class='text-lg font-bold text-blue-600'>₱" . number_format($stats['monthProfit'], 2) . "</p>
                </div>
                <div>
                    <p class='text-gray-600'>Total Profit</p>
                    <p class='text-lg font-bold text-purple-600'>₱" . number_format($stats['totalProfit'], 2) . "</p>
                </div>
                <div>
                    <p class='text-gray-600'>Haven Count</p>
                    <p class='text-lg font-bold text-amber-600'>{$stats['havenCount']}</p>
                </div>
            </div>
          </div>";

    // Show profit per haven
    if (isset($stats['profitPerHaven']) && count($stats['profitPerHaven']) > 0) {
        echo "<div class='mt-4'>
                <p class='font-semibold mb-2'>Profit Per Haven:</p>
                <div class='space-y-2'>";

        foreach ($stats['profitPerHaven'] as $haven) {
            $havenName = isset($haven['name']) ? $haven['name'] : 'Unknown Haven';
            $havenProfit = isset($haven['profit']) ? $haven['profit'] : 0;

            echo "<div class='flex justify-between items-center bg-gray-50 rounded p-3'>
                    <span class='text-gray-700'>{$havenName}</span>
                    <span class='font-semibold text-green-600'>₱" . number_format($havenProfit, 2) . "</span>
                  </div>";
        }

        echo "</div></div>";
    }

    // Show monthly trend
    if (isset($stats['monthlyTrend'])) {
        echo "<div class='mt-4'>
                <p class='font-semibold mb-2'>Monthly Trend:</p>
                <div class='flex space-x-2'>";

        foreach ($stats['monthlyTrend']['months'] as $index => $month) {
            $amount = $stats['monthlyTrend']['data'][$index];
            echo "<div class='flex-1 bg-blue-50 rounded p-2 text-center'>
                    <p class='text-xs text-gray-600'>{$month}</p>
                    <p class='text-sm font-semibold text-blue-600'>₱" . number_format($amount, 0) . "</p>
                  </div>";
        }

        echo "</div></div>";
    }
} else {
    echo "<div class='bg-red-50 border border-red-200 rounded p-4'>
            <p class='text-red-800'><strong>✗ API Error</strong></p>
            <pre class='mt-2 text-xs text-red-700 overflow-x-auto'>" . htmlspecialchars($response) . "</pre>
          </div>";
}

// Test profit_breakdown endpoint
echo "<h3 class='font-semibold text-gray-700 mb-3 mt-6'>Testing: /php/api/partner_dashboard.php?action=profit_breakdown</h3>";

$apiUrl = "http://" . $_SERVER['HTTP_HOST'] . "/php/api/partner_dashboard.php?action=profit_breakdown&partner_id={$partnerId}";
$ch = curl_init($apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);

$data = json_decode($response, true);

if ($data && isset($data['success']) && $data['success']) {
    $breakdown = $data['data'];

    echo "<div class='bg-green-50 border border-green-200 rounded p-4'>
            <p class='text-green-800 font-semibold mb-3'>✓ API Response Successful</p>
            <div class='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                    <p class='font-semibold text-gray-700 mb-2'>Today's Breakdown</p>
                    <div class='space-y-1 text-sm'>
                        <div class='flex justify-between'>
                            <span>Downpayments:</span>
                            <span class='font-semibold'>₱" . number_format($breakdown['today']['downpayments'], 2) . "</span>
                        </div>
                        <div class='flex justify-between'>
                            <span>Collections:</span>
                            <span class='font-semibold'>₱" . number_format($breakdown['today']['collections'], 2) . "</span>
                        </div>
                        <div class='flex justify-between border-t pt-1'>
                            <span class='font-semibold'>Total:</span>
                            <span class='font-bold text-green-600'>₱" . number_format($breakdown['today']['total'], 2) . "</span>
                        </div>
                    </div>
                </div>
                <div>
                    <p class='font-semibold text-gray-700 mb-2'>This Month's Breakdown</p>
                    <div class='space-y-1 text-sm'>
                        <div class='flex justify-between'>
                            <span>Downpayments:</span>
                            <span class='font-semibold'>₱" . number_format($breakdown['month']['downpayments'], 2) . "</span>
                        </div>
                        <div class='flex justify-between'>
                            <span>Collections:</span>
                            <span class='font-semibold'>₱" . number_format($breakdown['month']['collections'], 2) . "</span>
                        </div>
                        <div class='flex justify-between border-t pt-1'>
                            <span class='font-semibold'>Total:</span>
                            <span class='font-bold text-blue-600'>₱" . number_format($breakdown['month']['total'], 2) . "</span>
                        </div>
                    </div>
                </div>
            </div>
          </div>";
} else {
    echo "<div class='bg-red-50 border border-red-200 rounded p-4'>
            <p class='text-red-800'><strong>✗ API Error</strong></p>
            <pre class='mt-2 text-xs text-red-700 overflow-x-auto'>" . htmlspecialchars($response) . "</pre>
          </div>";
}

echo "</div>";

// ============================================
// STEP 5: Link to Partner Dashboard
// ============================================
echo "<div class='bg-gradient-to-r from-green-500 to-blue-500 rounded-lg shadow p-6 text-white'>
        <h2 class='text-xl font-bold mb-4'>
            <i class='fas fa-rocket mr-2'></i>
            Test Complete! Ready to View Dashboard
        </h2>
        <p class='mb-4'>The profit tracker has been set up and tested. You can now view the partner dashboard.</p>
        <div class='space-y-2'>
            <p class='text-sm opacity-90'><strong>Partner Login:</strong></p>
            <ul class='text-sm opacity-90 ml-4'>
                <li>• Email: {$partnerEmail}</li>
                <li>• Password: password (default)</li>
            </ul>
        </div>
        <div class='mt-4 space-x-3'>
            <a href='admin/partner-dashboard.html' class='inline-block bg-white text-green-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition'>
                <i class='fas fa-chart-line mr-2'></i>View Partner Dashboard
            </a>
            <a href='login.html' class='inline-block bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition'>
                <i class='fas fa-sign-in-alt mr-2'></i>Login as Partner
            </a>
        </div>
      </div>";

echo "    </div>
</body>
</html>";
?>
