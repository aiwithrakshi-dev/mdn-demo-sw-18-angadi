/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {
  AlertCircle,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Boxes,
  Check,
  CheckCircle2,
  ChevronRight,
  Clipboard,
  Clock3,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Filter,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  Link2,
  Loader2,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tags,
  Truck,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { api as sharedApi, productImage } from "../lib/api";
import { Credit } from "../components/angadi";
import { CREDIT } from "../../../shared/credits";
import { variantLabel, itemQuantity, itemTotalPaise } from "../../../shared/order-display";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../components/ui/dialog";
import "../styles/seller.css";

type AnyRecord = Record<string, any>;
type Role = "seller_owner" | "staff" | "admin" | string;

type ResourceState<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
};

const API_PREFIX = "/api/v1";

function endpoint(path: string) {
  return path.startsWith("/api/")
    ? path
    : `${API_PREFIX}${path.startsWith("/") ? path : `/${path}`}`;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  return sharedApi<T>(endpoint(path), options);
}

function useResource<T>(path: string | null): ResourceState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce(value => value + 1), []);

  useEffect(() => {
    if (!path) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    request<T>(path)
      .then(result => {
        if (!cancelled) setData(result);
      })
      .catch((reason: unknown) => {
        if (!cancelled)
          setError(
            reason instanceof Error
              ? reason.message
              : "Could not load this view"
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [path, nonce]);

  return { data, loading, error, reload };
}

function resourceItems<T>(payload: any): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (Array.isArray(payload?.items)) return payload.items as T[];
  if (Array.isArray(payload?.data)) return payload.data as T[];
  if (Array.isArray(payload?.results)) return payload.results as T[];
  return [];
}

function numericMoney(value: unknown) {
  const parsed = Number(
    typeof value === "string" ? value.replace(/[^0-9.-]/g, "") : value || 0
  );
  return Number.isFinite(parsed) ? parsed / 100 : 0;
}

function money(value: unknown) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(numericMoney(value));
}

function shortDate(value: unknown) {
  if (!value) return "—";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function titleCase(value: unknown) {
  return String(value || "—")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, character => character.toUpperCase());
}

function unwrap(payload: any, ...keys: string[]) {
  let result = payload;
  for (const key of keys) result = result?.[key];
  return result;
}

function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled = false,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "quiet" | "outline" | "danger";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      className={`seller-button seller-button--${variant} ${className}`}
      disabled={disabled}
      onClick={onClick}
      type={type}
    >
      {children}
    </button>
  );
}

function StatusPill({ value }: { value: unknown }) {
  const normalized = String(value || "pending").toLowerCase();
  const tone =
    normalized.includes("paid") ||
    normalized.includes("deliver") ||
    normalized.includes("confirm")
      ? "paid"
      : normalized.includes("ship")
        ? "info"
        : normalized.includes("cancel") || normalized.includes("rto")
          ? "error"
          : "waiting";
  const Icon =
    tone === "paid"
      ? CheckCircle2
      : tone === "info"
        ? Truck
        : tone === "error"
          ? AlertCircle
          : Clock3;
  return (
    <span className={`seller-pill seller-pill--${tone}`}>
      <Icon size={14} aria-hidden="true" /> {titleCase(value)}
    </span>
  );
}

function LoadingBlock({ rows = 3 }: { rows?: number }) {
  return (
    <div className="seller-loading" role="status" aria-label="Loading">
      <span />
      <span />
      <span />
      {rows > 3 && <span />}
    </div>
  );
}

function ErrorBlock({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div className="seller-state seller-state--error" role="alert">
      <AlertCircle size={22} />
      <div>
        <strong>We couldn’t load this view</strong>
        <p>{message}</p>
      </div>
      <Button variant="outline" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

function EmptyBlock({
  icon: Icon = Boxes,
  title,
  message,
  action,
}: {
  icon?: typeof Boxes;
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="seller-state seller-state--empty">
      <Icon size={26} />
      <strong>{title}</strong>
      <p>{message}</p>
      {action}
    </div>
  );
}

function PermissionBlock({ message = "You do not have access to this area." }: { message?: string }) {
  return (
    <EmptyBlock
      icon={ShieldCheck}
      title="Access limited"
      message={message}
    />
  );
}

function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="seller-page-header">
      <div>
        <span className="seller-eyebrow">{eyebrow || "Workspace"}</span>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="seller-header-action">{action}</div>}
    </div>
  );
}

const navGroups = [
  {
    label: "Run your shop",
    items: [
      { label: "Today", href: "/app", icon: LayoutDashboard },
      { label: "Orders", href: "/app/orders", icon: ShoppingBag },
      { label: "Products", href: "/app/products", icon: Boxes },
      { label: "Collections", href: "/app/collections", icon: Tags },
    ],
  },
  {
    label: "Stay close",
    items: [
      { label: "Inbox", href: "/app/inbox", icon: Inbox },
      { label: "Replies", href: "/app/replies", icon: MessageSquare },
      { label: "Customers", href: "/app/customers", icon: UsersRound },
    ],
  },
  {
    label: "Grow steadily",
    items: [
      { label: "Shipping", href: "/app/shipping", icon: Truck },
      { label: "Reports", href: "/app/reports", icon: FileText },
      { label: "Share shop", href: "/app/share", icon: Share2 },
    ],
  },
];

function AppMark() {
  return (
    <Link className="seller-brand" to="/app">
      <span className="seller-brand-mark" aria-hidden="true">a</span>
      <span>angadi</span>
    </Link>
  );
}

