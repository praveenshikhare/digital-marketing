<<<<<<< HEAD
# Local Business Digital Marketplace — MEN Stack

A starter full-stack marketplace built with MongoDB, Express.js, Node.js, EJS, Bootstrap and plain JavaScript.

## Included features
- Customer registration, login and logout
- Vendor shop application and admin approval/rejection
- Vendor dashboard with product create, edit and delete
- Product search by name, category and maximum price
- Product details and stock display
- Session-based shopping cart
- Checkout using Cash on Delivery or Pay at Shop
- Customer order history
- Vendor/admin order status updates
- Admin dashboard and product visibility controls
- Responsive Bootstrap UI

## 1. Requirements
Install Node.js LTS and npm. Create a MongoDB database using local MongoDB or MongoDB Atlas.

## 2. Configure
In this folder, copy `.env.example` to `.env`. Update:
- `MONGODB_URI` with your MongoDB connection string
- `SESSION_SECRET` with a long random secret
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` with a strong admin credential

For local MongoDB, the example URI works if MongoDB is installed and running locally.

## 3. Install and run
```bash
npm install
npm run dev
```
Open http://localhost:3000

## 4. Create the admin account
In another terminal, run:
```bash
npm run seed:admin
```
Then log in using the admin email/password in `.env`.

## 5. Test the main flow
1. Register a normal customer.
2. Log in as that customer and choose **Register your shop**.
3. Submit a vendor application.
4. Log out and log in as the admin.
5. Approve the vendor in the Admin dashboard.
6. Log back in as the vendor, open Vendor dashboard and add products.
7. Open the marketplace as a customer, search and add products to the cart.
8. Checkout with Cash on Delivery or Pay at Shop.
9. Log in as the vendor and update order status.

## Notes / production hardening
This is an educational MVP scaffold, not a production-certified commerce system. Before real public use:
- Add CSRF protection, rate limiting, email verification, password reset and stronger audit logs.
- Use a transactional order/stock update flow in MongoDB to prevent race conditions.
- Add image uploads through Cloudinary or another storage provider; this version accepts image URLs.
- Add server-side pagination, stronger validation and tests.
- Use HTTPS, secure environment variables and production session settings.
- Review how multi-vendor orders should be split and handled. This starter creates one order containing items from multiple shops.

## Main folders
- `server.js` — Express app and MongoDB connection
- `src/models/` — Mongoose schemas
- `src/routes/` — routes and business logic
- `src/middleware/` — login and role access checks
- `src/views/` — EJS pages
- `public/` — CSS and browser JavaScript
=======
# digital-marketing
>>>>>>> 088e7300b877a39e003b588db7a2f5edc72ae462
