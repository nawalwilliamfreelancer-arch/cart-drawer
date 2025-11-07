(() => {
  const root = window.Shopify && window.Shopify.routes ? window.Shopify.routes.root : '/';

  const formatMoney = (cents) => {
    const currency = (window.Shopify && window.Shopify.currency && window.Shopify.currency.active) || 'USD';
    return new Intl.NumberFormat(document.documentElement.lang || undefined, {
      style: 'currency',
      currency,
    }).format(cents / 100);
  };

  class CartDrawer extends HTMLElement {
    connectedCallback() {
      this.panel = this.querySelector('.cart-drawer__panel');
      this.threshold = parseInt(this.dataset.threshold, 10) || 0;
      this.pending = {};

      document.addEventListener('click', (e) => {
        if (e.target.closest('[data-cart-open]')) {
          e.preventDefault();
          this.open();
        }
        if (e.target.closest('[data-cart-close]')) this.close();
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.isOpen()) this.close();
        if (e.key === 'Tab' && this.isOpen()) this.trapFocus(e);
      });

      document.addEventListener('submit', (e) => {
        const form = e.target.closest('form[action*="/cart/add"]');
        if (!form) return;
        e.preventDefault();
        this.add(form);
      });

      this.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-qty-change]');
        if (!btn) return;
        const line = btn.closest('[data-key]');
        const qtyEl = line.querySelector('[data-qty]');
        const next = Math.max(0, parseInt(qtyEl.textContent, 10) + parseInt(btn.dataset.qtyChange, 10));
        qtyEl.textContent = next;
        this.queueChange(line.dataset.key, next);
      });
    }

    isOpen() {
      return this.classList.contains('is-open');
    }

    open() {
      this.lastFocus = document.activeElement;
      this.classList.add('is-open');
      this.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      this.panel.focus();
    }

    close() {
      this.classList.remove('is-open');
      this.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (this.lastFocus) this.lastFocus.focus();
    }

    trapFocus(e) {
      const focusable = this.panel.querySelectorAll('a[href], button:not([disabled])');
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    async add(form) {
      const button = form.querySelector('[type="submit"]');
      if (button) button.disabled = true;
      try {
        const res = await fetch(`${root}cart/add.js`, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.description || data.message);
        await this.refresh();
        this.open();
      } catch (err) {
        this.showError(err.message);
        this.open();
      } finally {
        if (button) button.disabled = false;
      }
    }

    // Wait until the customer stops clicking before sending the request.
    queueChange(key, quantity) {
      clearTimeout(this.pending[key]);
      this.pending[key] = setTimeout(() => this.change(key, quantity), 350);
    }

    async change(key, quantity) {
      const res = await fetch(`${root}cart/change.js`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ id: key, quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        this.showError(data.description || data.message);
      }
      await this.refresh();
    }

    async refresh() {
      // Section Rendering API gives us the drawer HTML already rendered by Liquid.
      const res = await fetch(`${window.location.pathname}?sections=cart-drawer`);
      const sections = await res.json();
      const doc = new DOMParser().parseFromString(sections['cart-drawer'], 'text/html');

      ['[data-cart-items]', '[data-cart-total]', '[data-shipping-bar]'].forEach((sel) => {
        const fresh = doc.querySelector(sel);
        const current = this.querySelector(sel);
        if (fresh && current) current.replaceWith(fresh);
      });

      const cart = await fetch(`${root}cart.js`).then((r) => r.json());
      document.dispatchEvent(new CustomEvent('cart:updated', { detail: cart }));
      return cart;
    }

    showError(message) {
      const el = this.querySelector('[data-cart-error]');
      if (!el) return;
      el.textContent = message || 'Something went wrong. Please try again.';
      el.hidden = false;
      setTimeout(() => (el.hidden = true), 5000);
    }
  }

  if (!customElements.get('cart-drawer')) customElements.define('cart-drawer', CartDrawer);
  window.formatMoney = window.formatMoney || formatMoney;
})();
