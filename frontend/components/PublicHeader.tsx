import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from '../types';
import { API_BASE_URL } from '../api/config.js';

interface PublicHeaderProps {
    activePage?: 'home' | 'taxi' | 'about' | 'support' | 'download' | 'hire' | 'partner' | 'auth';
    currentUser?: User | null;
    onGetStarted: () => void;
    onDriverPartner: () => void;
    onPortalClick?: () => void;
}

const PublicHeader: React.FC<PublicHeaderProps> = ({
    activePage = 'home',
    currentUser = null,
    onGetStarted,
    onDriverPartner,
    onPortalClick,
}) => {
    const navigate = useNavigate();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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

    const userInitial = (currentUser?.name?.trim()?.[0] || 'U').toUpperCase();
    const goToPortal = onPortalClick || (() => navigate('/portal'));

    const handleNav = (action: () => void) => {
        setMobileMenuOpen(false);
        action();
    };

    const handleGoHome = () => {
        if (activePage === 'home') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            navigate('/');
        }
    };

    const handleDownloadApp = () => {
        setMobileMenuOpen(false);
        window.open(
            'https://drive.google.com/uc?export=download&id=1z9tTLUnn4yb5xedqSgcfb6_OKhwHW-ow',
            '_blank',
            'noopener,noreferrer'
        );
    };

    return (
        <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md text-[#0B192C] w-full border-b border-gray-200 shadow-xs">
            {/* Separate Top Bar Offers Strip (above Admin Login / Toll Free bar) */}
            {offersActive && offerMessages.length > 0 && (() => {
                const repeatCount = Math.max(4, Math.ceil(10 / offerMessages.length));
                const halfTrack = Array.from({ length: repeatCount }, () => offerMessages).flat();
                return (
                    <div className="bg-amber-400 border-b border-amber-500/40 text-[#0B192C] py-1.5 overflow-hidden">
                        <style>{`
                            @keyframes publicOfferMarquee {
                                0% { transform: translateX(-50%); }
                                100% { transform: translateX(0%); }
                            }
                            .public-offer-track {
                                display: inline-flex;
                                align-items: center;
                                white-space: nowrap;
                                min-width: max-content;
                                font-family: system-ui, -apple-system, "Segoe UI", "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif;
                                animation: publicOfferMarquee 95s linear infinite;
                            }
                            .public-offer-track:hover {
                                animation-play-state: paused;
                            }
                        `}</style>
                        <div className="public-offer-track text-xs sm:text-sm font-semibold tracking-normal text-[#0B192C]">
                            {[...halfTrack, ...halfTrack].map((msg, idx) => (
                                <span key={idx} className="inline-flex items-center mx-6">
                                    {msg}
                                    <span className="ml-6 text-[#0B192C]/50">✦</span>
                                </span>
                            ))}
                        </div>
                    </div>
                );
            })()}

            {/* Dark Blue Top Helpline Bar */}
            <div className="bg-[#0B192C] border-b border-[#163A5F] text-white">
                <div className="px-2.5 sm:px-6 md:px-12 py-1 sm:py-1.5 flex flex-col gap-1 md:grid md:grid-cols-3 md:items-center text-[10px] sm:text-[11px]">
                    <div className="flex flex-wrap items-center justify-between md:justify-start gap-x-2 gap-y-1">
                        <button
                            type="button"
                            onClick={() => handleNav(() => navigate('/admin/login'))}
                            className="inline-flex items-center gap-1 bg-white/10 hover:bg-white hover:text-[#0B192C] text-white font-bold uppercase tracking-wider px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] transition-colors whitespace-nowrap cursor-pointer shrink-0 border border-white/15"
                        >
                            Admin Login
                        </button>
                        <div className="flex md:hidden flex-wrap items-center justify-end gap-x-1 gap-y-0.5">
                            <span className="inline-flex items-center gap-1 bg-sky-400/20 border border-sky-300/30 text-cyan-200 font-bold uppercase tracking-[0.08em] px-1.5 py-0.5 rounded-full text-[8.5px] whitespace-nowrap">
                                Toll Free
                            </span>
                            <a href="tel:8884547768" className="text-[10px] sm:text-[11px] font-extrabold tracking-wide text-white hover:text-amber-300 whitespace-nowrap">
                                8884547768
                            </a>
                            <span className="text-sky-400 font-extrabold">·</span>
                            <a href="tel:8884557768" className="text-[10px] sm:text-[11px] font-extrabold tracking-wide text-white hover:text-amber-300 whitespace-nowrap">
                                8884557768
                            </a>
                        </div>
                    </div>

                    <span className="text-center font-bold text-white tracking-wide text-[10px] sm:text-[11px] md:text-xs leading-tight border-t border-white/15 pt-0.5 md:border-t-0 md:pt-0">
                        24/7 Verified Acting Drivers &amp; Taxi Services
                    </span>

                    <div className="hidden md:flex items-center justify-end gap-x-2">
                        <span className="inline-flex items-center gap-1 bg-sky-400/20 border border-sky-300/30 text-cyan-200 font-bold uppercase tracking-[0.12em] px-2.5 py-0.5 rounded-full text-[10px] shadow-xs whitespace-nowrap">
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                            </svg>
                            Toll Free
                        </span>
                        <a href="tel:8884547768" className="text-xs sm:text-[13px] font-extrabold tracking-wider text-white hover:text-amber-300 transition-colors whitespace-nowrap">
                            8884547768
                        </a>
                        <span className="text-sky-400 font-extrabold">·</span>
                        <a href="tel:8884557768" className="text-xs sm:text-[13px] font-extrabold tracking-wider text-white hover:text-amber-300 transition-colors whitespace-nowrap">
                            8884557768
                        </a>
                    </div>
                </div>
            </div>

            {/* White Main Navigation */}
            <div className="flex justify-between items-center gap-2 px-3 sm:px-6 md:px-10 xl:px-12 py-2.5 sm:py-3">
                <div
                    className="flex items-center cursor-pointer shrink-0"
                    onClick={() => handleNav(handleGoHome)}
                >
                    <img
                        src="/snp-logo-2.png"
                        alt="MAKE CALL SNP"
                        className="h-9 sm:h-10 lg:h-10 xl:h-11 w-auto max-w-[165px] sm:max-w-[205px] lg:max-w-[230px] xl:max-w-none object-contain"
                    />
                </div>

                <nav className="hidden lg:flex items-center gap-3 xl:gap-5">
                    <button
                        className={`text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] transition-colors whitespace-nowrap cursor-pointer ${activePage === 'home'
                            ? 'font-extrabold text-[#0B192C] border-b-2 border-[#0B192C] pb-0.5'
                            : 'font-bold text-[#0B192C]/80 hover:text-[#0B192C]'
                            }`}
                        onClick={handleGoHome}
                    >
                        Home
                    </button>
                    <button
                        className={`text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] transition-colors whitespace-nowrap cursor-pointer ${activePage === 'about'
                            ? 'font-extrabold text-[#0B192C] border-b-2 border-[#0B192C] pb-0.5'
                            : 'font-bold text-[#0B192C]/80 hover:text-[#0B192C]'
                            }`}
                        onClick={() => navigate('/about')}
                    >
                        About
                    </button>
                    <button
                        className={`text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] transition-colors whitespace-nowrap cursor-pointer ${activePage === 'hire'
                            ? 'font-extrabold text-[#0B192C] border-b-2 border-[#0B192C] pb-0.5'
                            : 'font-bold text-[#0B192C]/80 hover:text-[#0B192C]'
                            }`}
                        onClick={onGetStarted}
                    >
                        Hire a Driver
                    </button>
                    <button
                        className={`text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] transition-colors whitespace-nowrap cursor-pointer ${activePage === 'partner'
                            ? 'font-extrabold text-[#0B192C] border-b-2 border-[#0B192C] pb-0.5'
                            : 'font-bold text-[#0B192C]/80 hover:text-[#0B192C]'
                            }`}
                        onClick={onDriverPartner}
                    >
                        Join as Partner
                    </button>
                    <a
                        href="https://snpnbc.luisant.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] font-bold text-[#0B192C]/80 hover:text-[#0B192C] transition-colors whitespace-nowrap"
                    >
                        Driver Application
                    </a>
                    <button
                        className={`text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] transition-colors whitespace-nowrap cursor-pointer ${activePage === 'taxi'
                            ? 'font-extrabold text-[#0B192C] border-b-2 border-[#0B192C] pb-0.5'
                            : 'font-bold text-[#0B192C]/80 hover:text-[#0B192C]'
                            }`}
                        onClick={() => navigate('/taxi-service')}
                    >
                        Taxi Service
                    </button>
                    <button
                        className={`text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] transition-colors whitespace-nowrap cursor-pointer ${activePage === 'support'
                            ? 'font-extrabold text-[#0B192C] border-b-2 border-[#0B192C] pb-0.5'
                            : 'font-bold text-[#0B192C]/80 hover:text-[#0B192C]'
                            }`}
                        onClick={() => navigate('/support')}
                    >
                        Support
                    </button>
                </nav>

                <div className="flex items-center gap-2 sm:gap-2.5 md:gap-3 shrink-0">
                    {/* Download App icon/button commented out from header bar to keep navbar clean
                    <button
                        type="button"
                        onClick={handleDownloadApp}
                        title="Download App"
                        aria-label="Download App"
                        className="inline-flex items-center justify-center sm:gap-1.5 bg-amber-400 hover:bg-amber-300 text-[#0B192C] w-8 h-8 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all shadow-sm whitespace-nowrap cursor-pointer focus:outline-none"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 sm:w-3 sm:h-3">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        <span className="hidden sm:inline">Download App</span>
                    </button>
                    */}

                    {currentUser ? (
                        <button
                            type="button"
                            onClick={() => handleNav(goToPortal)}
                            title={currentUser.name || 'Account'}
                            aria-label={`Open portal for ${currentUser.name || 'User'}`}
                            className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#0B192C] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center shadow-sm ring-2 ring-sky-500/40 hover:ring-sky-500 transition-all cursor-pointer shrink-0 focus:outline-none"
                        >
                            {userInitial}
                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-sky-400 rounded-full border-2 border-white" />
                        </button>
                    ) : (
                        <>
                            <button
                                className="hidden sm:inline-flex text-xs uppercase tracking-wider font-bold text-[#0B192C] hover:text-sky-700 transition-colors px-2 py-1 whitespace-nowrap cursor-pointer"
                                onClick={onGetStarted}
                            >
                                Log in
                            </button>
                            <button
                                className="text-[10px] sm:text-xs uppercase tracking-wider bg-[#0B192C] text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full font-bold hover:bg-[#163A5F] transition-all shadow-sm whitespace-nowrap cursor-pointer focus:outline-none"
                                onClick={onGetStarted}
                            >
                                Sign up
                            </button>
                        </>
                    )}

                    <button
                        type="button"
                        aria-label="Toggle navigation menu"
                        aria-expanded={mobileMenuOpen}
                        className="lg:hidden text-[#0B192C] p-1.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B192C]/30"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                    >
                        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            {mobileMenuOpen ? (
                                <>
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </>
                            ) : (
                                <>
                                    <line x1="3" y1="7" x2="21" y2="7" />
                                    <line x1="3" y1="12" x2="21" y2="12" />
                                    <line x1="3" y1="17" x2="21" y2="17" />
                                </>
                            )}
                        </svg>
                    </button>
                </div>
            </div>

            {/* Mobile / Tablet Dropdown Menu */}
            {mobileMenuOpen && (
                <div className="lg:hidden absolute top-full left-0 right-0 bg-white border-b border-gray-200 px-4 py-4 shadow-xl z-40 max-h-[calc(100vh-96px)] overflow-y-auto">
                    <nav className="flex flex-col gap-1">
                        <button
                            className={`text-left px-3 py-3 rounded-lg text-sm transition-colors ${activePage === 'home'
                                ? 'bg-sky-50 text-[#0B192C] font-bold'
                                : 'text-gray-800 hover:bg-gray-50 font-semibold'
                                }`}
                            onClick={() => handleNav(handleGoHome)}
                        >
                            Home
                        </button>
                        <button
                            className={`text-left px-3 py-3 rounded-lg text-sm transition-colors ${activePage === 'about'
                                ? 'bg-sky-50 text-[#0B192C] font-bold'
                                : 'text-gray-800 hover:bg-gray-50 font-semibold'
                                }`}
                            onClick={() => handleNav(() => navigate('/about'))}
                        >
                            About
                        </button>
                        <button
                            className="text-left px-3 py-3 rounded-lg text-sm text-gray-800 hover:bg-gray-50 font-semibold transition-colors"
                            onClick={() => handleNav(onGetStarted)}
                        >
                            Hire a Driver
                        </button>
                        <button
                            className="text-left px-3 py-3 rounded-lg text-sm text-gray-800 hover:bg-gray-50 font-semibold transition-colors"
                            onClick={() => handleNav(onDriverPartner)}
                        >
                            Join as Partner
                        </button>
                        <a
                            href="https://snpnbc.luisant.in/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-left px-3 py-3 rounded-lg text-sm text-gray-800 hover:bg-gray-50 font-semibold transition-colors"
                            onClick={() => setMobileMenuOpen(false)}
                        >
                            Driver Application
                        </a>
                        <button
                            className={`text-left px-3 py-3 rounded-lg text-sm transition-colors ${activePage === 'taxi'
                                ? 'bg-sky-50 text-[#0B192C] font-bold'
                                : 'text-gray-800 hover:bg-gray-50 font-semibold'
                                }`}
                            onClick={() => handleNav(() => navigate('/taxi-service'))}
                        >
                            Taxi Service
                        </button>
                        <button
                            className={`text-left px-3 py-3 rounded-lg text-sm transition-colors ${activePage === 'support'
                                ? 'bg-sky-50 text-[#0B192C] font-bold'
                                : 'text-gray-800 hover:bg-gray-50 font-semibold'
                                }`}
                            onClick={() => handleNav(() => navigate('/support'))}
                        >
                            Support
                        </button>
                    </nav>
                    <div className="mt-3 pt-3 border-t border-gray-100 space-y-2.5">
                        <button
                            type="button"
                            onClick={handleDownloadApp}
                            className="w-full py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-[#0B192C] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                        >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="7 10 12 15 17 10" />
                                <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>
                            Download App
                        </button>
                        {currentUser ? (
                            <button
                                type="button"
                                onClick={() => handleNav(goToPortal)}
                                className="w-full py-2.5 rounded-lg bg-[#0B192C] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                            >
                                <span className="w-5 h-5 rounded-full bg-white text-[#0B192C] font-extrabold text-[11px] flex items-center justify-center">
                                    {userInitial}
                                </span>
                                My Portal
                            </button>
                        ) : (
                            <div className="grid grid-cols-2 gap-2.5">
                                <button
                                    className="py-2.5 rounded-lg border border-gray-300 text-[#0B192C] text-xs font-bold uppercase tracking-wider"
                                    onClick={() => handleNav(onGetStarted)}
                                >
                                    Log in
                                </button>
                                <button
                                    className="py-2.5 rounded-lg bg-[#0B192C] text-white text-xs font-bold uppercase tracking-wider"
                                    onClick={() => handleNav(onGetStarted)}
                                >
                                    Sign up
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
};

export default PublicHeader;
