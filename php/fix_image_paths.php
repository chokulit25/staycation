<?php
/**
 * Fix image paths in database to point to correct files
 */

require_once 'config/database_mysql.php';

echo "=================================================================\n";
echo "            FIX IMAGE PATHS IN DATABASE\n";
echo "=================================================================\n\n";

try {
    $db = new MySQLCLI();

    // Get all photo_tour entries
    $query = "SELECT id, file_path FROM photo_tour WHERE file_path IS NOT NULL";
    $images = $db->queryWithColumns($query);

    echo "Found " . count($images) . " images to check\n\n";

    $fixed = 0;
    $imageDir = __DIR__ . '/../images/havens/';

    foreach ($images as $image) {
        $currentPath = $image['file_path'];
        $fileName = basename($currentPath);
        $fullPath = $imageDir . $fileName;

        // Check if file exists
        if (!file_exists($fullPath)) {
            echo "❌ File not found: $fileName\n";

            // Try to find the correct file
            // New format: haven9_Category_name_timestamp.jpg
            // Old format: haven_9_Category name_name_id.jpg

            // Extract haven ID and category
            if (preg_match('/haven(\d+)_([^_]+)_/', $fileName, $matches)) {
                $havenId = $matches[1];
                $category = $matches[2];

                // Try to find old format file
                $pattern = "haven_{$havenId}_{$category}*.jpg";
                $searchPath = $imageDir . $pattern;
                $foundFiles = glob($searchPath);

                if (count($foundFiles) > 0) {
                    $correctFile = basename($foundFiles[0]);
                    $correctPath = 'images/havens/' . $correctFile;

                    // Update database
                    $updateQuery = "UPDATE photo_tour SET file_path = ? WHERE id = ?";
                    $db->query($updateQuery, [$correctPath, $image['id']]);

                    echo "✅ Fixed: $fileName → $correctFile\n";
                    $fixed++;
                } else {
                    echo "⚠️  No alternative found for: $fileName\n";
                }
            }
        } else {
            $fileSize = filesize($fullPath);
            if ($fileSize < 1000) {
                echo "⚠️  File too small ($fileSize bytes): $fileName - probably corrupted\n";
            } else {
                echo "✓ OK: $fileName ($fileSize bytes)\n";
            }
        }
    }

    echo "\n=================================================================\n";
    echo "Fixed: $fixed images\n";
    echo "=================================================================\n";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
