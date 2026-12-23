// Payment step. The pages only call CE.payments.start(order).
// To go live, set config.payment to { "active": "payhere", "orderApi": "https://..." }.
// See docs/payments.md. No keys or secrets may ever be placed in this file.
(() => {
  const cfg = CE.D.config.payment;
  const adapters = {
    // Preview only: takes no money and asks for no card details.
    demo: { start() { location.href = 'payment-demo.html'; } },

    // Not active and not tested. Our server checks price and stock, signs the
    // order, and returns { action, fields } for the payment company's own page.
    payhere: {
      async start(order) {
        const r = await fetch(cfg.orderApi, {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ customer: order.customer, items: order.lines.map(({ id, v, note, qty }) => ({ id, v, note, qty })) }),
        });
        if (!r.ok) throw new Error('Order was not accepted');
        const { action, fields } = await r.json();
        if (!/^https:\/\/(www|sandbox)\.payhere\.lk\/pay\/checkout$/.test(action)) throw new Error('Unexpected payment address');
        const f = document.createElement('form'); f.method = 'post'; f.action = action;
        for (const [name, value] of Object.entries(fields)) f.append(Object.assign(document.createElement('input'), { type: 'hidden', name, value }));
        document.body.append(f); f.submit();
      },
    },
  };
  CE.payments = { active: cfg.active, start: order => adapters[cfg.active].start(order) };
})();
