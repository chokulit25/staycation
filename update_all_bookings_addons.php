<?php
/**
 * Update ALL approved bookings with test add-ons data
 */

$host = 'localhost';
$dbname = 'staycation_haven';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Sample add-ons data (same as BK4544)
    $addOns = [
        ['name' => 'Pool Pass', 'price' => 150],
        ['name' => 'Towels', 'price' => 50],
        ['name' => 'Bath Robe', 'price' => 100]
    ];

    $addOnsJson = json_encode($addOns);

    // Update ALL approved bookings with test add-ons
    $query = "UPDATE bookings SET add_ons = ? WHERE status = 'approved'";
    $stmt = $pdo->prepare($query);
    $stmt->execute([$addOnsJson]);

    $updatedCount = $stmt->rowCount();

    if ($updatedCount > 0) {
        echo "<h2 style='color: green;'>✅ Successfully added test add-ons to {$updatedCount} booking(s)!</h2>";
        echo "<p>Add-ons added: Pool Pass (₱150), Towels (₱50), Bath Robe (₱100)</p>";

        // Show all updated bookings
        $checkQuery = "SELECT booking_id, guest_name, add_ons FROM bookings WHERE add_ons IS NOT NULL ORDER BY id DESC";
        $result = $pdo->query($checkQuery);
        $bookings = $result->fetchAll(PDO::FETCH_ASSOC);

        if ($bookings) {
            echo "<h3>Updated Bookings:</h3>";
            echo "<table border='1' cellpadding='10' style='border-collapse: collapse; width: 100%;'>";
            echo "<tr><th>Booking ID</th><th>Guest Name</th><th>Add-ons</th></tr>";
            foreach ($bookings as $booking) {
                $addOnsDecoded = json_decode($booking['add_ons'], true);
                $addOnsDisplay = '';
                if (is_array($addOnsDecoded)) {
                    foreach ($addOnsDecoded as $addon) {
                        $addOnsDisplay .= $addon['name'] . ' (₱' . $addon['price'] . '), ';
                    }
                    $addOnsDisplay = rtrim($addOnsDisplay, ', ');
                }
                echo "<tr>";
                echo "<td>{$booking['booking_id']}</td>";
                echo "<td>{$booking['guest_name']}</td>";
                echo "<td>{$addOnsDisplay}</td>";
                echo "</tr>";
            }
            echo "</table>";
        }
    } else {
        echo "<h2 style='color: orange;'>⚠️ No approved bookings found to update</h2>";
    }

    echo "<br><br><p><a href='admin/csr-dashboard.html'>Go to CSR Dashboard</a></p>";

} catch (PDOException $e) {
    echo "<h2 style='color: red;'>❌ Error</h2>";
    echo "<p>" . $e->getMessage() . "</p>";
}
?>
