import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

interface PublicHeaderProps {
    activePage?: 'home' | 'taxi' | 'about' | 'support';
    onGetStarted: () => void;
    onDriverPartner: () => void;
}

const PublicHeader: React.FC<PublicHeaderProps> = ({
    activePage = 'home',
    onGetStarted,
    onDriverPartner,
}) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const handleNav = (action: () => void) => {
        setMobileMenuOpen(false);
        action();
    };

    const handleDownloadApp = () => {
        setMobileMenuOpen(false);
        if (location.pathname === '/') {
            document.getElementById('app-promo')?.scrollIntoView({ behavior: 'smooth' });
        } else {
            navigate('/#app-promo');
        }
    };

    return (
        <header className="sticky top-0 z-50 bg-[#0B192C]/95 backdrop-blur-md text-white w-full border-b border-white/10">
            {/* Slim Ice-Blue Top Helpline Bar */}
            <div className="bg-gradient-to-r from-[#E0F2FE] via-[#F2F9FF] to-[#E0F2FE] border-b border-sky-200/90 text-[#0B192C]">
                <div className="px-3 sm:px-6 md:px-12 py-1.5 flex items-center justify-between text-[11px]">
                    <span className="hidden md:inline text-slate-600 font-medium tracking-wide">
                        24/7 Verified Acting Drivers &amp; Taxi Services
                    </span>
                    <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-2 gap-y-1 w-full md:w-auto">
                        <span className="inline-flex items-center gap-1 bg-gradient-to-r from-[#0B192C] to-[#163A5F] text-cyan-200 font-bold uppercase tracking-[0.12em] px-2.5 py-0.5 rounded-full text-[10px] shadow-xs whitespace-nowrap">
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                            </svg>
                            Toll Free
                        </span>
                        <a href="tel:9945688814" className="text-xs sm:text-[13px] font-extrabold tracking-wider text-[#0B192C] hover:text-sky-600 transition-colors whitespace-nowrap">
                            9945688814
                        </a>
                        <span className="text-sky-500 font-extrabold">·</span>
                        <a href="tel:9945688815" className="text-xs sm:text-[13px] font-extrabold tracking-wider text-[#0B192C] hover:text-sky-600 transition-colors whitespace-nowrap">
                            9945688815
                        </a>
                    </div>
                </div>
            </div>

            {/* Main Navigation */}
            <div className="flex justify-between items-center gap-2 px-3 sm:px-6 md:px-10 xl:px-12 py-2.5 sm:py-3">
                <div
                    className="flex items-center cursor-pointer shrink-0"
                    onClick={() => handleNav(() => (activePage === 'home' ? window.scrollTo({ top: 0, behavior: 'smooth' }) : navigate('/')))}
                >
                    <img
                        src="/makecallsnp-logo.png"
                        alt="MAKE CALL SNP"
                        className="h-7 sm:h-9 md:h-10 w-auto max-w-[105px] sm:max-w-[140px] md:max-w-none object-contain"
                    />
                </div>

                <nav className="hidden lg:flex items-center gap-5 xl:gap-6">
                    <button
                        className="text-xs uppercase tracking-[0.12em] font-semibold text-gray-200 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                        onClick={onGetStarted}
                    >
                        Hire a Driver
                    </button>
                    <button
                        className={`text-xs uppercase tracking-[0.12em] transition-colors whitespace-nowrap cursor-pointer ${
                            activePage === 'taxi'
                                ? 'font-bold text-cyan-300 border-b-2 border-cyan-300 pb-0.5'
                                : 'font-semibold text-gray-200 hover:text-white'
                        }`}
                        onClick={() => navigate('/taxi-service')}
                    >
                        Taxi Service
                    </button>
                    <button
                        className={`text-xs uppercase tracking-[0.12em] transition-colors whitespace-nowrap cursor-pointer ${
                            activePage === 'about'
                                ? 'font-bold text-cyan-300 border-b-2 border-cyan-300 pb-0.5'
                                : 'font-semibold text-gray-200 hover:text-white'
                        }`}
                        onClick={() => navigate('/about')}
                    >
                        About
                    </button>
                    <button
                        className="text-xs uppercase tracking-[0.12em] font-semibold text-gray-200 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                        onClick={onDriverPartner}
                    >
                        Join as Driver
                    </button>
                    <a
                        href="https://snpnbc.luisant.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs uppercase tracking-[0.12em] font-semibold text-gray-200 hover:text-white transition-colors whitespace-nowrap"
                    >
                        Driver Application
                    </a>
                    <button
                        className={`text-xs uppercase tracking-[0.12em] transition-colors whitespace-nowrap cursor-pointer ${
                            activePage === 'support'
                                ? 'font-bold text-cyan-300 border-b-2 border-cyan-300 pb-0.5'
                                : 'font-semibold text-gray-200 hover:text-white'
                        }`}
                        onClick={() => navigate('/support')}
                    >
                        Support
                    </button>
                </nav>

                <div className="flex items-center gap-1.5 sm:gap-2.5 md:gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={handleDownloadApp}
                        className="inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-[#0B192C] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-xs font-extrabold uppercase tracking-wider transition-all shadow-sm whitespace-nowrap cursor-pointer"
                    >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="hidden sm:inline shrink-0">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        Download App
                    </button>
                    <button
                        className="hidden min-[420px]:inline-flex text-[11px] sm:text-xs uppercase tracking-wider font-semibold text-gray-200 hover:text-white transition-colors px-1.5 sm:px-2 py-1 whitespace-nowrap cursor-pointer"
                        onClick={onGetStarted}
                    >
                        Log in
                    </button>
                    <button
                        className="text-[10px] sm:text-xs uppercase tracking-wider bg-white text-[#0B192C] px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-sm font-bold hover:bg-gray-100 transition-all shadow-sm whitespace-nowrap cursor-pointer"
                        onClick={onGetStarted}
                    >
                        Sign up
                    </button>
                    <button
                        type="button"
                        aria-label="Toggle navigation menu"
                        aria-expanded={mobileMenuOpen}
                        className="lg:hidden text-white p-1.5 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                    >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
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
                        {activePage !== 'home' && (
                            <button
                                className="text-left px-3 py-3 rounded-lg text-sm text-gray-800 hover:bg-gray-50 font-semibold transition-colors"
                                onClick={() => handleNav(() => navigate('/'))}
                            >
                                Home
                            </button>
                        )}
                        <button
                            className="text-left px-3 py-3 rounded-lg text-sm text-gray-800 hover:bg-gray-50 font-semibold transition-colors"
                            onClick={() => handleNav(onGetStarted)}
                        >
                            Hire a Driver
                        </button>
                        <button
                            className={`text-left px-3 py-3 rounded-lg text-sm transition-colors ${
                                activePage === 'taxi'
                                    ? 'bg-sky-50 text-[#0B192C] font-bold'
                                    : 'text-gray-800 hover:bg-gray-50 font-semibold'
                            }`}
                            onClick={() => handleNav(() => navigate('/taxi-service'))}
                        >
                            Taxi Service
                        </button>
                        <button
                            className={`text-left px-3 py-3 rounded-lg text-sm transition-colors ${
                                activePage === 'about'
                                    ? 'bg-sky-50 text-[#0B192C] font-bold'
                                    : 'text-gray-800 hover:bg-gray-50 font-semibold'
                            }`}
                            onClick={() => handleNav(() => navigate('/about'))}
                        >
                            About
                        </button>
                        <button
                            className="text-left px-3 py-3 rounded-lg text-sm text-gray-800 hover:bg-gray-50 font-semibold transition-colors"
                            onClick={() => handleNav(onDriverPartner)}
                        >
                            Join as Driver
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
                            className={`text-left px-3 py-3 rounded-lg text-sm transition-colors ${
                                activePage === 'support'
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
                            className="w-full py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-[#0B192C] text-xs font-extrabold uppercase tracking-wider"
                        >
                            Download App
                        </button>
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
                    </div>
                </div>
            )}
        </header>
    );
};

export default PublicHeader;
