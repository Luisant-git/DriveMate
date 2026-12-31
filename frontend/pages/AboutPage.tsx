import React from 'react';
import { useNavigate } from 'react-router-dom';
import PublicHeader from '../components/PublicHeader';
import { User } from '../types';

interface AboutPageProps {
    currentUser?: User | null;
    onGetStarted?: () => void;
    onDriverPartner?: () => void;
}

const OFFERINGS = [
    {
        title: 'Acting & Doorstep Driver Services',
        description:
            'Experienced drivers on call for daily city commutes, late-night returns, office schedules, outstation trips, and personal errands.',
        icon: (
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="2.5" />
                <path d="M12 3v6.5" />
                <path d="M4.2 16.5l5.6-3.2" />
                <path d="M19.8 16.5l-5.6-3.2" />
            </svg>
        ),
    },
    {
        title: 'Valet Parking Teams',
        description:
            'Trained attendants for weddings, corporate gatherings, restaurants, and hospitality venues.',
        icon: (
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <path d="M9 17V7h4a3 3 0 0 1 0 6H9" />
            </svg>
        ),
    },
    {
        title: 'Tours & Travels',
        description:
            'Coordinated local and outstation trip planning and vehicle support.',
        icon: (
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
                <circle cx="7" cy="17" r="2" />
                <path d="M9 17h6" />
                <circle cx="17" cy="17" r="2" />
            </svg>
        ),
    },
    {
        title: 'Consultancy, Placement & Manpower Supply',
        description:
            'Screening and staffing assistance for offices, commercial sites, and residential communities.',
        icon: (
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
        ),
    },
];

const WHY_BOOK_WITH_US = [
    {
        title: 'Round-the-Clock Dispatch',
        description:
            '24/7 helpline coordination so last-minute plans do not stall your day.',
        icon: (
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
            </svg>
        ),
    },
    {
        title: 'Local Bengaluru Coverage',
        description:
            'Familiar routing across key city corridors and neighborhoods, backed by branches in Channasandra (Rajarajeshwari Nagar) and Pattegarhpalya.',
        icon: (
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
            </svg>
        ),
    },
    {
        title: 'Clear Accountability',
        description:
            'Direct phone and email support with transparent entity details behind every booking.',
        icon: (
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <polyline points="9 12 11 14 15 10" />
            </svg>
        ),
    },
];

const VISION_MISSION_TARGET = [
    {
        title: 'Our Vision',
        description:
            'To be Karnataka’s most trusted doorstep driver, travel, and manpower partner—making every personal journey, corporate commute, and staffing need effortless and safe.',
        icon: (
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
            </svg>
        ),
    },
    {
        title: 'Our Mission',
        description:
            'Deliver background-verified acting drivers, uniformed valet teams, and reliable manpower solutions on demand, backed by 24/7 dispatch coordination and transparent pricing.',
        icon: (
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
        ),
    },
    {
        title: 'Our Target',
        description:
            'Serve families, daily commuters, and corporate teams across Bengaluru and outstation routes with zero-hassle mobility while empowering 10,000+ trained driver partners.',
        icon: (
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="6" />
                <circle cx="12" cy="12" r="2" />
            </svg>
        ),
    },
];

