// Public salon pages: the search box, salon cards, the salon list with filters, and one salon's detail page.

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  Search,
  X,
  ArrowUpRight,
  MapPin,
  Star,
  ArrowRight,
  SlidersHorizontal,
  Clock,
  Check,
  Plus,
  ChevronRight,
  Heart,
  CalendarClock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Photo, Empty, ErrorState, StatusBadge, Modal, withGallery } from "@/components/shared/ui";
import { useStore } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import {
  shopOpenSummary,
  rating,
  defaultWeek,
  describeDay,
  weekday,
  availability,
} from "@/mocks/engine";
import { useFavorites, useLiveNow } from "@/lib/utils";
import { money, brand, indiaDate, nextDate, formatTime } from "@/config/brand";

function buildBookingUrl(shopId, step, opts = {}) {
  const params = new URLSearchParams();
  if (opts.services) params.set("services", opts.services);
  if (opts.staff) params.set("staff", String(opts.staff));
  if (opts.date) params.set("date", opts.date);
  if (opts.start) params.set("start", opts.start);
  const qs = params.toString();
  return `/booking/${shopId}/${step}${qs ? `?${qs}` : ""}`;
}

function buildShopsUrl(nextFilters) {
  const params = new URLSearchParams();
  Object.entries(nextFilters).forEach(([key, val]) => {
    if (
      val !== undefined &&
      val !== "" &&
      val !== false &&
      !(key === "page" && Number(val) === 0)
    ) {
      params.set(key, String(val));
    }
  });
  const qs = params.toString();
  return `/shops${qs ? `?${qs}` : ""}`;
}

