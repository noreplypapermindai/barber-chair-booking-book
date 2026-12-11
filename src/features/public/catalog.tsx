// Public salon pages: the search box, salon cards, the salon list with filters, and one salon's detail page.

import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  Search,
  X,
  ArrowUpRight,
  MapPin,
  Star,
  ArrowRight,
  Scissors,
  SlidersHorizontal,
  Clock,
  Check,
  Plus,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Photo, Empty, ErrorState, StatusBadge, Modal, withGallery } from "@/components/shared/ui";
import { useStore } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import type { Shop, Filters } from "@/lib/api/contracts";
import { isOpen, rating, defaultWeek, describeDay, weekday } from "@/mocks/engine";
import { money, brand, indiaDate } from "@/config/brand";
// The search box with instant suggestions while typing.
export function SearchBar({
  initial = "",
  hero = false,
  onSearch,
}: {
  initial?: string;
  hero?: boolean;
  onSearch: (q: string) => void;
}) {
  // Values this screen remembers while it is open (what was typed, which tab is selected...).
  const [text, setText] = useState(initial);
  const [focused, setFocused] = useState(false);
  const [debounced, setDebounced] = useState("");
  const [active, setActive] = useState(-1);
  // The current data; the screen re-draws whenever it changes.
  const state = useStore();
  useEffect(() => {
    const t = setTimeout(() => setDebounced(text), 300);
    return () => clearTimeout(t);
  }, [text]);
  const suggestions =
    state && debounced.length > 1
      ? state.shops
          .filter((x) => x.approval === "APPROVED" && x.operational !== "SUSPENDED")
          .flatMap((x) => [
            x.name,
            x.area,
            ...x.services.filter((v) => v.active).map((v) => v.name),
          ])
          .filter((x) => x.toLowerCase().includes(debounced.toLowerCase()))
          .filter((v, i, a) => a.indexOf(v) === i)
          .slice(0, 5)
      : [];
  return (
    <form
      className={`search-box ${hero ? "hero-search" : ""}`}
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(active >= 0 ? (suggestions[active] ?? text) : text);
        setFocused(false);
      }}
    >
      <Search size={18} />
      <input
        aria-label="Search salons, services or areas"
        placeholder="Salon, service or area…"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setActive(-1);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        role="combobox"
        aria-expanded={focused && debounced.length > 1}
        aria-controls="search-suggestions"
        aria-autocomplete="list"
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, suggestions.length - 1));
          }
          if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          }
          if (e.key === "Escape") setFocused(false);
        }}
      />
      {text && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Clear search"
          onClick={() => setText("")}
        >
          <X size={14} />
        </Button>
      )}
      <Button className="search-cta">
        {hero ? "Find a salon" : "Search"}
        <ArrowRight size={14} />
      </Button>
      {focused && debounced.length > 1 && (
        <div className="suggestions" id="search-suggestions" role="listbox">
          {suggestions.length ? (
            suggestions.map((v, i) => (
              <Button
                key={v}
                type="button"
                role="option"
                aria-selected={i === active}
                variant={i === active ? "secondary" : "ghost"}
                className="w-full justify-start text-xs"
                onMouseDown={() => {
                  setText(v);
                  onSearch(v);
                  setFocused(false);
                }}
              >
                <Search size={12} />
                {v}
              </Button>
            ))
          ) : (
            <p className="p-3 text-xs text-muted-foreground">No matching salons or services.</p>
          )}
        </div>
      )}
    </form>
  );
}