const AboutPage: React.FC<AboutPageProps> = ({ currentUser = null, onGetStarted, onDriverPartner }) => {
    const navigate = useNavigate();
    const goHome = () => navigate('/');
    const goToCustomerLogin = onGetStarted || (() => navigate('/customer/login'));
    const goToDriverLogin = onDriverPartner || (() => navigate('/driver/login'));

    return (
        <div className="flex flex-col min-h-screen bg-white text-black font-sans selection:bg-[#0B192C] selection:text-white overflow-x-clip">
            <PublicHeader
                activePage="about"
                currentUser={currentUser}
                onGetStarted={goToCustomerLogin}
                onDriverPartner={goToDriverLogin}
            />

            <main className="flex-grow">
                {/* Clean About Hero */}
                <section className="bg-white px-4 sm:px-6 md:px-12 py-7 sm:py-10 md:py-12 border-b border-gray-100">
                    <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-6 sm:gap-8 lg:gap-12">
                        <div className="flex-1 w-full min-w-0 space-y-3.5 sm:space-y-4 text-center lg:text-left">
                            <span className="inline-block max-w-full text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.08em] sm:tracking-[0.16em] text-sky-700 bg-sky-50 border border-sky-200/80 px-3 sm:px-3.5 py-1 rounded-full leading-snug">
                                Bengaluru · SNPNBC Consultancy Services
                            </span>
                            <h1 className="text-2xl sm:text-4xl lg:text-[44px] font-semibold leading-[1.12] tracking-tighter text-[#0B192C]">
                                About makecallsnp
                            </h1>
                            <p className="text-xs sm:text-base text-gray-600 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                                makecallsnp (makecallsnp.com) is the Bengaluru-based acting-driver and multi-service platform operated by SNPNBC Consultancy Services. Built for busy commuters, families, event hosts, and businesses across the city, we make it fast to book verified doorstep drivers alongside broader manpower, placement, valet, and travel support.
                            </p>
                            <div className="flex flex-col min-[380px]:flex-row gap-2.5 sm:gap-3 pt-1 justify-center lg:justify-start">
                                <button
                                    onClick={goToCustomerLogin}
                                    className="w-full min-[380px]:w-auto bg-[#0B192C] hover:bg-[#1E3E62] text-white px-5 sm:px-7 py-3 rounded-lg text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all shadow-sm cursor-pointer whitespace-nowrap"
                                >
                                    Book a Driver
                                </button>
                                <button
                                    onClick={() => navigate('/support')}
                                    className="w-full min-[380px]:w-auto bg-white hover:bg-gray-50 text-[#0B192C] border border-gray-300 px-5 sm:px-7 py-3 rounded-lg text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap"
                                >
                                    Contact Support
                                </button>
                            </div>
                        </div>

                        {/* Neat Light Platform Overview Card */}
                        <div className="w-full lg:w-[390px] shrink-0 bg-[#F8FBFF] border border-sky-200/80 rounded-2xl p-4 sm:p-6 shadow-xs">
                            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B192C] border-b border-sky-100 pb-2.5 sm:pb-3 mb-2.5 sm:mb-3">
                                Platform Overview
                            </div>
                            <div className="divide-y divide-sky-100 text-xs sm:text-sm">
                                <div className="py-2.5 first:pt-0 flex flex-col min-[360px]:flex-row min-[360px]:items-center justify-between gap-0.5 min-[360px]:gap-3">
                                    <span className="text-gray-500 font-medium shrink-0">Operator</span>
                                    <span className="font-semibold min-[360px]:text-right text-[#0B192C] min-w-0 break-words">SNPNBC Consultancy Services</span>
                                </div>
                                <div className="py-2.5 flex flex-col min-[360px]:flex-row min-[360px]:items-center justify-between gap-0.5 min-[360px]:gap-3">
                                    <span className="text-gray-500 font-medium shrink-0">Platform</span>
                                    <span className="font-semibold min-[360px]:text-right text-sky-700 min-w-0 break-words">makecallsnp.com</span>
                                </div>
                                <div className="py-2.5 flex flex-col min-[360px]:flex-row min-[360px]:items-center justify-between gap-0.5 min-[360px]:gap-3">
                                    <span className="text-gray-500 font-medium shrink-0">24/7 Helpline</span>
                                    <div className="min-[360px]:text-right font-bold text-[#0B192C] whitespace-nowrap">
                                        <a href="tel:8884547768" className="hover:text-sky-700 transition-colors">8884547768</a>
                                        <span className="mx-1 text-gray-300">/</span>
                                        <a href="tel:8884557768" className="hover:text-sky-700 transition-colors">8884557768</a>
                                    </div>
                                </div>
                                <div className="py-2.5 last:pb-0 flex flex-col min-[360px]:flex-row min-[360px]:items-center justify-between gap-0.5 min-[360px]:gap-3">
                                    <span className="text-gray-500 font-medium shrink-0">Branches</span>
                                    <span className="font-semibold min-[360px]:text-right text-[#0B192C] min-w-0 break-words">Channasandra · Pattegarhpalya</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Our Vision, Mission & Target */}
                <section className="bg-slate-50/70 px-4 sm:px-6 md:px-12 py-8 sm:py-10 md:py-12 border-b border-gray-100">
                    <div className="max-w-6xl mx-auto">
                        <div className="mb-6 sm:mb-8 text-center md:text-left">
                            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-700">Our Direction</span>
                            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B192C] mt-1">
                                Vision, Mission &amp; Target
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
                            {VISION_MISSION_TARGET.map((item) => (
                                <div
                                    key={item.title}
                                    className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/90 shadow-2xs hover:shadow-md transition-all flex flex-col"
                                >
                                    <div className="w-11 h-11 bg-[#0B192C] text-cyan-300 rounded-xl flex items-center justify-center mb-4">
                                        {item.icon}
                                    </div>
                                    <h3 className="text-lg font-bold text-[#0B192C] mb-2">
                                        {item.title}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                                        {item.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* What We Offer */}
                <section className="bg-gray-50 px-4 sm:px-6 md:px-12 py-8 sm:py-10 md:py-12 border-b border-gray-100">
                    <div className="max-w-6xl mx-auto">
                        <div className="mb-6 sm:mb-8 text-center md:text-left">
                            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-700">Multi-Service Platform</span>
                            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B192C] mt-1">
                                What We Offer
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                            {OFFERINGS.map((item) => (
                                <div
                                    key={item.title}
                                    className="bg-white p-4 sm:p-6 rounded-2xl border border-gray-200/90 shadow-2xs hover:shadow-md transition-all flex items-start gap-3.5 sm:gap-4"
                                >
                                    <div className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 bg-[#0B192C] text-cyan-300 rounded-xl flex items-center justify-center">
                                        {item.icon}
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="text-base sm:text-lg font-bold text-[#0B192C] mb-1.5">
                                            {item.title}
                                        </h3>
                                        <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Why Riders & Businesses Book With Us */}
                <section className="bg-white px-4 sm:px-6 md:px-12 py-8 sm:py-10 md:py-12">
                    <div className="max-w-6xl mx-auto">
                        <div className="mb-6 sm:mb-8 text-center md:text-left">
                            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-700">Our Promise</span>
                            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B192C] mt-1">
                                Why Riders &amp; Businesses Book With Us
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
                            {WHY_BOOK_WITH_US.map((item) => (
                                <div
                                    key={item.title}
                                    className="bg-[#FAFAFA] p-5 sm:p-6 rounded-2xl border border-gray-200/80 flex flex-col"
                                >
                                    <div className="w-11 h-11 bg-[#0B192C] text-cyan-300 rounded-xl flex items-center justify-center mb-4">
                                        {item.icon}
                                    </div>
                                    <h3 className="text-lg font-bold text-[#0B192C] mb-2">
                                        {item.title}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                                        {item.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="bg-[#0B192C] text-white px-4 sm:px-6 md:px-12 pt-8 pb-6 border-t border-white/10">
                <div className="max-w-6xl mx-auto">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b border-white/10">
                        <div>
                            <img src="/snp-logo-2-light.png" alt="MAKE CALL SNP" className="h-8 sm:h-9 w-auto object-contain mb-3" />
                            <div className="text-sm font-bold mb-1">SNPNBC Consultant and Manpower Services</div>
                            <p className="text-xs text-gray-400 leading-relaxed">
                                No.21/A, Kengeri Main Road, Near Manthri Alpine Apartment, Channasandra, Bengaluru - 560098
                            </p>
                        </div>
                        <div>
                            <h4 className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-3">Quick Links</h4>
                            <ul className="space-y-2 text-xs text-gray-300">
                                <li><button onClick={goHome} className="hover:text-white transition-colors cursor-pointer">Home</button></li>
                                <li><button onClick={() => navigate('/taxi-service')} className="hover:text-white transition-colors cursor-pointer">Taxi Service</button></li>
                                <li><button onClick={() => navigate('/support')} className="hover:text-white transition-colors cursor-pointer">Support</button></li>
                                <li><a href="/privacy" className="hover:text-white transition-colors">Privacy Policy</a></li>
                                <li><a href="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</a></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-3">24/7 Helpline</h4>
                            <div className="space-y-2 text-sm font-bold">
                                <div>
                                    <a href="tel:8884547768" className="text-cyan-300 hover:text-white transition-colors">8884547768</a>
                                    <span className="mx-2 text-white/30">/</span>
                                    <a href="tel:8884557768" className="text-cyan-300 hover:text-white transition-colors">8884557768</a>
                                </div>
                                <div className="text-xs font-normal text-gray-400">
                                    Branches: 8884555776 · 8884555775 · 8884774990
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="pt-6 text-[10px] text-gray-400 font-semibold uppercase tracking-widest flex flex-col sm:flex-row justify-between items-center gap-3 text-center sm:text-left">
                        <p>SNPNBC Consultant and Manpower Services · © owned by Kathariguppe Gangadharappa Chandrappa.</p>
                        <button onClick={goHome} className="text-cyan-300 hover:text-white transition-colors cursor-pointer">
                            ← Back to Landing Page
                        </button>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default AboutPage;
