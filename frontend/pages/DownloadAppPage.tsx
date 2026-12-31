import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { User } from '../types';
import PublicHeader from '../components/PublicHeader';

interface DownloadAppPageProps {
    currentUser?: User | null;
    onGetStarted?: () => void;
    onDriverPartner?: () => void;
}

const customerApkUrl =
    'https://drive.google.com/uc?export=download&id=1z9tTLUnn4yb5xedqSgcfb6_OKhwHW-ow';

const driverApkUrl =
    'https://drive.google.com/uc?export=download&id=16tdiSq0rf6ZDBOCvrzwzSN-uzH3u95VG';

export const DownloadAppPage: React.FC<DownloadAppPageProps> = ({
    currentUser,
    onGetStarted,
    onDriverPartner,
}) => {
    const navigate = useNavigate();
    const location = useLocation();
    const isDriverApp = new URLSearchParams(location.search).get('type') === 'driver';
    const goToCustomerLogin = () => (onGetStarted ? onGetStarted() : navigate('/customer/login'));
    const goToDriverLogin = () => (onDriverPartner ? onDriverPartner() : navigate('/driver/login'));
    const handlePortalClick = isDriverApp ? goToDriverLogin : goToCustomerLogin;
    const portalLabel = isDriverApp ? 'Open Driver Web Portal' : 'Open Customer Web Portal';

    return (
        <div className="min-h-screen bg-[#071120] text-white font-sans overflow-x-clip flex flex-col">
            <PublicHeader
                activePage="download"
                currentUser={currentUser}
                onGetStarted={goToCustomerLogin}
                onDriverPartner={goToDriverLogin}
            />

            {/* Main Centered Section */}
            <main className="relative flex-1 flex items-center justify-center bg-gradient-to-br from-[#071120] via-[#0B192C] to-[#132A47] px-4 sm:px-6 py-8 sm:py-12 overflow-hidden">
                <div className="absolute -right-24 -top-24 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />
                <div className="absolute -left-24 -bottom-24 w-64 h-64 rounded-full bg-sky-400/10 blur-3xl pointer-events-none" />

                <div className="max-w-sm sm:max-w-md md:max-w-lg w-full mx-auto relative z-10 text-center bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl sm:rounded-3xl px-5 sm:px-7 py-7 sm:py-9 shadow-2xl">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider mb-3.5">
                        <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="10" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2" />
                        </svg>
                        Play Store &amp; App Store · Under Process
                    </div>

                    <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight leading-snug text-white mb-5">
                        {isDriverApp ? 'Download Driver App' : 'Download Customer App'}
                    </h1>

                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
                        <a
                            href={isDriverApp ? driverApkUrl : customerApkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-[#0B192C] px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] font-extrabold uppercase tracking-wide whitespace-nowrap transition-all shadow-md"
                        >
                            <span>{isDriverApp ? 'Download Driver APK' : 'Download Customer APK'}</span>
                            <span className="text-xs leading-none">↓</span>
                        </a>

                        <button
                            type="button"
                            onClick={handlePortalClick}
                            className="inline-flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] font-bold whitespace-nowrap transition-all"
                        >
                            <span>{portalLabel}</span>
                            <span className="text-xs leading-none">→</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/')}
                            className="inline-flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] font-bold whitespace-nowrap transition-all"
                        >
                            <span className="text-xs leading-none">←</span>
                            <span>Back Home</span>
                        </button>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="bg-[#071120] text-slate-400 text-xs px-4 sm:px-6 md:px-12 py-5 border-t border-white/10">
                <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
                    <p>© {new Date().getFullYear()} SNPNBC Consultancy Services · makecallsnp.com</p>
                    <div className="flex items-center gap-4">
                        <a href="tel:8884547768" className="hover:text-white transition-colors">
                            24/7 Desk: 8884547768
                        </a>
                        <button type="button" onClick={() => navigate('/support')} className="hover:text-white transition-colors">
                            Support
                        </button>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default DownloadAppPage;
