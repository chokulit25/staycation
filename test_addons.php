<?php
/**
 * Add test add-ons data to a booking
 */

$host = 'localhost';
$dbname = 'staycation_haven';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Sample add-ons data
    $addOns = [
        ['name' => 'Pool Pass', 'price' => 150],
        ['name' => 'Towels', 'price' => 50],
        ['name' => 'Bath Robe', 'price' => 100]
    ];

    $addOnsJson = json_encode($addOns);

    // Update the first approved booking with test add-ons
    $query = "UPDATE bookings SET add_ons = ? WHERE status = 'approved' ORDER BY id DESC LIMIT 1";
    $stmt = $pdo->prepare($query);
    $stmt->execute([$addOnsJson]);

    if ($stmt->rowCount() > 0) {
        echo "<h2 style='color: green;'>✅ Successfully added test add-ons to a booking!</h2>";
        echo "<p>Add-ons added: Pool Pass (₱150), Towels (₱50), Bath Robe (₱100)</p>";

        // Show which booking was updated
        $checkQuery = "SELECT booking_id, guest_name, add_ons FROM bookings WHERE add_ons IS NOT NULL ORDER BY id DESC LIMIT 1";
        $result = $pdo->query($checkQuery);
        $booking = $result->fetch(PDO::FETCH_ASSOC);

        if ($booking) {
            echo "<h3>Updated Booking:</h3>";
            echo "<p><strong>Booking ID:</strong> {$booking['booking_id']}</p>";
            echo "<p><strong>Guest:</strong> {$booking['guest_name']}</p>";
            echo "<p><strong>Add-ons JSON:</strong> {$booking['add_ons']}</p>";
        }
    } else {
        echo "<h2 style='color: orange;'>⚠️ No approved bookings found to update</h2>";
    }

    echo "<p><a href='admin/csr-dashboard.html'>Go to CSR Dashboard</a></p>";

} catch (PDOException $e) {
    echo "<h2 style='color: red;'>❌ Error</h2>";
    echo "<p>" . $e->getMessage() . "</p>";
}
?>
