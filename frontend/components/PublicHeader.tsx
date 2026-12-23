import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from '../types';

interface PublicHeaderProps {
    activePage?: 'home' | 'taxi' | 'about' | 'support' | 'download';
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
        navigate('/download-app');
    };

    return (
        <header className="sticky top-0 z-50 bg-[#0B192C]/95 backdrop-blur-md text-white w-full border-b border-white/10">
            {/* Slim Ice-Blue Top Helpline Bar */}
            <div className="bg-gradient-to-r from-[#E0F2FE] via-[#F2F9FF] to-[#E0F2FE] border-b border-sky-200/90 text-[#0B192C]">
                <div className="px-2.5 sm:px-6 md:px-12 py-1 sm:py-1.5 flex flex-col gap-1 md:grid md:grid-cols-3 md:items-center text-[10px] sm:text-[11px]">
                    <div className="flex flex-wrap items-center justify-between md:justify-start gap-x-2 gap-y-1">
                        <button
                            type="button"
                            onClick={() => handleNav(() => navigate('/admin/login'))}
                            className="inline-flex items-center gap-1 bg-[#0B192C]/10 hover:bg-[#0B192C] hover:text-white text-[#0B192C] font-bold uppercase tracking-wider px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] transition-colors whitespace-nowrap cursor-pointer shrink-0"
                        >
                            Admin Login
                        </button>
                        <div className="flex md:hidden flex-wrap items-center justify-end gap-x-1 gap-y-0.5">
                            <span className="inline-flex items-center gap-1 bg-gradient-to-r from-[#0B192C] to-[#163A5F] text-cyan-200 font-bold uppercase tracking-[0.08em] px-1.5 py-0.5 rounded-full text-[8.5px] whitespace-nowrap">
                                Toll Free
                            </span>
                            <a href="tel:9945688814" className="text-[10px] sm:text-[11px] font-extrabold tracking-wide text-[#0B192C] whitespace-nowrap">
                                9945688814
                            </a>
                            <span className="text-sky-500 font-extrabold">·</span>
                            <a href="tel:9945688815" className="text-[10px] sm:text-[11px] font-extrabold tracking-wide text-[#0B192C] whitespace-nowrap">
                                9945688815
                            </a>
                        </div>
                    </div>

                    <span className="text-center font-bold text-[#0B192C] tracking-wide text-[10px] sm:text-[11px] md:text-xs leading-tight border-t border-sky-200/70 pt-0.5 md:border-t-0 md:pt-0">
                        24/7 Verified Acting Drivers &amp; Taxi Services
                    </span>

                    <div className="hidden md:flex items-center justify-end gap-x-2">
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
            <div className="flex justify-between items-center gap-1.5 sm:gap-2 px-2.5 sm:px-6 md:px-10 xl:px-12 py-2 sm:py-3">
                <div
                    className="flex items-center cursor-pointer shrink-0"
                    onClick={() => handleNav(handleGoHome)}
                >
                    <img
                        src="/makecallsnp-logo.png"
                        alt="MAKE CALL SNP"
                        className="h-9 min-[380px]:h-10 sm:h-10 md:h-11 w-auto max-w-[125px] min-[380px]:max-w-[148px] sm:max-w-[165px] md:max-w-none object-contain"
                    />
                </div>

                <nav className="hidden lg:flex items-center gap-3 xl:gap-5">
                    <button
                        className={`text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] transition-colors whitespace-nowrap cursor-pointer ${
                            activePage === 'home'
                                ? 'font-bold text-cyan-300 border-b-2 border-cyan-300 pb-0.5'
                                : 'font-semibold text-gray-200 hover:text-white'
                        }`}
                        onClick={handleGoHome}
                    >
                        Home
                    </button>
                    <button
                        className={`text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] transition-colors whitespace-nowrap cursor-pointer ${
                            activePage === 'about'
                                ? 'font-bold text-cyan-300 border-b-2 border-cyan-300 pb-0.5'
                                : 'font-semibold text-gray-200 hover:text-white'
                        }`}
                        onClick={() => navigate('/about')}
                    >
                        About
                    </button>
                    <button
                        className="text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] font-semibold text-gray-200 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                        onClick={onGetStarted}
                    >
                        Hire a Driver
                    </button>
                    <button
                        className="text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] font-semibold text-gray-200 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                        onClick={onDriverPartner}
                    >
                        Join as Partner
                    </button>
                    <a
                        href="https://snpnbc.luisant.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] font-semibold text-gray-200 hover:text-white transition-colors whitespace-nowrap"
                    >
                        Driver Application
                    </a>
                    <button
                        className={`text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] transition-colors whitespace-nowrap cursor-pointer ${
                            activePage === 'taxi'
                                ? 'font-bold text-cyan-300 border-b-2 border-cyan-300 pb-0.5'
                                : 'font-semibold text-gray-200 hover:text-white'
                        }`}
                        onClick={() => navigate('/taxi-service')}
                    >
                        Taxi Service
                    </button>
                    <button
                        className={`text-[10.5px] xl:text-xs uppercase tracking-[0.06em] xl:tracking-[0.11em] transition-colors whitespace-nowrap cursor-pointer ${
                            activePage === 'support'
                                ? 'font-bold text-cyan-300 border-b-2 border-cyan-300 pb-0.5'
                                : 'font-semibold text-gray-200 hover:text-white'
                        }`}
                        onClick={() => navigate('/support')}
                    >
                        Support
                    </button>
                </nav>

                <div className="flex items-center gap-1 min-[380px]:gap-1.5 sm:gap-2.5 md:gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={handleDownloadApp}
                        className="inline-flex items-center gap-1 sm:gap-1.5 bg-amber-400 hover:bg-amber-300 text-[#0B192C] px-2 min-[380px]:px-2.5 sm:px-3.5 py-1 sm:py-2 rounded-full text-[9px] min-[380px]:text-[10px] sm:text-xs font-extrabold uppercase tracking-wide sm:tracking-wider transition-all shadow-sm whitespace-nowrap cursor-pointer"
                    >
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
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
                            title={currentUser.name || 'Account'}
                            aria-label={`Open portal for ${currentUser.name || 'User'}`}
                            className="relative w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white text-[#0B192C] font-extrabold text-xs sm:text-sm flex items-center justify-center shadow-sm ring-2 ring-cyan-300/70 hover:ring-cyan-300 transition-all cursor-pointer shrink-0"
                        >
                            {userInitial}
                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-cyan-400 rounded-full border-2 border-[#0B192C]" />
                        </button>
                    ) : (
                        <>
                            <button
                                className="hidden min-[420px]:inline-flex text-[11px] sm:text-xs uppercase tracking-wider font-semibold text-gray-200 hover:text-white transition-colors px-1.5 sm:px-2 py-1 whitespace-nowrap cursor-pointer"
                                onClick={onGetStarted}
                            >
                                Log in
                            </button>
                            <button
                                className="text-[9.5px] min-[380px]:text-[10px] sm:text-xs uppercase tracking-wider bg-white text-[#0B192C] px-2 min-[380px]:px-2.5 sm:px-4 py-1 sm:py-2 rounded-sm font-bold hover:bg-gray-100 transition-all shadow-sm whitespace-nowrap cursor-pointer"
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
                        <button
                            className={`text-left px-3 py-3 rounded-lg text-sm transition-colors ${
                                activePage === 'home'
                                    ? 'bg-sky-50 text-[#0B192C] font-bold'
                                    : 'text-gray-800 hover:bg-gray-50 font-semibold'
                            }`}
                            onClick={() => handleNav(handleGoHome)}
                        >
                            Home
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
