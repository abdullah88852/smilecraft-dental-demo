# SmileCraft Dental Studio — Future Razorpay Integration Architecture (Inactive)

> **Current Production Model:** SmileCraft Dental Studio operates strictly on **PAY AT CLINIC** (`Cash`, `UPI`, `Card`, `Other`). **Razorpay is NOT installed, enabled, or exposed anywhere in the current frontend or backend.** Card numbers, UPI PINs, and banking credentials are never collected on this platform.

---

## Future Online Pre-Payment Security Blueprint (When Authorised)

Before activating Razorpay in a future release, engineers must implement all five server-side guarantees below:

1. **Server-Created Orders (`POST /api/payments/razorpay/order`)**:
   - Consultation/procedure payable amounts must be read exclusively from verified server-side clinic configuration / billing records in PostgreSQL — **never** trusted from client request bodies.
   - Generate the Razorpay Order ID via Razorpay Node SDK (`RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` kept strictly in server env vars).
   - Store a pending `payment_orders` row linking `appointment_id`, `razorpay_order_id`, expected `amount_paise`, and `currency: "INR"`.

2. **Server-Side Payment Signature Verification (`POST /api/payments/razorpay/verify`)**:
   - **NEVER treat the Razorpay frontend handler / success modal as proof of payment.**
   - Re-compute `HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)` and compare against `razorpay_signature` using `crypto.timingSafeEqual`.

3. **Verified Webhooks (`POST /api/webhooks/razorpay`)**:
   - Validate `X-Razorpay-Signature` header against `RAZORPAY_WEBHOOK_SECRET` on the raw HTTP request body.
   - Enforce strict idempotency on `event.id` / `payment.entity.id` so `payment.captured`, `payment.failed`, and `refund.processed` webhook deliveries are processed once.

4. **Authorised Refund Management**:
   - Refunds must only be initiated by authorised Owner/Administrator roles via Razorpay Refund API (`POST /v1/payments/{id}/refund`), recording immutable entries inside `payment_history_logs` & `admin_audit_logs` rather than mutating historical ledger rows.

5. **Payment Status Reconciliation & Confirmation Independence**:
   - Maintain a scheduled server reconciliation job fetching unresolved order statuses directly from Razorpay's Orders API (`paid`, `attempted`, `failed`) so network drops between checkout and browser return never leave unrecorded settlements.
   - Keep appointment scheduling approval independent or explicitly configurable per clinic policy.
