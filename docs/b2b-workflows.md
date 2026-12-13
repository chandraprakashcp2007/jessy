# B2B Workflows — Teams and Organisations

## Customer journey

### Individuals

1. Browse the catalogue or open the design studio.
2. Customise a jersey in 2D/3D, with AI assistance if desired.
3. Add to cart, review, and checkout with UPI, card, or net banking.
4. Track the order from production to delivery.
5. Save designs and wishlist items in the account.

### Teams

1. Create a team and set its sport and colours.
2. Add players manually, import a CSV, or share a size collection link.
3. Collect jersey numbers and sizes per player.
4. Review the bulk order and submit it.
5. Track production and delivery.

Only the assigned team manager can view and edit a team. Player size data is scoped to authorised managers.

### Organisations

1. Register the organisation and provide contact and address details.
2. Verify the organisation when required.
3. Manage multiple teams under the organisation.
4. Assign team managers.
5. Request quotations for bulk orders.
6. Approve quotations and raise purchase orders.
7. Track orders, production, and invoices.

Supported organisation types:

- Schools
- Colleges
- Sports academies
- Sports clubs
- Corporate sports teams
- Government bodies
- NGOs

## Backend modules

- `teams` — team CRUD, members, size collection links
- `organisations` — organisation registration, members, quotations, purchase orders

Both are scoped to the authenticated user and enforce manager/organisation membership before exposing data. In production, these use Prisma and S3 for logos and design assets.

## Quotation and purchase order flow

1. An organisation requests a quotation from the sales team.
2. Sales reviews and responds with pricing.
3. The organisation approves the quotation.
4. The organisation raises a purchase order.
5. The order enters production and follows the production workflow.
6. Invoices are issued as applicable.

Exact GST treatment, delivery promises, and invoice wording must be configured before production. Do not invent them.

## Size collection

The team module supports:

- Manual player entry
- CSV import
- A shareable size collection link

In production, the shareable link is signed and scoped to the team and manager, and it can collect sizes from players without requiring them to have an account.

## Role-based access

Role-based access is enforced on both the frontend (navigation) and the backend (guards). Admin roles include:

- Super Admin
- Sales Manager
- Design Team
- Production Manager
- Quality Control
- Inventory Manager
- Customer Support
- Organisation Admin
- Team Manager
- Customer

Hiding a menu item is not the only access control. Backend guards protect every sensitive route and mutation.