// One salon shown as a card: photo, name, rating and starting price.
export function ShopCard({ shop, eager = false }: { shop: Shop; eager?: boolean }) {
  // The current data; the screen re-draws whenever it changes.
  const state = useStore();
  const r = state ? rating(state, shop.id) : { count: 0, average: null };
  const services = shop.services.filter((x) => x.active);
  const min = services.length ? Math.min(...services.map((x) => x.price)) : null;
  return (
    <article className="shop-card">
      <Link
        className="shop-photo"
        to="/shops/$shopId"
        params={{ shopId: String(shop.id) }}
        aria-label={`View ${shop.name}`}
      >
        <Photo shop={shop} eager={eager} />
        <span className="type-tag">
          {shop.type === "GENTS"
            ? "Men’s salon"
            : shop.type === "LADIES"
              ? "Women’s salon"
              : "Unisex salon"}
        </span>
      </Link>
      <div className="shop-content">
        <div className="shop-topline">
          <StatusBadge
            value={
              shop.operational === "PAUSED" ? "Paused" : isOpen(shop) ? "Open now" : "Closed now"
            }
          />
          <span className="shop-rating">
            <Star />
            {r.average ? r.average.toFixed(1) : "New"}
            <small>{r.count ? `(${r.count} reviews)` : "No reviews"}</small>
          </span>
        </div>
        <h3>
          <Link to="/shops/$shopId" params={{ shopId: String(shop.id) }}>
            {shop.name}
          </Link>
        </h3>
        <p className="shop-area">
          <MapPin size={12} />
          {shop.area}, {brand.city}
        </p>
        <div className="shop-categories">
          {[...new Set(services.map((x) => x.category))].slice(0, 3).map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
        <div className="shop-footer">
          <span className="shop-price">
            {min ? "From" : "Price"}
            <strong>{min ? money(min) : "unavailable"}</strong>
          </span>
          <Link to="/shops/$shopId" params={{ shopId: String(shop.id) }}>
            View salon <ArrowUpRight size={14} />
          </Link>
        </div>
        <Button asChild variant="link" size="sm" className="self-end mt-1">
          <Link to="/booking/$shopId/services" params={{ shopId: String(shop.id) }}>
            {shop.operational === "PAUSED" ? "View availability" : "Book now"}
          </Link>
        </Button>
      </div>
    </article>
  );
}

// The salon list page with filters, sorting and 'load more'.
export function Discovery({ filters }: { filters: Filters }) {
  const nav = useNavigate();
  // Values this screen remembers while it is open (what was typed, which tab is selected...).
  const [mobile, setMobile] = useState(false);
  // The current data; the screen re-draws whenever it changes.
  const state = useStore();
  const list = useInfiniteQuery({
    queryKey: ["shops", filters],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => api.list({ ...filters, page: pageParam }),
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    staleTime: 60000,
  });
  const results =
    list.data?.pages
      .flatMap((p) => p.items)
      .filter((v, i, a) => a.findIndex((x) => x.id === v.id) === i) ?? [];
  const total = list.data?.pages[0]?.totalElements ?? 0;
  // Changes one filter and puts it in the page address, so the view can be shared or reloaded.
  const change = (key: keyof Filters, value: string | number | boolean | undefined) => {
    void nav({ to: "/shops", search: { ...filters, [key]: value, page: 0 } });
  };
  // The filter controls, written once and shown both in the side column and in the mobile pop-up.
  const filterControls = (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Filters</h2>
        <Button variant="link" size="sm" onClick={() => void nav({ to: "/shops", search: {} })}>
          Reset
        </Button>
      </div>
      <div className="filter-group">
        <h3>Neighborhood</h3>
        <select
          aria-label="Filter by area"
          value={filters.area || ""}
          onChange={(e) => change("area", e.target.value || undefined)}
        >
          <option value="">All areas</option>
          {["Wright Town", "Vijay Nagar", "Napier Town", "Civil Lines", "Gorakhpur"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="filter-group">
        <h3>Salon type</h3>
        {[
          ["GENTS", "Men’s salon"],
          ["LADIES", "Women’s salon"],
          ["UNISEX", "Unisex salon"],
        ].map(([val, label]) => (
          <label key={val} className="filter-option">
            <input
              type="checkbox"
              checked={filters.type === val}
              onChange={(e) => change("type", e.target.checked ? val : undefined)}
            />
            {label}
          </label>
        ))}
      </div>
      <div className="filter-group">
        <h3>Service</h3>
        <select
          aria-label="Filter by service category"
          value={filters.category || ""}
          onChange={(e) => change("category", e.target.value || undefined)}
        >
          <option value="">All services</option>
          {[
            "Haircut",
            "Beard",
            "Hair color",
            "Facial",
            "Spa",
            "Bridal/Makeup",
            "Women's grooming",
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="filter-group">
        <h3>Price per service</h3>
        <select
          aria-label="Maximum service price"
          value={filters.maxPrice || ""}
          onChange={(e) => change("maxPrice", e.target.value ? Number(e.target.value) : undefined)}
        >
          <option value="">Any price</option>
          {[250, 500, 1000, 2000].map((v) => (
            <option value={v} key={v}>
              Up to ₹{v}
            </option>
          ))}
        </select>
      </div>
      <div className="filter-group">
        <h3>Rating & availability</h3>
        <label className="filter-option">
          <input
            type="checkbox"
            checked={!!filters.rating}
            onChange={(e) => change("rating", e.target.checked ? 4 : undefined)}
          />
          Rated 4 stars & above
        </label>
        <label className="filter-option">
          <input
            type="checkbox"
            checked={!!filters.open}
            onChange={(e) => change("open", e.target.checked || undefined)}
          />
          Open now
        </label>
      </div>
    </>
  );
  return (
    <>
      <div className="container-page page-top">
        <div className="breadcrumbs">
          <Link to="/">Home</Link>
          <ChevronRight size={12} />
          <span>Explore salons</span>
        </div>
        <div className="page-heading">
          <div>
            <div className="eyebrow">Find your next favorite</div>
            <h1>Salons in {brand.city}</h1>
            <p>A fresh cut, a little self-care, a time that works for you.</p>
          </div>
          <MapPin className="text-primary hidden md:block" size={28} />
        </div>
        <SearchBar initial={filters.q || ""} onSearch={(q) => change("q", q || undefined)} />
      </div>
      <div className="container-page discovery-layout">
        <aside className="filter-rail">{filterControls}</aside>
        <main>
          <div className="discovery-toolbar">
            <span>{list.isPending ? "…" : total} salons to explore</span>
            <div className="flex gap-2">
              <Button className="filter-mobile" variant="outline" onClick={() => setMobile(true)}>
                <SlidersHorizontal />
                Filters
              </Button>
              <select
                aria-label="Sort salons"
                value={filters.sort || "recommended"}
                onChange={(e) => change("sort", e.target.value)}
              >
                <option value="recommended">Recommended</option>
                <option value="rating">Top rated</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </div>
          </div>
          <div className="filter-chips">
            {Object.entries(filters)
              .filter(([k, v]) => v && k !== "sort" && k !== "page")
              .map(([k, v]) => (
                <Button
                  key={k}
                  variant="secondary"
                  size="sm"
                  onClick={() => change(k as keyof Filters, undefined)}
                >
                  {k === "maxPrice"
                    ? `Under ₹${v}`
                    : k === "open"
                      ? "Open now"
                      : k === "rating"
                        ? `${v}+ stars`
                        : String(v)}
                  <X size={12} />
                </Button>
              ))}
          </div>
          {list.isPending ? (
            <div className="shop-grid">
              {[1, 2, 3].map((n) => (
                <div className="skeleton-card" key={n} />
              ))}
            </div>
          ) : list.error ? (
            <ErrorState error={list.error} retry={() => void list.refetch()} />
          ) : results.length ? (
            <>
              <div className="shop-grid">
                {results.map((shop, i) => (
                  <ShopCard key={shop.id} shop={shop} eager={i < 3} />
                ))}
              </div>
              <div className="text-center mt-8">
                {list.hasNextPage ? (
                  <Button
                    variant="outline"
                    disabled={list.isFetchingNextPage}
                    onClick={() => void list.fetchNextPage()}
                  >
                    {list.isFetchingNextPage ? "Loading…" : "Load more salons"}
                  </Button>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    You’ve explored all {total} matching salons.
                  </p>
                )}
              </div>
            </>
          ) : (
            <Empty
              title="No salons match just yet"
              description="Try another area or clear your filters."
              action={
                <Button variant="outline" onClick={() => void nav({ to: "/shops", search: {} })}>
                  Clear all filters
                </Button>
              }
            />
          )}
        </main>
      </div>
      <Modal title="Find your salon" open={mobile} onClose={() => setMobile(false)}>
        {filterControls}
        <Button onClick={() => setMobile(false)}>Show results</Button>
      </Modal>
    </>
  );
}

// One salon's page: photos, services, team, hours and reviews.
export function ShopDetail({ id }: { id: number }) {
  // The current data; the screen re-draws whenever it changes.
  const state = useStore();
  // Values this screen remembers while it is open (what was typed, which tab is selected...).
  const [selected, setSelected] = useState<number[]>([]);
  const [gallery, setGallery] = useState(false);
  const [photo, setPhoto] = useState(0);
  const shop = state?.shops.find(
    (x) => x.id === id && x.approval === "APPROVED" && x.operational !== "SUSPENDED",
  );
  if (!state)
    return (
      <div className="container-page section">
        <div className="skeleton-card" />
      </div>
    );
  if (!shop)
    return (
      <div className="container-page section">
        <Empty
          title="Salon unavailable"
          description="This salon isn’t currently listed."
          action={
            <Button asChild>
              <Link to="/shops" search={{}}>
                Explore salons
              </Link>
            </Button>
          }
        />
      </div>
    );
  const services = shop.services.filter((x) => x.active);
  const chosen = services.filter((x) => selected.includes(x.id));
  const r = rating(state, id);
  const eligible = state.staff.filter(
    (x) => x.shopId === id && x.active && selected.every((v) => x.serviceIds.includes(v)),
  );
  // Tick or untick a service.
  const toggle = (v: number) =>
    setSelected((a) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]));
  return (
    <div className="container-page page-top">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <ChevronRight size={12} />
        <Link to="/shops" search={{}}>
          Salons
        </Link>
        <ChevronRight size={12} />
        {shop.name}
      </div>
      <div className="detail-cover">
        <Photo shop={withGallery(shop)} eager />
        {withGallery(shop).gallery.length > 1 && <Photo shop={withGallery(shop)} index={1} />}
        <Button variant="secondary" className="gallery-action" onClick={() => setGallery(true)}>
          View all photos <Plus />
        </Button>
      </div>
      <div className="detail-header">
        <div>
          <StatusBadge value={shop.type} />
          <h1>{shop.name}</h1>
          <div className="detail-meta">
            <span className="flex items-center gap-1">
              <MapPin size={14} />
              {shop.address}
            </span>
            <span className="flex items-center gap-1">
              <Star size={14} />
              {r.average?.toFixed(1) ?? "New"} · {r.count} demo reviews
            </span>
            <StatusBadge
              value={
                shop.operational === "PAUSED" ? "Paused" : isOpen(shop) ? "Open now" : "Closed now"
              }
            />
          </div>
        </div>
        <Button asChild disabled={shop.operational !== "ACTIVE"}>
          <Link to="/booking/$shopId/services" params={{ shopId: String(id) }}>
            Choose services <ArrowRight />
          </Link>
        </Button>
      </div>
      <nav className="detail-tabs" aria-label="Salon sections">
        {["Overview", "Services", "Team", "Reviews", "About & hours"].map((x) => (
          <a key={x} href={`#${x.toLowerCase().split(" ")[0]}`}>
            {x}
          </a>
        ))}
      </nav>
      <div className="detail-body">
        <main>
          <section className="detail-section" id="overview">
            <h2>A little about us</h2>
            <p>{shop.description}</p>
          </section>
          <section className="detail-section" id="services">
            <h2>Make time for you</h2>
            <div className="service-list">
              {services.length ? (
                services.map((v) => (
                  <div
                    key={v.id}
                    className={`service-row ${selected.includes(v.id) ? "selected" : ""}`}
                  >
                    <div>
                      <h3>{v.name}</h3>
                      <p>
                        {v.minutes} min · {v.category}
                      </p>
                      <p className="service-description">{v.description}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="service-price">{money(v.price)}</span>
                      <Button
                        variant={selected.includes(v.id) ? "default" : "outline"}
                        size="icon"
                        aria-label={`${selected.includes(v.id) ? "Remove" : "Add"} ${v.name}`}
                        onClick={() => toggle(v.id)}
                      >
                        {selected.includes(v.id) ? <Check /> : <Plus />}
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <Empty
                  title="No services published"
                  description="This salon hasn’t added services yet."
                />
              )}
            </div>
          </section>
          <section className="detail-section" id="team">
            <h2>Meet the team</h2>
            <div className="team-grid">
              {state.staff
                .filter((x) => x.shopId === id && x.active)
                .map((st) => (
                  <div key={st.id} className="team-person">
                    <div className="initials">
                      {st.name
                        .split(" ")
                        .map((x) => x[0])
                        .join("")}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold">{st.name}</h3>
                      <p>{st.serviceIds.length} service skills</p>
                      <Button asChild variant="link" size="sm">
                        <Link
                          to="/booking/$shopId/services"
                          params={{ shopId: String(id) }}
                          search={{ staff: st.id, services: selected.join(",") }}
                        >
                          Select stylist
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          </section>
          <section className="detail-section" id="reviews">
            <h2>
              From the salon chair{" "}
              <span className="text-sm text-muted-foreground">({r.count})</span>
            </h2>
            {state.reviews
              .filter((x) => x.shopId === id && !x.hidden)
              .map((rv) => (
                <div className="review-row" key={rv.id}>
                  <div className="flex justify-between gap-4">
                    <h3>{rv.customerName}</h3>
                    <span className="text-xs text-warning">
                      {"★".repeat(rv.rating)}
                      {"☆".repeat(5 - rv.rating)}
                    </span>
                  </div>
                  <p>{rv.text}</p>
                  <small className="text-xs text-muted-foreground">
                    {rv.date.slice(0, 10)} · Synthetic demo review
                  </small>
                </div>
              ))}
            {!r.count && (
              <Empty
                title="A fresh start"
                description="No reviews yet. Reviews are available after completed appointments."
              />
            )}
          </section>
          <section className="detail-section" id="about">
            <h2>About & hours</h2>
            <p>{shop.address}</p>
            <a
              className="text-primary text-xs inline-flex gap-1 my-3"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.address)}`}
              target="_blank"
              rel="noreferrer"
            >
              Get directions <ArrowUpRight size={13} />
            </a>
            {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
              (day, i) => {
                const n = (i + 1) % 7;
                const today = n === weekday(indiaDate());
                return (
                  <div className={`summary-line${today ? " font-semibold" : ""}`} key={day}>
                    <span>
                      {day}
                      {today ? " · today" : ""}
                    </span>
                    <span>{describeDay((shop.hours ?? defaultWeek(shop.start, shop.end))[n])}</span>
                  </div>
                );
              },
            )}
            {shop.phone && (
              <div className="summary-line">
                <span>Salon contact</span>
                <span>{shop.phone}</span>
              </div>
            )}
            <div className="notice-box mt-4">
              Pay at the shop. No online payment is collected. Reschedule once at least 3 hours
              ahead. These are demo policies, not final legal terms.
            </div>
          </section>
        </main>
        <aside className="booking-summary">
          <h2>Your next appointment</h2>
          <p className="text-xs text-muted-foreground mb-4">
            {chosen.length
              ? "A little time, just for you."
              : "Choose one or more services to begin."}
          </p>
          {chosen.map((v) => (
            <div className="summary-line" key={v.id}>
              <span>{v.name}</span>
              <span>{money(v.price)}</span>
            </div>
          ))}
          <div className="summary-line">
            <span>Duration</span>
            <span>{chosen.reduce((a, v) => a + v.minutes, 0)} min</span>
          </div>
          <div className="summary-line summary-total">
            <span>Total</span>
            <span>{money(chosen.reduce((a, v) => a + v.price, 0))}</span>
          </div>
          {selected.length > 0 && !eligible.length && (
            <p className="text-xs text-destructive my-3">
              No single stylist offers all these services. Please adjust your selection.
            </p>
          )}
          <Button
            asChild
            className="w-full mt-5"
            disabled={shop.operational !== "ACTIVE" || !eligible.length}
          >
            <Link
              to="/booking/$shopId/services"
              params={{ shopId: String(id) }}
              search={{ services: selected.join(",") }}
            >
              {shop.operational === "PAUSED" ? "Bookings paused" : "Continue to booking"}
              <ArrowRight />
            </Link>
          </Button>
          <div className="summary-note">
            <Clock size={14} />
            <span>
              Pay at shop · No payment details needed
              <br />
              Appointments in India Standard Time
            </span>
          </div>
        </aside>
      </div>
      <Modal
        title={`${shop.name} gallery`}
        description="Generated images for a fictional demo salon."
        open={gallery}
        onClose={() => setGallery(false)}
      >
        <Photo
          key={photo}
          shop={withGallery(shop)}
          index={photo % withGallery(shop).gallery.length}
        />
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={() =>
              setPhoto(
                (n) =>
                  (n + withGallery(shop).gallery.length - 1) % withGallery(shop).gallery.length,
              )
            }
          >
            Previous
          </Button>
          <span className="text-xs">
            {(photo % withGallery(shop).gallery.length) + 1} / {withGallery(shop).gallery.length}
          </span>
          <Button
            variant="outline"
            onClick={() => setPhoto((n) => (n + 1) % withGallery(shop).gallery.length)}
          >
            Next
          </Button>
        </div>
      </Modal>
    </div>
  );
}
