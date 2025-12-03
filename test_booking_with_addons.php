<?php
/**
 * Test creating a booking with add-ons
 */

$host = 'localhost';
$dbname = 'staycation_haven';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Sample booking data with add-ons
    $bookingId = 'BK' . rand(1000, 9999);
    $addOns = [
        ['name' => 'Pool Pass', 'price' => 150, 'quantity' => 2],
        ['name' => 'Towels', 'price' => 50, 'quantity' => 3],
        ['name' => 'Bath Robe', 'price' => 100, 'quantity' => 1]
    ];
    $addOnsJson = json_encode($addOns);

    $query = "INSERT INTO bookings (
        booking_id, user_id, haven_id, guest_name, guest_email, guest_phone,
        check_in_date, check_in_time, check_out_date, check_out_time,
        duration_type, guest_count, base_amount, extra_guest_fee,
        security_deposit, total_amount, downpayment, remaining_balance,
        special_requests, payment_proof, add_ons, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

    $stmt = $pdo->prepare($query);
    $result = $stmt->execute([
        $bookingId,
        1, // user_id
        1, // haven_id
        'Test Guest',
        'test@example.com',
        '1234567890',
        date('Y-m-d', strtotime('+1 day')),
        '14:00',
        date('Y-m-d', strtotime('+2 days')),
        '12:00',
        '6h',
        2,
        999.00,
        0.00,
        1000.00,
        999.00,
        500.00,
        499.00,
        'Test booking with add-ons',
        null,
        $addOnsJson,
        'approved'
    ]);

    if ($result) {
        echo "<h2 style='color: green;'>✅ Test booking created successfully!</h2>";
        echo "<p><strong>Booking ID:</strong> {$bookingId}</p>";
        echo "<p><strong>Guest Name:</strong> Test Guest</p>";
        echo "<p><strong>Status:</strong> Approved</p>";
        echo "<p><strong>Add-ons JSON:</strong> {$addOnsJson}</p>";

        // Verify the booking was saved
        $checkQuery = "SELECT booking_id, guest_name, add_ons FROM bookings WHERE booking_id = ?";
        $checkStmt = $pdo->prepare($checkQuery);
        $checkStmt->execute([$bookingId]);
        $booking = $checkStmt->fetch(PDO::FETCH_ASSOC);

        if ($booking) {
            echo "<h3>Verification:</h3>";
            echo "<p><strong>Retrieved Booking ID:</strong> {$booking['booking_id']}</p>";
            echo "<p><strong>Retrieved Guest Name:</strong> {$booking['guest_name']}</p>";
            echo "<p><strong>Retrieved Add-ons:</strong> {$booking['add_ons']}</p>";

            $decodedAddons = json_decode($booking['add_ons'], true);
            if (is_array($decodedAddons)) {
                echo "<h4>Decoded Add-ons:</h4><ul>";
                foreach ($decodedAddons as $addon) {
                    echo "<li>{$addon['name']} - ₱{$addon['price']} x {$addon['quantity']} = ₱" . ($addon['price'] * $addon['quantity']) . "</li>";
                }
                echo "</ul>";
            }
        }
    } else {
        echo "<h2 style='color: red;'>❌ Failed to create booking</h2>";
    }

    echo "<br><br><p><a href='admin/csr-dashboard.html'>Go to CSR Dashboard and view booking {$bookingId}</a></p>";

} catch (PDOException $e) {
    echo "<h2 style='color: red;'>❌ Error</h2>";
    echo "<p>" . $e->getMessage() . "</p>";
}
?>
