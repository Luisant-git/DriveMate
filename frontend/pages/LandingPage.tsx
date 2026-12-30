import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PublicHeader from '../components/PublicHeader';
import { API_BASE_URL } from '../api/config.js';
import { User } from '../types';

const HERO_SLIDES = [
    {
        badge: 'Acting & Doorstep Drivers',
        title: 'Acting & Doorstep',
        titleLine2: 'Driver Services.',
        description:
            'Verified, experienced drivers dispatched straight to your doorstep in Bengaluru for daily commutes, office travel, late-night returns, and outstation trips.',
        image: '/assets/images/hero/hero-sedan.jpg',
        alt: 'Black Luxury Sedan Acting and Doorstep Driver Service',
        ctaLabel: 'Book Driver Now',
        ctaAction: 'customer' as const,
    },
    {
        badge: 'Valet Parking Services',
        title: 'Professional Valet',
        titleLine2: 'Parking Services.',
        description:
            'Trained, uniformed attendants who manage guest vehicle parking smoothly and safely for weddings, corporate events, hotels, and restaurants.',
        image: '/assets/images/hero/hero-taxi.jpg',
        alt: 'Professional Valet Parking Service',
        ctaLabel: 'Book Valet Service',
        ctaAction: 'customer' as const,
    },
    {
        badge: 'Tours & Travels',
        title: 'Tours & Travels,',
        titleLine2: 'Made Hassle-Free.',
        description:
            'Hassle-free travel coordination and vehicle arrangements for local city rides, corporate transport, and outstation journeys across Karnataka and beyond.',
        image: '/assets/images/hero/hero-tours.jpg',
        alt: 'White SUV on Scenic Mountain Highway for Tours and Travels',
        ctaLabel: 'Book Your Trip',
        ctaAction: 'customer' as const,
    },
    {
        badge: 'Consultancy & Placement',
        title: 'Consultancy &',
        titleLine2: 'Job Placement.',
        description:
            'Reliable recruitment support connecting job seekers with suitable openings and helping employers hire screened candidates across industries.',
        image: '/assets/images/hero/hero-blue-mpv.jpg',
        alt: 'Sapphire Blue Executive MPV for Consultancy and Placement',
        ctaLabel: 'Get Started',
        ctaAction: 'customer' as const,
    },
    {
        badge: 'Manpower Supply',
        title: 'Dependable',
        titleLine2: 'Manpower Supply.',
        description:
            'Dependable blue-collar, operational, and support staff supplied on demand for offices, residential communities, and commercial establishments.',
        image: '/assets/images/hero/hero-red-sedan.jpg',
        alt: 'Burgundy Executive Sedan for Manpower and Fleet Services',
        ctaLabel: 'Enquire Now',
        ctaAction: 'customer' as const,
    },
];

const TESTIMONIALS = [
    {
        name: 'Rajesh Nair',
        location: 'Vijaynagar, Bengaluru',
        quote: 'Their acting driver service has been indispensable for my daily office commute and late-evening returns—consistently punctual, courteous, and composed in heavy city traffic.',
    },
    {
        name: 'Priya Deshmukh',
        location: 'RR Nagar, Bengaluru',
        quote: 'We relied on SNPNBC for our family weekend journey to Coorg. The chauffeur was thoroughly experienced on ghat roads, and the pricing was completely transparent.',
    },
    {
        name: 'Karthik Gowda',
        location: 'Mysore',
        quote: 'Our early-morning airport transfer was effortless from start to finish. The driver arrived well ahead of schedule and ensured a smooth, safe highway ride.',
    },
    {
        name: 'Ananya Rao',
        location: 'Jayanagar, Bengaluru',
        quote: 'The valet team handled guest parking for our family reception seamlessly. Well-uniformed, attentive staff who kept arrivals and departures organized throughout.',
    },
];

const VEHICLE_FLEET = [
    {
        name: 'Hatchback',
        models: 'Swift, i20',
        image: '/assets/images/fleet/mini.jpg',
    },
    {
        name: 'Sedan',
        models: 'Dzire, City',
        image: '/assets/images/fleet/sedan.jpg',
    },
    {
        name: 'SUV',
        models: 'Creta, Thar',
        image: '/assets/images/fleet/suv.png',
    },
    {
        name: 'MPV',
        models: 'Innova, XL6',
        image: '/assets/images/fleet/mpv.jpg',
    },
    {
        name: 'Mini Vehicles',
        models: 'Tiago, Alto',
        image: '/assets/images/fleet/compact.jpg',
    },
    {
        name: 'Luxury Vehicles',
        models: 'Mercedes, BMW',
        image: '/assets/images/fleet/luxury.jpg',
    },
    {
        name: 'Premium Outstation',
        models: 'Fortuner, Crysta',
        image: '/travel_hero.png',
    },
];

interface LandingPageProps {
    currentUser?: User | null;
    onGetStarted: () => void;
    onDriverPartner?: () => void;
}

let hasShownLandingSplash = false;

