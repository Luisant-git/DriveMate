import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PublicHeader from '../components/PublicHeader';
import { User } from '../types';

interface TaxiServiceProps {
    currentUser?: User | null;
    onGetStarted?: () => void;
    onDriverPartner?: () => void;
}

const HELPLINE_NUMBERS = [
    {
        label: 'Primary Helpline',
        display: '99456 88814',
        number: '9945688814',
    },
    {
        label: 'Alternate Helpline',
        display: '99456 88815',
        number: '9945688815',
    },
];

const BRANCH_NUMBERS = [
    {
        branch: 'Vijaynagar Branch',
        display: '88845 55776',
        number: '8884555776',
        note: 'Calls & WhatsApp Support',
    },
    {
        branch: 'Rajarajeshwarinagar Branch',
        display: '88845 55775',
        number: '8884555775',
        note: 'Local & Outstation Dispatch',
    },
    {
        branch: 'Mysore Branch',
        display: '88847 74990',
        number: '8884774990',
        note: 'Mysore & Highway Cabs',
    },
];

const TaxiService: React.FC<TaxiServiceProps> = ({ currentUser = null, onGetStarted, onDriverPartner }) => {
    const navigate = useNavigate();
    const [copiedNumber, setCopiedNumber] = useState<string | null>(null);

    const goHome = () => navigate('/');
    const goToCustomerLogin = onGetStarted || (() => navigate('/customer/login'));
    const goToDriverLogin = onDriverPartner || (() => navigate('/driver/login'));

    const handleCopy = (num: string) => {
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(num).catch(() => {});
        }
        setCopiedNumber(num);
        setTimeout(() => {
            setCopiedNumber((prev) => (prev === num ? null : prev));
        }, 2000);
    };

    return (
        <div className="flex flex-col min-h-screen bg-white text-black font-sans selection:bg-[#0B192C] selection:text-white overflow-x-hidden">
            <PublicHeader
                activePage="taxi"
                currentUser={currentUser}
                onGetStarted={goToCustomerLogin}
                onDriverPartner={goToDriverLogin}
            />

            <main className="flex-grow">
                {/* Clean Hero Section with Taxi Image & Important Number Display */}
                <section className="bg-white px-4 sm:px-6 md:px-12 py-8 sm:py-10 md:py-12">
                    <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-7 lg:gap-10">
                        {/* Left Column */}
                        <div className="flex-1 w-full space-y-4 sm:space-y-5 text-center lg:text-left">
                            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-sky-700 bg-sky-50 border border-sky-200/80 px-3.5 py-1 rounded-full">
                                24/7 Taxi Service
                            </span>

                            <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-semibold leading-[1.12] tracking-tighter text-[#0B192C]">
                                If You Need Taxi Service, Contact This Number
                            </h1>

                            <p className="text-sm sm:text-base text-gray-600 leading-relaxed max-w-lg mx-auto lg:mx-0">
                                Book clean, reliable cabs for city rides, airport transfers, and outstation trips anytime.
                            </p>

                            {/* Neat Important Number Card */}
                            <div className="bg-[#F8FBFF] border border-sky-200/80 rounded-2xl p-4 sm:p-6 text-left shadow-xs">
                                <div className="mb-4 pb-3 border-b border-sky-100">
                                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B192C]">
                                        Important Taxi Helpline (Toll Free · 24/7)
                                    </span>
                                </div>

                                <div className="divide-y divide-sky-100">
                                    {HELPLINE_NUMBERS.map((item) => (
                                        <div
                                            key={item.number}
                                            className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                        >
                                            <div>
                                                <div className="text-[11px] font-medium text-gray-500">
                                                    {item.label}
                                                </div>
                                                <a
                                                    href={`tel:${item.number}`}
                                                    className="text-xl sm:text-2xl lg:text-[28px] font-extrabold tracking-wide text-[#0B192C] hover:text-sky-700 transition-colors"
                                                >
                                                    {item.display}
                                                </a>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopy(item.number)}
                                                    className="flex-1 sm:flex-initial px-3.5 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 transition-colors cursor-pointer"
                                                >
                                                    {copiedNumber === item.number ? 'Copied' : 'Copy'}
                                                </button>
                                                <a
                                                    href={`tel:${item.number}`}
                                                    className="flex-1 sm:flex-initial text-center px-4 py-2 rounded-lg bg-[#0B192C] hover:bg-[#1E3E62] text-white text-xs font-bold uppercase tracking-wider transition-colors"
                                                >
                                                    Call
                                                </a>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Clean CTA Buttons */}
                            <div className="flex flex-col sm:flex-row gap-3 pt-1 justify-center lg:justify-start">
                                <a
                                    href="tel:9945688814"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0B192C] hover:bg-[#1E3E62] text-white px-7 py-3.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all shadow-md"
                                >
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                                    </svg>
                                    Call Now
                                </a>
                                <a
                                    href="https://wa.me/918884555776?text=Hi%2C%20I%20need%20a%20taxi%20service."
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-7 py-3.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all shadow-md"
                                >
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                                    </svg>
                                    WhatsApp Taxi Desk
                                </a>
                            </div>
                        </div>

                        {/* Right Column: Clean Taxi Image */}
                        <div className="flex-1 w-full max-w-xl">
                            <div className="rounded-2xl overflow-hidden border border-gray-200/80 shadow-xl bg-[#F4F7FA]">
                                <img
                                    src="/assets/images/taxi-service-hero.jpg"
                                    alt="SNP 24/7 Taxi Service"
                                    className="w-full h-[220px] sm:h-[340px] lg:h-[400px] object-cover"
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* Branch Helplines */}
                <section className="bg-gray-50 px-4 sm:px-6 md:px-12 py-8 sm:py-10 md:py-12 border-y border-gray-100">
                    <div className="max-w-6xl mx-auto">
                        <div className="mb-6">
                            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#0B192C]">
                                Branch Contact Numbers
                            </h2>
                            <p className="text-sm text-gray-600 mt-1.5">
                                Call your nearest branch office directly for local or outstation cab booking.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                            {BRANCH_NUMBERS.map((item) => (
                                <div
                                    key={item.number}
                                    className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/90 shadow-2xs flex flex-col justify-between gap-4 sm:gap-5"
                                >
                                    <div>
                                        <div className="text-xs font-bold uppercase tracking-wider text-sky-700 mb-1.5">
                                            {item.branch}
                                        </div>
                                        <a
                                            href={`tel:${item.number}`}
                                            className="text-xl sm:text-2xl font-extrabold tracking-wide text-[#0B192C] hover:text-sky-700 transition-colors"
                                        >
                                            {item.display}
                                        </a>
                                        <p className="text-xs text-gray-500 mt-1">{item.note}</p>
                                    </div>
                                    <div className="flex items-center gap-2.5 pt-3 border-t border-gray-100">
                                        <a
                                            href={`tel:${item.number}`}
                                            className="flex-1 text-center bg-[#0B192C] hover:bg-[#1E3E62] text-white text-xs font-bold uppercase tracking-wider py-2.5 rounded-lg transition-colors"
                                        >
                                            Call Now
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => handleCopy(item.number)}
                                            className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                                        >
                                            {copiedNumber === item.number ? 'Copied' : 'Copy'}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Taxi Services Overview */}
                <section className="bg-white px-4 sm:px-6 md:px-12 py-8 sm:py-10 md:py-12">
                    <div className="max-w-6xl mx-auto">
                        <div className="mb-6">
                            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#0B192C]">
                                Taxi Services We Offer
                            </h2>
                            <p className="text-sm text-gray-600 mt-1.5">
                                Clean sedans, SUVs, and MPVs with verified drivers ready whenever you call.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
                            <div className="bg-[#FAFAFA] p-6 sm:p-7 rounded-2xl border border-gray-200/80">
                                <div className="w-11 h-11 bg-[#0B192C] text-cyan-300 rounded-xl flex items-center justify-center mb-5">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
                                        <circle cx="7" cy="17" r="2" />
                                        <path d="M9 17h6" />
                                        <circle cx="17" cy="17" r="2" />
                                    </svg>
                                </div>
                                <h3 className="text-lg font-bold text-[#0B192C] mb-2">City &amp; Hourly Taxi</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">
                                    Point-to-point city rides and hourly packages for office travel, shopping, and daily errands.
                                </p>
                            </div>

                            <div className="bg-[#FAFAFA] p-6 sm:p-7 rounded-2xl border border-gray-200/80">
                                <div className="w-11 h-11 bg-[#0B192C] text-cyan-300 rounded-xl flex items-center justify-center mb-5">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
                                    </svg>
                                </div>
                                <h3 className="text-lg font-bold text-[#0B192C] mb-2">Airport Transfers</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">
                                    Punctual airport pickups and drops with 24/7 dispatch for early morning and late-night flights.
                                </p>
                            </div>

                            <div className="bg-[#FAFAFA] p-6 sm:p-7 rounded-2xl border border-gray-200/80">
                                <div className="w-11 h-11 bg-[#0B192C] text-cyan-300 rounded-xl flex items-center justify-center mb-5">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <circle cx="12" cy="12" r="10" />
                                        <polyline points="12 6 12 12 16 14" />
                                    </svg>
                                </div>
                                <h3 className="text-lg font-bold text-[#0B192C] mb-2">Outstation Cabs</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">
                                    One-way drops and multi-day round trips with experienced highway drivers and upfront rates.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="bg-[#0B192C] text-white px-4 sm:px-6 md:px-12 pt-8 pb-6 border-t border-white/10">
                <div className="max-w-6xl mx-auto">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b border-white/10">
                        <div>
                            <img src="/makecallsnp-logo.png" alt="MAKE CALL SNP" className="h-8 sm:h-9 w-auto object-contain mb-3" />
                            <div className="text-sm font-bold mb-2">SNPNBC Consultant and Manpower Services</div>
                            <p className="text-xs text-gray-400 leading-relaxed">
                                No.21/A, Kengeri Main Road, Near Manthri Alpine Apartment, Channasandra, Bengaluru - 560098
                            </p>
                        </div>
                        <div>
                            <h4 className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-3">Quick Links</h4>
                            <ul className="space-y-2 text-xs text-gray-300">
                                <li><button onClick={goHome} className="hover:text-white transition-colors cursor-pointer">Home</button></li>
                                <li><button onClick={goToCustomerLogin} className="hover:text-white transition-colors cursor-pointer">Customer Login</button></li>
                                <li><button onClick={goToDriverLogin} className="hover:text-white transition-colors cursor-pointer">Partner Portal</button></li>
                                <li><button onClick={() => navigate('/support')} className="hover:text-white transition-colors cursor-pointer">Support</button></li>
                                <li><a href="/privacy" className="hover:text-white transition-colors">Privacy Policy</a></li>
                                <li><a href="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</a></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-3">24/7 Taxi Helpline</h4>
                            <div className="space-y-2 text-sm font-bold">
                                <div>
                                    <a href="tel:9945688814" className="text-cyan-300 hover:text-white transition-colors">9945688814</a>
                                    <span className="mx-2 text-white/30">/</span>
                                    <a href="tel:9945688815" className="text-cyan-300 hover:text-white transition-colors">9945688815</a>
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

export default TaxiService;
