import { Link } from "react-router-dom";
import { Plus, Star, ShoppingCart, ChevronRight, Wallet as WalletIcon, ArrowRight } from "lucide-react";
import { useTheme } from "../../theme/ThemeContext";
import Badge from "../ui/Badge";
import Price from "../ui/Price";
import NotificationItem from "../notifications/NotificationItem";

/**
 * Renders the structured results the agent's tools returned (see api/agent.js
 * for the contract). Each card type reuses the shapes the storefront pages
 * already use, so the chat looks like part of the app and the images come
 * straight from the backend — the LLM never has to type a URL.
 */

// tool results may be an array, a Spring Page ({content: []}) or one object
const asList = (d) => {
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.content)) return d.content;
  return d && typeof d === "object" && !d.error ? [d] : [];
};

const orderTone = (s) => (s === "DELIVERED" ? "success" : s === "CANCELLED" ? "danger" : "warn");
const money = (n) => `₹${Number(n ?? 0).toLocaleString("en-IN")}`;
const unitPrice = (p) => p.discountPrice ?? p.price;

function Label({ children }) {
  const { t } = useTheme();
  return <p className={`mb-2 font-mono text-[11px] uppercase tracking-widest ${t.faint}`}>{children}</p>;
}

/* ---------------------------------------------------------------- products */

