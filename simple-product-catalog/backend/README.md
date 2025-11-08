# Backend - Simple Product Catalog

Node + Express backend that stores products in a local JSON file (`db.json`).

Endpoints:
- `GET /products` - list products. Optional query parameters:
  - `q` (string) - search by name (case-insensitive)
  - `sort` (string) - `price_asc` or `price_desc`
- `POST /products` - add product. Body `{ name: string, price: number }`
- `PUT /products/:id` - update product
- `DELETE /products/:id` - delete product

Install & run:
```bash
cd backend
npm install
npm start
```
Server runs on port 4000 by default.