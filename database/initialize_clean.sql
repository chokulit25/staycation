-- Clean initialization for Staycation Haven
-- This creates the basic structure with essential data only

-- Insert basic admin/staff users (required for system operation)
INSERT INTO `users` (`email`, `password`, `full_name`, `phone`, `role`, `status`) VALUES
-- Password for all users is 'password123'
('owner@staycationhaven.com', '$2y$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WOmsnxnKPAq0PPACk6GJG', 'Pia Rodriguez', '09123456789', 'owner', 'active'),
('csr@staycationhaven.com', '$2y$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WOmsnxnKPAq0PPACk6GJG', 'CSR Staff', '09187654321', 'csr', 'active'),
('cleaner@staycationhaven.com', '$2y$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WOmsnxnKPAq0PPACk6GJG', 'Cleaner Staff', '09123987654', 'cleaner', 'active'),
('support@staycationhaven.com', '$2y$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WOmsnxnKPAq0PPACk6GJG', 'Guest Support', '09155123456', 'guest_assistance', 'active');

-- Insert basic havens (needed for booking system to function)
INSERT INTO `havens` (`name`, `tower`, `floor`, `view_type`, `weekday_rate_6h`, `weekday_rate_10h`, `weekday_rate_21h`, `weekend_rate_21h`, `amenities`, `status`) VALUES
('Haven 1', 'Tower A', 5, 'City View', 999.00, 1599.00, 1799.00, 1999.00, 'WiFi,AC,TV,Kitchen', 'available'),
('Haven 2', 'Tower A', 8, 'Sea View', 1199.00, 1799.00, 1999.00, 2199.00, 'WiFi,AC,TV,Kitchen,Balcony', 'available'),
('Haven 3', 'Tower B', 3, 'Garden View', 899.00, 1399.00, 1599.00, 1799.00, 'WiFi,AC,TV,Kitchen', 'available'),
('Haven 4', 'Tower B', 12, 'City View', 999.00, 1599.00, 1799.00, 1999.00, 'WiFi,AC,TV,Kitchen,Gym Access', 'available'),
('Haven 5', 'Tower A', 15, 'Sea View', 1299.00, 1899.00, 2099.00, 2299.00, 'WiFi,AC,TV,Kitchen,Balcony,Pool Access', 'available'),
('Haven 6', 'Tower C', 7, 'City View', 999.00, 1599.00, 1799.00, 1999.00, 'WiFi,AC,TV,Kitchen', 'available'),
('Haven 7', 'Tower C', 10, 'Garden View', 899.00, 1399.00, 1599.00, 1799.00, 'WiFi,AC,TV,Kitchen', 'available'),
('Haven 8', 'Tower B', 20, 'Sea View', 1399.00, 1999.00, 2199.00, 2399.00, 'WiFi,AC,TV,Kitchen,Balcony,Pool Access,Jacuzzi', 'available');

-- No bookings, no payments - dashboard will start with zeros for revenue/bookings
-- Occupancy chart will show all havens as "available" initially
-- All revenue data will be generated when real bookings are made through the website