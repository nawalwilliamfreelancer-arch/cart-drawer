# Shopify Cart Drawer

A slide-out cart for Online Store 2.0 themes. It adds items over AJAX, lets the customer change quantities without leaving the page, and shows how far they are from free shipping.

Built for Dawn, but nothing in it depends on Dawn classes, so it drops into most themes.

## Files

```
sections/cart-drawer.liquid       the drawer markup + theme editor settings
snippets/free-shipping-bar.liquid progress bar, also usable on the cart page
assets/cart-drawer.js             Cart AJAX API calls, open/close, focus trap
assets/cart-drawer.css
```

## Setup

1. Copy the four files into the same folders in your theme
2. In `layout/theme.liquid`, just before `</body>`, add:

   ```liquid
   {% section 'cart-drawer' %}
   ```

3. Give your header cart icon `data-cart-open`:

   ```html
   <a href="{{ routes.cart_url }}" data-cart-open>Cart</a>
   ```

4. Theme editor → Cart drawer → set the free shipping threshold

Product forms are picked up automatically (`form[action*="/cart/add"]`). If JavaScript fails, the forms still submit normally and the cart page still works.

## Free shipping amount

The threshold is set in the store's currency. With Shopify Markets the bar converts it using `Shopify.currency.rate`, so it's close but can be off by rounding. If you run a different threshold per market, set it per market in the shipping settings and keep this as a rough guide.

## Events

The drawer fires `cart:updated` on `document` after every change, with the cart JSON in `event.detail`. Hook your header count or anything else into that.

## License

MIT
