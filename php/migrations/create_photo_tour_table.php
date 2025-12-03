<?php
/**
 * Migration: Create photo_tour table
 * This table stores categorized photo tour images for each haven
 */

require_once '../config/database_mysql.php';

try {
    $db = new MySQLCLI();

    echo "Creating photo_tour table...\n";

    $query = "CREATE TABLE IF NOT EXISTS photo_tour (
        id INT AUTO_INCREMENT PRIMARY KEY,
        haven_id INT NOT NULL,
        category VARCHAR(50) NOT NULL,
        image_name VARCHAR(255) NOT NULL,
        image_data LONGTEXT NOT NULL,
        display_order INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_haven_id (haven_id),
        INDEX idx_category (category),
        INDEX idx_display_order (display_order),
        FOREIGN KEY (haven_id) REFERENCES havens(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";

    $db->query($query);

    echo "✅ photo_tour table created successfully!\n";
    echo "Table structure:\n";
    echo "- id: Auto-incrementing primary key\n";
    echo "- haven_id: Reference to havens table\n";
    echo "- category: Category name (Living Area, Kitchenette, etc.)\n";
    echo "- image_name: Original filename\n";
    echo "- image_data: Base64 encoded image data\n";
    echo "- display_order: Order of images within category\n";
    echo "- created_at: Timestamp when image was uploaded\n";
    echo "- updated_at: Timestamp when image was last updated\n";

} catch (Exception $e) {
    echo "❌ Error creating photo_tour table: " . $e->getMessage() . "\n";
    exit(1);
}