// The search box with instant suggestions and optional live filter-as-you-type.
export function SearchBar({ initial = "", hero = false, live = false, onSearch }) {
  const [text, setText] = useState(initial);
  const [focused, setFocused] = useState(false);
  const [debounced, setDebounced] = useState("");
  const [active, setActive] = useState(-1);
  const state = useStore();
  const skipFirst = useRef(true);

  useEffect(() => {
    setText(initial);
  }, [initial]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(text), 220);
    return () => clearTimeout(t);
  }, [text]);

  useEffect(() => {
    if (!live) return undefined;
    if (skipFirst.current) {
      skipFirst.current = false;
      return undefined;
    }
    const timer = setTimeout(() => {
      if (text !== initial) {
        onSearch(text);
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [live, text, initial, onSearch]);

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
          onClick={() => {
            setText("");
            if (!hero) onSearch("");
          }}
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

// One salon shown as a card: photo, favorite toggle, name, live status, rating and starting price.
export function ShopCard({ shop, eager = false }) {
  const state = useStore();
  const now = useLiveNow();
  const { isFavorite, toggleFavorite } = useFavorites();
  const saved = isFavorite(shop.id);
  const r = state ? rating(state, shop.id) : { count: 0, average: null };
  const services = shop.services.filter((x) => x.active);
  const min = services.length ? Math.min(...services.map((x) => x.price)) : null;
  const openInfo = shopOpenSummary(shop, now);

  return (
    <article className="shop-card">
      <div className="shop-photo">
        <Link to={`/shops/${shop.id}`} aria-label={`View ${shop.name}`} className="block h-full">
          <Photo shop={shop} eager={eager} />
        </Link>
        <span className="type-tag">
          {shop.type === "GENTS"
            ? "Men’s salon"
            : shop.type === "LADIES"
              ? "Women’s salon"
              : "Unisex salon"}
        </span>
        <button
          type="button"
          className={`favorite-btn ${saved ? "saved" : ""}`}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${shop.name} from saved` : `Save ${shop.name}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(shop.id);
          }}
        >
          <Heart size={15} />
        </button>
      </div>
      <div className="shop-content">
        <div className="shop-topline">
          <span className="flex items-center gap-1.5">
            <StatusBadge value={openInfo.badge} />
            <small className="text-[10px] text-muted-foreground">{openInfo.detail}</small>
          </span>
          <span className="shop-rating">
            <Star />
            {r.average ? r.average.toFixed(1) : "New"}
            <small>{r.count ? `(${r.count})` : "No reviews"}</small>
          </span>
        </div>
        <h3>
          <Link to={`/shops/${shop.id}`}>{shop.name}</Link>
        </h3>
        <p className="shop-area">
          <MapPin size={12} />
          {shop.area}, {brand.city}
        </p>
        <div className="shop-categories">
          {[...new Set(services.map((x) => x.category))].slice(0, 3).map((c) => (
            <span key={c}>{c}</span>
          ))}
          {services.length > 0 && <span>{services.length} services</span>}
        </div>
        <div className="shop-footer">
          <span className="shop-price">
            {min ? "From" : "Price"}
            <strong>{min ? money(min) : "unavailable"}</strong>
          </span>
          <Link to={`/shops/${shop.id}`}>
            View salon <ArrowUpRight size={14} />
          </Link>
        </div>
        <Button asChild variant="link" size="sm" className="self-end mt-1">
          <Link to={buildBookingUrl(shop.id, "services")}>
            {shop.operational === "PAUSED" ? "View availability" : "Book now"}
          </Link>
        </Button>
      </div>
    </article>
  );
}

// The salon list page with URL-synced filters, live search, saved filter, sorting and 'load more'.
export function Discovery() {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const [mobile, setMobile] = useState(false);
  const { favorites, isFavorite } = useFavorites();

  const filters = {
    q: searchParams.get("q") || undefined,
    area: searchParams.get("area") || undefined,
    type: searchParams.get("type") || undefined,
    category: searchParams.get("category") || undefined,
    maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
    rating: searchParams.get("rating") ? Number(searchParams.get("rating")) : undefined,
    open: searchParams.get("open") === "true" || undefined,
    saved: searchParams.get("saved") === "true" || undefined,
    sort: searchParams.get("sort") || undefined,
  };

  const activeFilterCount = Object.entries(filters).filter(([k, v]) => v && k !== "sort").length;

  const list = useInfiniteQuery({
    queryKey: ["shops", { ...filters, saved: undefined }],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => api.list({ ...filters, saved: undefined, page: pageParam }),
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    staleTime: 60000,
  });

  const fetchedResults =
    list.data?.pages
      .flatMap((p) => p.items)
      .filter((v, i, a) => a.findIndex((x) => x.id === v.id) === i) ?? [];
  const results = filters.saved
    ? fetchedResults.filter((shop) => isFavorite(shop.id))
    : fetchedResults;
  const total = filters.saved ? results.length : (list.data?.pages[0]?.totalElements ?? 0);

  // Changes one filter and puts it in the URL, so the view can be shared or reloaded.
  const change = (key, value) => {
    nav(buildShopsUrl({ ...filters, [key]: value, page: 0 }));
  };

  const filterControls = (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Filters</h2>
        <Button variant="link" size="sm" onClick={() => nav("/shops")}>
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
        <h3>Rating &amp; availability</h3>
        <label className="filter-option">
          <input
            type="checkbox"
            checked={!!filters.rating}
            onChange={(e) => change("rating", e.target.checked ? 4 : undefined)}
          />
          Rated 4 stars &amp; above
        </label>
        <label className="filter-option">
          <input
            type="checkbox"
            checked={!!filters.open}
            onChange={(e) => change("open", e.target.checked || undefined)}
          />
          Open now
        </label>
        <label className="filter-option">
          <input
            type="checkbox"
            checked={!!filters.saved}
            onChange={(e) => change("saved", e.target.checked || undefined)}
          />
          Saved salons ({favorites.length})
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
        <SearchBar live initial={filters.q || ""} onSearch={(q) => change("q", q || undefined)} />
      </div>
      <div className="container-page discovery-layout">
        <aside className="filter-rail">{filterControls}</aside>
        <main>
          <div className="discovery-toolbar">
            <span>{list.isPending ? "…" : total} salons to explore</span>
            <div className="flex gap-2">
              <Button className="filter-mobile" variant="outline" onClick={() => setMobile(true)}>
                <SlidersHorizontal />
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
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
              .filter(([k, v]) => v && k !== "sort")
              .map(([k, v]) => (
                <Button key={k} variant="secondary" size="sm" onClick={() => change(k, undefined)}>
                  {k === "maxPrice"
                    ? `Under ₹${v}`
                    : k === "open"
                      ? "Open now"
                      : k === "saved"
                        ? "Saved salons"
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
                {list.hasNextPage && !filters.saved ? (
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
                <Button variant="outline" onClick={() => nav("/shops")}>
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

const detailSections = [
  { id: "overview", label: "Overview" },
  { id: "services", label: "Services" },
  { id: "team", label: "Team" },
  { id: "reviews", label: "Reviews" },
  { id: "about", label: "About & hours" },
];

// One salon's page: interactive gallery, services, earliest slot finder, team, hours and reviews.
export function ShopDetail({ id: propId }) {
  const params = useParams();
  const id = Number(propId ?? params.shopId);
  const state = useStore();
  const now = useLiveNow();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [selected, setSelected] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [reviewStar, setReviewStar] = useState(0);
  const [activeTab, setActiveTab] = useState("overview");
  const [gallery, setGallery] = useState(false);
  const [photo, setPhoto] = useState(0);

  // Fallback query for HTTP mode where global mock store is not populated.
  const remoteShop = useQuery({
    queryKey: ["shop", id],
    queryFn: () => api.shop(id),
    enabled: !state && Number.isFinite(id),
    staleTime: 60000,
  });

  // Scroll-spy tracking so the active section underline updates dynamically as the visitor scrolls.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const elements = detailSections.map((sec) => document.getElementById(sec.id)).filter(Boolean);
    if (!elements.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveTab(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: 0.05 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [id, state]);

  const shop = state
    ? state.shops.find(
        (x) => x.id === id && x.approval === "APPROVED" && x.operational !== "SUSPENDED",
      )
    : remoteShop.data;

  if (!state && remoteShop.isPending) {
    return (
      <div className="container-page section">
        <div className="skeleton-card" />
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="container-page section">
        <Empty
          title="Salon unavailable"
          description="This salon isn’t currently listed."
          action={
            <Button asChild>
              <Link to="/shops">Explore salons</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const galleryShop = withGallery(shop);
  const galleryPhotos = galleryShop.gallery;
  const activePhotoIndex = photo % galleryPhotos.length;
  const secondPhotoIndex = (activePhotoIndex + 1) % galleryPhotos.length;

  const services = shop.services.filter((x) => x.active);
  const serviceCategories = [...new Set(services.map((x) => x.category))];
  const visibleServices =
    categoryFilter === "All" ? services : services.filter((x) => x.category === categoryFilter);
  const chosen = services.filter((x) => selected.includes(x.id));
  const r = state ? rating(state, id) : { count: 0, average: null };
  const allReviews = (state?.reviews ?? []).filter((x) => x.shopId === id && !x.hidden);
  const filteredReviews = reviewStar
    ? allReviews.filter((rv) => rv.rating === reviewStar)
    : allReviews;
  const openInfo = shopOpenSummary(shop, now);
  const saved = isFavorite(id);

  const eligible = state
    ? state.staff.filter(
        (x) => x.shopId === id && x.active && selected.every((v) => x.serviceIds.includes(v)),
      )
    : [];

  // Live lookup of the earliest open slot for the chosen services (or the salon's first active service).
  const probeServiceIds = selected.length ? selected : services[0] ? [services[0].id] : [];
  const nextSlot = (() => {
    if (!state || shop.operational !== "ACTIVE" || !probeServiceIds.length) return null;
    for (let offset = 0; offset < Math.min(shop.window, 5); offset += 1) {
      const day = nextDate(offset);
      const daySlots = availability(state, id, probeServiceIds, day, null, now);
      if (daySlots.length) {
        return {
          day,
          label: offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : day,
          slot: daySlots[0],
        };
      }
    }
    return null;
  })();

  const toggle = (v) => setSelected((a) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]));

  return (
    <div className="container-page page-top">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <ChevronRight size={12} />
        <Link to="/shops">Salons</Link>
        <ChevronRight size={12} />
        {shop.name}
      </div>
      <div className="detail-cover">
        <Photo shop={galleryShop} index={activePhotoIndex} eager />
        {galleryPhotos.length > 1 && (
          <button
            type="button"
            className="h-full w-full p-0 border-0 bg-transparent overflow-hidden"
            aria-label="Preview next salon photo"
            onClick={() => setPhoto(secondPhotoIndex)}
          >
            <Photo shop={galleryShop} index={secondPhotoIndex} />
          </button>
        )}
        <Button variant="secondary" className="gallery-action" onClick={() => setGallery(true)}>
          View all photos ({galleryPhotos.length}) <Plus />
        </Button>
      </div>
      {galleryPhotos.length > 1 && (
        <div className="detail-thumbs" aria-label="Salon photo selector">
          {galleryPhotos.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`detail-thumb ${idx === activePhotoIndex ? "active" : ""}`}
              aria-label={`Show salon photo ${idx + 1}`}
              onClick={() => setPhoto(idx)}
            >
              <Photo shop={galleryShop} index={idx} />
            </button>
          ))}
        </div>
      )}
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
              {r.average?.toFixed(1) ?? "New"} · {r.count} reviews
            </span>
            <span className="flex items-center gap-2">
              <StatusBadge value={openInfo.badge} />
              <span className="text-xs text-muted-foreground">{openInfo.detail}</span>
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={saved ? "default" : "outline"}
            onClick={() => toggleFavorite(id)}
          >
            <Heart size={15} />
            {saved ? "Saved" : "Save"}
          </Button>
          <Button asChild disabled={shop.operational !== "ACTIVE"}>
            <Link to={buildBookingUrl(id, "services", { services: selected.join(",") })}>
              Choose services <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
      <nav className="detail-tabs" aria-label="Salon sections">
        {detailSections.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className={activeTab === sec.id ? "tab-active" : ""}
            onClick={() => setActiveTab(sec.id)}
          >
            {sec.label}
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
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="mb-0">Make time for you</h2>
              {serviceCategories.length > 1 && (
                <div className="tabs-row mb-0">
                  {["All", ...serviceCategories].map((cat) => (
                    <Button
                      key={cat}
                      type="button"
                      size="sm"
                      variant={categoryFilter === cat ? "default" : "outline"}
                      onClick={() => setCategoryFilter(cat)}
                    >
                      {cat}
                    </Button>
                  ))}
                </div>
              )}
            </div>
            <div className="service-list">
              {visibleServices.length ? (
                visibleServices.map((v) => (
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
                  description="This salon hasn’t added services in this category yet."
                />
              )}
            </div>
          </section>
          <section className="detail-section" id="team">
            <h2>Meet the team</h2>
            <div className="team-grid">
              {(state?.staff ?? [])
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
                          to={buildBookingUrl(id, "services", {
                            staff: st.id,
                            services: selected.join(","),
                          })}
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
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="mb-0">
                From the salon chair{" "}
                <span className="text-sm text-muted-foreground">({r.count})</span>
              </h2>
              {allReviews.length > 0 && (
                <div className="tabs-row mb-0">
                  {[0, 5, 4, 3].map((stars) => (
                    <Button
                      key={stars}
                      type="button"
                      size="sm"
                      variant={reviewStar === stars ? "default" : "outline"}
                      onClick={() => setReviewStar(stars)}
                    >
                      {stars === 0 ? "All" : `${stars}★`}
                    </Button>
                  ))}
                </div>
              )}
            </div>
            {allReviews.length > 0 && (
              <div className="rating-bars mb-5">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const count = allReviews.filter((rv) => rv.rating === stars).length;
                  const pct = Math.round((count / allReviews.length) * 100);
                  return (
                    <div key={stars} className="rating-bar-row">
                      <span>{stars}★</span>
                      <div className="rating-bar-track">
                        <div className="rating-bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <span>{count}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {filteredReviews.map((rv) => (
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
                  {rv.date.slice(0, 10)} · Verified visit review
                </small>
              </div>
            ))}
            {allReviews.length > 0 && !filteredReviews.length && (
              <Empty
                title="No reviews with this rating"
                description="Try switching back to see all customer feedback."
                action={
                  <Button variant="outline" size="sm" onClick={() => setReviewStar(0)}>
                    Show all reviews
                  </Button>
                }
              />
            )}
            {!r.count && (
              <Empty
                title="A fresh start"
                description="No reviews yet. Reviews are available after completed appointments."
              />
            )}
          </section>
          <section className="detail-section" id="about">
            <h2>About &amp; hours</h2>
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
              ahead.
            </div>
          </section>
        </main>
        <aside className="booking-summary">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="mb-0">Your next appointment</h2>
            {chosen.length > 0 && (
              <Button variant="link" size="sm" onClick={() => setSelected([])}>
                Clear
              </Button>
            )}
          </div>
          {nextSlot && (
            <div className="notice-box mb-4 flex items-center justify-between gap-2">
              <div>
                <span className="flex items-center gap-1.5 font-semibold text-foreground text-[11px]">
                  <CalendarClock size={13} className="text-primary" />
                  Next open: {nextSlot.label}, {formatTime(nextSlot.slot.startAt)}
                </span>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link
                  to={buildBookingUrl(id, "services", {
                    services: probeServiceIds.join(","),
                    date: nextSlot.day,
                    start: nextSlot.slot.startAt,
                  })}
                >
                  Pick
                </Link>
              </Button>
            </div>
          )}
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
          {selected.length > 0 && state && !eligible.length && (
            <p className="text-xs text-destructive my-3">
              No single stylist offers all these services. Please adjust your selection.
            </p>
          )}
          <Button
            asChild
            className="w-full mt-5"
            disabled={shop.operational !== "ACTIVE" || (state ? !eligible.length : false)}
          >
            <Link to={buildBookingUrl(id, "services", { services: selected.join(",") })}>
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
        description="Salon photos."
        open={gallery}
        onClose={() => setGallery(false)}
      >
        <Photo key={activePhotoIndex} shop={galleryShop} index={activePhotoIndex} />
        <div className="detail-thumbs mt-2">
          {galleryPhotos.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`detail-thumb ${idx === activePhotoIndex ? "active" : ""}`}
              aria-label={`View gallery photo ${idx + 1}`}
              onClick={() => setPhoto(idx)}
            >
              <Photo shop={galleryShop} index={idx} />
            </button>
          ))}
        </div>
        <div className="flex justify-between items-center mt-2">
          <Button
            variant="outline"
            onClick={() => setPhoto((n) => (n + galleryPhotos.length - 1) % galleryPhotos.length)}
          >
            Previous
          </Button>
          <span className="text-xs">
            {activePhotoIndex + 1} / {galleryPhotos.length}
          </span>
          <Button variant="outline" onClick={() => setPhoto((n) => (n + 1) % galleryPhotos.length)}>
            Next
          </Button>
        </div>
      </Modal>
    </div>
  );
}
