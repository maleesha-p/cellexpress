# Card payment: a later option

**Not part of the website today.** Orders go to the shop as a WhatsApp message and the site has no card payment. These notes are kept for the day the client wants it. PayHere is our suggestion, not the client's decision. No account was made and no keys were used.

Checked in PayHere's documentation (support.payhere.lk, Checkout API and Sandbox and Testing). Account documents, fees and approval steps were not on the pages we could read; ask PayHere.

## From the client
A PayHere merchant account, a domain with HTTPS, and hosting that can run a small server. PayHere approves each domain (up to 24 hours) and gives a Merchant Secret for it. The sandbox (test mode) is a separate account and does not turn into a live one.

## Server work
1. **Create order.** Receive product ids, choices and quantities. Work out prices, stock and delivery fee again on the server; never trust the browser. Save the order as pending.
2. **Sign it.** `hash = UPPER(MD5(merchant_id + order_id + amount + currency + UPPER(MD5(merchant_secret))))`, amount with 2 decimals and no commas. The secret stays on the server.
3. **Return** `{ action, fields }`. The site posts these to `https://sandbox.payhere.lk/pay/checkout` (test) or `https://www.payhere.lk/pay/checkout` (live). Required fields: merchant_id, return_url, cancel_url, notify_url, first_name, last_name, email, phone, address, city, country, order_id, items, currency, amount, hash. Store pickup orders also need an address and city value.
4. **Receive the result** at `notify_url`, a public address (not localhost). Check `md5sig = UPPER(MD5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + UPPER(MD5(merchant_secret))))`, plus the amount and currency, before marking an order paid. Status: 2 paid, 0 pending, -1 cancelled, -2 failed, -3 charged back.
5. **Show the result.** The return page gets no payment status, so it must ask our server.

## In this project
An earlier preview had a demo payment page and an inactive, untested `payhere` adapter in `src/js/payments.js`. Both were removed and are still in the git history (commit `1bfca08`). The checkout and a page that shows the result have to be built again around the server.