const LandingPage: React.FC<LandingPageProps> = ({ currentUser = null, onGetStarted, onDriverPartner }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const goToDriverLogin = onDriverPartner || (() => navigate('/driver/login'));
    const [activeTab, setActiveTab] = useState<'local' | 'outstation'>('local');
    const [showSplash, setShowSplash] = useState(() => !hasShownLandingSplash);
    const [splashFading, setSplashFading] = useState(false);
    const [fleetIndex, setFleetIndex] = useState(0);
    const [fleetPaused, setFleetPaused] = useState(false);
    const [heroIndex, setHeroIndex] = useState(0);
    const fleetCarouselRef = useRef<HTMLDivElement | null>(null);
    const [feedbackIndex, setFeedbackIndex] = useState(0);
    const [feedbackPaused, setFeedbackPaused] = useState(false);
    const feedbackCarouselRef = useRef<HTMLDivElement | null>(null);
    const [offerMessages, setOfferMessages] = useState<string[]>([]);
    const [offersActive, setOffersActive] = useState(false);

    useEffect(() => {
        fetch(`${API_BASE_URL}/api/top-banner`, { cache: 'no-store' })
            .then((res) => res.json())
            .then((data) => {
                if (data?.success && data.banner) {
                    const msgs = Array.isArray(data.banner.messages)
                        ? data.banner.messages.map((m: string) => String(m || '').trim()).filter(Boolean)
                        : [];
                    setOfferMessages(msgs);
                    setOffersActive(Boolean(data.banner.isActive) && msgs.length > 0);
                }
            })
            .catch(() => {});
    }, []);

    const scrollToFeedbackCard = (index: number) => {
        const container = feedbackCarouselRef.current;
        const wrapped = (index + TESTIMONIALS.length) % TESTIMONIALS.length;
        setFeedbackIndex(wrapped);
        if (!container) return;
        const cardEl = container.children[wrapped] as HTMLElement | undefined;
        if (cardEl) {
            const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
            const targetLeft = Math.min(maxScroll, Math.max(0, cardEl.offsetLeft - container.offsetLeft));
            container.scrollTo({
                left: targetLeft,
                behavior: 'smooth',
            });
        }
    };

    useEffect(() => {
        if (feedbackPaused) return;
        const timer = setInterval(() => {
            const container = feedbackCarouselRef.current;
            if (!container) return;
            const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
            if (maxScroll <= 2) return;

            setFeedbackIndex((prev) => {
                const atEnd = container.scrollLeft >= maxScroll - 4;
                const next = atEnd ? 0 : (prev + 1) % TESTIMONIALS.length;
                const cardEl = container.children[next] as HTMLElement | undefined;
                if (cardEl) {
                    const targetLeft = next === 0 ? 0 : Math.min(maxScroll, Math.max(0, cardEl.offsetLeft - container.offsetLeft));
                    container.scrollTo({
                        left: targetLeft,
                        behavior: 'smooth',
                    });
                }
                return next;
            });
        }, 3000);
        return () => clearInterval(timer);
    }, [feedbackPaused]);
    const statsSectionRef = useRef<HTMLElement | null>(null);
    const [statsAnimated, setStatsAnimated] = useState(false);
    const [statCounts, setStatCounts] = useState({ years: 0, drivers: 0, trips: 0, done: false });

    useEffect(() => {
        const el = statsSectionRef.current;
        if (!el || statsAnimated) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    setStatsAnimated(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.25 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [statsAnimated]);

    useEffect(() => {
        if (!statsAnimated) return;
        const duration = 1600;
        const start = performance.now();
        let rafId = 0;

        const tick = (now: number) => {
            const elapsed = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - elapsed, 3);
            setStatCounts({
                years: Math.round(15 * eased),
                drivers: Math.round(10000 * eased),
                trips: Math.round(2000000 * eased),
                done: elapsed >= 1,
            });
            if (elapsed < 1) {
                rafId = requestAnimationFrame(tick);
            }
        };

        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [statsAnimated]);

    useEffect(() => {
        const timer = setInterval(() => {
            setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
        }, 3500);
        return () => clearInterval(timer);
    }, []);

    const activeHeroSlide = HERO_SLIDES[heroIndex];
    const isRightTextSlide = heroIndex % 2 === 1;

    const scrollToFleetCard = (index: number) => {
        const container = fleetCarouselRef.current;
        if (!container) return;
        const wrapped = (index + VEHICLE_FLEET.length) % VEHICLE_FLEET.length;
        setFleetIndex(wrapped);
        const cardEl = container.children[wrapped] as HTMLElement | undefined;
        if (cardEl) {
            container.scrollTo({
                left: cardEl.offsetLeft - container.offsetLeft,
                behavior: 'smooth',
            });
        }
    };

    useEffect(() => {
        if (fleetPaused) return;
        const timer = setInterval(() => {
            setFleetIndex((prev) => {
                const next = (prev + 1) % VEHICLE_FLEET.length;
                const container = fleetCarouselRef.current;
                const cardEl = container?.children[next] as HTMLElement | undefined;
                if (container && cardEl) {
                    container.scrollTo({
                        left: cardEl.offsetLeft - container.offsetLeft,
                        behavior: 'smooth',
                    });
                }
                return next;
            });
        }, 4200);
        return () => clearInterval(timer);
    }, [fleetPaused]);

    useEffect(() => {
        if (!showSplash) return;
        hasShownLandingSplash = true;
        const fadeTimer = setTimeout(() => setSplashFading(true), 1200);
        const hideTimer = setTimeout(() => setShowSplash(false), 1580);
        return () => {
            clearTimeout(fadeTimer);
            clearTimeout(hideTimer);
        };
    }, [showSplash]);

    useEffect(() => {
        if (location.hash === '#app-promo') {
            setTimeout(() => {
                document.getElementById('app-promo')?.scrollIntoView({ behavior: 'smooth' });
            }, 60);
        }
    }, [location.hash]);
    return (
        <div className="flex flex-col min-h-screen bg-white text-black font-sans selection:bg-[#0B192C] selection:text-white overflow-x-clip">
            {/* Initial Splash Screen with Centered Car Logo */}
            {showSplash && (
                <div
                    onClick={() => {
                        setSplashFading(true);
                        setTimeout(() => setShowSplash(false), 250);
                    }}
                    className={`fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center px-6 transition-opacity duration-300 cursor-pointer ${splashFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
                        }`}
                >
                    <div className="flex flex-col items-center gap-3.5 animate-splash-logo">
                        <img
                            src="/snp-logo-2.png"
                            alt="MAKE CALL SNP"
                            className="w-56 sm:w-64 md:w-72 h-auto object-contain"
                        />
                        <div className="w-28 sm:w-32 h-1 bg-sky-100 rounded-full overflow-hidden">
                            <div className="w-full h-full bg-gradient-to-r from-[#0B192C] via-sky-500 to-cyan-400 animate-splash-progress" />
                        </div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#0B192C]/70 text-center">
                            MAKE CALL SNP
                        </p>
                    </div>
                </div>
            )}
            {/* Fixed Social Media Sidebar */}
            <div className="fixed right-6 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col gap-4">
                <a href="https://www.facebook.com/share/18P8cPUbxU/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-[#0B192C] text-white flex items-center justify-center rounded-full hover:bg-[#1E3E62] transition-all shadow-lg hover:scale-110">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                </a>
                <a href="https://www.instagram.com/snp_tours_and_travels?hvrq=MTNtMjk2anMzbXpwOA%3D%3D&utm_source=qr" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-[#0B192C] text-white flex items-center justify-center rounded-full hover:bg-[#1E3E62] transition-all shadow-lg hover:scale-110">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" /></svg>
                </a>
                <a href="https://wa.me/918884555776" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-[#0B192C] text-white flex items-center justify-center rounded-full hover:bg-[#1E3E62] transition-all shadow-lg hover:scale-110">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
                </a>
                <a href="https://www.youtube.com/@snpck7383" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-[#0B192C] text-white flex items-center justify-center rounded-full hover:bg-[#1E3E62] transition-all shadow-lg hover:scale-110">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" /></svg>
                </a>
                <a href="https://x.com/snpnbc?s=21" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-[#0B192C] text-white flex items-center justify-center rounded-full hover:bg-[#1E3E62] transition-all shadow-lg hover:scale-110">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z" /></svg>
                </a>
                <a href="https://www.linkedin.com/in/snpnbc-consultant-and-manpower-services-god-8591883b4?utm_source=share_via&utm_content=profile&utm_medium=member_ios" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-[#0B192C] text-white flex items-center justify-center rounded-full hover:bg-[#1E3E62] transition-all shadow-lg hover:scale-110">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                </a>
            </div>
            <PublicHeader
                activePage="home"
                currentUser={currentUser}
                onGetStarted={onGetStarted}
                onDriverPartner={goToDriverLogin}
            />

            {/* Main Content */}
            <main className="flex-grow">
                {/* Separate Top Bar Offers Section */}
                {offersActive && offerMessages.length > 0 && (
                    <div className="bg-gradient-to-r from-[#0B192C] via-[#13294B] to-[#0B192C] border-b border-amber-400/25 text-white py-2 overflow-hidden">
                        <style>{`
                            @keyframes landingOfferMarquee {
                                0% { transform: translateX(0%); }
                                100% { transform: translateX(-50%); }
                            }
                            .landing-offer-track {
                                display: inline-flex;
                                white-space: nowrap;
                                animation: landingOfferMarquee 22s linear infinite;
                            }
                            .landing-offer-track:hover {
                                animation-play-state: paused;
                            }
                        `}</style>
                        <div className="landing-offer-track text-xs sm:text-sm font-bold tracking-wide text-amber-300">
                            {[...offerMessages, ...offerMessages].map((msg, idx) => (
                                <span key={idx} className="inline-flex items-center mx-6">
                                    {msg}
                                    <span className="ml-6 text-white/60">✦</span>
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {/* Hero Section (Seamless Full-Width Dark Studio Carousel) */}
                <section className="relative bg-[#0B121B] text-white overflow-hidden flex flex-col md:min-h-[480px] lg:min-h-[520px] md:flex-row md:items-center">
                    {/* Desktop Full-Width Unified Studio Background Slider Track */}
                    <div className="hidden md:block absolute inset-0 pointer-events-none overflow-hidden">
                        <div
                            className="flex h-full w-full transition-transform duration-700 ease-out will-change-transform"
                            style={{ transform: `translateX(-${heroIndex * 100}%)` }}
                        >
                            {HERO_SLIDES.map((slide, idx) => (
                                <div
                                    key={slide.image}
                                    className={`w-full h-full shrink-0 relative overflow-hidden ${idx % 2 === 1 ? '-scale-x-100' : ''
                                        }`}
                                >
                                    <img
                                        src={slide.image}
                                        alt={slide.alt}
                                        className="w-full h-full object-contain object-right [mask-image:linear-gradient(to_right,transparent_0%,black_30%,black_100%)]"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Desktop Curved Wedge Overlay (Alternates Left / Right) */}
                    <svg
                        className={`hidden md:block absolute inset-y-0 h-full w-[62%] lg:w-[60%] pointer-events-none z-[1] transition-all duration-500 ${isRightTextSlide ? 'right-0 -scale-x-100' : 'left-0'
                            }`}
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                    >
                        <defs>
                            <linearGradient id="heroCurveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#0B192C" stopOpacity="0.98" />
                                <stop offset="100%" stopColor="#133154" stopOpacity="0.94" />
                            </linearGradient>
                        </defs>
                        <path d="M 0,0 L 70,0 C 96,38 96,66 74,100 L 0,100 Z" fill="url(#heroCurveGrad)" />
                    </svg>

                    {/* Desktop Prev / Next Controls */}
                    <button
                        type="button"
                        aria-label="Previous slide"
                        onClick={() => setHeroIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                        className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 items-center justify-center text-white/80 hover:text-white transition-all cursor-pointer drop-shadow"
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="15 18 9 12 15 6" />
                        </svg>
                    </button>
                    <button
                        type="button"
                        aria-label="Next slide"
                        onClick={() => setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length)}
                        className="hidden md:flex absolute right-3 lg:right-20 top-1/2 -translate-y-1/2 z-20 w-9 h-9 items-center justify-center text-white/80 hover:text-white transition-all cursor-pointer drop-shadow"
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="9 18 15 12 9 6" />
                        </svg>
                    </button>

                    {/* Hero Content (Alternates Left / Right on Desktop, Bottom / Top on Mobile) */}
                    <div className={`relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-16 pt-6 pb-8 sm:pt-8 sm:pb-10 md:py-16 ${isRightTextSlide ? 'order-1 md:order-none' : 'order-2 md:order-none'
                        }`}>
                        <div
                            key={heroIndex}
                            className={`space-y-3.5 text-center mx-auto animate-in fade-in duration-500 ${isRightTextSlide
                                ? 'max-w-sm lg:max-w-[400px] md:ml-auto md:mr-0 lg:mr-2 md:text-right'
                                : 'max-w-md md:mx-0 md:text-left'
                                }`}
                        >
                            <span className="inline-block text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300 bg-white/10 border border-white/15 px-3 py-1 rounded-full">
                                {activeHeroSlide.badge}
                            </span>
                            <h1 className="text-[28px] sm:text-4xl lg:text-[46px] font-bold leading-[1.12] tracking-tight text-white">
                                {activeHeroSlide.title}
                                <br className="hidden sm:block" /> {activeHeroSlide.titleLine2}
                            </h1>
                            <p className={`text-xs sm:text-sm md:text-[15px] text-gray-200 leading-relaxed ${isRightTextSlide ? 'md:ml-auto' : ''}`}>
                                {activeHeroSlide.description}
                            </p>
                            <div className={`flex flex-nowrap items-center gap-2 sm:gap-3 pt-1.5 justify-center mx-auto md:mx-0 ${isRightTextSlide ? 'md:justify-end' : 'md:justify-start'
                                }`}>
                                <button
                                    type="button"
                                    className="inline-flex items-center justify-center gap-1 sm:gap-1.5 bg-amber-400 hover:bg-amber-300 text-[#0B192C] px-3 sm:px-6 py-2.5 sm:py-3 rounded-full text-[10px] sm:text-xs font-extrabold uppercase tracking-wide sm:tracking-wider transition-all shadow-lg cursor-pointer whitespace-nowrap"
                                    onClick={() => navigate('/download-app')}
                                >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                        <polyline points="7 10 12 15 17 10" />
                                        <line x1="12" y1="15" x2="12" y2="3" />
                                    </svg>
                                    Download App
                                </button>
                                <button
                                    type="button"
                                    className="bg-white hover:bg-gray-100 text-[#0B192C] px-3 sm:px-7 py-2.5 sm:py-3 rounded-full text-[10px] sm:text-xs font-extrabold uppercase tracking-wide sm:tracking-wider transition-all shadow-lg cursor-pointer whitespace-nowrap"
                                    onClick={activeHeroSlide.ctaAction === 'driver' ? goToDriverLogin : onGetStarted}
                                >
                                    {activeHeroSlide.ctaLabel}
                                </button>
                            </div>
                        </div>

                        {/* Slide Indicator Dots (Desktop) */}
                        <div className={`hidden md:flex items-center gap-2 mt-8 ${isRightTextSlide ? 'justify-end md:mr-0 lg:mr-2' : 'justify-start'}`}>
                            {HERO_SLIDES.map((slide, idx) => (
                                <button
                                    key={slide.badge}
                                    type="button"
                                    aria-label={`Go to slide ${idx + 1}`}
                                    onClick={() => setHeroIndex(idx)}
                                    className={`h-2 rounded-full transition-all cursor-pointer ${idx === heroIndex ? 'w-7 bg-amber-400' : 'w-2 bg-white/35 hover:bg-white/60'
                                        }`}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Mobile Sliding Banner (Alternates Top / Bottom, No Layered SVG) */}
                    <div className={`md:hidden relative w-full aspect-[16/10] overflow-hidden ${isRightTextSlide ? 'order-2' : 'order-1'
                        }`}>
                        <div className={`absolute inset-x-0 h-12 z-[1] pointer-events-none ${isRightTextSlide
                            ? 'top-0 bg-gradient-to-b from-[#0B121B] to-transparent'
                            : 'bottom-0 bg-gradient-to-t from-[#0B121B] to-transparent'
                            }`} />
                        <div
                            className="flex h-full w-full transition-transform duration-700 ease-out will-change-transform"
                            style={{ transform: `translateX(-${heroIndex * 100}%)` }}
                        >
                            {HERO_SLIDES.map((slide) => (
                                <div key={`mob-${slide.image}`} className="w-full h-full shrink-0">
                                    <img
                                        src={slide.image}
                                        alt={slide.alt}
                                        className="w-full h-full object-cover object-center"
                                    />
                                </div>
                            ))}
                        </div>
                        <div className={`absolute left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-[#0B121B]/65 backdrop-blur-xs px-2.5 py-1 rounded-full ${isRightTextSlide ? 'bottom-3' : 'bottom-8'
                            }`}>
                            {HERO_SLIDES.map((slide, idx) => (
                                <button
                                    key={slide.badge}
                                    type="button"
                                    aria-label={`Go to slide ${idx + 1}`}
                                    onClick={() => setHeroIndex(idx)}
                                    className={`h-1.5 rounded-full transition-all cursor-pointer ${idx === heroIndex ? 'w-5 bg-amber-400' : 'w-1.5 bg-white/45'
                                        }`}
                                />
                            ))}
                        </div>
                    </div>
                </section>

                {/* Services Section (Uber Overlapping Icon Card Layout) */}
                <section className="bg-white text-black px-4 sm:px-6 md:px-12 py-14 sm:py-16 md:py-20 border-t border-gray-100">
                    <div className="max-w-6xl mx-auto">
                        <div className="mb-10 sm:mb-12 text-center md:text-left">
                            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-700">
                                What We Do
                            </span>
                            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#0B192C] mt-1.5">
                                Our Services
                            </h2>
                        </div>
                        <div className="flex flex-wrap justify-center gap-x-8 gap-y-12">
                            {[
                                {
                                    title: 'Acting & Doorstep Driver Services',
                                    image: '/assets/images/services/acting-driver.jpg',
                                    imgClass: 'object-center',
                                    description:
                                        'Verified, experienced drivers dispatched straight to your doorstep in Bengaluru for daily commutes, office travel, late-night returns, and outstation trips.',
                                    icon: (
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                                            <circle cx="12" cy="12" r="9" />
                                            <circle cx="12" cy="12" r="2.5" />
                                            <path d="M12 3v6.5" />
                                            <path d="M4.2 16.5l5.6-3.2" />
                                            <path d="M19.8 16.5l-5.6-3.2" />
                                        </svg>
                                    ),
                                },
                                {
                                    title: 'Valet Parking Services',
                                    image: '/assets/images/services/valet-parking.jpg',
                                    imgClass: 'object-center',
                                    description:
                                        'Trained, uniformed attendants who manage guest vehicle parking smoothly and safely for weddings, corporate events, hotels, and restaurants.',
                                    icon: (
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                                            <rect x="3" y="3" width="18" height="18" rx="3" />
                                            <path d="M9 17V7h4a3 3 0 0 1 0 6H9" />
                                        </svg>
                                    ),
                                },
                                {
                                    title: 'Tours & Travels',
                                    image: '/assets/images/services/tours-travels.jpg',
                                    imgClass: 'object-center',
                                    description:
                                        'Hassle-free travel coordination and vehicle arrangements for local city rides, corporate transport, and outstation journeys across Karnataka and beyond.',
                                    icon: (
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                            <circle cx="12" cy="10" r="3" />
                                        </svg>
                                    ),
                                },
                                {
                                    title: 'Consultancy & Job Placement',
                                    image: '/assets/images/services/job-placement.jpg',
                                    imgClass: 'object-center',
                                    description:
                                        'Reliable recruitment support connecting job seekers with suitable openings and helping employers hire screened candidates across industries.',
                                    icon: (
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                                            <rect x="2" y="7" width="20" height="14" rx="2" />
                                            <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
                                            <path d="M2 13h20" />
                                        </svg>
                                    ),
                                },
                                {
                                    title: 'Manpower Supply',
                                    image: '/assets/images/services/manpower.jpg',
                                    imgClass: 'object-top',
                                    description:
                                        'Dependable blue-collar, operational, and support staff supplied on demand for offices, residential communities, and commercial establishments.',
                                    icon: (
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                            <circle cx="9" cy="7" r="4" />
                                            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                                            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                                        </svg>
                                    ),
                                },
                            ].map((service) => (
                                <div
                                    key={service.title}
                                    className="w-full sm:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.35rem)] group flex flex-col"
                                >
                                    <div className="relative pl-5 sm:pl-6">
                                        <div className="w-full aspect-[16/10] rounded-xl overflow-hidden bg-[#F4F9FF] border border-sky-100">
                                            <img
                                                src={service.image}
                                                alt={service.title}
                                                className={`w-full h-full object-cover ${service.imgClass} group-hover:scale-105 transition-transform duration-500`}
                                            />
                                        </div>
                                        <div className="absolute -bottom-4 left-0 z-10 w-14 h-14 sm:w-16 sm:h-16 bg-[#0B192C] text-white rounded-xl shadow-lg ring-4 ring-white flex items-center justify-center">
                                            {service.icon}
                                        </div>
                                    </div>
                                    <h3 className="text-lg sm:text-xl font-bold text-[#0B192C] mt-7 mb-2">
                                        {service.title}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                                        {service.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Experience & Milestones Counter Section */}
                <section ref={statsSectionRef} className="bg-[#0B192C] text-white py-10 sm:py-12">
                    <div className="w-full grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/15">
                        <div className="px-6 py-4 flex flex-col items-center justify-center text-center">
                            <div className="text-amber-400 mb-2.5">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="8" r="6" />
                                    <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
                                </svg>
                            </div>
                            <div className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-white tabular-nums leading-none">
                                {statCounts.years} {statCounts.years === 1 ? 'Year' : 'Years'}
                            </div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-300 mt-2">
                                Years of Experience
                            </div>
                        </div>
                        <div className="px-6 py-4 flex flex-col items-center justify-center text-center">
                            <div className="text-amber-400 mb-2.5">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                    <circle cx="9" cy="7" r="4" />
                                    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                                </svg>
                            </div>
                            <div className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-white tabular-nums leading-none">
                                {statCounts.drivers.toLocaleString('en-IN')}+
                            </div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-300 mt-2">
                                Trained Professional Drivers
                            </div>
                        </div>
                        <div className="px-6 py-4 flex flex-col items-center justify-center text-center">
                            <div className="text-amber-400 mb-2.5">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                    <polyline points="22 4 12 14.01 9 11.01" />
                                </svg>
                            </div>
                            <div className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-white tabular-nums leading-none">
                                {statCounts.done ? '20 Lakhs+' : statCounts.trips.toLocaleString('en-IN')}
                            </div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-300 mt-2">
                                Trips Completed by Drivers
                            </div>
                        </div>
                    </div>
                </section>

                {/* Interactive Booking Hub */}
                <section className="bg-[#FAFAFA] px-4 sm:px-6 md:px-12 py-12 sm:py-16 md:py-20 border-t border-gray-100">
                    <div className="max-w-6xl mx-auto">

                        {/* Search & Category Header */}
                        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 sm:mb-10 gap-5 sm:gap-6">
                            <div className="max-w-xl w-full">
                                <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tighter mb-3 sm:mb-4">Where are you going?</h2>
                                <div className="flex bg-white rounded-2xl p-1.5 shadow-sm border border-gray-100 items-center gap-1.5 sm:gap-2 group hover:border-[#0B192C] transition-all">
                                    <div className="flex-1 min-w-0 flex items-center px-2.5 sm:px-4 gap-2 sm:gap-3 text-gray-400 group-hover:text-[#0B192C]">
                                        <div className="w-2 h-2 rounded-full bg-current shrink-0"></div>
                                        <input
                                            type="text"
                                            placeholder="Enter destination..."
                                            className="bg-transparent border-none outline-none text-xs sm:text-sm w-full min-w-0 font-medium h-9 sm:h-10 text-black placeholder:text-gray-400"
                                        />
                                    </div>
                                    <button className="bg-[#0B192C] text-white px-4 sm:px-7 py-2.5 sm:py-3 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-widest hover:bg-[#1E3E62] transition-all shrink-0 cursor-pointer" onClick={onGetStarted}>
                                        Search
                                    </button>
                                </div>
                            </div>

                            {/* Experience Switcher */}
                            <div className="grid grid-cols-2 sm:flex w-full sm:w-auto bg-gray-200/60 p-1 rounded-2xl md:self-auto">
                                <button
                                    onClick={() => setActiveTab('local')}
                                    className={`px-4 sm:px-8 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.18em] transition-all cursor-pointer ${activeTab === 'local' ? 'bg-white text-black shadow-md' : 'text-gray-500 hover:text-[#0B192C]'}`}
                                >
                                    Local
                                </button>
                                <button
                                    onClick={() => setActiveTab('outstation')}
                                    className={`px-4 sm:px-8 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.18em] transition-all cursor-pointer ${activeTab === 'outstation' ? 'bg-white text-black shadow-md' : 'text-gray-500 hover:text-[#0B192C]'}`}
                                >
                                    Outstation
                                </button>
                            </div>
                        </div>

                        {/* Content Displays */}
                        <div className="transition-all duration-500">
                            {activeTab === 'local' ? (
                                <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-2 sm:gap-4 mb-5 sm:mb-6">
                                        <div>
                                            <h3 className="text-xl sm:text-2xl font-semibold tracking-tight">Local Acting Drivers</h3>
                                            <p className="text-xs sm:text-sm text-gray-500 mt-1">Professional drivers for your city needs</p>
                                        </div>
                                        <button
                                            onClick={onGetStarted}
                                            className="self-start sm:self-auto whitespace-nowrap text-[10px] font-black uppercase tracking-[0.2em] border-b-2 border-[#0B192C] pb-1 cursor-pointer"
                                        >
                                            View All Local
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="group cursor-pointer" onClick={onGetStarted}>
                                            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl mb-4 shadow-sm group-hover:shadow-2xl transition-all duration-700">
                                                <img src="https://img.freepik.com/free-vector/taxi-app-concept-illustration_52683-36028.jpg" alt="Hourly" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                                                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-black tracking-widest">FROM ₹299</div>
                                            </div>
                                            <h4 className="text-lg sm:text-xl font-bold mb-1.5">Hourly Rentals</h4>
                                            <p className="text-sm text-gray-500 leading-relaxed mb-3">Perfect for running errands, shopping, or daily office commutes in your own car.</p>
                                            <button className="text-[10px] font-black uppercase tracking-[0.2em] group-hover:gap-3 flex items-center gap-1 transition-all">Book Hourly <span>→</span></button>
                                        </div>
                                        <div className="group cursor-pointer" onClick={onGetStarted}>
                                            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl mb-4 shadow-sm group-hover:shadow-2xl transition-all duration-700">
                                                <img src="https://img.freepik.com/premium-vector/meeting-airport_118813-13525.jpg?semt=ais_hybrid&w=740&q=80" alt="Airport" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                                                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-black tracking-widest">FIXED PRICE</div>
                                            </div>
                                            <h4 className="text-lg sm:text-xl font-bold mb-1.5">Airport Transfers</h4>
                                            <p className="text-sm text-gray-500 leading-relaxed mb-3">Professional drivers to ensure your timely reach and pickup from the airport terminals.</p>
                                            <button className="text-[10px] font-black uppercase tracking-[0.2em] group-hover:gap-3 flex items-center gap-1 transition-all">Book Transfer <span>→</span></button>
                                        </div>
                                        <div className="group cursor-pointer" onClick={onGetStarted}>
                                            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl mb-4 shadow-sm group-hover:shadow-2xl transition-all duration-700">
                                                <img src="https://img.freepik.com/premium-vector/taxi-service-concept-yellow-car-night-city_313242-453.jpg" alt="Night Out" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                                                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-black tracking-widest">TRUSTED</div>
                                            </div>
                                            <h4 className="text-lg sm:text-xl font-bold mb-1.5">Safe Night-Out</h4>
                                            <p className="text-sm text-gray-500 leading-relaxed mb-3">Enjoy your evening without worrying about the drive back home. We handle the traffic.</p>
                                            <button className="text-[10px] font-black uppercase tracking-[0.2em] group-hover:gap-3 flex items-center gap-1 transition-all">Book Night-Out <span>→</span></button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-2 sm:gap-4 mb-5 sm:mb-6">
                                        <div>
                                            <h3 className="text-xl sm:text-2xl font-semibold tracking-tight">Outstation Trips</h3>
                                            <p className="text-xs sm:text-sm text-gray-500 mt-1">Explore beyond the city limits</p>
                                        </div>
                                        <button
                                            onClick={onGetStarted}
                                            className="self-start sm:self-auto whitespace-nowrap text-[10px] font-black uppercase tracking-[0.2em] border-b-2 border-[#0B192C] pb-1 cursor-pointer"
                                        >
                                            Explore More
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="group cursor-pointer" onClick={onGetStarted}>
                                            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl mb-4 shadow-sm group-hover:shadow-2xl transition-all duration-700">
                                                <img src="https://sikkolucabs.com/img/cab_search.jpg" alt="Round Trip" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                                                <div className="absolute top-4 right-4 bg-[#0B192C] text-white px-3 py-1 rounded-full text-[10px] font-black tracking-widest">BEST VALUE</div>
                                            </div>
                                            <h4 className="text-lg sm:text-xl font-bold mb-1.5">Round-Trips</h4>
                                            <p className="text-sm text-gray-500 leading-relaxed mb-3">Book expert drivers for long-distance family vacations or road trips with ease.</p>
                                            <button className="text-[10px] font-black uppercase tracking-[0.2em] group-hover:gap-3 flex items-center gap-1 transition-all">Plan Trip <span>→</span></button>
                                        </div>
                                        <div className="group cursor-pointer" onClick={onGetStarted}>
                                            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl mb-4 shadow-sm group-hover:shadow-2xl transition-all duration-700">
                                                <img src="https://img.freepik.com/free-vector/taxi-app-concept-illustration_52683-36028.jpg" alt="One Way" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                                                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-black tracking-widest">HIGH SPEED</div>
                                            </div>
                                            <h4 className="text-lg sm:text-xl font-bold mb-1.5">One-Way Drops</h4>
                                            <p className="text-sm text-gray-500 leading-relaxed mb-3">Affordable one-way intercity returns for focused point-to-point travel.</p>
                                            <button className="text-[10px] font-black uppercase tracking-[0.2em] group-hover:gap-3 flex items-center gap-1 transition-all">Book Drop <span>→</span></button>
                                        </div>
                                        <div className="group cursor-pointer" onClick={onGetStarted}>
                                            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl mb-4 shadow-sm group-hover:shadow-2xl transition-all duration-700">
                                                <img src="https://img.freepik.com/free-vector/young-guy-travelling-by-taxi-around-city-marker-destination-baggage-flat-vector-illustration-transportation-urban-lifestyle_74855-8724.jpg" alt="Weekend" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                                                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-black tracking-widest">CURATED</div>
                                            </div>
                                            <h4 className="text-lg sm:text-xl font-bold mb-1.5">Weekend Getaways</h4>
                                            <p className="text-sm text-gray-500 leading-relaxed mb-3">Escape the city with dedicated outstation drivers for a stress-free weekend.</p>
                                            <button className="text-[10px] font-black uppercase tracking-[0.2em] group-hover:gap-3 flex items-center gap-1 transition-all">Go Now <span>→</span></button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* Driver CTA Section */}
                <section className="bg-[#0B192C] text-white px-4 sm:px-6 md:px-12 py-12 sm:py-16 md:py-20 overflow-hidden relative">
                    <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-8 md:gap-12">
                        <div className="flex-1 relative z-10 text-center md:text-left">
                            <h2 className="text-2xl sm:text-4xl md:text-5xl font-semibold mb-3 sm:mb-4 tracking-tighter text-white">Become a Partner</h2>
                            <p className="text-sm sm:text-base md:text-lg text-gray-300 mb-5 sm:mb-6 max-w-md mx-auto md:mx-0">
                                Join the network of 5,000+ drivers and earn on your own terms. Flexible hours and weekly payouts.
                            </p>
                            <button className="inline-flex items-center justify-center bg-amber-400 hover:bg-amber-300 text-[#0B192C] px-6 sm:px-8 py-2.5 sm:py-3.5 rounded-full text-[11px] sm:text-xs font-extrabold uppercase tracking-wider transition-all shadow-xl cursor-pointer" onClick={goToDriverLogin}>
                                Join As Partner
                            </button>
                        </div>
                        <div className="flex-1 w-full max-w-sm md:max-w-none">
                            <img
                                src="/assets/images/partner-hero.png"
                                alt="Driver Partner View"
                                className="w-full rounded-2xl object-cover h-[210px] sm:h-[240px] md:h-[300px] shadow-2xl border border-white/15 md:rotate-2 md:hover:rotate-0 transition-transform duration-500"
                            />
                        </div>
                    </div>
                </section>

                {/* App Promo */}
                <section id="app-promo" className="bg-gray-50 px-4 sm:px-6 md:px-12 py-12 sm:py-16 md:py-20">
                    <div className="max-w-6xl mx-auto">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8">
                            <div onClick={() => navigate('/download-app?type=driver')} className="p-5 sm:p-6 md:p-8 bg-white rounded-2xl border border-gray-200/90 hover:border-gray-300 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group cursor-pointer">
                                <div>
                                    <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">For Drivers</div>
                                    <h3 className="text-xl md:text-2xl font-semibold mb-2 text-black">Partner App</h3>
                                    <p className="text-sm md:text-base text-gray-500 mb-6 leading-relaxed">Manage your fleet and bookings on the go with real-time analytics.</p>
                                </div>
                                <div>
                                    <span className="inline-flex items-center gap-2.5 bg-[#0B192C] group-hover:bg-[#1E3E62] text-white px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all shadow-sm">
                                        Download Driver App <span className="text-base leading-none group-hover:translate-x-1 transition-transform">→</span>
                                    </span>
                                </div>
                            </div>
                            <div onClick={() => navigate('/download-app?type=customer')} className="p-5 sm:p-6 md:p-8 bg-white rounded-2xl border border-gray-200/90 hover:border-gray-300 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group cursor-pointer">
                                <div>
                                    <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">For Customers</div>
                                    <h3 className="text-xl md:text-2xl font-semibold mb-2 text-black">Customer App</h3>
                                    <p className="text-sm md:text-base text-gray-500 mb-6 leading-relaxed">Book, track and pay seamlessly. Get your driver in minutes.</p>
                                </div>
                                <div>
                                    <span className="inline-flex items-center gap-2.5 bg-amber-400 group-hover:bg-amber-300 text-[#0B192C] px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all shadow-sm">
                                        Download Now <span className="text-base leading-none group-hover:translate-x-1 transition-transform">→</span>
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Vehicle Fleet Carousel */}
                <section
                    className="bg-white px-4 sm:px-6 md:px-12 py-12 sm:py-16 md:py-20 border-t border-gray-100"
                    onMouseEnter={() => setFleetPaused(true)}
                    onMouseLeave={() => setFleetPaused(false)}
                    onTouchStart={() => setFleetPaused(true)}
                >
                    <div className="max-w-6xl mx-auto">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                            <div className="text-center sm:text-left">
                                <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-sky-700 bg-sky-50 border border-sky-200 px-3.5 py-1 rounded-full">
                                    Vehicle Segments
                                </span>
                                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tighter text-[#0B192C] mt-2.5">
                                    Vehicles We Serve
                                </h2>
                                <p className="text-xs sm:text-sm text-gray-600 mt-1.5 max-w-xl">
                                    Verified acting drivers and cab services across mini hatchbacks, sedans, SUVs, MPVs, and luxury vehicles.
                                </p>
                            </div>

                            <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0">
                                <button
                                    type="button"
                                    aria-label="Previous vehicle"
                                    onClick={() => scrollToFleetCard(fleetIndex - 1)}
                                    className="w-10 h-10 rounded-full border border-gray-200 bg-white hover:bg-[#0B192C] hover:text-white hover:border-[#0B192C] text-[#0B192C] flex items-center justify-center transition-all shadow-2xs cursor-pointer"
                                >
                                    ←
                                </button>
                                <button
                                    type="button"
                                    aria-label="Next vehicle"
                                    onClick={() => scrollToFleetCard(fleetIndex + 1)}
                                    className="w-10 h-10 rounded-full border border-gray-200 bg-white hover:bg-[#0B192C] hover:text-white hover:border-[#0B192C] text-[#0B192C] flex items-center justify-center transition-all shadow-2xs cursor-pointer"
                                >
                                    →
                                </button>
                            </div>
                        </div>

                        <div
                            ref={fleetCarouselRef}
                            className="flex gap-4 sm:gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory scrollbar-hide pb-2"
                        >
                            {VEHICLE_FLEET.map((vehicle) => (
                                <div
                                    key={vehicle.name}
                                    onClick={onGetStarted}
                                    className="shrink-0 w-[68%] sm:w-[40%] md:w-[30%] lg:w-[23.5%] snap-start group bg-white rounded-2xl border border-gray-200/90 hover:border-sky-300 p-3.5 sm:p-4 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col items-center text-center cursor-pointer"
                                >
                                    <div className="w-full aspect-[16/10] rounded-xl overflow-hidden mb-3 bg-[#0B192C]/5 border border-gray-100">
                                        <img
                                            src={vehicle.image}
                                            alt={vehicle.name}
                                            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                        />
                                    </div>
                                    <h3 className="text-sm sm:text-base font-bold text-[#0B192C] group-hover:text-sky-700 transition-colors">
                                        {vehicle.name}
                                    </h3>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        {vehicle.models}
                                    </p>
                                </div>
                            ))}
                        </div>

                        {/* Carousel Indicators */}
                        <div className="flex items-center justify-center gap-2 mt-6">
                            {VEHICLE_FLEET.map((vehicle, idx) => (
                                <button
                                    key={vehicle.name}
                                    type="button"
                                    aria-label={`View ${vehicle.name}`}
                                    onClick={() => scrollToFleetCard(idx)}
                                    className={`h-2 rounded-full transition-all cursor-pointer ${fleetIndex === idx ? 'w-7 bg-[#0B192C]' : 'w-2 bg-gray-300 hover:bg-gray-400'
                                        }`}
                                />
                            ))}
                        </div>
                    </div>
                </section>

                {/* Customer Feedback Auto Carousel */}
                <section className="bg-slate-50/80 text-black px-4 sm:px-6 md:px-12 py-12 sm:py-16 md:py-20 border-t border-gray-100">
                    <div className="max-w-6xl mx-auto">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
                            <div className="text-center sm:text-left">
                                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-700">
                                    Customer Feedback
                                </span>
                                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#0B192C] mt-1.5">
                                    What Our Clients Say
                                </h2>
                            </div>
                            <div className="flex items-center justify-center sm:justify-end gap-2">
                                <button
                                    type="button"
                                    aria-label="Previous feedback"
                                    onClick={() => scrollToFeedbackCard(feedbackIndex - 1)}
                                    className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-[#0B192C] hover:text-white hover:border-[#0B192C] text-[#0B192C] flex items-center justify-center transition-all shadow-2xs cursor-pointer"
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="15 18 9 12 15 6" />
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    aria-label="Next feedback"
                                    onClick={() => scrollToFeedbackCard(feedbackIndex + 1)}
                                    className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-[#0B192C] hover:text-white hover:border-[#0B192C] text-[#0B192C] flex items-center justify-center transition-all shadow-2xs cursor-pointer"
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="9 18 15 12 9 6" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <div
                            ref={feedbackCarouselRef}
                            onMouseEnter={() => setFeedbackPaused(true)}
                            onMouseLeave={() => setFeedbackPaused(false)}
                            className="flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        >
                            {TESTIMONIALS.map((item) => (
                                <div
                                    key={item.name}
                                    className="snap-start shrink-0 w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.85rem)] bg-white rounded-2xl border border-slate-200/85 p-6 shadow-2xs flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="flex items-center gap-0.5 text-amber-400 mb-4">
                                            {[...Array(5)].map((_, i) => (
                                                <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                                </svg>
                                            ))}
                                        </div>
                                        <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                                            &ldquo;{item.quote}&rdquo;
                                        </p>
                                    </div>
                                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-full bg-[#0B192C] text-white text-xs font-bold flex items-center justify-center shrink-0">
                                            {item.name.charAt(0)}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm font-bold text-[#0B192C] truncate">{item.name}</div>
                                            <div className="text-[11px] text-gray-500 truncate">{item.location}</div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex items-center justify-center gap-2 mt-6">
                            {TESTIMONIALS.map((item, idx) => (
                                <button
                                    key={item.name}
                                    type="button"
                                    aria-label={`View feedback from ${item.name}`}
                                    onClick={() => scrollToFeedbackCard(idx)}
                                    className={`h-2 rounded-full transition-all cursor-pointer ${feedbackIndex === idx ? 'w-7 bg-[#0B192C]' : 'w-2 bg-gray-300 hover:bg-gray-400'
                                        }`}
                                />
                            ))}
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="bg-[#0B192C] text-white px-4 sm:px-6 md:px-10 pt-10 pb-8 border-t border-white/10">
                <div className="w-full">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 mb-8">
                        <div className="lg:col-span-3">
                            <img src="/snp-logo-2-light.png" alt="MAKE CALL SNP" className="h-10 w-auto object-contain mb-4" />
                            <div className="text-base font-bold tracking-tight mb-3">SNPNBC Consultant and Manpower Services</div>
                            <p className="text-xs text-gray-400 leading-relaxed tracking-wide">
                                No.21/A, Kengeri Main Road, <br /> Near Manthri Alpine Apartment, <br /> Channasandra, Bengaluru - 560098
                            </p>
                        </div>
                        <div className="lg:col-span-2 space-y-4">
                            <h4 className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Services</h4>
                            <ul className="space-y-2.5 text-xs text-gray-300">
                                <li><a href="#" className="hover:text-white transition-colors">Acting Drivers</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Local Returns</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Outstation Returns</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Corporate Fleet</a></li>
                            </ul>
                        </div>
                        <div className="lg:col-span-2 space-y-4">
                            <h4 className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Resources</h4>
                            <ul className="space-y-2.5 text-xs text-gray-300">
                                <li><a href="#" className="hover:text-white transition-colors">Safety Guidelines</a></li>
                                <li><button onClick={goToDriverLogin} className="hover:text-white transition-colors text-left cursor-pointer">Partner Portal</button></li>
                                <li><a href="https://snpnbc.luisant.in/" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-300 transition-colors">Driver Application</a></li>
                                <li><button onClick={() => navigate('/support')} className="hover:text-white transition-colors text-left cursor-pointer">Help Center</button></li>
                                <li><button onClick={() => navigate('/support')} className="hover:text-white transition-colors text-left cursor-pointer">Branches &amp; Support</button></li>
                            </ul>
                        </div>
                        <div className="lg:col-span-2 space-y-4">
                            <h4 className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Legal</h4>
                            <ul className="space-y-2.5 text-xs text-gray-300">
                                <li><a href="/privacy" className="hover:text-white transition-colors">Privacy Policy</a></li>
                                <li><a href="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Refund Policy</a></li>
                            </ul>
                        </div>
                        <div id="footer-branches" className="lg:col-span-3 space-y-4">
                            <h4 className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Branches &amp; Helpline</h4>
                            <ul className="space-y-3 text-xs">
                                <li className="pb-2.5 border-b border-white/10">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-1">Toll Free (24/7)</div>
                                    <div className="font-bold text-white whitespace-nowrap">
                                        <a href="tel:9945688814" className="hover:text-cyan-300 transition-colors">9945688814</a>
                                        <span className="mx-1.5 text-sky-400/60">/</span>
                                        <a href="tel:9945688815" className="hover:text-cyan-300 transition-colors">9945688815</a>
                                    </div>
                                </li>
                                <li>
                                    <div className="text-sky-200/70 text-[11px]">Vijaynagar Branch</div>
                                    <a href="tel:8884555776" className="font-semibold text-white hover:text-cyan-300 transition-colors">8884555776</a>
                                </li>
                                <li>
                                    <div className="text-sky-200/70 text-[11px]">Rajarajeshwarinagar Branch</div>
                                    <a href="tel:8884555775" className="font-semibold text-white hover:text-cyan-300 transition-colors">8884555775</a>
                                </li>
                                <li>
                                    <div className="text-sky-200/70 text-[11px]">Mysore Branch</div>
                                    <a href="tel:8884774990" className="font-semibold text-white hover:text-cyan-300 transition-colors">8884774990</a>
                                </li>
                            </ul>
                        </div>
                    </div>

                    <div className="pt-6 sm:pt-8 border-t border-white/10 text-[10px] text-gray-400 font-semibold uppercase tracking-widest flex flex-col md:flex-row justify-between items-center gap-4 text-center md:text-left">
                        <p> This is an official platform of SNPNBC Consultant and Manpower Services, <br />
                            © owned by Kathariguppe Gangadharappa Chandrappa.</p>
                        <div className="flex gap-4">
                            <a href="https://www.facebook.com/share/18P8cPUbxU/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                            </a>
                            <a href="https://www.instagram.com/snp_tours_and_travels?hvrq=MTNtMjk2anMzbXpwOA%3D%3D&utm_source=qr" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" /></svg>
                            </a>
                            <a href="https://wa.me/918884555776" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
                            </a>
                            <a href="https://www.youtube.com/@snpck7383" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" /></svg>
                            </a>
                            <a href="https://x.com/snpnbc?s=21" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z" /></svg>
                            </a>
                            <a href="https://www.linkedin.com/in/snpnbc-consultant-and-manpower-services-god-8591883b4?utm_source=share_via&utm_content=profile&utm_medium=member_ios" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                            </a>
                        </div>
                    </div>
                </div>
            </footer>
        </div >
    );
};

export default LandingPage;
