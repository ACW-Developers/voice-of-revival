import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Ticket,
  Play,
  MessageCircle,
  Menu,
  X,
  Music2,
  Users,
  Heart,
  Sparkles,
  Mic2,
  HandHeart,
  Mail,
  Facebook,
  Instagram,
  Youtube,
  ArrowUpRight,
  LogIn,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { DonationModal, openDonation } from "@/components/donation-modal";
import { HeroCarousel } from "@/components/hero-carousel";
import { GospelMarquee } from "@/components/gospel-marquee";
import { WatchLiveButton } from "@/components/watch-live";
import { EventsSection } from "@/components/events-section";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/vor_logo.png";
import worship from "@/assets/worship_cross.jpg";
import groupA from "@/assets/ministers_jj.jpg";
import groupB from "@/assets/ministers_DSC04498.jpg";
import groupC from "@/assets/ministers_DSC04460.jpg";
import amen from "@/assets/Aime.png";
import nimuze from "@/assets/Kamariza.png";
import bihozagara from "@/assets/Bonke.png";
import mukomere from "@/assets/Kado.png";

import { contactSchema, enquiryUrl } from "@/lib/giving";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Voice of Revival - Different Voices. One Sound for His Glory." },
      {
        name: "description",
        content:
          "A Christ-centred worship movement uniting believers, empowering Christian creatives and spreading the hope of the Gospel.",
      },
      { property: "og:title", content: "Voice of Revival - Gospel Worship Movement" },
      {
        property: "og:description",
        content: "Different voices. One purpose. One sound for His glory.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const NAV = [
  ["home", "Home"],
  ["about", "About"],
  ["vision", "Vision & Mission"],
  ["artists", "Artists"],
  ["events", "Events"],
  ["contact", "Contact"],
] as const;

const MINISTERS = ["Jacques & Kamariza", "Aime Frank", "Bonke", "Kadogo"];

const btn =
  "inline-flex h-auto min-h-12 items-center justify-center gap-2 whitespace-normal rounded-lg px-7 py-3.5 text-center text-sm font-bold uppercase tracking-widest transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98]";
const btnPrimary = `${btn} bg-red-gradient text-primary-foreground shadow-glow hover:brightness-110`;
const btnGhost = `${btn} border border-foreground/40 text-foreground hover:bg-foreground hover:text-background`;

function Heading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-4 font-display text-4xl uppercase leading-[1.05] md:text-6xl">{title}</h2>
      {children && <p className="mt-6 text-lg text-muted-foreground">{children}</p>}
    </div>
  );
}

