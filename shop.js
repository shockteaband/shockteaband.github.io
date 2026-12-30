// The shop. To switch from Bandcamp to our own Shopify checkout:
//   1. Set `store` to the Shopify address, like "shock-tea.myshopify.com".
//   2. Give every product its sizes and Shopify variant IDs, like
//      variants: [["S", 111], ["M", 222]]. One-size items use [["", 333]].
// A product without variants keeps its Bandcamp link. Card details are only
// ever typed on Shopify, never here.
const SHOP = {
  store: "",
  products: [
    { name: "Shock Tea Chai", price: 20, img: "merch-chai.jpg", size: [900, 753], alt: "Front and back of the Shock Tea chai pouch.", bandcamp: "shock-tea-chai", variants: [] },
    { name: "Shock Tea-Shirt", price: 25, img: "merch-shirt.jpg", size: [700, 881], alt: "Black T-shirt with the red many-eyed Shock Tea creature.", bandcamp: "shock-tea-shirt", variants: [] },
    { name: "Plain White Tea", price: 25, img: "merch-white-tea.jpg", size: [554, 726], alt: "White T-shirt with Shock Tea in black block letters.", bandcamp: "plain-white-tea", variants: [] },
  ],
  soon: "Ringer shirts, cream shirts, vinyl, stickers and enamel pins are on the way.",
};

// Add ?shop=demo to the address to try the cart before Shopify is connected.
const demo = new URLSearchParams(location.search).get("shop") === "demo";
if (demo) SHOP.products.forEach((p, i) => (p.variants = i ? ["S", "M", "L", "XL"].map((s, n) => [s, i * 10 + n]) : [["", 1]]));

const make = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const items = new Map(); // variant ID -> { label, price, count }
const cart = document.querySelector(".cart");
const opener = document.querySelector(".cart-open");

function draw() {
  const rows = [...items];
  const count = rows.reduce((n, [, i]) => n + i.count, 0);
  opener.hidden = !count;
  opener.querySelector("span").textContent = count;
  cart.querySelector("ul").replaceChildren(
    ...rows.map(([id, i]) =>
      make("li", {}, make("span", { textContent: `${i.count} x ${i.label}` }), make("span", { textContent: `$${i.price * i.count}` }),
        make("button", { type: "button", textContent: "Remove", ariaLabel: `Remove ${i.label}`, onclick: () => (items.delete(id), draw()) })))
  );
  const total = rows.reduce((n, [, i]) => n + i.price * i.count, 0);
  cart.querySelector(".total").textContent = count ? `$${total} before shipping and tax` : "Your cart is empty.";
  const go = cart.querySelector(".checkout");
  go.hidden = !count;
  if (SHOP.store) go.href = `https://${SHOP.store}/cart/${rows.map(([id, i]) => `${id}:${i.count}`).join(",")}`;
  else go.textContent = "Checkout opens when Shopify is connected";
}

document.getElementById("goods").append(
  ...SHOP.products.map((p) => {
    const page = `https://shocktea.bandcamp.com/merch/${p.bandcamp}`;
    const buy = make("div", { className: "buy" });
    if (p.variants.length && (SHOP.store || demo)) {
      const pick = make("select", { ariaLabel: `${p.name} size` }, ...p.variants.map(([s, id]) => make("option", { value: id, textContent: s })));
      if (p.variants.length > 1) buy.append(pick);
      buy.append(make("button", {
        type: "button", className: "button", textContent: "Add to cart",
        onclick: () => {
          const [size, id] = p.variants[pick.selectedIndex];
          const item = items.get(id) || { label: size ? `${p.name}, ${size}` : p.name, price: p.price, count: 0 };
          item.count++;
          items.set(id, item);
          draw();
          cart.showModal();
        },
      }));
    } else buy.append(make("a", { className: "button", href: page, textContent: "Buy on Bandcamp" }));
    return make("li", {},
      make("img", { src: `assets/img/${p.img}`, width: p.size[0], height: p.size[1], loading: "lazy", alt: p.alt }),
      make("strong", { textContent: p.name }), ` $${p.price}`, buy);
  })
);
document.getElementById("soon").textContent = SHOP.soon;
opener.addEventListener("click", () => cart.showModal());