function Sidebar({
  collapsed,
  onToggle,
  role,
}: {
  collapsed: boolean;
  onToggle: () => void;
  role: Role;
}) {
  const location = useLocation();
  return (
    <aside
      className={`seller-sidebar ${collapsed ? "seller-sidebar--collapsed" : ""}`}
    >
      <div className="seller-sidebar-top">
        <AppMark />
        <button
          className="seller-icon-button seller-sidebar-toggle"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen size={20} />
          ) : (
            <PanelLeftClose size={20} />
          )}
        </button>
      </div>
      <nav className="seller-nav" aria-label="Seller workspace">
        {navGroups.map(group => (
          <div className="seller-nav-group" key={group.label}>
            <span className="seller-nav-label">{group.label}</span>
            {group.items.map(item => {
              const active =
                item.href === "/app"
                  ? location.pathname === "/app" ||
                    location.pathname === "/app/"
                  : location.pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={`seller-nav-item ${active ? "is-active" : ""}`}
                  key={item.href}
                  to={item.href}
                >
                  <Icon size={19} strokeWidth={1.6} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
        <div className="seller-nav-group seller-nav-group--last">
          <span className="seller-nav-label">Workspace</span>
          {role !== "staff" && <>
            <Link className={`seller-nav-item ${location.pathname.startsWith("/app/team") ? "is-active" : ""}`} to="/app/team">
              <UsersRound size={19} strokeWidth={1.6} /><span>Team</span>
            </Link>
            <Link className={`seller-nav-item ${location.pathname.startsWith("/app/settings") ? "is-active" : ""}`} to="/app/settings">
              <Settings size={19} strokeWidth={1.6} /><span>Settings</span>
            </Link>
          </>}
          <Link
            className={`seller-nav-item ${location.pathname.startsWith("/app/about") ? "is-active" : ""}`}
            to="/app/about"
          >
            <HelpCircle size={19} strokeWidth={1.6} />
            <span>About Angadi</span>
          </Link>
        </div>
      </nav>
      {collapsed ? <a className="seller-credit-icon" href={CREDIT.url} target="_blank" rel="noopener noreferrer" title={CREDIT.line} aria-label={CREDIT.line}><HelpCircle size={20}/></a> : (
        <div className="seller-credit">
          <span>Morning bazaar workspace</span>
          <Credit/>
        </div>
      )}
    </aside>
  );
}

function Topbar({
  shop,
  role,
  onMenu,
}: {
  shop: AnyRecord;
  role: Role;
  onMenu: () => void;
}) {
  const [search, setSearch] = useState("");
  const [notifications, setNotifications] = useState(false);
  const notices = useResource<AnyRecord>(notifications ? "/notifications" : null);
  const navigate = useNavigate();
  return (
    <header className="seller-topbar">
      <div className="seller-mobile-menu">
        <button
          className="seller-icon-button"
          onClick={onMenu}
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>
      </div>
      <div className="seller-shop-context">
        <span className="seller-shop-dot" />
        <div>
          <strong>{shop?.shop_name || shop?.name || "Your shop"}</strong>
          <small>
            {role === "platform_admin" ? "Platform admin" : "Demo plan · no billing"}
          </small>
        </div>
        <ChevronRight size={15} />
      </div>
      <div className="seller-topbar-tools">
        <form className="seller-search" onSubmit={event=>{event.preventDefault();navigate(`/app/orders?search=${encodeURIComponent(search)}`)}}>
          <Search size={18} />
          <input
            aria-label="Search workspace"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search orders, products…"
          />
        </form>
        <button className="seller-icon-button" aria-label="Notifications" aria-expanded={notifications} onClick={()=>setNotifications(!notifications)}>
          <Bell size={20} />
        </button>
        {notifications&&<div className="seller-notices"><h2>Notifications</h2>{notices.loading?<p>Opening notifications…</p>:notices.error?<p role="alert">{notices.error}</p>:resourceItems<AnyRecord>(notices.data).length?resourceItems<AnyRecord>(notices.data).map(n=><p key={n.id}>{n.message||n.body||n.title}</p>):<p>You're up to date. New order reminders will appear here.</p>}<Button variant="quiet" onClick={()=>setNotifications(false)}>Close notifications</Button></div>}
        <Link
          className="seller-avatar"
          to={role==='staff'?'/app/about':'/app/settings/account'}
          aria-label="Account settings"
        >
          {String(shop?.shop_name || shop?.name || "A")
            .slice(0, 1)
            .toUpperCase()}
        </Link>
      </div>
    </header>
  );
}

function MobileNav({onMore}:{onMore:()=>void}) {
  const location = useLocation();
  const items = [
    { label: "Today", href: "/app", icon: LayoutDashboard },
    { label: "Orders", href: "/app/orders", icon: ShoppingBag },
    { label: "Products", href: "/app/products", icon: Boxes },
    { label: "Inbox", href: "/app/inbox", icon: Inbox },
  ];
  return (
    <nav className="seller-mobile-nav" aria-label="Mobile workspace navigation">
      {items.map(item => {
        const Icon = item.icon;
        const active =
          item.href === "/app"
            ? location.pathname === "/app"
            : location.pathname.startsWith(item.href);
        return (
          <Link
            className={active ? "is-active" : ""}
            key={item.href}
            to={item.href}
          >
            <Icon size={20} />
            <span>{item.label}</span>
          </Link>
        );
      })}
      <button onClick={onMore} aria-label="More workspace options"><Menu size={20}/><span>More</span></button>
    </nav>
  );
}

function KpiCard({
  label,
  value,
  detail,
  tone = "neutral",
  icon: Icon = ShoppingBag,
  href,
}: {
  label: string;
  value: string;
  detail: string;
  tone?: string;
  icon?: typeof ShoppingBag;
  href?: string;
}) {
  const content = (
    <div className={`seller-kpi seller-kpi--${tone}`}>
      <div className="seller-kpi-top">
        <span>{label}</span>
        <span className="seller-kpi-icon">
          <Icon size={18} />
        </span>
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
  return href ? (
    <Link to={href} className="seller-card-link">
      {content}
    </Link>
  ) : (
    content
  );
}

function SalesChart({ sales }: { sales: AnyRecord[] }) {
  const chartData = sales.map(item => ({
    date: new Date(item.date || item.day || item.label || "").toLocaleDateString("en-IN",{day:"numeric",month:"short"}),
    sales: numericMoney(
      item.sales ?? item.total ?? item.amount ?? item.value ?? 0
    ),
  }));
  return (
    <div className="seller-chart-wrap">
      {chartData.length ? (
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart
            data={chartData}
            margin={{ top: 12, right: 8, left: -14, bottom: 0 }}
          >
            <defs>
              <linearGradient id="sellerSalesFill" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--primary)"
                  stopOpacity={0.2}
                />
                <stop
                  offset="100%"
                  stopColor="var(--primary)"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke="var(--line)"
              strokeDasharray="4 6"
            />
            <XAxis
              dataKey="date"
              tick={{ fill: "var(--ink-2)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fill: "var(--ink-2)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={value => `₹${Math.round(value / 1000)}k`}
            />
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--line)",
                borderRadius: 10,
                color: "var(--ink)",
                fontFamily: "Lexend",
              }}
              formatter={(value: number) => [money(value), "Sales"]}
            />
            <Area
              type="monotone"
              dataKey="sales"
              stroke="var(--primary)"
              fill="url(#sellerSalesFill)"
              strokeWidth={2.5}
              activeDot={{
                r: 5,
                fill: "var(--primary)",
                stroke: "var(--surface)",
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <EmptyBlock
          icon={FileText}
          title="Sales will appear here"
          message="Once orders come in, this seven-day view will show your rhythm."
        />
      )}
    </div>
  );
}

function Dashboard() {
  const dashboard = useResource<AnyRecord>("/dashboard");
  const navigate = useNavigate();
  const dashboardData = dashboard.data?.data || dashboard.data || {};
  const stats = dashboardData.stats || {};
  const salesItems = resourceItems<AnyRecord>(dashboardData.sales);
  const orderItems = resourceItems<AnyRecord>(
    dashboardData.recentOrders || dashboardData.recent_orders
  );
  const attentionItems = resourceItems<AnyRecord>(dashboardData.activity);
  const shopLink =
    stats.shop_url ||
    stats.storefront_url ||
    dashboardData.shopUrl ||
    dashboardData.shop_url;
  const quickAction = async (path: string, label: string) => {
    try {
      await navigator.clipboard?.writeText(path);
    } finally {
      window.dispatchEvent(
        new CustomEvent("angadi:toast", { detail: `${label} copied` })
      );
    }
  };
  if (dashboard.loading)
    return (
      <>
        <PageHeader
          eyebrow="Good morning"
          title="Today"
          description="A calm view of what needs your attention."
        />
        <LoadingBlock rows={5} />
      </>
    );
  if (dashboard.error)
    return <ErrorBlock message={dashboard.error} retry={dashboard.reload} />;
  return (
    <div className="seller-dashboard">
      <PageHeader
        eyebrow="Good morning"
        title={stats.greeting ? `${stats.greeting}` : "Today"}
        description={
          stats.date_label || "A calm view of what needs your attention."
        }
        action={
          <Button onClick={() => navigate("/app/share")}>
            <Share2 size={17} /> Share your shop
          </Button>
        }
      />
      <section className="seller-kpi-grid" aria-label="Today's key numbers">
        <KpiCard
          label="Today's sales"
          value={money(stats.today_sales ?? stats.sales ?? 0)}
          detail={stats.sales_change_label || "From confirmed orders"}
          tone="primary"
          icon={ArrowUpRight}
          href="/app/reports"
        />
        <KpiCard
          label="New orders"
          value={String(stats.new_orders ?? stats.orders_count ?? 0)}
          detail={stats.new_orders_label || "Need a first look"}
          icon={ShoppingBag}
          href="/app/orders"
        />
        <KpiCard
          label="To pack"
          value={String(stats.to_pack ?? 0)}
          detail={stats.to_pack_label || "Ready after confirmation"}
          tone="waiting"
          icon={Package}
          href="/app/orders?status=confirmed"
        />
        <KpiCard
          label="To ship"
          value={String(stats.to_ship ?? 0)}
          detail={stats.to_ship_label || "Labels may be next"}
          tone="info"
          icon={Truck}
          href="/app/shipping"
        />
      </section>
      <section className="seller-main-grid">
        <div className="seller-card seller-chart-card">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Sales pulse</span>
              <h2>Recent paid sales</h2>
            </div>
            <Link className="seller-inline-link" to="/app/reports">
              View reports <ChevronRight size={15} />
            </Link>
          </div>
          <SalesChart sales={salesItems} />
        </div>
        <div className="seller-card seller-focus-card">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Today's focus</span>
              <h2>Keep the promise</h2>
            </div>
            <Sparkles size={19} className="seller-card-head-icon" />
          </div>
          <div className="seller-focus-list">
            {[
              [
                "Confirm payments",
                stats.awaiting_confirmation ?? 0,
                "/app/orders?status=new",
                Clock3,
              ],
              [
                "Prepare parcels",
                stats.to_pack ?? 0,
                "/app/orders?status=confirmed",
                Package,
              ],
              ["Send tracking", stats.to_ship ?? 0, "/app/shipping", Truck],
            ].map(([label, value, href, Icon]) => {
              const FocusIcon = Icon as typeof Clock3;
              return (
                <Link
                  className="seller-focus-row"
                  to={href as string}
                  key={String(label)}
                >
                  <span className="seller-focus-icon">
                    <FocusIcon size={17} />
                  </span>
                  <span>
                    <strong>{label}</strong>
                    <small>
                      {Number(value) ? `${value} waiting` : "All clear for now"}
                    </small>
                  </span>
                  <ChevronRight size={16} />
                </Link>
              );
            })}
          </div>
          <div className="seller-focus-note">
            <CheckCircle2 size={16} /> Your shop is using a demo plan. No
            payments are processed by Angadi.
          </div>
        </div>
      </section>
      <section className="seller-bottom-grid">
        <div className="seller-card seller-table-card">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Live queue</span>
              <h2>Recent orders</h2>
            </div>
            <Link className="seller-inline-link" to="/app/orders">
              See all orders <ChevronRight size={15} />
            </Link>
          </div>
          {orderItems.length ? (
            <OrderTable orders={orderItems} />
          ) : (
            <EmptyBlock
              icon={ShoppingBag}
              title="Your order queue is clear"
              message="New storefront and manually added orders will show up here."
              action={
                <Button onClick={() => navigate("/app/share")}>
                  Share storefront
                </Button>
              }
            />
          )}
        </div>
        <div className="seller-card seller-attention-card">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Small wins</span>
              <h2>Recent activity</h2>
            </div>
          </div>
          {attentionItems.length ? (
            <div className="seller-activity-list">
              {attentionItems.map((item, index) => (
                <div className="seller-activity-row" key={item.id || index}>
                  <span className="seller-activity-mark">
                    <Check size={14} />
                  </span>
                  <div>
                    <strong>
                      {item.title || item.message || titleCase(item.type)}
                    </strong>
                    <small>
                      {shortDate(item.created_at || item.at)}
                      {item.detail ? ` · ${item.detail}` : ""}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyBlock
              icon={CheckCircle2}
              title="Nothing urgent"
              message="You’re caught up. Enjoy the quiet moment."
            />
          )}
        </div>
      </section>
      <section className="seller-share-banner">
        <div className="seller-share-copy">
          <span className="seller-eyebrow">Your storefront link</span>
          <h2>Make your bio do more.</h2>
          <p>{shopLink || "Your shop link is ready in Share shop."}</p>
        </div>
        <div className="seller-share-actions">
          <Button
            variant="outline"
            onClick={() => quickAction(String(shopLink || ""), "Shop link")}
          >
            <Copy size={16} /> Copy link
          </Button>
          <Button onClick={() => navigate("/app/share")}>
            <QrCode size={16} /> Open share kit
          </Button>
        </div>
      </section>
    </div>
  );
}

function OrderTable({
  orders,
  compact = false,
  selected,
  onSelect,
}: {
  orders: AnyRecord[];
  compact?: boolean;
  selected?: string[];
  onSelect?: (id: string) => void;
}) {
  const navigate = useNavigate();
  return (
    <div className="seller-table-scroll" tabIndex={0} role="region" aria-label="Scrollable data table">
      <table className="seller-table">
        <caption className="seller-sr-only">Recent orders</caption>
        <thead>
          <tr>
            {onSelect && <th scope="col">Select</th>}
            <th>Order</th>
            <th>Customer</th>
            <th>Status</th>
            <th className="seller-number">Total</th>
            <th>Placed</th>
            <th>
              <span className="seller-sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.slice(0, compact ? 5 : 50).map((order, index) => {
            const id = order.id || order.order_id || order.number;
            return (
              <tr
                key={id || index}
                onClick={() => id && navigate(`/app/orders/${id}`)}
                tabIndex={id ? 0 : -1}
                onKeyDown={event => {if(event.target===event.currentTarget&&(event.key==="Enter"||event.key===" ")){event.preventDefault();navigate(`/app/orders/${id}`)}}}
              >
                {onSelect && <td onClick={event=>event.stopPropagation()}><label className="seller-select-order"><input type="checkbox" aria-label={`Select ${order.number || id}`} checked={selected?.includes(String(id)) || false} onChange={()=>onSelect(String(id))}/></label></td>}
                <td>
                  <span className="seller-mono">
                    {order.number ||
                      order.order_number ||
                      `#AN-${String(id || index).padStart(4, "0")}`}
                  </span>
                </td>
                <td>
                  <strong>
                    {order.customer?.name ||
                      order.customer_name ||
                      order.buyer_name ||
                      "Customer"}
                  </strong>
                  <small>
                    {order.items_count || order.item_count || ""}
                    {order.items_count || order.item_count ? " items" : ""}
                  </small>
                </td>
                <td>
                  <StatusPill value={order.status || order.payment_status} />
                </td>
                <td className="seller-number">
                  <strong>{money(order.total ?? order.total_paise)}</strong>
                </td>
                <td>
                  <span className="seller-muted">
                    {shortDate(order.created_at || order.createdAt)}
                  </span>
                </td>
                <td>
                  <ChevronRight size={16} className="seller-row-chevron" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Orders({ shop }: { shop?: AnyRecord }) {
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState(()=>new URLSearchParams(window.location.search).get("search")||"");
  const [working, setWorking] = useState<string | null>(null);
  const [selected,setSelected] = useState<string[]>([]);
  const [actionMessage,setActionMessage] = useState("");
  const location = useLocation();
  useEffect(()=>setQuery(new URLSearchParams(location.search).get("search")||""),[location.search]);
  useEffect(()=>setSelected([]),[status,query]);
  const orders = useResource<AnyRecord>(
    `/orders?limit=100${status !== "all" ? `&status=${status}` : ""}`
  );
  const items = useMemo(
    () =>
      resourceItems<AnyRecord>(orders.data).filter(item =>
        JSON.stringify(item).toLowerCase().includes(query.toLowerCase())
      ),
    [orders.data, query]
  );
  const moveOrder = async (order: AnyRecord, nextStatus: string) => {
    const id = order.id || order.order_id;
    if (!id) return;
    setWorking(String(id));
    try {
      await request(`/orders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      orders.reload();
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : "Could not move this order. Please retry.");
    } finally {
      setWorking(null);
    }
  };
  const selectedOrders=items.filter(order=>selected.includes(String(order.id)));
  const batchMove=async(nextStatus:string)=>{setWorking("batch");setActionMessage("");try{await request("/orders/batch/status",{method:"POST",body:JSON.stringify({orderIds:selected.map(Number),status:nextStatus})});setActionMessage(`${selected.length} orders moved to ${nextStatus}.`);setSelected([]);orders.reload()}catch(error){setActionMessage(error instanceof Error?error.message:"The batch could not be moved.")}finally{setWorking(null)}};
  const toggleSelected=(id:string)=>setSelected(values=>values.includes(id)?values.filter(value=>value!==id):[...values,id]);
  return (
    <>
      <PageHeader
        eyebrow="Run your shop"
        title="Orders"
        description="See the work in front of you, then move it forward."
        action={
          shop?.slug ? (
            <a
              className="seller-button seller-button--outline"
              href={`/s/${shop.slug}`}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={17} /> Open storefront
            </a>
          ) : undefined
        }
      />
      <div className="seller-toolbar">
        <label className="seller-search seller-search--wide">
          <Search size={18} />
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search by order number or customer"
          />
        </label>
        <div
          className="seller-segmented"
          role="group"
          aria-label="Order status"
        >
          <button
            className={status === "all" ? "is-active" : ""}
            onClick={() => setStatus("all")}
          >
            All
          </button>
          {["new", "confirmed", "packed", "shipped", "delivered"].map(value => (
            <button
              className={status === value ? "is-active" : ""}
              key={value}
              onClick={() => setStatus(value)}
            >
              {titleCase(value)}
            </button>
          ))}
        </div>
        <label className="seller-filter-button"><Filter size={17}/><select aria-label="Other order statuses" value={['cancelled','returned','rto'].includes(status)?status:''} onChange={event=>setStatus(event.target.value||'all')}><option value="">Other statuses</option><option value="cancelled">Cancelled</option><option value="returned">Returned</option><option value="rto">RTO</option></select></label>
      </div>
      {actionMessage && <p className="seller-feedback" role="status">{actionMessage}</p>}
      {selected.length>0 && <section className="seller-batch-toolbar" aria-label="Batch order actions"><strong>{selected.length} selected</strong><Button variant="outline" onClick={()=>setSelected([])}>Clear selection</Button><Button onClick={()=>void batchMove("packed")} disabled={Boolean(working)||!selectedOrders.every(order=>order.status==="confirmed")}>Pack selected</Button><Button onClick={()=>void batchMove("shipped")} disabled={Boolean(working)||!selectedOrders.every(order=>order.status==="packed")}>Ship selected</Button><p>Pack requires every selected order to be confirmed. Ship requires every selected order to be packed.</p></section>}
      {orders.loading ? (
        <LoadingBlock rows={5} />
      ) : orders.error ? (
        <ErrorBlock message={orders.error} retry={orders.reload} />
      ) : items.length ? (
        <div className="seller-card seller-table-card">
          <OrderTable orders={items} selected={selected} onSelect={toggleSelected} />
          <div className="seller-table-footer">
            <span>
              Showing {Math.min(items.length,50)} of {items.length} orders in this view
            </span>
            <span>Showing live data from your shop</span>
          </div>
        </div>
      ) : (
        <EmptyBlock
          icon={ShoppingBag}
          title="No orders in this view"
          message={
            query
              ? "Try a different search or clear the filter."
              : "When a buyer checks out, the order will land here."
          }
          action={
            query ? (
              <Button variant="outline" onClick={() => setQuery("")}>
                Clear search
              </Button>
            ) : undefined
          }
        />
      )}
      <section className="seller-order-board">
        <div className="seller-card-head">
          <div>
            <span className="seller-eyebrow">Fulfilment view</span>
            <h2>Move orders with confidence</h2>
          </div>
          <Link className="seller-inline-link" to="/app/shipping">
            Open shipping <ChevronRight size={15} />
          </Link>
        </div>
        <div className="seller-board-columns">
          {["new", "confirmed", "packed", "shipped"].map(stage => {
            const stageItems = items
              .filter(item => String(item.status).toLowerCase() === stage)
              .slice(0, 3);
            return (
              <div className="seller-board-column" key={stage}>
                <div className="seller-board-title">
                  <span>{titleCase(stage)}</span>
                  <b>{stageItems.length}</b>
                </div>
                {stageItems.map((order, index) => (
                  <button
                    className="seller-board-slip"
                    key={order.id || index}
                    onClick={() =>
                      moveOrder(
                        order,
                        stage === "new"
                          ? "confirmed"
                          : stage === "confirmed"
                            ? "packed"
                            : stage === "packed"
                              ? "shipped"
                              : "delivered"
                      )
                    }
                    disabled={Boolean(working)}
                  >
                    <span className="seller-mono">
                      {order.number || order.order_number || "Order"}
                    </span>
                    <strong>
                      {order.customer?.name ||
                        order.customer_name ||
                        "Customer"}
                    </strong>
                    <small>
                      {money(order.total ?? order.total_paise)} ·{" "}
                      {stage === "shipped"
                        ? "Mark delivered"
                        : `Move to ${titleCase(stage === "new" ? "confirmed" : stage === "confirmed" ? "packed" : "shipped")}`}
                    </small>
                  </button>
                ))}
                {!stageItems.length && (
                  <span className="seller-board-empty">Nothing here yet</span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

function OrderDetail({ id, role }: { id: string; role: Role }) {
  const order = useResource<AnyRecord>(`/orders/${id}`);
  const [documentBusy, setDocumentBusy] = useState<string | null>(null);
  const openDocument = async (kind: "label" | "slip") => {
    setDocumentBusy(kind);
    try {
      const result = await request<AnyRecord>(`/orders/${id}/${kind}`);
      const url = result.document?.signedUrl || result.data?.document?.signedUrl;
      if (!url) throw new Error("The document is not ready yet.");
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not prepare document");
    } finally {
      setDocumentBusy(null);
    }
  };
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const orderPayload = order.data?.data || order.data || {};
  const detail = orderPayload.order || orderPayload;
  const items = resourceItems<AnyRecord>(detail.items || detail.order_items);
  const addresses = detail.customer?.addresses || detail.customer_addresses || [];
  const latestAddress = Array.isArray(addresses) ? addresses.at(-1) : null;
  const buyerAddress = latestAddress && typeof latestAddress === "object"
    ? [latestAddress.line1, latestAddress.line2, latestAddress.city, latestAddress.state, latestAddress.pincode].filter(Boolean).join(", ")
    : "";
  const saveNote = async () => {
    if (!note.trim()) return;
    setSaving(true);
    try {
      await request(`/orders/${id}/notes`, {
        method: "POST",
        body: JSON.stringify({ note }),
      });
      setMessage("Note saved");
      setNote("");
      order.reload();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save note"
      );
    } finally {
      setSaving(false);
    }
  };
  if (order.loading)
    return (
      <>
        <PageHeader eyebrow="Orders" title="Order details" />
        <LoadingBlock rows={4} />
      </>
    );
  if (order.error)
    return <ErrorBlock message={order.error} retry={order.reload} />;
  return (
    <>
      <Link className="seller-back-link" to="/app/orders">
        <ArrowLeft size={16} /> Back to orders
      </Link>
      <PageHeader
        eyebrow="Order detail"
        title={detail.number || detail.order_number || `Order ${id}`}
        description={`${detail.customer?.name || detail.customer_name || "Customer"} · ${shortDate(detail.created_at || detail.createdAt)}`}
        action={
          <div className="seller-inline-actions">
            <Button variant="outline" onClick={() => openDocument("slip")} disabled={documentBusy === "slip"}>
              {documentBusy === "slip" ? <Loader2 className="seller-spin" size={16} /> : <Download size={16} />} Packing slip
            </Button>
            {String(detail.payment_status || detail.paymentStatus).toLowerCase() !== "paid" &&
              (role === "seller_owner" || role === "platform_admin") && (
                <Button
                  onClick={() =>
                    request(`/orders/${id}/paid`, { method: "POST", body: JSON.stringify({}) }).then(order.reload)
                  }
                >
                  <CheckCircle2 size={16} /> Mark paid
                </Button>
              )}
            {detail.status !== "confirmed" && detail.status !== "packed" && (
              <Button
                onClick={() =>
                  request(`/orders/${id}/status`, {
                    method: "PATCH",
                    body: JSON.stringify({ status: "confirmed" }),
                  }).then(order.reload)
                }
              >
                <Check size={16} /> Confirm order
              </Button>
            )}
          </div>
        }
      />
      <div className="seller-detail-grid">
        <div className="seller-card seller-order-summary">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Current status</span>
              <h2>
                <StatusPill value={detail.status || "new"} />
              </h2>
            </div>
            <span className="seller-mono">
              {detail.payment_method || "Payment method not set"}
            </span>
          </div>
          <div className="seller-order-items">
            {items.length ? (
              items.map((item, index) => (
                <div className="seller-order-item" key={item.id || index}>
                  <div className="seller-order-thumb">
                    {item.image ? (
                      <img src={productImage(item)} alt="" />
                    ) : (
                      <Package size={19} />
                    )}
                  </div>
                  <div>
                    <strong>
                      {item.title || item.product_name || "Product"}
                    </strong>
                    <small>
                      {variantLabel(item.variant || item.options)} · Qty{" "}
                      {itemQuantity(item)}
                    </small>
                  </div>
                  <b>{money(itemTotalPaise(item))}</b>
                </div>
              ))
            ) : (
              <EmptyBlock
                icon={Package}
                title="Items are still syncing"
                message="The order payload did not include item lines."
              />
            )}
          </div>
          <div className="seller-total-lines">
            <span>
              Subtotal <b>{money(detail.subtotal ?? detail.subtotal_paise)}</b>
            </span>
            <span>
              Delivery{" "}
              <b>{money(detail.deliveryFee ?? detail.delivery_fee ?? detail.delivery_fee_paise)}</b>
            </span>
            <span>COD fee <b>{money(detail.codFee ?? detail.cod_fee ?? 0)}</b></span>
            <span className="seller-total">
              <strong>Total</strong>
              <strong>{money(detail.total ?? detail.total_paise)}</strong>
            </span>
          </div>
        </div>
        <div className="seller-card seller-detail-side">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Buyer</span>
              <h2>
                {detail.customer?.name || detail.customer_name || "Customer"}
              </h2>
            </div>
            <UserRound size={19} />
          </div>
          <dl className="seller-detail-list">
            <div>
              <dt>Phone</dt>
              <dd>
                {detail.customer?.phone || detail.phone || "Not provided"}
              </dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>
                {buyerAddress || detail.shipping_address?.line1 ||
                  (typeof detail.address === "string" ? detail.address : "") ||
                  "No delivery address recorded"}
              </dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd>
                {titleCase(
                  detail.payment_status ||
                    detail.payment_method ||
                    "Awaiting update"
                )}
              </dd>
            </div>
          </dl>
          <Button
            variant="outline"
            className="seller-full-button"
            onClick={() => {
              const phone = String(
                detail.customer?.phone || detail.phone || ""
              ).replace(/\D/g, "");
              if (phone)
                window.open(
                  `https://wa.me/${phone}`,
                  "_blank",
                  "noopener,noreferrer"
                );
            }}
          >
            <Send size={16} /> Send on WhatsApp
          </Button>
        </div>
        <div className="seller-card seller-notes-card">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Internal notes</span>
              <h2>Keep context close</h2>
            </div>
            <Clipboard size={19} />
          </div>
          <textarea
            value={note}
            onChange={event => setNote(event.target.value)}
            placeholder="Add a note for you or your team…"
            rows={3}
          />
          <div className="seller-note-footer">
            <small>{message}</small>
            <Button onClick={saveNote} disabled={saving}>
              {saving && <Loader2 className="seller-spin" size={16} />} Save
              note
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

function Products({ collections = false, role = "seller_owner" }: { collections?: boolean; role?: Role }) {
  const resource = useResource<AnyRecord>(
    collections ? "/collections?limit=100" : "/products?limit=100"
  );
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const items = resourceItems<AnyRecord>(resource.data).filter(item =>
    JSON.stringify(item).toLowerCase().includes(query.toLowerCase())
  );
  if (resource.loading)
    return (
      <>
        <PageHeader
          eyebrow={collections ? "Catalog" : "Run your shop"}
          title={collections ? "Collections" : "Products"}
        />
        <LoadingBlock rows={5} />
      </>
    );
  return (
    <>
      <PageHeader
        eyebrow={collections ? "Catalog" : "Run your shop"}
        title={collections ? "Collections" : "Products"}
        description={
          collections
            ? "Group products so customers can browse by feeling."
            : "Keep your storefront fresh and your stock honest."
        }
        action={
          role !== "staff" ? (
            <Button
              onClick={() =>
                navigate(collections ? "/app/collections/new" : "/app/products/new")
              }
            >
              <Plus size={17} /> {collections ? "New collection" : "Add product"}
            </Button>
          ) : undefined
        }
      />
      <div className="seller-toolbar">
        <label className="seller-search seller-search--wide">
          <Search size={18} />
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder={`Search ${collections ? "collections" : "products"}`}
          />
        </label>
        <button className="seller-filter-button">
          <SlidersHorizontal size={17} /> <span>Filter</span>
        </button>
      </div>
      {resource.error ? (
        <ErrorBlock message={resource.error} retry={resource.reload} />
      ) : items.length ? (
        collections ? (
          <div className="seller-collection-grid">
            {items.map((item, index) => (
              <Link
                className="seller-collection-card"
                to={`/app/collections/${item.id || item.slug}`}
                key={item.id || index}
              >
                <div className="seller-collection-art">
                  <Tags size={25} />
                </div>
                <div>
                  <strong>
                    {item.name || item.title || "Untitled collection"}
                  </strong>
                  <small>
                    {item.product_count ?? item.products_count ?? "—"} products
                    · {item.status || "Visible"}
                  </small>
                </div>
                <ChevronRight size={17} />
              </Link>
            ))}
          </div>
        ) : (
          <div className="seller-product-grid">
            {items.map((item, index) => (
              <Link
                className="seller-product-card"
                to={`/app/products/${item.id || item.slug}`}
                key={item.id || index}
              >
                <div className="seller-product-image">
                  {item.images?.[0] || item.image ? (
                    <img
                      src={productImage(item)}
                      alt={item.title || item.name || "Product image"}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <Package size={25} />
                  )}
                  <span
                    className={
                      Number(item.stock ?? item.inventory ?? 0) <= 0
                        ? "is-empty"
                        : ""
                    }
                  >
                    {Number(item.stock ?? item.inventory ?? 0) <= 0
                      ? "Out of stock"
                      : `${item.stock ?? item.inventory ?? 0} in stock`}
                  </span>
                </div>
                <div className="seller-product-copy">
                  <strong>
                    {item.title || item.name || "Untitled product"}
                  </strong>
                  <span>
                    {money(item.pricePaise ?? item.price ?? item.price_paise)}
                  </span>
                  <small>{item.status || "Published"}</small>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : (
        <EmptyBlock
          icon={collections ? Tags : Boxes}
          title={`No ${collections ? "collections" : "products"} yet`}
          message={
            collections
              ? "Create a collection to give shoppers an easier path through your catalog."
              : "Add your first product with price, stock, and a storefront description."
          }
          action={role !== "staff" ? (
            <Button onClick={() => navigate(collections ? "/app/collections/new" : "/app/products/new")}>
              <Plus size={16} /> {collections ? "Create collection" : "Add product"}
            </Button>
          ) : undefined}
        />
      )}
    </>
  );
}

function ProductEditor({
  id,
  collection = false,
  role = "seller_owner",
}: {
  id?: string;
  collection?: boolean;
  role?: Role;
}) {
  const existing = useResource<AnyRecord>(
    id ? `/${collection ? "collections" : "products"}/${id}` : null
  );
  const [form, setForm] = useState<AnyRecord>({
    title: "",
    description: "",
    price: "",
    mrp: "",
    stock: "",
    status: "active",
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    const value = unwrap(existing.data, "product") || unwrap(existing.data, "data", "product") || (collection ? (existing.data?.collection || existing.data?.data || existing.data) : null);
    if (value) {
      const price = value.pricePaise ?? value.price_paise ?? value.price;
      const mrp = value.mrpPaise ?? value.mrp_paise ?? value.mrp;
      setForm({
        title: value.title || value.name || "",
        description: value.description || "",
        price: price === undefined ? "" : Number(price) / 100,
        mrp: mrp === undefined ? "" : Number(mrp) / 100,
        stock:
          value.stock ?? value.inventory ?? value.variants?.[0]?.stock ?? "",
        status: value.status || "active",
      });
    }
  }, [existing.data]);
  const setField = (key: string, value: string) =>
    setForm(current => ({ ...current, [key]: value }));
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFeedback("");
    try {
      const existingProduct = unwrap(existing.data, "product") || unwrap(existing.data, "data", "product") || {};
      const existingVariants = Array.isArray(existingProduct.variants) ? existingProduct.variants : [];
      const stockVariant = {
        options: existingVariants[0]?.options || { size: "Standard" },
        sku: existingVariants[0]?.sku || `${String(form.title || "product").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-standard`,
        ...(existingVariants[0]?.pricePaise !== undefined ? { pricePaise: Number(existingVariants[0].pricePaise) } : {}),
        stock: Number(form.stock || 0),
      };
      const variants = existingVariants.length
        ? existingVariants.map((variant: AnyRecord, index: number) => ({
            options: variant.options || { size: "Standard" },
            sku: variant.sku || `${String(form.title || "product").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${index + 1}`,
            ...(variant.pricePaise !== undefined ? { pricePaise: Number(variant.pricePaise) } : {}),
            stock: index === 0 ? Number(form.stock || 0) : Number(variant.stock || 0),
          }))
        : [stockVariant];
      const payload = collection
        ? { name: form.title, description: form.description }
        : id && role === "staff"
          ? { variants }
          : {
              title: form.title,
              description: form.description,
              pricePaise: Math.round(Number(form.price || 0) * 100),
              mrpPaise: form.mrp ? Math.round(Number(form.mrp) * 100) : 0,
              details: existingProduct.details || {},
              images: existingProduct.images || [],
              variants,
              status: form.status,
            };
      await request(
        `/${collection ? "collections" : "products"}${id ? `/${id}` : ""}`,
        {
          method: id ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        }
      );
      setFeedback(`${collection ? "Collection" : "Product"} saved`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };
  return (
    <>
      <Link
        className="seller-back-link"
        to={collection ? "/app/collections" : "/app/products"}
      >
        <ArrowLeft size={16} /> Back to{" "}
        {collection ? "collections" : "products"}
      </Link>
      <PageHeader
        eyebrow={collection ? "Catalog" : "Products"}
        title={
          id
            ? `Edit ${collection ? "collection" : "product"}`
            : `New ${collection ? "collection" : "product"}`
        }
        description="Labels stay visible, prices stay clear, and changes save to your shop."
      />
      <form className="seller-form-layout" onSubmit={save}>
        <div className="seller-card seller-form-card">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Basics</span>
              <h2>Tell the story simply</h2>
            </div>
            <Sparkles size={19} />
          </div>
          <label>
            {collection ? "Collection name" : "Product title"}
            <input
              required
              value={form.title}
              onChange={event => setField("title", event.target.value)}
              disabled={role === "staff"}
              placeholder={
                collection
                  ? "e.g. Festive edits"
                  : "e.g. Hand block cotton kurta"
              }
            />
          </label>
          <label>
            Description
            <textarea
              value={form.description}
              onChange={event => setField("description", event.target.value)}
              readOnly={role === "staff"}
              rows={5}
              placeholder="What should a buyer know before they order?"
            />
          </label>
          {!collection && (
            <>
              <div className="seller-form-row">
                <label>
                  Price
                  <input
                    required
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={form.price}
                    onChange={event => setField("price", event.target.value)}
                    disabled={role === "staff"}
                    placeholder="1299"
                  />
                </label>
                <label>
                  MRP <span className="seller-optional">(optional)</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={form.mrp}
                    onChange={event => setField("mrp", event.target.value)}
                    disabled={role === "staff"}
                    placeholder="1799"
                  />
                </label>
              </div>
              <label>
                Stock
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={form.stock}
                  onChange={event => setField("stock", event.target.value)}
                  placeholder="24"
                />
              </label>
            </>
          )}
        </div>
        <div className="seller-card seller-form-card seller-form-side">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Visibility</span>
              <h2>Ready when you are</h2>
            </div>
          </div>
          <label>
            Status
            <select
              value={form.status}
              onChange={event => setField("status", event.target.value)}
              disabled={role === "staff"}
            >
              <option value="active">Visible in storefront</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </label>
          <div className="seller-form-help">
            <ShieldCheck size={18} />
            <p>
              Changes are saved to your shop and reflected in the public
              storefront.
            </p>
          </div>
          <div className="seller-form-footer">
            <span className="seller-form-feedback">{feedback}</span>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="seller-spin" size={16} />}
              {id
                ? "Save changes"
                : `Create ${collection ? "collection" : "product"}`}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}

function InboxScreen({ replies = false }: { replies?: boolean }) {
  const resource = useResource<AnyRecord>(
    replies ? "/replies" : "/inbox?limit=50"
  );
  const items = resourceItems<AnyRecord>(resource.data);
  const [selected, setSelected] = useState<AnyRecord | null>(null);
  const [reply, setReply] = useState("");
  const [sent, setSent] = useState(false);
  const sendReply = async () => {
    if (!reply.trim() || !selected) return;
    try {
      await request(`/inbox/${selected.id || selected.conversation_id}/reply`, {
        method: "POST",
        body: JSON.stringify({ body: reply }),
      });
      setReply("");
      setSent(true);
      resource.reload();
    } catch {
      setSent(false);
    }
  };
  return (
    <>
      <PageHeader
        eyebrow="Stay close"
        title={replies ? "Reply kit" : "Inbox"}
        description={
          replies
            ? "Helpful words, ready to copy with the right link."
            : "A simulated view of conversations from your selling channels."
        }
        action={
          replies ? (
            <Button
              onClick={() =>
                request("/replies", {
                  method: "POST",
                  body: JSON.stringify({ title: "New reply" }),
                }).then(resource.reload)
              }
            >
              <Plus size={17} /> New reply
            </Button>
          ) : (
            <span className="seller-simulated-badge">
              <ShieldCheck size={15} /> Simulated channels
            </span>
          )
        }
      />
      {resource.loading ? (
        <LoadingBlock rows={5} />
      ) : resource.error ? (
        <ErrorBlock message={resource.error} retry={resource.reload} />
      ) : items.length ? (
        <div
          className={`seller-inbox-layout ${replies ? "seller-inbox-layout--replies" : ""}`}
        >
          <div className="seller-card seller-thread-list">
            {items.map((item, index) => (
              <button
                className={`seller-thread-row ${selected?.id === item.id ? "is-selected" : ""}`}
                key={item.id || index}
                onClick={() => setSelected(item)}
              >
                <span className="seller-thread-avatar">
                  {String(item.customer_handle || item.title || "A")
                    .slice(0, 1)
                    .toUpperCase()}
                </span>
                <span>
                  <strong>
                    {item.title ||
                      item.customer_handle ||
                      item.name ||
                      "Saved reply"}
                  </strong>
                  <small>
                    {item.last_message ||
                      item.body ||
                      item.preview ||
                      "No preview yet"}
                  </small>
                </span>
                <small>
                  {shortDate(item.last_message_at || item.updated_at)}
                </small>
              </button>
            ))}
          </div>
          <div className="seller-card seller-thread-detail">
            {selected ? (
              <>
                <div className="seller-card-head">
                  <div>
                    <span className="seller-eyebrow">
                      {replies
                        ? "Saved reply"
                        : selected.channel || "Conversation"}
                    </span>
                    <h2>
                      {selected.title ||
                        selected.customer_handle ||
                        selected.name ||
                        "Conversation"}
                    </h2>
                  </div>
                  <MoreHorizontal size={20} />
                </div>
                <div className="seller-message-stack">
                  <div className="seller-message seller-message--in">
                    {selected.body ||
                      selected.last_message ||
                      selected.preview ||
                      "What is the price?"}
                  </div>
                  {selected.reply && (
                    <div className="seller-message seller-message--out">
                      {selected.reply}
                    </div>
                  )}
                </div>
                <div className="seller-reply-composer">
                  <textarea
                    value={reply || selected.body || ""}
                    onChange={event => setReply(event.target.value)}
                    rows={4}
                    placeholder="Write a helpful reply…"
                  />
                  <div>
                    <small>
                      {sent
                        ? "Sent in simulated mode"
                        : "This does not message real accounts."}
                    </small>
                    <Button onClick={sendReply}>
                      <Send size={16} />{" "}
                      {replies ? "Copy reply" : "Send simulated reply"}
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <EmptyBlock
                icon={MessageSquare}
                title={`Choose a ${replies ? "reply" : "conversation"}`}
                message={`Select one from the list to ${replies ? "review and copy it" : "reply with care"}.`}
              />
            )}
          </div>
        </div>
      ) : (
        <EmptyBlock
          icon={replies ? MessageSquare : Inbox}
          title={replies ? "Your reply kit is empty" : "Your inbox is quiet"}
          message={
            replies
              ? "Save a response once, then reuse it with a product link."
              : "Simulated comments, DMs, and WhatsApp conversations will show here."
          }
          action={
            <Button onClick={() => resource.reload()}>
              <Loader2 size={16} /> Refresh
            </Button>
          }
        />
      )}
    </>
  );
}

function Customers({ id, role = "seller_owner" }: { id?: string; role?: Role }) {
  const resource = useResource<AnyRecord>(
    id ? `/customers/${id}` : "/customers?limit=100"
  );
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  if (resource.loading)
    return (
      <>
        <PageHeader
          eyebrow="Stay close"
          title={id ? "Customer" : "Customers"}
        />
        <LoadingBlock rows={5} />
      </>
    );
  if (resource.error)
    return <ErrorBlock message={resource.error} retry={resource.reload} />;
  const customerPayload = resource.data?.data || resource.data || {};
  const data = customerPayload.customer || customerPayload;
  if (id)
    return (
      <>
        <Link className="seller-back-link" to="/app/customers">
          <ArrowLeft size={16} /> Back to customers
        </Link>
        <PageHeader
          eyebrow="Customer detail"
          title={data.name || data.customer?.name || "Customer"}
          description={
            data.phone ||
            data.customer?.phone ||
            "Contact details from this shop"
          }
          action={
            <Button
              variant="outline"
              onClick={() => {
                const phone = String(
                  data.phone || data.customer?.phone || ""
                ).replace(/\D/g, "");
                if (phone)
                  window.open(
                    `https://wa.me/${phone}`,
                    "_blank",
                    "noopener,noreferrer"
                  );
              }}
            >
              <Send size={16} /> Follow up on WhatsApp
            </Button>
          }
        />
        <div className="seller-customer-detail">
          <div className="seller-card seller-profile-card">
            <span className="seller-profile-avatar">
              {String(data.name || "C")
                .slice(0, 1)
                .toUpperCase()}
            </span>
            <h2>{data.name || "Customer"}</h2>
            <p>{data.phone || "Phone not provided"}</p>
            {(data.delivered_count || data.orders_count) >= 2 && (
              <span className="seller-pill seller-pill--paid">
                <CheckCircle2 size={14} /> Repeat buyer
              </span>
            )}
            <dl className="seller-detail-list">
              <div>
                <dt>Orders</dt>
                <dd>{data.orders_count ?? data.orders?.length ?? 0}</dd>
              </div>
              <div>
                <dt>Delivered</dt>
                <dd>{data.delivered_count ?? 0}</dd>
              </div>
              <div>
                <dt>Last order</dt>
                <dd>{shortDate(data.last_order_at)}</dd>
              </div>
            </dl>
          </div>
          <div className="seller-card">
            <div className="seller-card-head">
              <div>
                <span className="seller-eyebrow">Order history</span>
                <h2>Every order in one place</h2>
              </div>
            </div>
            {resourceItems<AnyRecord>(data.orders).length ? (
              <OrderTable orders={resourceItems<AnyRecord>(data.orders)} />
            ) : (
              <EmptyBlock
                icon={ShoppingBag}
                title="No orders recorded"
                message="Orders from this customer will appear after checkout."
              />
            )}
          </div>
          <div className="seller-card seller-notes-card">
            <div className="seller-card-head">
              <div>
                <span className="seller-eyebrow">Notes</span>
                <h2>Remember the human</h2>
              </div>
            </div>
            <textarea
              id="customer-notes"
              defaultValue={data.notes || ""}
              rows={5}
              readOnly={role === "staff"}
              placeholder="Preferences, sizing, delivery notes…"
            />
            <div className="seller-form-footer">
              <span className="seller-form-feedback">Private to your team</span>
              {role !== "staff" && <Button
                onClick={() => {
                  const target = document.getElementById("customer-notes") as HTMLTextAreaElement | null;
                  request(`/customers/${id}`, { method: "PATCH", body: JSON.stringify({ notes: target?.value || "" }) });
                }}
              >
                Save notes
              </Button>}
            </div>
          </div>
        </div>
      </>
    );
  const items = resourceItems<AnyRecord>(resource.data).filter(item =>
    JSON.stringify(item).toLowerCase().includes(query.toLowerCase())
  );
  return (
    <>
      <PageHeader
        eyebrow="Stay close"
        title="Customers"
        description="Remember repeat buyers without losing the thread."
      />
      <div className="seller-toolbar">
        <label className="seller-search seller-search--wide">
          <Search size={18} />
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search by name or phone"
          />
        </label>
        <button className="seller-filter-button">
          <Filter size={17} /> <span>Segments</span>
        </button>
      </div>
      {items.length ? (
        <div className="seller-card seller-table-card">
          <div className="seller-table-scroll" tabIndex={0} role="region" aria-label="Scrollable data table">
            <table className="seller-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Orders</th>
                  <th>Delivered</th>
                  <th>Last order</th>
                  <th>
                    <span className="seller-sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr
                    key={item.id || index}
                    onClick={() =>
                      item.id && navigate(`/app/customers/${item.id}`)
                    }
                  >
                    <td>
                      <strong>{item.name || "Customer"}</strong>
                      <small>{item.phone || "Phone not provided"}</small>
                    </td>
                    <td>
                      {item.orders_count ?? item.order_count ?? 0}
                      {(item.orders_count ?? item.order_count ?? 0) >= 2 && (
                        <span className="seller-mini-tag">Repeat</span>
                      )}
                    </td>
                    <td>{item.delivered_count ?? 0}</td>
                    <td>{shortDate(item.last_order_at)}</td>
                    <td>
                      <ChevronRight size={16} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyBlock
          icon={UsersRound}
          title="No customers yet"
          message="A customer profile is created when someone places an order."
        />
      )}
    </>
  );
}

function Shipping() {
  const resource = useResource<AnyRecord>("/shipments?limit=100");
  const items = resourceItems<AnyRecord>(resource.data);
  const [tracking, setTracking] = useState<AnyRecord>({
    courier: "",
    tracking_number: "",
    tracking_url: "",
  });
  const [message, setMessage] = useState("");
  const [documentBusy, setDocumentBusy] = useState<number | null>(null);
  const openLabel = async (item: AnyRecord) => {
    const orderId = item.order_id || item.orderId;
    if (!orderId) return;
    setDocumentBusy(Number(item.id));
    try {
      const result = await request<AnyRecord>(`/orders/${orderId}/label`);
      const url = result.document?.signedUrl || result.data?.document?.signedUrl;
      if (!url) throw new Error("The label is not ready yet.");
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not prepare label"); }
    finally { setDocumentBusy(null); }
  };
  const saveTracking = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const orderId = tracking.order_id || tracking.order_number;
      if (!orderId) throw new Error("Add an order number first");
      await request(`/orders/${orderId}/shipment`, {
        method: "POST",
        body: JSON.stringify({
          courier: tracking.courier,
          trackingNumber: tracking.tracking_number,
          trackingUrl: tracking.tracking_url,
          provider: "manual",
        }),
      });
      setMessage("Tracking saved");
      setTracking({ courier: "", tracking_number: "", tracking_url: "" });
      resource.reload();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save tracking"
      );
    }
  };
  return (
    <>
      <PageHeader
        eyebrow="Grow steadily"
        title="Shipping"
        description="Print the next label, then keep buyers in the loop."
        action={<span className="seller-form-feedback">Labels are generated securely when opened.</span>}
      />
      <div className="seller-shipping-grid">
        <div className="seller-card">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Ready to ship</span>
              <h2>Labels and tracking</h2>
            </div>
            <Truck size={19} />
          </div>
          {resource.loading ? (
            <LoadingBlock rows={3} />
          ) : resource.error ? (
            <ErrorBlock message={resource.error} retry={resource.reload} />
          ) : items.length ? (
            <div className="seller-shipment-list">
              {items.map((item, index) => (
                <div className="seller-shipment-row" key={item.id || index}>
                  <span className="seller-shipment-icon">
                    <Package size={18} />
                  </span>
                  <div>
                    <strong>
                      {item.order_number || item.order?.number || "Order"}
                    </strong>
                    <small>
                      {item.courier || "Courier not set"} ·{" "}
                      {item.tracking_number || "Tracking not added"}
                    </small>
                  </div>
                  <StatusPill value={item.status || "label ready"} />
                  <button
                    className="seller-icon-button"
                    onClick={() => openLabel(item)}
                    disabled={documentBusy === Number(item.id)}
                    aria-label="Open label"
                  >
                    {documentBusy === Number(item.id) ? <Loader2 className="seller-spin" size={17} /> : <ExternalLink size={17} />}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyBlock
              icon={Truck}
              title="No labels waiting"
              message="Orders marked packed will appear here for their courier details."
            />
          )}
        </div>
        <form className="seller-card seller-form-card" onSubmit={saveTracking}>
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Manual tracking</span>
              <h2>Add a tracking number</h2>
            </div>
            <Link2 size={19} />
          </div>
          <label>
            Order number
            <input
              required
              value={tracking.order_number || ""}
              onChange={event =>
                setTracking(value => ({
                  ...value,
                  order_number: event.target.value,
                }))
              }
              placeholder="#AN-1048"
            />
          </label>
          <label>
            Courier
            <input
              required
              value={tracking.courier}
              onChange={event =>
                setTracking(value => ({
                  ...value,
                  courier: event.target.value,
                }))
              }
              placeholder="India Post, Delhivery…"
            />
          </label>
          <label>
            Tracking number
            <input
              required
              value={tracking.tracking_number}
              onChange={event =>
                setTracking(value => ({
                  ...value,
                  tracking_number: event.target.value,
                }))
              }
              placeholder="Enter the number from your courier"
            />
          </label>
          <label>
            Tracking link <span className="seller-optional">(optional)</span>
            <input
              type="url"
              value={tracking.tracking_url}
              onChange={event =>
                setTracking(value => ({
                  ...value,
                  tracking_url: event.target.value,
                }))
              }
              placeholder="https://…"
            />
          </label>
          <div className="seller-form-footer">
            <small className="seller-form-feedback">{message}</small>
            <Button type="submit">
              <Check size={16} /> Save tracking
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}

function Reports() {
  const resource = useResource<AnyRecord>("/reports");
  const data = resource.data?.data || resource.data || {};
  const summary = data.summary || data;
  const chartData = resourceItems<AnyRecord>(
    data.sales || data.dailySales || data.salesByDay
  );
  const statusCounts = Array.isArray(data.ordersByStatus)
    ? Object.fromEntries(
        data.ordersByStatus.map((item: AnyRecord) => [item.status, item.count])
      )
    : data.status_counts || {};
  const percent = (value: unknown) => {
    const number = Number(value || 0);
    return Math.round((number <= 1 ? number * 100 : number) * 10) / 10;
  };
  return (
    <>
      <PageHeader
        eyebrow="Grow steadily"
        title="Reports"
        description="Understand the few numbers that help you sell better."
        action={<span className="seller-form-feedback">Live totals from your shop</span>}
      />
      {resource.loading ? (
        <LoadingBlock rows={5} />
      ) : resource.error ? (
        <ErrorBlock message={resource.error} retry={resource.reload} />
      ) : (
        <>
          <section className="seller-report-grid">
            <KpiCard
              label="Sales"
              value={money(
                summary.gross ??
                  summary.grossSales ??
                  summary.sales ??
                  summary.totalSales ??
                  0
              )}
              detail="Selected period"
              tone="primary"
              icon={ArrowUpRight}
            />
            <KpiCard
              label="Orders"
              value={String(summary.orders ?? summary.orderCount ?? 0)}
              detail="Across every status"
              icon={ShoppingBag}
            />
            <KpiCard
              label="Average order"
              value={money(
                summary.averageOrderValue ?? summary.average_order_value ?? 0
              )}
              detail="AOV"
              tone="info"
              icon={Sparkles}
            />
            <KpiCard
              label="Repeat rate"
              value={String(
                summary.repeatCustomers ?? summary.repeat_customers ?? 0
              )}
              detail="Two or more delivered"
              tone="paid"
              icon={UsersRound}
            />
          </section>
          <div className="seller-card seller-chart-card">
            <div className="seller-card-head">
              <div>
                <span className="seller-eyebrow">Sales trend</span>
                <h2>Selected period</h2>
              </div>
              <span className="seller-muted">Real order totals</span>
            </div>
            <SalesChart sales={chartData} />
          </div>
          <div className="seller-report-lower">
            <div className="seller-card">
              <div className="seller-card-head">
                <div>
                  <span className="seller-eyebrow">Order health</span>
                  <h2>Status mix</h2>
                </div>
              </div>
              <div className="seller-metric-list">
                {["new", "confirmed", "packed", "shipped", "delivered"].map(
                  key => (
                    <div key={key}>
                      <span>{titleCase(key)}</span>
                      <b>{statusCounts[key] ?? 0}</b>
                    </div>
                  )
                )}
              </div>
            </div>
            <div className="seller-card">
              <div className="seller-card-head">
                <div>
                  <span className="seller-eyebrow">Attention</span>
                  <h2>COD confidence</h2>
                </div>
              </div>
              <div className="seller-big-metric">
                <strong>
                  {percent(
                    summary.codConfirmationRate ?? summary.cod_confirmation_rate
                  )}
                  %
                </strong>
                <span>Buyer-confirmed COD orders</span>
                <small>
                  <ArrowDownRight size={14} />{" "}
                  {percent(summary.rtoRate ?? summary.rto_rate)}% RTO rate
                </small>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function ShareShop() {
  const resource = useResource<AnyRecord>("/share");
  const products = useResource<AnyRecord>("/products?limit=1");
  const data = resource.data?.data || resource.data || {};
  const shopData = data.shop || {};
  const sourceShopUrl = shopData.url || "";
  const shopUrl = (() => {
    try {
      const parsed = new URL(sourceShopUrl, window.location.origin);
      return parsed.pathname.startsWith("/s/") ? `${window.location.origin}${parsed.pathname}` : sourceShopUrl;
    } catch { return sourceShopUrl; }
  })();
  const qrUrl = `${API_PREFIX}/share/qr?text=${encodeURIComponent(shopUrl)}&format=png`;
  const [storyBusy, setStoryBusy] = useState(false);
  const [storyUrl, setStoryUrl] = useState("");
  const generateStory = async () => {
    const productId = data.product?.id || data.productId || resourceItems<AnyRecord>(products.data)[0]?.id;
    if (!productId) return;
    setStoryBusy(true);
    try {
      const result = await request<AnyRecord>("/share/story", { method: "POST", body: JSON.stringify({ productId }) });
      const url = result.story?.url || result.data?.story?.url;
      if (url) { setStoryUrl(url); window.open(url, "_blank", "noopener,noreferrer"); }
    } finally { setStoryBusy(false); }
  };
  const copy = async (value: string, label: string) => {
    await navigator.clipboard?.writeText(value);
    window.dispatchEvent(
      new CustomEvent("angadi:toast", { detail: `${label} copied` })
    );
  };
  return (
    <>
      <PageHeader
        eyebrow="Grow steadily"
        title="Share your shop"
        description="One link for your bio, one QR for every offline moment."
      />
      {resource.loading ? (
        <LoadingBlock rows={4} />
      ) : resource.error ? (
        <ErrorBlock message={resource.error} retry={resource.reload} />
      ) : (
        <div className="seller-share-grid">
          <div className="seller-card seller-share-main">
            <div className="seller-card-head">
              <div>
                <span className="seller-eyebrow">Link in bio</span>
                <h2>Meet your storefront</h2>
              </div>
              <Link2 size={19} />
            </div>
            <div className="seller-link-box">
              <span>{shopUrl || "Your shop link will appear here"}</span>
              <button
                onClick={() => copy(shopUrl, "Shop link")}
                aria-label="Copy shop link"
              >
                <Copy size={17} />
              </button>
            </div>
            <div className="seller-share-preview">
              <Store size={22} />
              <div>
                <strong>{data.shop_name || data.name || "Your shop"}</strong>
                <small>Fast checkout, clear prices, personal service.</small>
              </div>
              <ExternalLink size={17} />
            </div>
            <div className="seller-share-actions">
              <Button onClick={() => copy(shopUrl, "Shop link")}>
                <Copy size={16} /> Copy shop link
              </Button>
              <Button
                variant="outline"
                onClick={() => shopUrl && window.open(shopUrl, "_blank")}
              >
                <ExternalLink size={16} /> Open storefront
              </Button>
            </div>
          </div>
          <div className="seller-card seller-qr-card">
            <div className="seller-card-head">
              <div>
                <span className="seller-eyebrow">Offline to online</span>
                <h2>Shop QR</h2>
              </div>
              <QrCode size={19} />
            </div>
            {shopUrl ? (
              <img
                src={qrUrl}
                alt="QR code for your storefront"
                className="seller-qr-image"
              />
            ) : (
              <div className="seller-qr-placeholder">
                <QrCode size={54} />
                <span>QR will be generated from your live link.</span>
              </div>
            )}
            <Button
              variant="outline"
              className="seller-full-button"
              onClick={() =>
                shopUrl && window.open(qrUrl, "_blank")
              }
            >
              <Download size={16} /> Download QR
            </Button>
          </div>
          <div className="seller-card seller-share-kit">
            <div className="seller-card-head">
              <div>
                <span className="seller-eyebrow">Bio kit</span>
                <h2>Words that feel like you</h2>
              </div>
              <Sparkles size={19} />
            </div>
            <p>
              {data.bioText ||
                "Handpicked pieces, clear pricing, and a simple way to order from our shop."}
            </p>
            <div className="seller-kit-row">
              <span>Story image</span>
              <Button variant="quiet" onClick={generateStory} disabled={storyBusy}>
                {storyBusy ? <Loader2 className="seller-spin" size={16} /> : <Download size={16} />} {storyUrl ? "Open again" : "Generate"}
              </Button>
            </div>
            <div className="seller-kit-row">
              <span>Catalog link</span>
              <Button
                variant="quiet"
                onClick={() => copy(shopUrl, "Catalog link")}
              >
                <Copy size={16} /> Copy
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Team() {
  const resource = useResource<AnyRecord>("/team");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const invite = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const result = await request<AnyRecord>("/auth/invite", {
        method: "POST",
        body: JSON.stringify({ email, role: "staff" }),
      });
      setInviteLink(result.invite?.link || result.data?.invite?.link || "");
      setMessage("Invite sent");
      setEmail("");
      resource.reload();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not send invite"
      );
    }
  };
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Team"
        description="Give people the access they need to keep promises."
      />
      <div className="seller-team-grid">
        <div className="seller-card">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">People with access</span>
              <h2>Your team</h2>
            </div>
            <UsersRound size={19} />
          </div>
          {resource.loading ? (
            <LoadingBlock rows={3} />
          ) : resource.error ? (
            <ErrorBlock message={resource.error} retry={resource.reload} />
          ) : resourceItems<AnyRecord>(resource.data).length ? (
            <div className="seller-team-list">
              {resourceItems<AnyRecord>(resource.data).map((member, index) => (
                <div className="seller-team-row" key={member.id || index}>
                  <span className="seller-profile-avatar seller-profile-avatar--small">
                    {String(member.name || member.email || "M")
                      .slice(0, 1)
                      .toUpperCase()}
                  </span>
                  <div>
                    <strong>
                      {member.name || member.email || "Team member"}
                    </strong>
                    <small>{member.email || ""}</small>
                  </div>
                  <StatusPill value={member.role || "staff"} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyBlock
              icon={UsersRound}
              title="You’re the only one here"
              message="Invite a packing helper or co-owner when the shop grows."
            />
          )}
        </div>
        <form className="seller-card seller-form-card" onSubmit={invite}>
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Add a helper</span>
              <h2>Invite your team</h2>
            </div>
            <Plus size={19} />
          </div>
          <label>
            Email address
            <input
              type="email"
              required
              value={email}
              onChange={event => setEmail(event.target.value)}
              placeholder="helper@yourshop.com"
            />
          </label>
          <label>
            Role
            <select defaultValue="staff">
              <option value="staff">Staff · orders and packing</option>
            </select>
          </label>
          <p className="seller-form-help">
            <ShieldCheck size={17} /> Invites are simulated in demo mode.
            Permissions remain visible before anyone joins.
          </p>
          <div className="seller-form-footer">
            <small className="seller-form-feedback">{message}{inviteLink && <><br /><a href={inviteLink} target="_blank" rel="noreferrer">Open invite link</a></>}</small>
            <Button type="submit">
              <Send size={16} /> Send invite
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}

function SettingsScreen() {
  const resource = useResource<AnyRecord>("/shop/settings");
  const [form, setForm] = useState<AnyRecord>({
    shop_name: "",
    whatsapp_number: "",
    upi_id: "",
    delivery_estimate: "",
    return_policy: "",
    policies: {},
    delivery: {},
  });
  const [saved, setSaved] = useState("");
  useEffect(() => {
    const data =
      resource.data?.shop ||
      resource.data?.data?.shop ||
      resource.data?.data ||
      resource.data;
    if (data)
      setForm(current => ({
        ...current,
        shop_name: data.shopName || data.shop_name || current.shop_name,
        whatsapp_number:
          data.whatsappNumber ||
          data.whatsapp_number ||
          current.whatsapp_number,
        upi_id: data.upiId || data.upi_id || current.upi_id,
        delivery_estimate: data.delivery?.estimate || current.delivery_estimate,
        return_policy: data.policies?.returns || current.return_policy,
        policies: data.policies || current.policies,
        delivery: data.delivery || current.delivery,
      }));
  }, [resource.data]);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await request("/shop/settings", {
        method: "PATCH",
        body: JSON.stringify({
          shopName: form.shop_name,
          whatsappNumber: form.whatsapp_number,
          upiId: form.upi_id,
          policies: { ...(form.policies || {}), returns: form.return_policy },
          delivery: { ...(form.delivery || {}), estimate: form.delivery_estimate },
        }),
      });
      setSaved("Saved just now");
    } catch (error) {
      setSaved(error instanceof Error ? error.message : "Could not save");
    }
  };
  if (resource.loading)
    return (
      <>
        <PageHeader eyebrow="Workspace" title="Settings" />
        <LoadingBlock rows={4} />
      </>
    );
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Keep the details your customers rely on up to date."
      />
      <form className="seller-settings-layout" onSubmit={save}>
        <div className="seller-settings-nav">
          <span className="is-active">Shop details</span>
          <Link to="/app/settings/policies">Policies</Link>
          <Link to="/app/settings/payments">Payments</Link>
          <Link to="/app/settings/delivery">Delivery</Link>
          <Link to="/app/settings/notifications">Notifications</Link>
          <Link to="/app/settings/data">Data &amp; privacy</Link>
        </div>
        <div className="seller-settings-content">
          <div className="seller-card seller-form-card">
            <div className="seller-card-head">
              <div>
                <span className="seller-eyebrow">Customer-facing</span>
                <h2>Shop details</h2>
              </div>
              <Store size={19} />
            </div>
            <label>
              Shop name
              <input
                required
                value={form.shop_name || form.name || ""}
                onChange={event =>
                  setForm({ ...form, shop_name: event.target.value })
                }
                placeholder="Your shop name"
              />
            </label>
            <label>
              WhatsApp number
              <input
                value={form.whatsapp_number || ""}
                onChange={event =>
                  setForm({ ...form, whatsapp_number: event.target.value })
                }
                placeholder="+91 90000 00000"
              />
              <small className="seller-field-help">
                Used only when a buyer chooses to contact your shop.
              </small>
            </label>
            <label>
              UPI ID <span className="seller-optional">(optional)</span>
              <input
                value={form.upi_id || ""}
                onChange={event =>
                  setForm({ ...form, upi_id: event.target.value })
                }
                placeholder="yourshop@demo"
              />
            </label>
          </div>
          <div className="seller-card seller-form-card">
            <div className="seller-card-head">
              <div>
                <span className="seller-eyebrow">Policies</span>
                <h2>Set a clear expectation</h2>
              </div>
              <ShieldCheck size={19} />
            </div>
            <label>
              Delivery estimate
              <input
                value={form.delivery_estimate || ""}
                onChange={event =>
                  setForm({ ...form, delivery_estimate: event.target.value })
                }
                placeholder="3–5 working days"
              />
            </label>
            <label>
              Return policy
              <textarea
                rows={4}
                value={form.return_policy || ""}
                onChange={event =>
                  setForm({ ...form, return_policy: event.target.value })
                }
                placeholder="Tell buyers how returns work."
              />
            </label>
            <div className="seller-save-bar">
              <small>{saved}</small>
              <Button type="submit">
                <Check size={16} /> Save shop details
              </Button>
            </div>
          </div>
        </div>
      </form>
    </>
  );
}

function Admin() {
  const resource = useResource<AnyRecord>("/admin/system");
  const data = resource.data?.data || resource.data || {};
  return (
    <>
      <PageHeader
        eyebrow="Platform admin"
        title="Angadi control room"
        description="Keep the simulated platform healthy without touching seller workspaces."
      />
      <div className="seller-admin-banner">
        <ShieldCheck size={20} />
        <div>
          <strong>Admin access</strong>
          <p>
            Seller data remains scoped to each organisation. These tools are for
            templates, health, and demo operations.
          </p>
        </div>
      </div>
      {resource.loading ? (
        <LoadingBlock rows={4} />
      ) : resource.error ? (
        <ErrorBlock message={resource.error} retry={resource.reload} />
      ) : (
        <>
          <section className="seller-kpi-grid">
            <KpiCard
              label="Sellers"
              value={data.database ? "Ready" : "Offline"}
              detail="Database connection"
              icon={Store}
            />
            <KpiCard
              label="Simulated adapters"
              value={String(data.simulatedAdapters?.length ?? 0)}
              detail="Safe integrations"
              tone="waiting"
              icon={Clock3}
            />
            <KpiCard
              label="Demo mode"
              value={data.demoMode ? "On" : "Off"}
              detail="No live messages or payments"
              tone="info"
              icon={Send}
            />
            <KpiCard
              label="Runtime"
              value={data.node || "Unknown"}
              detail="Current server runtime"
              tone="paid"
              icon={ShieldCheck}
            />
          </section>
          <div className="seller-admin-grid">
            <Link className="seller-admin-link seller-card" to="/admin/system">
              <Settings size={21} />
              <strong>System health</strong>
              <span>Jobs, queue, and runtime status from the admin API</span>
              <ChevronRight size={17} />
            </Link>
          </div>
        </>
      )}
    </>
  );
}

function About() {
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="About Angadi"
        description="A small, thoughtful operating system for social sellers."
      />
      <div className="seller-about-grid">
        <div className="seller-card seller-about-card">
          <span className="seller-brand-mark seller-brand-mark--large">a</span>
          <h2>From “price?” to packed, in one app.</h2>
          <p>
            Angadi gives sellers a fast storefront, clear checkout, reply kit,
            order board, and an easier way to keep buyers informed.
          </p>
          <div className="seller-about-list">
            <span>
              <CheckCircle2 size={17} /> No payment middleman
            </span>
            <span>
              <CheckCircle2 size={17} /> No hidden charges
            </span>
            <span>
              <CheckCircle2 size={17} /> No fake urgency
            </span>
          </div>
        </div>
        <div className="seller-card seller-about-credit">
          <span className="seller-eyebrow">Built with care</span>
          <h2>Design &amp; developed by mydesignnexus</h2>
          <p>
            Morning bazaar is a warm, practical design language for sellers who
            are doing a lot with a little.
          </p>
          <a
            className="seller-inline-link"
            href="https://www.mydesignnexus.in/"
            target="_blank"
            rel="noreferrer"
          >
            Visit mydesignnexus.in <ExternalLink size={15} />
          </a>
          <div className="seller-contact">
            <strong>WhatsApp Contact</strong>
            <a
              href="https://wa.me/918861241984"
              target="_blank"
              rel="noreferrer"
            >
              +91 8861 241984
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

function DesignSystem() {
  const tokens = [
    { name: "Paper", token: "--paper" },
    { name: "Surface", token: "--surface" },
    { name: "Action", token: "--primary" },
    { name: "Paid", token: "--paid" },
    { name: "Waiting", token: "--waiting" },
    { name: "Info", token: "--info" },
    { name: "Error", token: "--error" },
  ];
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Design system"
        description="The visible rules behind the morning bazaar workspace."
      />
      <div className="seller-style-grid">
        <div className="seller-card">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Colour tokens</span>
              <h2>Warm, useful, legible</h2>
            </div>
          </div>
          <div className="seller-token-grid">
            {tokens.map(token => (
              <div key={token.token}>
                <span style={{ background: `var(${token.token})` }} />
                <small>{token.name}</small>
                <code>{token.token}</code>
              </div>
            ))}
          </div>
        </div>
        <div className="seller-card">
          <div className="seller-card-head">
            <div>
              <span className="seller-eyebrow">Components</span>
              <h2>States you can trust</h2>
            </div>
          </div>
          <div className="seller-component-demo">
            <Button>Primary action</Button>
            <Button variant="outline">Secondary</Button>
            <Button variant="quiet">Quiet action</Button>
            <StatusPill value="confirmed" />
            <StatusPill value="awaiting payment" />
            <StatusPill value="shipped" />
            <StatusPill value="cancelled" />
          </div>
        </div>
      </div>
    </>
  );
}

function SellerApp() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const me = useResource<AnyRecord>("/auth/me");
  const navigate = useNavigate();
  const path = location.pathname.replace(/\/$/, "") || "/app";
  const user = me.data?.user || me.data?.data?.user || {};
  const shop = me.data?.shop || me.data?.data?.shop || {};
  const platformRole = String(user.platformRole || user.platform_role || "").toLowerCase();
  const role: Role = platformRole === "admin" ? "platform_admin" : String(user.role || "seller_owner").toLowerCase();
  const admin = platformRole === "admin";
  useEffect(() => {
    if (me.error && /sign in|unauthenticated|account context/i.test(me.error)) navigate("/login", { replace: true, state: { from: location.pathname } });
  }, [me.error, navigate, location.pathname]);
  if (me.loading || (me.error && /sign in|unauthenticated|account context/i.test(me.error)))
    return <div className="seller-auth-loading"><LoadingBlock rows={3} /></div>;
  let view: React.ReactNode;
  if (path.startsWith("/admin") && !admin) view = <PermissionBlock message="Platform admin access is required." />;
  else if (admin) view = <Admin />;
  else if (path === "/app" || path === "/app/today") view = <Dashboard />;
  else if (path === "/app/orders") view = <Orders shop={shop} />;
  else if (path.startsWith("/app/orders/"))
    view = <OrderDetail id={path.split("/").pop() || ""} role={role} />;
  else if (path === "/app/products") view = <Products role={role} />;
  else if (path === "/app/products/new") view = role === "staff" ? <PermissionBlock message="Staff can update stock on existing products only." /> : <ProductEditor role={role} />;
  else if (path.startsWith("/app/products/"))
    view = <ProductEditor id={path.split("/").pop()} role={role} />;
  else if (path === "/app/collections") view = <Products collections role={role} />;
  else if (path === "/app/collections/new") view = role === "staff" ? <PermissionBlock /> : <ProductEditor collection role={role} />;
  else if (path.startsWith("/app/collections/"))
    view = role === "staff" ? <PermissionBlock /> : <ProductEditor collection id={path.split("/").pop()} role={role} />;
  else if (path === "/app/inbox") view = <InboxScreen />;
  else if (path === "/app/replies") view = <InboxScreen replies />;
  else if (path === "/app/customers") view = <Customers role={role} />;
  else if (path.startsWith("/app/customers/"))
    view = <Customers id={path.split("/").pop()} role={role} />;
  else if (path === "/app/shipping") view = <Shipping />;
  else if (path === "/app/reports") view = <Reports />;
  else if (path === "/app/share") view = <ShareShop />;
  else if (path === "/app/team") view = role === "staff" ? <PermissionBlock /> : <Team />;
  else if (path === "/app/design-system") view = <DesignSystem />;
  else if (path === "/app/about") view = <About />;
  else if (path.startsWith("/app/settings")) view = role === "staff" ? <PermissionBlock /> : <SettingsScreen />;
  else view = <Dashboard />;
  return (
    <div
      className={`seller-app ${collapsed ? "seller-app--collapsed" : ""} ${mobileMenu ? "seller-app--menu-open" : ""}`}
    >
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed(value => !value)}
        role={role}
      />
      <div className="seller-app-main">
        <Topbar
          shop={shop}
          role={role}
          onMenu={() => setMobileMenu(value => !value)}
        />
        <main className="seller-content">

          {view}
        </main>
        <footer className="seller-page-credit"><Credit/></footer>
      </div>
      {mobileMenu && (
        <button
          className="seller-menu-scrim"
          onClick={() => setMobileMenu(false)}
          aria-label="Close menu"
        />
      )}
      {!admin && <MobileNav onMore={()=>setMobileMenu(true)}/>}
      <Dialog open={mobileMenu} onOpenChange={setMobileMenu}><DialogContent className="seller-more-sheet"><DialogTitle>More from your workspace</DialogTitle><DialogDescription>Shop tools, preferences and help.</DialogDescription><nav className="seller-more-links">{navGroups.flatMap(g=>g.items).filter(i=>!['/app','/app/orders','/app/products','/app/inbox'].includes(i.href)).map(i=><Link key={i.href} to={i.href} onClick={()=>setMobileMenu(false)}>{i.label}<ChevronRight size={16}/></Link>)}{role!=='staff'&&<><Link to="/app/team" onClick={()=>setMobileMenu(false)}>Team<ChevronRight size={16}/></Link><Link to="/app/settings" onClick={()=>setMobileMenu(false)}>Settings<ChevronRight size={16}/></Link></>}<Link to="/app/about" onClick={()=>setMobileMenu(false)}>About Angadi<ChevronRight size={16}/></Link><Link to="/app/design-system" onClick={()=>setMobileMenu(false)}>Design system<ChevronRight size={16}/></Link></nav><Button variant="outline" onClick={()=>{document.documentElement.classList.toggle('dark');localStorage.setItem('angadi-theme',document.documentElement.classList.contains('dark')?'dark':'light')}}>Switch light / dark theme</Button><Button variant="quiet" onClick={()=>request('/auth/logout',{method:'POST',body:'{}'}).then(()=>window.location.assign('/login'))}>Log out</Button><Credit/></DialogContent></Dialog>
    </div>
  );
}

export default SellerApp;
