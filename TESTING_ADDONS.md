# Testing Add-ons Feature - Step by Step

## How to Test Real Booking with Add-ons

1. **Go to the booking page:**
   - Open: `http://staycationhaven.local/booking.html`
   - OR click "Book Now" from the main page

2. **Fill in booking details:**
   - Select a Haven
   - Choose check-in/check-out dates and times
   - Select number of guests
   - Fill in guest information

3. **⚠️ IMPORTANT - Select Add-ons:**
   - Scroll down to the "Add-ons" section
   - **Click the + buttons** to add items:
     - Pool Pass: Click + to add quantity
     - Towels: Click + to add quantity
     - Bath Robe: Click + to add quantity
     - Extra Comforter: Click + to add quantity
     - Guest Kit: Click + to add quantity
     - Extra Slippers: Click + to add quantity
   - You MUST add at least 1 item or no add-ons will be saved!

4. **Complete the booking:**
   - Upload payment proof
   - Click "Confirm Booking"
   - Note the booking ID

5. **Verify in CSR Dashboard:**
   - Login to CSR Dashboard
   - Go to "Bookings" tab
   - Click "View" on your new booking
   - **You should see:** "Add-ons Selected (Use for Deliverables)" section
   - It will show all the items you selected with prices

## What Gets Saved

The add-ons are saved as JSON in the database:
```json
[
  {"name": "Pool Pass", "price": 150, "quantity": 2},
  {"name": "Towels", "price": 50, "quantity": 3}
]
```

## If Add-ons Don't Appear

**Check:**
1. Did you click the + buttons to add quantities? (default is 0)
2. Check browser console (F12) for the message: "📦 Adding add-ons to booking"
3. Check if the booking was approved (only approved bookings show in CSR)
4. Make sure you ran: `http://staycationhaven.local/add_addons_column.php`

## For Existing Bookings

To add test add-ons to ALL existing bookings:
- Run: `http://staycationhaven.local/update_all_bookings_addons.php`

This will add Pool Pass, Towels, and Bath Robe to all approved bookings.