function ProductMini({ product, onAddToCart, onNavigate }) {
  const { t } = useTheme();
  const img = product.thumbnail ?? product.images?.[0];
  const hasDiscount = product.discountPrice != null && product.discountPrice < product.price;
  const pct = hasDiscount ? Math.round((1 - product.discountPrice / product.price) * 100) : 0;

  return (
    <div className={`w-40 shrink-0 snap-start border ${t.border} ${t.surface}`}>
      <Link to={`/products/${product.id}`} onClick={onNavigate} className="relative block">
        <div className={`aspect-square overflow-hidden ${t.bg}`}>
          {img ? (
            <img src={img} alt={product.title} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <div className={`flex h-full items-center justify-center text-xs ${t.faint}`}>No image</div>
          )}
        </div>
        {pct > 0 && (
          <span className="absolute left-0 top-0 bg-orange-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-950">
            -{pct}%
          </span>
        )}
      </Link>
      <div className="p-2.5">
        <div className="mb-1 flex items-center justify-between gap-1">
          <span className={`truncate font-mono text-[10px] uppercase tracking-wider ${t.faint}`}>{product.category}</span>
          {product.rating != null && (
            <span className={`flex shrink-0 items-center gap-0.5 font-mono text-[11px] ${t.muted}`}>
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {product.rating}
            </span>
          )}
        </div>
        <Link
          to={`/products/${product.id}`}
          onClick={onNavigate}
          className={`mb-2 block line-clamp-2 min-h-[2.5rem] text-xs font-bold leading-tight ${t.text} hover:text-orange-500`}
        >
          {product.title}
        </Link>
        <div className="flex items-center justify-between gap-1">
          <Price amount={product.price} discount={product.discountPrice} className={`text-xs font-bold ${t.text}`} />
          {onAddToCart && (
            <button
              onClick={() => onAddToCart(product)}
              title="Add to cart"
              className={`border ${t.border} p-1.5 ${t.muted} hover:border-orange-500 hover:text-orange-500`}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ProductsCard({ data, onAddToCart, onNavigate }) {
  const { t } = useTheme();
  const products = asList(data).filter((p) => p && p.id != null);
  if (products.length === 0) return null;

  return (
    <div>
      <Label>// {products.length} {products.length === 1 ? "product" : "products"}</Label>
      <div className="-mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-2">
        {products.map((p) => (
          <ProductMini key={p.id} product={p} onAddToCart={onAddToCart} onNavigate={onNavigate} />
        ))}
      </div>
      {products.length > 1 && <p className={`font-mono text-[10px] ${t.faint}`}>← swipe for more →</p>}
    </div>
  );
}

/* -------------------------------------------------------------------- cart */

function ThumbRow({ item, qty, onNavigate }) {
  const { t } = useTheme();
  return (
    <Link
      to={`/products/${item.id}`}
      onClick={onNavigate}
      className={`flex items-center gap-3 border ${t.border} ${t.surface} p-2.5 ${t.borderHover}`}
    >
      <img src={item.thumbnail} alt={item.title} loading="lazy" className={`h-14 w-14 shrink-0 border ${t.border} object-cover`} />
      <div className="min-w-0 flex-1">
        <p className={`line-clamp-2 text-xs font-bold ${t.text}`}>{item.title}</p>
        {qty != null && <p className={`font-mono text-[11px] ${t.faint}`}>Qty {qty}</p>}
      </div>
      <Price amount={item.price} discount={item.discountPrice} className={`shrink-0 text-xs ${t.muted}`} />
    </Link>
  );
}

function CartCard({ data, onNavigate }) {
  const { t } = useTheme();
  const items = asList(data).filter((p) => p && p.id != null);

  if (items.length === 0)
    return (
      <div className={`flex items-center gap-3 border ${t.border} ${t.surface} p-3`}>
        <ShoppingCart className={`h-5 w-5 ${t.faint}`} />
        <p className={`text-sm ${t.muted}`}>Your cart is empty.</p>
      </div>
    );

  const total = items.reduce((s, i) => s + unitPrice(i) * (i.quantity ?? 1), 0);
  return (
    <div>
      <Label>// your.cart</Label>
      <div className="space-y-2">
        {items.map((i) => (
          <ThumbRow key={i.id} item={i} qty={i.quantity} onNavigate={onNavigate} />
        ))}
      </div>
      <div className={`mt-2 flex items-center justify-between border-t ${t.border} pt-2`}>
        <span className={`text-xs font-bold uppercase tracking-wide ${t.muted}`}>Total</span>
        <span className={`font-mono text-base font-black ${t.text}`}>{money(total)}</span>
      </div>
      <Link
        to="/cart"
        onClick={onNavigate}
        className="mt-2 flex items-center justify-center gap-1 bg-orange-500 px-3 py-2 text-xs font-bold uppercase tracking-wide text-zinc-950 hover:bg-orange-400"
      >
        Open cart <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

/* ------------------------------------------------------------------ orders */

function OrdersCard({ data, onNavigate }) {
  const { t } = useTheme();
  const orders = asList(data).filter((o) => o && o.id != null);
  if (orders.length === 0)
    return <p className={`border ${t.border} ${t.surface} p-3 text-sm ${t.muted}`}>No orders yet.</p>;

  const shown = [...orders].reverse().slice(0, 5); // newest first
  return (
    <div>
      <Label>// order.history</Label>
      <div className="space-y-2">
        {shown.map((o) => (
          <Link
            key={o.id}
            to={`/orders/${o.id}`}
            onClick={onNavigate}
            className={`flex items-center justify-between gap-2 border ${t.border} ${t.surface} p-3 ${t.borderHover}`}
          >
            <div className="min-w-0">
              <p className={`font-mono text-[11px] ${t.faint}`}>
                #{o.id}
                {o.date && ` · ${new Date(o.date).toLocaleDateString()}`}
              </p>
              <p className={`mt-0.5 text-sm font-bold ${t.text}`}>
                {o.products?.length ?? 0} {(o.products?.length ?? 0) === 1 ? "item" : "items"} · {money(o.totalAmount)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge tone={orderTone(o.status)}>{o.status}</Badge>
              <ChevronRight className={`h-4 w-4 ${t.faint}`} />
            </div>
          </Link>
        ))}
      </div>
      {orders.length > shown.length && (
        <Link to="/orders" onClick={onNavigate} className="mt-2 block text-xs font-bold text-orange-500 hover:text-orange-400">
          View all {orders.length} orders →
        </Link>
      )}
    </div>
  );
}

function OrderDetailCard({ data, onNavigate }) {
  const { t } = useTheme();
  if (!data || !Array.isArray(data.products)) return null;
  const id = data.id ?? data.orderId;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <Label>// order{id != null ? `.${id}` : ""}</Label>
        <Badge tone={orderTone(data.status)}>{data.status}</Badge>
      </div>
      <div className="space-y-2">
        {data.products.map((p, i) => (
          <ThumbRow key={p.id ?? i} item={p} qty={data.quantity?.[i]} onNavigate={onNavigate} />
        ))}
      </div>
      <div className={`mt-2 flex items-center justify-between border-t ${t.border} pt-2`}>
        <span className={`font-mono text-[11px] ${t.faint}`}>{data.date && new Date(data.date).toLocaleString()}</span>
        <span className={`font-mono text-base font-black ${t.text}`}>{money(data.totalAmount)}</span>
      </div>
      {id != null && (
        <Link to={`/orders/${id}`} onClick={onNavigate} className="mt-2 block text-xs font-bold text-orange-500 hover:text-orange-400">
          Open full order →
        </Link>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ wallet */

function WalletCard({ data, onNavigate }) {
  const { t } = useTheme();
  const w = Array.isArray(data) ? data[0] : data;
  if (!w || w.balance == null) return null;
  return (
    <Link to="/wallet" onClick={onNavigate} className={`flex items-center justify-between border ${t.border} ${t.surface} p-4 ${t.borderHover}`}>
      <div>
        <p className={`font-mono text-[11px] uppercase tracking-widest ${t.faint}`}>// wallet{w.id != null ? `.${w.id}` : ""}</p>
        <p className={`text-[11px] font-bold uppercase tracking-wide ${t.muted}`}>Available balance</p>
        <p className={`mt-0.5 font-mono text-2xl font-black ${t.text}`}>
          ₹{Number(w.balance).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
        </p>
      </div>
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-500/10">
        <WalletIcon className="h-5 w-5 text-orange-500" />
      </div>
    </Link>
  );
}

function PaymentsCard({ data, onNavigate }) {
  const { t } = useTheme();
  const payments = asList(data).filter((p) => p && p.id != null);
  if (payments.length === 0)
    return <p className={`border ${t.border} ${t.surface} p-3 text-sm ${t.muted}`}>No transactions yet.</p>;

  const shown = [...payments].reverse().slice(0, 6);
  return (
    <div>
      <Label>// payment.history</Label>
      <div className="space-y-2">
        {shown.map((p) => (
          <div key={p.id} className={`flex items-center justify-between gap-2 border ${t.border} ${t.surface} p-3`}>
            <div className="min-w-0">
              <p className={`text-sm font-bold ${t.text}`}>Order #{p.orderId}</p>
              <p className={`truncate font-mono text-[11px] ${t.faint}`}>
                {p.createdAt && new Date(p.createdAt).toLocaleDateString()} {p.message && `· ${p.message}`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className={`font-mono text-sm ${t.text}`}>{money(p.amount)}</span>
              <Badge tone={p.status === "SUCCESS" ? "success" : "danger"}>{p.status}</Badge>
            </div>
          </div>
        ))}
      </div>
      {payments.length > shown.length && (
        <Link to="/wallet" onClick={onNavigate} className="mt-2 block text-xs font-bold text-orange-500 hover:text-orange-400">
          View all transactions →
        </Link>
      )}
    </div>
  );
}

/* ----------------------------------------------------------- notifications */

function NotificationsCard({ data, onNavigate }) {
  const { t } = useTheme();
  const items = asList(data).filter((n) => n && n.id != null);
  if (items.length === 0)
    return <p className={`border ${t.border} ${t.surface} p-3 text-sm ${t.muted}`}>No notifications.</p>;

  const shown = [...items].reverse().slice(0, 5);
  return (
    <div>
      <Label>// notifications</Label>
      <div className="space-y-2">
        {shown.map((n) => (
          <NotificationItem key={n.id} notification={n} />
        ))}
      </div>
      {items.length > shown.length && (
        <Link to="/notifications" onClick={onNavigate} className="mt-2 block text-xs font-bold text-orange-500 hover:text-orange-400">
          View all {items.length} →
        </Link>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- dispatch */

export default function AgentCard({ card, onAddToCart, onNavigate }) {
  switch (card?.type) {
    case "products":
      return <ProductsCard data={card.data} onAddToCart={onAddToCart} onNavigate={onNavigate} />;
    case "cart":
      return <CartCard data={card.data} onNavigate={onNavigate} />;
    case "orders":
      return <OrdersCard data={card.data} onNavigate={onNavigate} />;
    case "order_detail":
      return <OrderDetailCard data={card.data} onNavigate={onNavigate} />;
    case "wallet":
      return <WalletCard data={card.data} onNavigate={onNavigate} />;
    case "payments":
      return <PaymentsCard data={card.data} onNavigate={onNavigate} />;
    case "notifications":
      return <NotificationsCard data={card.data} onNavigate={onNavigate} />;
    default:
      return null; // unknown card type: the text reply still shows
  }
}
