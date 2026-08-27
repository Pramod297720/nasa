# Backend permission matrix

Every protected route must include `requireAuth`, an explicit role policy, and an ownership policy for tenant data.

| Endpoint group | Roles | Ownership rule | Unauthorized response |
|---|---|---|---|
| `/auth/me`, `/addresses/set-default`, `/cart/*`, `/wishlist/*`, `/notifications/*` | Authenticated user | `req.userId` only | 401/403 |
| `/users/*` | Admin; vendor manager only for own vendor staff | Target role/vendor must match | 403 |
| `/vendors/:id` write | Admin or assigned vendor manager | `requireVendorOwnership` | 403 |
| `/orders` customer reads | Customer, admin | `requireOrderOwner` / service query | 404 |
| `/orders/*/vendor-orders/:vendorOrderId/*` fulfillment | Vendor owner, admin | `requireVendorOrderOwner` | 403 |
| `/orders/*/refunds/*` financial mutation | Admin | Controller role check | 403 |
| `/vendor-payables/*` | Admin | Admin-only financial data | 403 |
| `/upload` write/sign/delete | Authenticated; delete admin | Delete admin-only until asset metadata exists | 403 |
| `/payments/*` | Authenticated | Payment service must verify order/payment owner | 403 |
| Catalog reads | Public | Public catalog only | N/A |
| Catalog/master writes | Resource policy required | Must not use `isAuth` alone | 403 |

Routes not represented here are not release-approved until they have a role and ownership policy.