function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 32);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b border-border backdrop-blur-md transition-all duration-300 ${scrolled ? "bg-white shadow-lg" : "bg-white/90"}`}
    >
      <nav className="mx-auto grid h-18 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 lg:flex lg:justify-between">
        <a href="#home" aria-label="Voice of Revival home" className="shrink-0">
          <img
            src={logo}
            alt="Voice of Revival"
            className={`h-14 max-w-full w-auto transition-transform duration-300 ${scrolled ? "scale-95" : "scale-100"}`}
          />
        </a>
        <ul className="hidden min-w-0 items-center gap-5 lg:flex">
          {NAV.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="text-sm font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Button asChild variant="ghost" size="icon" title="Sign in" aria-label="Sign in">
            <Link to="/auth"><LogIn /></Link>
          </Button>
          <div className="hidden sm:block">
            <Button onClick={openDonation} className={`${btnPrimary} px-5 py-2.5`}>
              Support Us
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </nav>
      <div
        className={`grid overflow-hidden transition-all duration-300 lg:hidden ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <ul className="min-h-0 space-y-1 px-5">
          {NAV.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                onClick={() => setOpen(false)}
                className="block py-3 font-semibold uppercase tracking-wider"
              >
                {label}
              </a>
            </li>
          ))}
          <li className="pb-5 pt-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openDonation();
              }}
              className={`${btnPrimary} w-full`}
            >
              Support Us
            </button>
          </li>
        </ul>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section
      id="home"
      className="relative flex min-h-[min(850px,92svh)] items-center overflow-hidden bg-photo-background text-photo-foreground"
    >
      <HeroCarousel />
      <div className="pointer-events-none absolute inset-0 z-10 bg-hero-overlay" />
      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 pt-32 text-left">
        <p className="eyebrow animate-rise text-white/80">A Christ-centred worship movement</p>
        <h3
          className="hero-title animate-rise mt-6 font-hero text-4xl sm:text-5xl uppercase leading-[1.02] text-photo-foreground"
          style={{ animationDelay: "0.1s" }}
        >
          VOICE OF
          <br />
          <span className="font-revival font-bold text-hero-accent">REVIVAL</span>
        </h3>
        <p
          className="animate-rise mt-5 max-w-xl text-lg text-photo-foreground/85"
          style={{ animationDelay: "0.25s" }}
        >
          <span className="sm:hidden">
            A Christ-centred worship movement uniting people through music, fellowship, and the hope
            of the Gospel.
          </span>
          <span className="hidden sm:inline">
            A Christ-centred worship movement bringing people together through authentic worship,
            nurturing Christian talent, and spreading the hope of the Gospel through music,
            fellowship, and meaningful service.
          </span>
        </p>
        <div
          className="animate-rise mt-9 flex flex-col items-start gap-4 sm:flex-row"
          style={{ animationDelay: "0.4s" }}
        >
          <Button asChild className={btnPrimary}>
            <a href="#events">
              <Ticket /> Buy Tickets
            </a>
          </Button>
          <Button
            variant="outline"
            onClick={openDonation}
            className={`${btn} bg-transparent border-photo-foreground/40 text-photo-foreground hover:bg-photo-foreground hover:text-photo-background`}
          >
            <HandHeart /> Donate Now
          </Button>
          <WatchLiveButton
            className={`${btn} bg-transparent border-photo-foreground/40 text-photo-foreground hover:bg-photo-foreground hover:text-photo-background`}
          />
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="about" className="py-24 md:py-32">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 lg:grid-cols-2">
        <div className="relative">
          <img
            src={groupA}
            alt="The founding ministers of Voice of Revival"
            loading="lazy"
            className="w-full rounded-lg object-cover"
          />
          <div className="absolute -bottom-6 -right-6 -z-10 hidden h-full w-full rounded-lg border-2 border-primary lg:block" />
        </div>
        <div>
          <p className="eyebrow">Our Introduction</p>
          <h2 className="mt-4 font-display text-4xl uppercase leading-[1.05] md:text-6xl">
            A Movement United by Worship.
          </h2>
          <p className="mt-6 text-lg text-muted-foreground">
            Voice of Revival is a worship movement founded by five ministers - Jacques & Kamariza,
            Aime Frank, Bonke, and Kadogo. We exist to glorify Christ, unite believers, empower
            Christian creatives, and inspire transformation through music, fellowship, and service.
          </p>
          <p className="mt-4 text-lg text-muted-foreground">
            For us, worship goes beyond the stage. It is an expression of faith, of unity, and of
            God's love lived out in every community.
          </p>
          <blockquote className="mt-10 border-l-4 border-primary pl-6 font-display text-2xl uppercase leading-snug md:text-3xl">
            "Together, we raise our voices in worship, strengthen one another in faith, and bring
            hope to every community we touch."
          </blockquote>
        </div>
      </div>
    </section>
  );
}

const VISION = [
  {
    icon: Users,
    t: "Unity in Diversity",
    d: "Bringing together Christian artists, songwriters, and musicians from diverse backgrounds to collaborate, grow, and fulfil their God-given purpose.",
  },
  {
    icon: Music2,
    t: "Connecting Through Music",
    d: "Connecting people to Christ and inspiring communities through exceptional Christian music and transformative worship experiences.",
  },
  {
    icon: Heart,
    t: "Kingdom Impact",
    d: "Extending the love and hope of Christ beyond the stage through compassion, fellowship, and practical support for underserved communities.",
  },
];
const MISSION = [
  {
    icon: Sparkles,
    t: "Empowering Christian Creatives",
    d: "Providing Christian artists with a platform, opportunities, and resources to develop their gifts and fulfil their God-given potential.",
  },
  {
    icon: Mic2,
    t: "Building Fellowship Through Music",
    d: "Connecting communities through vibrant gospel music, accessible live concerts, and shared worship experiences that nurture faith and Christian values.",
  },
  {
    icon: HandHeart,
    t: "Serving Practical Needs",
    d: "Demonstrating Christ's love through meaningful community outreach and support for vulnerable individuals and low-income families.",
  },
];

