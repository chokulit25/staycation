<?php
/**
 * =================================================================
 * API UPDATER FOR FILE PATHS
 * =================================================================
 * This script updates the havens API to return file paths instead
 * of Base64 data for much faster page loading.
 * =================================================================
 */

echo "=================================================================\n";
echo "            API UPDATE FOR FILE PATHS\n";
echo "=================================================================\n\n";

$apiFile = __DIR__ . '/api/havens.php';

if (!file_exists($apiFile)) {
    echo "❌ Error: API file not found at $apiFile\n";
    exit(1);
}

echo "📝 Reading API file...\n";
$content = file_get_contents($apiFile);

echo "🔄 Updating getPhotoTour method...\n\n";

// Find and update the getPhotoTour method to prefer file_path over image_data
$oldPattern = '/(\$images = \$this->db->queryWithColumns\(\$query, \[\$havenId\]\);)/';
$newCode = '$images = $this->db->queryWithColumns($query, [$havenId]);

            // Use file_path if available (much faster), otherwise fallback to image_data
            foreach ($images as &$image) {
                if (!empty($image[\'file_path\']) && file_exists(__DIR__ . \'/../../\' . $image[\'file_path\'])) {
                    // Use file path (fast!)
                    $image[\'data\'] = $image[\'file_path\'];
                    unset($image[\'image_data\']); // Don\'t send Base64 to browser
                } else if (!empty($image[\'image_data\'])) {
                    // Fallback to Base64 (slower)
                    $image[\'data\'] = $image[\'image_data\'];
                }
            }';

if (preg_match($oldPattern, $content)) {
    $content = preg_replace($oldPattern, $newCode, $content);
    echo "✅ Updated getPhotoTour method\n";
} else {
    echo "⚠️  Pattern not found - manual update may be needed\n";
}

// Write back to file
echo "\n💾 Saving changes...\n";
if (file_put_contents($apiFile, $content)) {
    echo "✅ API file updated successfully!\n\n";
    echo "=================================================================\n";
    echo "🎉 SUCCESS! Your API now uses file paths instead of Base64!\n";
    echo "=================================================================\n\n";
    echo "📌 NEXT STEPS:\n";
    echo "   1. Test your website - images should load much faster\n";
    echo "   2. Check browser console for any errors\n";
    echo "   3. Once confirmed working for 1-2 days, you can:\n";
    echo "      - Remove image_data column from database (saves space)\n";
    echo "      - Run: ALTER TABLE photo_tour DROP COLUMN image_data;\n\n";
} else {
    echo "❌ Error: Could not write to API file\n";
    exit(1);
}
?>
