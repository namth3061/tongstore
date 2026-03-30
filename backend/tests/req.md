# Admin Management — UI & API Reference

---

## Table of Contents

1. [Overview](#overview)
2. [Authentication](#authentication)
3. [User Management](#user-management)
4. [Customer Management](#customer-management)
5. [Category Management](#category-management)
6. [Unit Management](#unit-management)
7. [Product Management](#product-management)
8. [Order Management](#order-management)
9. [Dashboard & Analytics](#dashboard--analytics)
10. [Inventory Management](#inventory-management)
11. [Storefront API (Public)](#storefront-api-public)
12. [Query Conventions](#query-conventions)
13. [Business Rules & Validations](#business-rules--validations)
14. [Error Code Reference](#error-code-reference)
15. [Database Schema Overview](#database-schema-overview)

---

## Overview

The admin panel provides full CRUD control over internal users, customers, product catalog, and orders. All endpoints are prefixed with `/api/v1/admin` and require a valid admin JWT unless stated otherwise.

**Base URL:** `https://<domain>/api/v1/admin`

**Auth header:** `Authorization: Bearer <token>`

---

## Authentication

### UI

| Screen | Description |
|---|---|
| Login page | Email + password form, redirects to dashboard on success |
| Dashboard | Summary cards: total orders, revenue, customers, low-stock products |

### API

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/login` | Login, returns `access_token` + `refresh_token` |
| `POST` | `/auth/refresh` | Rotate access token using refresh token |
| `POST` | `/auth/logout` | Invalidate current session |
| `GET` | `/auth/me` | Return current admin profile |

---

## User Management

> Internal/admin accounts only. Not visible to customers.

### UI

- **List page** — searchable table (email, full name, role, status); filter by role/status; pagination
- **Create modal** — fields: email, full name, password, role (`ADMIN` / `USER`), status
- **Edit modal** — same fields, password field optional (leave blank = no change)
- **Delete** — soft-delete or status toggle (`ACTIVE` → `INACTIVE`)

### API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/users` | List users — query: `?search=`, `?role=`, `?status=`, `?page=`, `?limit=` |
| `POST` | `/users` | Create user |
| `GET` | `/users/{id}` | Get user detail |
| `PUT` | `/users/{id}` | Update user |
| `DELETE` | `/users/{id}` | Deactivate / delete user |

**Create / Update payload**

```json
{
  "email": "admin@example.com",
  "full_name": "Nguyen Van A",
  "password": "secret123",
  "role": "ADMIN",
  "status": "ACTIVE"
}
```

---

## Customer Management

> End-user (buyer) accounts with contact info and order history.

### UI

- **List page** — table: full name, email, phone, status, total orders; search by name/email/phone
- **Detail page**
  - Info card: email, phone, address, status, joined date
  - Order history tab: mini order table (order ID, date, total, status)
- **Edit modal** — email, full name, phone, address, status
- **No create** — customers self-register via storefront

### API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/customers` | List customers — query: `?search=`, `?status=`, `?page=`, `?limit=` |
| `GET` | `/customers/{id}` | Get customer detail + order summary |
| `PUT` | `/customers/{id}` | Update customer info |
| `DELETE` | `/customers/{id}` | Deactivate customer |

**Update payload**

```json
{
  "full_name": "Tran Thi B",
  "phone": "0909123456",
  "address": "123 Nguyen Hue, Q1, TP.HCM",
  "status": "ACTIVE"
}
```

---

## Category Management

### UI

- **List page** — table: name, slug, title, product count; inline edit
- **Create / Edit modal** — fields: name, slug (auto-generated from name, editable), title
- **Delete** — blocked if category still has products

### API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/categories` | List all categories |
| `POST` | `/categories` | Create category |
| `GET` | `/categories/{id}` | Get category detail |
| `PUT` | `/categories/{id}` | Update category |
| `DELETE` | `/categories/{id}` | Delete category (fails if products exist) |

**Create / Update payload**

```json
{
  "name": "Nước giải khát",
  "slug": "nuoc-giai-khat",
  "title": "Nước Giải Khát Các Loại"
}
```

---

## Unit Management

> Manages base units (e.g. Cái, Chai, Hộp). Product-specific unit mappings live under Product.

### UI

- **List page** — simple table: unit name, number of linked products
- **Create / Edit modal** — single field: name
- **Delete** — blocked if unit is referenced by any `ProductUnit`

### API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/units` | List all units |
| `POST` | `/units` | Create unit |
| `PUT` | `/units/{id}` | Update unit name |
| `DELETE` | `/units/{id}` | Delete unit |

**Payload**

```json
{ "name": "Thùng" }
```

---

## Product Management

### UI

- **List page** — table: image thumbnail, name, brand, category, price, sell price, stock, status; filter by category/brand; search by name
- **Create / Edit page (full page, not modal)**
  - **Basic info:** name, slug (auto from name), brand, category, description
  - **Pricing:** cost price, listed price, discount %, sell price (read-only preview)
  - **Inventory:** stock quantity, default unit
  - **Image:** upload or URL input
  - **Unit mapping table** — add/remove `ProductUnit` rows (unit, quantity per unit, is default)
- **Delete** — soft delete or blocked if linked to existing orders

### API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/products` | List products — query: `?search=`, `?category_id=`, `?brand=`, `?page=`, `?limit=` |
| `POST` | `/products` | Create product + units |
| `GET` | `/products/{id}` | Get product detail with units |
| `PUT` | `/products/{id}` | Update product |
| `DELETE` | `/products/{id}` | Delete product |
| `POST` | `/products/{id}/units` | Add a ProductUnit mapping |
| `PUT` | `/products/{id}/units/{unit_id}` | Update a ProductUnit mapping |
| `DELETE` | `/products/{id}/units/{unit_id}` | Remove a ProductUnit mapping |

**Create payload**

```json
{
  "name": "Nước suối Lavie 500ml",
  "slug": "nuoc-suoi-lavie-500ml",
  "brand": "Lavie",
  "category_id": "uuid-category",
  "cost_price": 3000,
  "price": 6000,
  "discount_percent": 10,
  "image": "https://cdn.example.com/lavie.jpg",
  "description": "Nước khoáng thiên nhiên",
  "stock_quantity": 240,
  "default_unit": "Chai",
  "product_units": [
    { "unit_id": "uuid-unit-chai", "quantity_per_unit": 1, "is_default": true },
    { "unit_id": "uuid-unit-loc",  "quantity_per_unit": 4, "is_default": false },
    { "unit_id": "uuid-unit-thung","quantity_per_unit": 24,"is_default": false }
  ]
}
```

---

## Order Management

### UI

- **List page** — table: order ID, customer name, phone, total, status, created date; filter by status; date range picker; search by customer name/phone
- **Detail page**
  - Customer info card: name, phone, address (snapshot at order time)
  - Items table: product name, size, quantity, unit price, line total
  - Pricing summary: subtotal → tax → **total**
  - Status stepper: `PENDING` → `CONFIRMED` → `SHIPPING` → `DELIVERED` / `CANCELLED`
  - Action buttons: change status, print invoice
- **No create from admin** — orders are created by customers via storefront
- **Edit** — only `status` and shipping info are editable post-creation

### API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/orders` | List orders — query: `?status=`, `?customer_id=`, `?from=`, `?to=`, `?search=`, `?page=`, `?limit=` |
| `GET` | `/orders/{id}` | Get full order detail with items |
| `PUT` | `/orders/{id}/status` | Update order status |
| `PUT` | `/orders/{id}` | Update shipping info (name, phone, address) |
| `DELETE` | `/orders/{id}` | Cancel / delete order |

**Status update payload**

```json
{ "status": "CONFIRMED" }
```

**Order detail response (abbreviated)**

```json
{
  "id": "uuid-order",
  "status": "PENDING",
  "customer_name": "Nguyen Van A",
  "customer_phone": "0909123456",
  "customer_address": "123 Nguyen Hue, Q1",
  "subtotal": 54000,
  "tax": 5400,
  "total": 59400,
  "items": [
    {
      "product_id": "uuid-product",
      "product_name": "Nước suối Lavie 500ml",
      "size": null,
      "quantity": 10,
      "price_at_purchase": 5400
    }
  ]
}
```

---

## Common Response Formats

**Success (list)**
```json
{
  "data": [...],
  "total": 100,
  "page": 1,
  "limit": 20
}
```

**Success (single)**
```json
{ "data": { ... } }
```

**Error**
```json
{
  "error": "NOT_FOUND",
  "message": "Product not found",
  "status_code": 404
}
```

---

## Role Permissions Summary

| Resource | ADMIN | USER (staff) |
|---|---|---|
| Users — full CRUD | ✅ | ❌ |
| Customers — view + edit | ✅ | ✅ |
| Categories — full CRUD | ✅ | ✅ |
| Units — full CRUD | ✅ | ✅ |
| Products — full CRUD | ✅ | ✅ |
| Orders — view + status change | ✅ | ✅ |
| Orders — delete | ✅ | ❌ |
| Dashboard & Analytics — view | ✅ | ✅ |
| Inventory — adjust stock | ✅ | ✅ |

---

## Dashboard & Analytics

### UI

The dashboard is the landing page after login. It is divided into three areas:

**Summary cards (top row)**

| Card | Value | Note |
|---|---|---|
| Total orders today | Count | Clickable → filtered order list |
| Revenue today | Sum of `total` from `DELIVERED` orders | Formatted VND |
| Total customers | Count of `ACTIVE` customers | |
| Low-stock products | Count of products with `stock_quantity ≤ 10` | Clickable → filtered product list |

**Charts (middle row)**

- **Revenue over time** — line chart, default last 30 days; toggle: 7d / 30d / 90d / custom range
- **Orders by status** — donut chart: PENDING / CONFIRMED / SHIPPING / DELIVERED / CANCELLED
- **Top-selling products** — bar chart, top 10 by quantity sold in selected period

**Recent orders table (bottom)**

Last 10 orders with columns: order ID, customer name, total, status, time. Each row links to the order detail page.

### API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/dashboard/summary` | Summary card values |
| `GET` | `/dashboard/revenue` | Revenue series — query: `?from=`, `?to=`, `?group_by=day\|week\|month` |
| `GET` | `/dashboard/orders-by-status` | Order count grouped by status — query: `?from=`, `?to=` |
| `GET` | `/dashboard/top-products` | Top N products by qty sold — query: `?from=`, `?to=`, `?limit=10` |
| `GET` | `/dashboard/recent-orders` | Last N orders — query: `?limit=10` |

**Summary response**

```json
{
  "orders_today": 18,
  "revenue_today": 2340000,
  "total_customers": 512,
  "low_stock_count": 5
}
```

**Revenue series response**

```json
{
  "data": [
    { "date": "2025-03-01", "revenue": 1850000 },
    { "date": "2025-03-02", "revenue": 2100000 }
  ]
}
```

---

## Inventory Management

> Stock is managed directly on the `Product.stock_quantity` field. This section covers how admin adjusts stock outside of normal order flow.

### UI

- **Inventory page** — table: product name, brand, category, current stock, default unit, low-stock flag (highlight rows ≤ 10)
- **Adjust stock modal** — triggered from product row or product edit page
  - Fields: adjustment type (`IMPORT` / `EXPORT` / `CORRECTION`), quantity, note
  - Live preview: current stock → new stock
- **Stock history drawer** — per-product log of all adjustments: date, type, quantity delta, note, adjusted by

### API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/inventory` | List products with stock info — query: `?low_stock=true`, `?category_id=`, `?search=`, `?page=`, `?limit=` |
| `POST` | `/inventory/{product_id}/adjust` | Adjust stock for a product |
| `GET` | `/inventory/{product_id}/history` | Stock adjustment log for a product |

**Adjust stock payload**

```json
{
  "type": "IMPORT",
  "quantity": 48,
  "note": "Nhập hàng từ kho Bình Dương"
}
```

Adjustment types:

| Type | Effect |
|---|---|
| `IMPORT` | `stock_quantity += quantity` |
| `EXPORT` | `stock_quantity -= quantity` (floor 0) |
| `CORRECTION` | `stock_quantity = quantity` (absolute override) |

**Stock history response**

```json
{
  "data": [
    {
      "id": "uuid",
      "type": "IMPORT",
      "quantity_delta": 48,
      "stock_before": 12,
      "stock_after": 60,
      "note": "Nhập hàng từ kho Bình Dương",
      "adjusted_by": "Nguyen Van A",
      "created_at": "2025-03-10T08:30:00Z"
    }
  ]
}
```

---

## Storefront API (Public)

> These endpoints are called by the customer-facing storefront, not the admin panel. No auth required unless noted.

**Base URL:** `https://<domain>/api/v1`

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/categories` | List all active categories |
| `GET` | `/products` | List products — query: `?category_slug=`, `?brand=`, `?search=`, `?sort=`, `?page=`, `?limit=` |
| `GET` | `/products/{slug}` | Get product detail by slug |
| `POST` | `/auth/register` | Customer registration |
| `POST` | `/auth/login` | Customer login |
| `POST` | `/auth/refresh` | Rotate customer access token |
| `GET` | `/customers/me` | Get own profile *(auth required)* |
| `PUT` | `/customers/me` | Update own profile *(auth required)* |
| `POST` | `/orders` | Place a new order *(auth required)* |
| `GET` | `/orders/me` | List own orders *(auth required)* |
| `GET` | `/orders/me/{id}` | Get own order detail *(auth required)* |

**Place order payload**

```json
{
  "customer_name": "Nguyen Van A",
  "customer_phone": "0909123456",
  "customer_address": "123 Nguyen Hue, Q1, TP.HCM",
  "items": [
    { "product_id": "uuid-product", "quantity": 2, "size": null }
  ]
}
```

> `subtotal`, `tax`, and `total` are computed server-side from `price_at_purchase` (snapshot of `sell_price` at order time). Clients must not send these values.

---

## Query Conventions

### Pagination

All list endpoints support:

| Parameter | Type | Default | Description |
|---|---|---|---|
| `page` | integer | `1` | 1-indexed page number |
| `limit` | integer | `20` | Items per page, max `100` |

Response always includes `total` (total record count) and `data` array.

### Sorting

Append `?sort=<field>:<direction>` to any list endpoint.

| Example | Meaning |
|---|---|
| `?sort=created_at:desc` | Newest first (default for most lists) |
| `?sort=price:asc` | Cheapest first |
| `?sort=stock_quantity:asc` | Lowest stock first |
| `?sort=name:asc` | Alphabetical |

Multiple sort fields: `?sort=brand:asc,price:desc`

### Date Filtering

| Parameter | Format | Description |
|---|---|---|
| `from` | `YYYY-MM-DD` | Inclusive start date (uses `created_at`) |
| `to` | `YYYY-MM-DD` | Inclusive end date |

### Enum Filter Values

| Field | Accepted values |
|---|---|
| `status` (order) | `PENDING`, `CONFIRMED`, `SHIPPING`, `DELIVERED`, `CANCELLED` |
| `status` (user/customer) | `ACTIVE`, `INACTIVE` |
| `role` | `ADMIN`, `USER` |

---

## Business Rules & Validations

### Pricing

- `sell_price = round(price × (1 − discount_percent / 100))`
- `discount_percent` must be `0–100`. Value `0` means no discount.
- `cost_price` is internal only — never exposed in storefront responses.
- Order `subtotal = Σ (price_at_purchase × quantity)` for all items.
- Order `tax` is computed as a percentage of `subtotal` (configured server-side, e.g. 10 %).
- Order `total = subtotal + tax`.
- `price_at_purchase` is snapshotted at order creation time and never changes.

### Stock

- Stock cannot go below `0`. `EXPORT` adjustments are floored at `0`.
- When an order is placed, `stock_quantity` is decremented immediately per item.
- When an order is `CANCELLED`, stock is restored automatically.
- Low-stock threshold is `≤ 10` units (configurable).

### Order Status Transitions

Valid transitions only (invalid transitions return `422`):

```
PENDING ──► CONFIRMED ──► SHIPPING ──► DELIVERED
   │                                       │
   └──────────────► CANCELLED ◄────────────┘
```

- Only `ADMIN` can cancel a `SHIPPING` or `DELIVERED` order.
- A `DELIVERED` order cannot be edited.

### Slug Generation

- Slugs are auto-generated from `name` using Vietnamese-aware transliteration (e.g. `python-slugify` with `vi` locale).
- If a slug already exists, a numeric suffix is appended: `nuoc-suoi-lavie-500ml-2`.
- Slugs are editable by admin but must remain unique across the table.

### Delete Guards

| Model | Blocked when |
|---|---|
| `Category` | Has 1+ products |
| `Unit` | Referenced by 1+ `ProductUnit` rows |
| `Product` | Referenced by 1+ `OrderItem` rows |
| `Customer` | Has 1+ orders (deactivate instead) |

---

## Error Code Reference

| HTTP | `error` code | When |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Request body fails schema validation |
| `400` | `INVALID_STATUS_TRANSITION` | Order status change violates transition rules |
| `400` | `STOCK_INSUFFICIENT` | Order item quantity exceeds available stock |
| `401` | `UNAUTHORIZED` | Missing or expired token |
| `403` | `FORBIDDEN` | Token valid but role lacks permission |
| `404` | `NOT_FOUND` | Entity does not exist |
| `409` | `DUPLICATE_EMAIL` | Email already registered |
| `409` | `DUPLICATE_SLUG` | Slug already exists |
| `422` | `DELETE_BLOCKED` | Entity has dependents and cannot be deleted |
| `422` | `NEGATIVE_STOCK` | Stock adjustment would result in negative stock |
| `500` | `INTERNAL_ERROR` | Unhandled server error |

**Validation error response (detail)**

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Request validation failed",
  "status_code": 400,
  "details": [
    { "field": "price", "message": "Price must be a positive integer" },
    { "field": "discount_percent", "message": "Must be between 0 and 100" }
  ]
}
```

---

## Database Schema Overview

```
users
  id, email, hashed_password, full_name, role, status, created_at, updated_at

customers
  id, email, hashed_password, full_name, phone, address, role, status, created_at, updated_at
  └─< orders (customer_id)

categories
  id, name, slug, title, created_at, updated_at
  └─< products (category_id)

units
  id, name, created_at, updated_at
  └─< product_units (unit_id)

products
  id, name, slug, brand, category_id, cost_price, price, discount_percent,
  image, description, stock_quantity, default_unit, created_at, updated_at
  ├─< product_units (product_id)
  └─< order_items (product_id)

product_units
  id, product_id, unit_id, quantity_per_unit, is_default

orders
  id, customer_id, status, subtotal, tax, total,
  customer_name, customer_phone, customer_address, created_at, updated_at
  └─< order_items (order_id)

order_items
  id, order_id, product_id, quantity, size, price_at_purchase
```

### Key Relationships

```
Customer ──< Order ──< OrderItem >── Product >── ProductUnit >── Unit
                                         │
                                     Category
```

- `Order.customer_id` is nullable — supports guest checkout.
- `Order` stores a snapshot of customer contact fields (`customer_name`, `customer_phone`, `customer_address`) separately from `Customer` so edits to the customer profile do not retroactively change order records.
- `OrderItem.price_at_purchase` is a snapshot of `Product.sell_price` at order creation time.