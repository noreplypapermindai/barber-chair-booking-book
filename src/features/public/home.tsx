// The home page: big photo with search, categories, featured salons, how it works and questions.

import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Scissors,
  Sparkles,
  Paintbrush,
  Flower2,
  Heart,
  Crown,
  Leaf,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchBar, ShopCard } from "./catalog";
import { images, ErrorState } from "@/components/shared/ui";
import { api } from "@/lib/api/client";
import { brand } from "@/config/brand";
// The category shortcuts shown under the big photo.
const categories = [
  { name: "Haircut", icon: Scissors },
  { name: "Beard", icon: Paintbrush },
  { name: "Hair color", icon: Sparkles },
  { name: "Facial", icon: Flower2 },
  { name: "Spa", icon: Leaf },
  { name: "Bridal/Makeup", label: "Bridal & makeup", icon: Crown },
  { name: "Women's grooming", label: "Women’s grooming", icon: Heart },
];

// The home page itself.
export function Home() {
  const nav = useNavigate();
  const shops = useQuery({
    queryKey: ["shops", "featured"],
    queryFn: () => api.list({}),
    staleTime: 60000,
  });
  return (
    <>
      <section className="hero">
        <img
          className="hero-image"
          src={images.hero}
          alt="A barber giving a careful haircut in a fictional Indian salon"
          width={1600}
          height={900}
          fetchPriority="high"
        />
        <div className="container-page hero-inner">
          <div className="hero-eyebrow">Good grooming. Your time.</div>
          <h1>
            Your next salon
            <br />
            appointment,
            <br />
            <em>without the wait.</em>
          </h1>
          <p>
            Discover local salons, find your favorite stylist,
            <br className="hidden md:block" /> and book a little time for yourself.
          </p>
          <SearchBar hero onSearch={(q) => void nav({ to: "/shops", search: q ? { q } : {} })} />
          <div className="hero-note">
            <MapPin size={13} />
            Made for {brand.city}
            <span className="mx-2">·</span>Book online. Pay at the shop.
          </div>
        </div>
        <div className="hero-bottom">
          <Scissors size={14} />A fresh look starts here
        </div>
      </section>
      <section className="section container-page">
        <div className="section-title">
          <div>
            <div className="eyebrow">Your kind of self-care</div>
            <h2>What are you in the mood for?</h2>
          </div>
          <Link
            className="text-xs font-semibold text-primary flex items-center gap-2"
            to="/shops"
            search={{}}
          >
            Explore all <ArrowRight size={15} />
          </Link>
        </div>
        <div className="categories">
          {categories.map((c) => (
            <Button key={c.name} variant="outline" className="category-button" asChild>
              <Link to="/shops" search={{ category: c.name }}>
                <span className="category-icon">
                  <c.icon />
                </span>
                {c.label || c.name}
              </Link>
            </Button>
          ))}
        </div>
      </section>
      <section className="section featured-band">
        <div className="container-page">
          <div className="section-title">
            <div>
              <div className="eyebrow">Around the neighborhood</div>
              <h2>A good place for a fresh start</h2>
              <p>Discover a few of {brand.city}’s fictional demo salons.</p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/shops" search={{}}>
                View all salons <ArrowRight />
              </Link>
            </Button>
          </div>
          {shops.isPending ? (
            <div className="shop-grid">
              {[1, 2, 3].map((n) => (
                <div className="skeleton-card" key={n} />
              ))}
            </div>
          ) : shops.error ? (
            <ErrorState error={shops.error} retry={() => void shops.refetch()} />
          ) : (
            <div className="shop-grid">
              {shops.data?.items.slice(0, 3).map((shop) => (
                <ShopCard shop={shop} key={shop.id} />
              ))}
            </div>
          )}
        </div>
      </section>
      <section className="section container-page">
        <div className="section-title">
          <div>
            <div className="eyebrow">Less waiting. More living.</div>
            <h2>Your next appointment, in three steps</h2>
          </div>
        </div>
        <div className="steps">
          {[
            {
              title: "Find your place",
              text: "Explore salons, compare services and choose the right fit for you.",
            },
            {
              title: "Pick your time",
              text: "Choose your services, a stylist and an available appointment.",
            },
            {
              title: "Show up. Feel good.",
              text: "Visit your salon, enjoy your appointment and pay at the shop.",
            },
          ].map((s, i) => (
            <div className="step" key={s.title}>
              <div className="step-number">0{i + 1}</div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="owner-band">
        <div className="container-page">
          <div>
            <h2>A chair in your salon. A place on our platform.</h2>
            <p>Bring your salon online and make more time for your craft.</p>
          </div>
          <Button asChild size="lg">
            <Link to="/register/owner">
              List your salon <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
      <section className="section container-page">
        <div className="two-col">
          <div>
            <div className="eyebrow">A few things to know</div>
            <h2 className="text-2xl font-semibold">Before you take a seat</h2>
            <p className="text-sm text-muted-foreground mt-3">Clear answers. No surprises.</p>
          </div>
          <div>
            {[
              {
                q: "Do I need to pay online?",
                a: "No. This demo supports pay at shop only. No card details or online payments are collected.",
              },
              {
                q: "Can I book more than one service?",
                a: "Yes, when one eligible stylist can provide all the selected services in the same appointment.",
              },
              {
                q: "Are these real salons?",
                a: "No. All shops, images, reviews and accounts are fictional demo data. Changes are stored only in your browser.",
              },
              {
                q: "What if my plans change?",
                a: "You can cancel an upcoming appointment or reschedule once at least three hours before its start. These are proposed demo rules.",
              },
            ].map((x) => (
              <details className="border-b border-border py-4 text-xs" key={x.q}>
                <summary className="font-semibold cursor-pointer">{x.q}</summary>
                <p className="mt-3 text-muted-foreground leading-7">{x.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
