<!--
 Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 mydesignnexus
-->
# Angadi API contract

Base URL: `/api/v1`. JSON requests and responses use camelCase in new payloads; legacy database-shaped fields may also be present for compatibility. Authenticated seller requests use the `ag_session` HttpOnly cookie and may select a shop with `X-Org-Id: <shopId>`. All errors use `{ "error": { "code": "...", "message": "...", "fields": { "path": "reason" } } }`.

## Authentication

`POST /auth/login` body `{email,password}` returns `{user:{id,name,email,platformRole,role},shop,demo}` and sets `ag_session` for 30 days. `GET /auth/me` returns `{user,shop,shops}`; an unauthenticated request returns `401 UNAUTHENTICATED`. `POST /auth/logout` clears the session and returns `{success:true}`. `POST /auth/signup` accepts `{email,password,name,shopName,slug,whatsappNumber}` and creates a seller owner plus shop. `POST /auth/forgot` accepts `{email}` and returns a non-enumerating success response; demo mode additionally returns `demoResetLink`. `POST /auth/reset` accepts `{token,password}`. Owners can `POST /auth/invite` with `{email,role:"staff"}`; an invite is accepted with `POST /auth/invite/:token` and `{name,password}`.

Seeded accounts all use `Demo@12345`: `owner@mysurusilk.demo`, `packer@mysurusilk.demo`, `owner@chaicrumbs.demo`, `owner@hassanhandmade.demo`, `staff@hassanhandmade.demo`, and `admin@angadi.demo`.

## Dashboard and seller resources

`GET /dashboard` returns `{stats,recentOrders,sales,activity,topProducts}`. `stats` includes `orders`, `sales`, `new_orders`, `to_confirm`, `to_pack`, and `to_ship` (the UI may accept snake_case or map these aliases). `GET/PATCH /shop/settings` reads or updates shop profile, address, policies, delivery, payment, and language settings. `GET /shop/policies` returns `{policies,delivery,pickupAddress}`.

Products: `GET /products?search=&status=&limit=50` returns `{items,nextCursor}`; `GET/POST/PATCH/DELETE /products/:id` reads, creates, updates, or soft-deletes a product. Create/update fields are `{title,slug?,description,images[],pricePaise,mrpPaise,details,status,variants[]}` where a variant is `{options,sku,pricePaise?,stock}`. `PATCH /variants/:id` accepts `{stock?,pricePaise?,options?}`. Collections follow the same `{items}` list shape: `GET /collections`, `POST/PATCH/DELETE /collections/:id`, with `{name,slug?,description,imagePath?,productIds[]}`.

Orders: `GET /orders?status=&search=&limit=50` returns `{items}`. `GET /orders/:id` returns `{order,events}`. `PATCH /orders/:id/status` accepts `{status,note?}`; `POST /orders/:id/paid` accepts `{upiReference?,note?}` and is owner-only; `POST /orders/:id/notes` accepts `{note}`; `POST /orders/batch/status` accepts `{orderIds[],status,note?}`. `POST /orders/:id/shipment` accepts `{courier,trackingNumber,trackingUrl?,provider:"manual"|"shiprocket_simulated"}`. Staff may fulfil orders but cannot mark paid and cannot cancel paid orders. `GET /orders/stream` is an SSE stream emitting `ready` and periodic `counts` events.

`GET /customers` returns `{items}` with `repeat`; `GET/PATCH/DELETE /customers/:id` handles the customer and order history. `GET /reports` returns `{summary,ordersByStatus}` including gross sales, average order value, repeat customers, COD confirmation rate, and RTO rate. `GET /inbox` returns simulated conversations with messages; `POST /inbox/:id/reply` accepts `{body,productId?}`. `GET/POST /replies` handles `{title,bodyEn,bodyKn,bodyHi,triggerKeywords[],linkTarget?}`. `GET /shipments` lists labels/tracking metadata. `GET /share` returns shop/product links, QR endpoint, bio copy, and simulated story availability.

## Public storefront and buyer flows

`GET /public/shops/:slug` returns exactly `{shop,products,collections}`. `shop` includes `id,shopName,slug,legalName,whatsappNumber,upiId,upiQrPath,pickupAddress,languages,policies,delivery`; each product includes `id,title,slug,description,images,pricePaise,mrpPaise,details,status,shortCode,variants[]`, and each variant includes `id,options,sku,pricePaise,stock`. `GET /public/shops/:slug/products/:product` returns `{shop,product}`. `GET /public/shops/:slug/pincode/:pincode` returns `{pincode}`.

Cart endpoints are `POST /public/shops/:slug/cart` with `{items:[{productId,variantId,qty}]}`, `GET /public/shops/:slug/cart/:token`, and `PUT /public/shops/:slug/cart/:token` with `{items}`. Cart tokens expire after seven days.

`POST /public/shops/:slug/checkout` is transactional and validates `{buyer:{name,phone,address:{line1,line2?,city,state,pincode},consent:true},items:[{productId,variantId?,qty}],paymentMethod:"upi_direct"|"cod"|"simulated",source?,honeypot?}`. It returns `{order:{id,number,items,subtotal,deliveryFee,codFee,total,paymentMethod,paymentStatus,status,token,url,whatsappUrl,codRequiresConfirmation},simulatedPayment,credit}`. Stock is locked and decremented in the same transaction as order creation; a failed reservation rolls back all changes.

`POST /public/shops/:slug/quote` accepts `{items:[{productId,variantId?,qty}],paymentMethod,pincode?}` and returns `{subtotal,deliveryFee,codFee,discount,total,paymentMethod,pincode,codRequiresConfirmation}` without changing stock. The checkout screen should call this endpoint whenever items, delivery PIN code, or payment method changes so every charge is visible before placement.

`GET /public/orders/:token` returns `{order,shop,shipment,events,credit}` with the token-scoped order and seller payment/policy details only. `POST /public/orders/:token/confirm` confirms a COD order; `POST /public/orders/:token/paid` with `{upiReference?}` sets `buyer_says_paid` but never proves payment; `POST /public/orders/:token/opt-out` opts that buyer out of offers. Buyer links do not expose other orders or shop-wide customer data.

The landing page may use `GET /public/demo`, which returns only safe aggregates: `{stats:{todaySales,newOrders,toPack,toShip},recentOrders:[{number,status,total,buyerName:"Demo buyer"}]}`. No buyer phone, address, email, or customer IDs are returned.

## Admin and simulated adapters

Platform admins can call `GET /admin/system`, `GET /admin/sellers`, and `GET /admin/users`. Instagram, WhatsApp, Shiprocket, and email are intentionally simulated adapters; responses carry `simulated` or `badge:"Simulated"` where applicable. No payment gateway is used; UPI is direct-to-seller and COD confirmation is buyer-driven.
