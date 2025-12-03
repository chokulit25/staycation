
x`<?php
/**
 * Setup Script for Policies (Terms and Conditions, Cancellation Policy)
 * Run this file once to add policy settings to system_settings table
 */

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new Database();

    // Check if system_settings table exists
    $checkTable = "SHOW TABLES LIKE 'system_settings'";
    $result = $db->execute($checkTable, []);

    if (!$result) {
        echo "❌ system_settings table does not exist. Please run setup_database.php first.\n";
        exit(1);
    }

    // Insert default policies if they don't exist
    $policies = [
        [
            'key' => 'terms_and_conditions',
            'value' => 'Welcome to Staycation Haven! By booking with us, you agree to the following terms and conditions:

1. BOOKING AND PAYMENT
   - A valid booking requires a confirmed reservation and downpayment
   - Full payment must be completed before check-in
   - All prices are in Philippine Pesos (PHP)

2. CHECK-IN AND CHECK-OUT
   - Check-in time: 2:00 PM
   - Check-out time: 12:00 PM
   - Early check-in or late check-out subject to availability and additional charges

3. GUEST RESPONSIBILITIES
   - Guests must present valid ID upon check-in
   - Maximum occupancy must be observed
   - No smoking inside the units
   - No pets allowed unless specified
   - Guests are responsible for any damages to property

4. HOUSE RULES
   - Maintain peace and order; respect other guests
   - No illegal activities allowed
   - Management reserves the right to refuse service

5. LIABILITY
   - Management is not liable for loss or damage to personal belongings
   - Guests are responsible for their own safety and security

By proceeding with your booking, you acknowledge that you have read, understood, and agree to these terms and conditions.',
            'type' => 'text'
        ],
        [
            'key' => 'cancellation_policy',
            'value' => 'CANCELLATION AND REFUND POLICY

We understand that plans change. Please review our cancellation policy:

1. CANCELLATION TIMELINE
   - 7+ days before check-in: Full refund minus processing fee (5%)
   - 3-6 days before check-in: 50% refund
   - Less than 3 days before check-in: No refund
   - No-show: No refund

2. HOW TO CANCEL
   - Contact us via email or phone
   - Cancellation must be confirmed by management
   - Refunds processed within 7-14 business days

3. MODIFICATIONS
   - Date changes subject to availability
   - Must be requested at least 48 hours before check-in
   - One free modification allowed; subsequent changes may incur fees

4. WEATHER AND EMERGENCIES
   - In case of natural disasters or emergencies declared by authorities
   - Full refund or rebooking option available
   - Management decision is final

5. SPECIAL CIRCUMSTANCES
   - Medical emergencies considered on case-by-case basis
   - Valid documentation required
   - Partial refund may be provided at management discretion

For cancellations and inquiries, please contact us immediately.',
            'type' => 'text'
        ]
    ];

    echo "Setting up policies...\n\n";

    foreach ($policies as $policy) {
        $query = "INSERT INTO system_settings (setting_key, setting_value, setting_type)
                  VALUES (?, ?, ?)
                  ON DUPLICATE KEY UPDATE
                  setting_value = IF(setting_value = '', VALUES(setting_value), setting_value)";

        $db->execute($query, [$policy['key'], $policy['value'], $policy['type']]);

        echo "✅ " . ucwords(str_replace('_', ' ', $policy['key'])) . " - Ready\n";
    }

    echo "\n✅ Policies setup completed successfully!\n";
    echo "\nYou can now edit Terms and Conditions and Cancellation Policy from the Owner Dashboard.\n";

} catch (Exception $e) {
    echo "❌ Error setting up policies: " . $e->getMessage() . "\n";
}
?>
