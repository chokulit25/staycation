<?php
// Debug Activity Logs
header('Content-Type: application/json');

try {
    // Database connection
    $host = 'localhost';
    $dbname = 'staycation_haven';
    $username = 'root';
    $password = '';

    $pdo = new PDO("mysql:host=$host;dbname=$dbname", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    echo "✅ Database connected successfully\n";

    // Test direct query
    $query = "SELECT al.*, u.full_name as user_name, u.role as user_role
              FROM activity_logs al
              LEFT JOIN users u ON al.user_id = u.id
              ORDER BY al.created_at DESC LIMIT 5";

    $stmt = $pdo->prepare($query);
    $stmt->execute();
    $results = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo "📊 Found " . count($results) . " activity logs:\n\n";

    foreach ($results as $log) {
        echo "📝 Log ID: " . $log['id'] . "\n";
        echo "👤 User: " . ($log['user_name'] ?? 'Unknown') . "\n";
        echo "🏷️ Role: " . ($log['user_role'] ?? 'Unknown') . "\n";
        echo "⚡ Action: " . $log['action_type'] . "\n";
        echo "📄 Description: " . $log['action_description'] . "\n";
        echo "🕐 Created At (Raw): " . $log['created_at'] . "\n";
        echo "🕐 Created At (Type): " . gettype($log['created_at']) . "\n";

        // Test JavaScript date parsing
        $timestamp = strtotime($log['created_at']);
        if ($timestamp !== false) {
            echo "✅ PHP strtotime works: " . date('Y-m-d H:i:s', $timestamp) . "\n";
        } else {
            echo "❌ PHP strtotime failed\n";
        }

        echo "---\n";
    }

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>