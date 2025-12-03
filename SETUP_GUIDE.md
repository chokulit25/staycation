# StaycationHaven Database Setup Guide

This guide will help you set up the MySQL database using XAMPP for real-time functionality.

## Prerequisites

1. **XAMPP** installed on your system
2. **Web browser** (Chrome, Firefox, etc.)
3. **Text editor** (VS Code, Notepad++, etc.)

## Step 1: Install and Start XAMPP

1. Download XAMPP from [https://www.apachefriends.org/](https://www.apachefriends.org/)
2. Install XAMPP with default settings
3. Open XAMPP Control Panel
4. Start **Apache** and **MySQL** services

## Step 2: Create Database

1. Open your web browser and go to `http://localhost/phpmyadmin`
2. Click "New" to create a new database
3. Name the database: `staycation_haven`
4. Set collation to: `utf8mb4_general_ci`
5. Click "Create"

## Step 3: Import Database Schema

1. Select your newly created `staycation_haven` database
2. Click on the "Import" tab
3. Click "Choose File" and select: `database/staycation_haven.sql`
4. Click "Go" to import the database structure and sample data

## Step 4: Configure File Paths

1. Copy the entire `StaycationHaven` folder to your XAMPP `htdocs` directory:
   - Windows: `C:\xampp\htdocs\StaycationHaven`
   - Mac: `/Applications/XAMPP/htdocs/StaycationHaven`
   - Linux: `/opt/lampp/htdocs/StaycationHaven`

## Step 5: Test Database Connection

1. Open your browser and go to: `http://localhost/StaycationHaven/php/config/database.php`
2. If you see a blank page, the configuration is correct
3. If you see errors, check your database credentials in the config file

## Step 6: Test the Application

1. Go to: `http://localhost/StaycationHaven/`
2. Test the login system:

### Default Login Credentials:

**Owner/Admin:**
- Email: `admin@staycationhaven.com`
- Password: `admin123`

**CSR:**
- Email: `csr@staycationhaven.com`
- Password: `admin123`

**Cleaner:**
- Email: `cleaner@staycationhaven.com`
- Password: `admin123`

**Guest Assistance:**
- Email: `support@staycationhaven.com`
- Password: `admin123`

## Step 7: File Structure

```
StaycationHaven/
├── database/
│   └── staycation_haven.sql      # Database schema
├── php/
│   ├── config/
│   │   └── database.php          # Database configuration
│   ├── api/
│   │   ├── bookings.php          # Bookings API
│   │   ├── payments.php          # Payments API
│   │   └── inventory.php         # Inventory API
│   └── auth.php                  # Authentication system
├── uploads/                      # File uploads directory
├── admin/                        # Admin dashboards
├── js/                          # JavaScript files
├── css/                         # CSS files
└── index.html                   # Main website
```

## Step 8: API Endpoints

### Authentication
- `POST /php/auth.php?action=login` - User login
- `POST /php/auth.php?action=logout` - User logout
- `GET /php/auth.php?action=check` - Check session

### Bookings
- `GET /php/api/bookings.php?action=list` - Get all bookings
- `POST /php/api/bookings.php?action=create` - Create new booking
- `POST /php/api/bookings.php?action=status` - Update booking status
- `GET /php/api/bookings.php?action=available` - Get available havens

### Payments
- `GET /php/api/payments.php?action=list` - Get all payments
- `POST /php/api/payments.php?action=create` - Record new payment
- `POST /php/api/payments.php?action=verify` - Verify payment
- `POST /php/api/payments.php?action=deposit_return` - Process deposit return

### Inventory
- `GET /php/api/inventory.php?action=list` - Get inventory items
- `POST /php/api/inventory.php?action=add` - Add new item
- `POST /php/api/inventory.php?action=update` - Update item
- `DELETE /php/api/inventory.php?action=delete` - Delete item
- `POST /php/api/inventory.php?action=restock` - Restock item
- `GET /php/api/inventory.php?action=report` - Generate inventory report

## Troubleshooting

### Common Issues:

1. **Database Connection Failed**
   - Check if MySQL is running in XAMPP
   - Verify database name is `staycation_haven`
   - Check database credentials in `php/config/database.php`

2. **404 Not Found**
   - Ensure files are in the correct htdocs directory
   - Check Apache is running in XAMPP

3. **Permission Denied**
   - Create `uploads` directory with write permissions
   - Set folder permissions to 755

4. **Session Issues**
   - Check if session files can be written
   - Verify PHP session configuration

### Security Notes:

1. **Change Default Passwords** - Update the default user passwords immediately
2. **Environment Configuration** - Set `APP_ENV` to 'production' when deploying
3. **Database Security** - Use strong database passwords in production
4. **File Permissions** - Set appropriate file permissions for uploads directory

## Database Features

- **User Management** - Multi-role authentication system
- **Booking System** - Complete booking lifecycle management
- **Payment Processing** - Payment verification and deposit returns
- **Inventory Management** - Stock tracking with automatic reorder alerts
- **Activity Logging** - All actions are logged for audit trails
- **Real-time Updates** - Database changes reflect immediately across all interfaces

## Next Steps

1. Customize the application settings in the admin dashboard
2. Add your own havens and update pricing
3. Configure email settings for notifications
4. Set up automatic backups for your database
5. Test all functionality with real data

Your StaycationHaven application is now ready for use with full database functionality!