function Pillars({ items, solid }: { items: typeof VISION; solid?: boolean }) {
  return (
    <div className="mt-12 grid gap-4 md:grid-cols-3">
      {items.map(({ icon: Icon, t, d }, i) => (
        <div
          key={t}
          className={`group rounded-lg border border-border p-8 transition-all duration-300 hover:-translate-y-1 md:p-10 ${solid ? "bg-background hover:bg-muted" : "bg-background hover:bg-muted"}`}
        >
          <div className="flex items-center justify-between">
            <Icon className="h-8 w-8 text-primary" />
            <span className="font-display text-5xl text-foreground/10 transition-colors group-hover:text-primary/40">
              0{i + 1}
            </span>
          </div>
          <h3 className="mt-8 font-display text-2xl uppercase">{t}</h3>
          <p className="mt-3 text-muted-foreground">{d}</p>
        </div>
      ))}
    </div>
  );
}

function Vision() {
  return (
    <section id="vision" className="border-y border-border bg-card py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:items-end">
          <div>
            <p className="eyebrow">Our Vision</p>
            <h2 className="mt-4 font-display text-4xl uppercase leading-[1.05] md:text-6xl">
              A Generation United Through Worship, Transformed by Christ.
            </h2>
          </div>
          <p className="text-lg text-muted-foreground">
            To build a vibrant, Christ-centred worship movement that unites people, empowers
            Christian creatives, and extends the hope of the Gospel to communities through music and
            meaningful service.
          </p>
        </div>
        <Pillars items={VISION} />
        <div className="mt-24">
          <p className="eyebrow">Our Mission</p>
          <h2 className="mt-4 font-display text-4xl uppercase md:text-5xl">How We Live It Out</h2>
        </div>
        <Pillars items={MISSION} solid />
      </div>
    </section>
  );
}

function Artists() {
  return (
    <section id="artists" className="py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5">
        <Heading eyebrow="Artists & Ministers" title="The Voices Behind the Movement">
          Meet the ministers united by a shared calling to worship, serve, and inspire through
          music.
        </Heading>
        <div className="mt-14 grid gap-4 md:grid-cols-2">
          {[groupB, groupC].map((g, i) => (
            <div key={i} className="group overflow-hidden rounded-lg">
              <img
                src={g}
                alt="Voice of Revival ministers"
                loading="lazy"
                className="aspect-[3/2] w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          ))}
        </div>
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MINISTERS.map((m) => (
            <li
              key={m}
              className="rounded-lg border border-border bg-background p-6 text-center transition-colors hover:bg-card"
            >
              <p className="font-display text-2xl uppercase">{m}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.25em] text-primary">
                Founding Minister
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Events() {
  return (
    <EventsSection
      poster={worship}
      heading={
        <Heading eyebrow="Events & Tickets" title="Come Worship, Connect & Experience the Revival.">
          Worship gatherings, gospel concerts and fellowship events - reserve your place and
          encounter Christ together.
        </Heading>
      }
    />
  );
}

const SONGS = [
  { artist: "AIME FRANK", song: "AMEN", id: "LX92z1sIP_M", image: amen },
  { artist: "JACQUES & KAMARIZA", song: "NIMUZE MUREBE", id: "suRn79jcGfs", image: nimuze },
  { artist: "BONKE", song: "BIHOZAGARA", id: "FA4Cv_Itj0s", image: bihozagara },
  { artist: "KADOGO", song: "NI MUKOMERE", id: "TTG1fyctilg", image: mukomere },
];

function MusicSection() {
  const [activeVideo, setActiveVideo] = useState<string | null>(null);

  return (
    <section id="music" className="py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5">
        <div className="grid gap-6 md:grid-cols-2 md:items-end">
          <div>
            <p className="eyebrow">Music & Worship</p>
            <h2 className="mt-4 font-display text-4xl uppercase md:text-6xl">
              The Sound of Revival
            </h2>
          </div>
          <p className="max-w-xl text-lg text-muted-foreground">
            Songs of faith, hope and worship from the voices behind our movement.
          </p>
        </div>

        <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {SONGS.map((s) => (
            <div key={s.id} className="group min-w-0">
              <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
                {activeVideo === s.id ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${s.id}?autoplay=1&playsinline=1&rel=0`}
                    title={`${s.artist} - ${s.song}`}
                    className="h-full w-full border-0"
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                ) : (
                  <Button
                    variant="ghost"
                    aria-label={`Play ${s.song} by ${s.artist}`}
                    onClick={() => setActiveVideo(s.id)}
                    className="relative h-full w-full overflow-hidden rounded-none p-0 hover:bg-transparent"
                  >
                    <img
                      src={s.image}
                      alt={`${s.artist} - ${s.song}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />

                    <span className="absolute inset-0 grid place-items-center bg-photo-background/15">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform group-hover:scale-110">
                        <Play className="h-5 w-5 fill-current" />
                      </span>
                    </span>
                  </Button>
                )}
              </div>

              <p className="mt-5 text-xs font-bold text-primary">{s.artist}</p>
              <h3 className="mt-1 font-display text-2xl uppercase">{s.song}</h3>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Support() {
  return (
    <section
      id="support"
      className="support-parallax relative overflow-hidden bg-photo-background py-28 text-photo-foreground md:py-40"
    >
      <div className="absolute inset-0 bg-photo-background/85" />
      <div className="relative mx-auto max-w-3xl px-5 text-center">
        <p className="eyebrow text-photo-accent">Support the Movement</p>
        <h2 className="mt-4 font-display text-5xl uppercase md:text-7xl">
          Be Part of the Movement.
        </h2>
        <p className="mt-6 text-lg text-photo-foreground/85">
          Every great movement grows through people who believe in its purpose. Join us in spreading
          the message of Christ through worship, empowering Christian creatives, and extending hope
          to communities in need. Your support, partnership, and prayers help us take this vision
          beyond the stage and make a meaningful Kingdom impact.
        </p>
        <Button onClick={openDonation} className={`${btnPrimary} mt-10`}>
          <HandHeart /> Donate Now
        </Button>
      </div>
    </section>
  );
}

const schema = contactSchema;

function Contact() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [whatsapp, setWhatsapp] = useState<string | null>(null);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = schema.safeParse(Object.fromEntries(new FormData(form)));
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])));
      return;
    }
    setErrors({});
    setSending(true);
    const { error } = await supabase.from("contact_messages").insert(parsed.data);
    setSending(false);
    if (error) {
      toast.error("Sorry, your message couldn't be sent. Please try again.");
      return;
    }
    const url = enquiryUrl(parsed.data);
    setWhatsapp(url);
    window.open(url, "_blank", "noopener,noreferrer");
    form.reset();
    toast.success("Enquiry saved. Send the prepared message in WhatsApp.");
  }
  const field =
    "w-full rounded-lg border border-input bg-background px-4 py-3 text-foreground transition-colors placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15";
  return (
    <section id="contact" className="py-24 md:py-32">
      <div className="mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-2">
        <div>
          <p className="eyebrow">Contact & Get Involved</p>
          <h2 className="mt-4 font-display text-4xl uppercase leading-[1.05] md:text-6xl">
            Let's Connect and Grow Together.
          </h2>
          <p className="mt-6 text-lg text-muted-foreground">
            Enquire about worship gatherings, explore collaboration and partnership, or become part
            of our growing community. We'd love to hear from you.
          </p>
          <div className="mt-8 flex items-center gap-3 text-muted-foreground">
            <MessageCircle className="h-5 w-5 text-primary" />
            <a href="https://wa.me/16025836044" target="_blank" rel="noopener noreferrer">
              +1 (602) 583-6044
            </a>
          </div>
        </div>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {(["name", "email", "subject"] as const).map((n) => (
            <div key={n}>
              <label
                htmlFor={n}
                className="mb-1.5 block text-xs font-bold uppercase tracking-widest"
              >
                {n}
              </label>
              <input
                id={n}
                name={n}
                type={n === "email" ? "email" : "text"}
                className={field}
                aria-invalid={!!errors[n]}
              />
              {errors[n] && <p className="mt-1 text-sm text-destructive">{errors[n]}</p>}
            </div>
          ))}
          <div>
            <label
              htmlFor="message"
              className="mb-1.5 block text-xs font-bold uppercase tracking-widest"
            >
              Message
            </label>
            <textarea
              id="message"
              name="message"
              rows={5}
              className={field}
              aria-invalid={!!errors["message"]}
            />
            {errors["message"] && (
              <p className="mt-1 text-sm text-destructive">{errors["message"]}</p>
            )}
          </div>
          <Button
            type="submit"
            disabled={sending}
            className={`${btnPrimary} w-full disabled:opacity-60`}
          >
            <MessageCircle /> {sending ? "Saving…" : "Continue to WhatsApp"}
          </Button>
          {whatsapp && (
            <p role="status" className="text-sm text-muted-foreground">
              Enquiry saved.{" "}
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary underline"
              >
                Open WhatsApp to send
              </a>
            </p>
          )}
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto grid max-w-7xl gap-x-10 gap-y-12 px-5 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1fr_1fr]">
        <div className="min-w-0">
          <img src={logo} alt="Voice of Revival" className="h-14 w-auto" loading="lazy" />
          <p className="mt-4 text-sm text-muted-foreground">
            A Christ-centred worship movement - different voices, one purpose, one sound for His
            glory.
          </p>
          <button type="button" onClick={openDonation} className={`${btnPrimary} mt-6 px-5`}>
            Donate Now <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
        <div className="min-w-0">
          <h3 className="text-xs font-bold uppercase tracking-widest">Quick Navigation</h3>
          <ul className="mt-6 space-y-3 text-sm">
            {NAV.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="text-muted-foreground transition-colors hover:text-primary"
                >
                  {label}
                </a>
              </li>
            ))}
            <li>
              <a
                href="#music"
                className="text-muted-foreground transition-colors hover:text-primary"
              >
                Music & Worship
              </a>
            </li>
          </ul>
        </div>
        <div className="min-w-0">
          <h3 className="text-xs font-bold uppercase tracking-widest">Contact & Connect</h3>
          <a
            href="#contact"
            className="mt-6 flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            <Mail className="h-4 w-4 shrink-0 text-primary" /> Send us a message
          </a>
          <p className="mt-6 text-sm text-muted-foreground">Social channels coming soon.</p>
          <div className="mt-3 flex gap-2">
            {[
              { icon: Facebook, name: "Facebook" },
              { icon: Instagram, name: "Instagram" },
              { icon: Youtube, name: "YouTube" },
            ].map(({ icon: Icon, name }) => (
              <span
                key={name}
                title={`${name} - link not yet available`}
                aria-label={`${name} - link not yet available`}
                className="grid h-10 w-10 place-items-center rounded-lg border border-border text-muted-foreground"
              >
                <Icon className="h-4 w-4" />
              </span>
            ))}
          </div>
        </div>
        <div className="min-w-0">
          <h3 className="text-xs font-bold uppercase tracking-widest">Core Values</h3>
          <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
            {["Christ-Centred Worship", "Unity", "Excellence", "Fellowship", "Compassion"].map(
              (value) => (
                <li key={value} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-sm bg-primary" />
                  {value}
                </li>
              ),
            )}
          </ul>
        </div>
      </div>
      <p className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Voice of Revival. All rights reserved.
      </p>
    </footer>
  );
}

function Index() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <GospelMarquee />
        <Events />
        <About />
        <Vision />
        <Artists />
        <MusicSection />
        <Support />
        <Contact />
      </main>
      <Footer />
      <DonationModal logo={logo} />
    </>
  );
}
