import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PublicHeader from '../components/PublicHeader';
import { User } from '../types';

interface SupportPageProps {
    currentUser?: User | null;
    onGetStarted?: () => void;
    onDriverPartner?: () => void;
}

const TOLL_FREE_NUMBERS = [
    {
        label: 'Primary Helpline',
        display: '99456 88814',
        number: '8884547768',
    },
    {
        label: 'Alternate Helpline',
        display: '99456 88815',
        number: '8884557768',
    },
];

const BRANCHES = [
    {
        name: 'Vijaynagar Branch',
        display: '88845 55776',
        number: '8884555776',
        type: 'Calls & WhatsApp Support',
        whatsapp: 'https://wa.me/918884555776',
    },
    {
        name: 'Rajarajeshwarinagar Branch',
        display: '88845 55775',
        number: '8884555775',
        type: 'Branch Dispatch & Customer Desk',
    },
    {
        name: 'Mysore Branch',
        display: '88847 74990',
        number: '8884774990',
        type: 'Mysore & Outstation Support',
    },
    {
        name: 'Grievance Officer Desk',
        display: '88845 47768',
        number: '8884547768',
        tel: '+918884547768',
        type: 'Privacy & Formal Grievances',
    },
];

const SupportPage: React.FC<SupportPageProps> = ({ currentUser = null, onGetStarted, onDriverPartner }) => {
    const navigate = useNavigate();
    const [copiedNumber, setCopiedNumber] = useState<string | null>(null);

    const goHome = () => navigate('/');
    const goToCustomerLogin = onGetStarted || (() => navigate('/customer/login'));
    const goToDriverLogin = onDriverPartner || (() => navigate('/driver/login'));

    const handleCopy = (num: string) => {
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(num).catch(() => { });
        }
        setCopiedNumber(num);
        setTimeout(() => {
            setCopiedNumber((prev) => (prev === num ? null : prev));
        }, 2000);
    };

    return (
        <div className="flex flex-col min-h-screen bg-white text-black font-sans selection:bg-[#0B192C] selection:text-white overflow-x-clip">
            <PublicHeader
                activePage="support"
                currentUser={currentUser}
                onGetStarted={goToCustomerLogin}
                onDriverPartner={goToDriverLogin}
            />

            <main className="flex-grow">
                {/* Clean Hero & 24/7 Helpline Card */}
                <section className="bg-white px-4 sm:px-6 md:px-12 py-8 sm:py-10 md:py-12 border-b border-gray-100">
                    <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-7 lg:gap-10">
                        {/* Left Column */}
                        <div className="flex-1 w-full space-y-4 text-center lg:text-left">
                            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-sky-700 bg-sky-50 border border-sky-200/80 px-3.5 py-1 rounded-full">
                                24/7 Support Center
                            </span>

                            <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-semibold leading-[1.12] tracking-tighter text-[#0B192C]">
                                Customer, Driver &amp; Branch Support
                            </h1>

                            <p className="text-sm sm:text-base text-gray-600 leading-relaxed max-w-lg mx-auto lg:mx-0">
                                Reach SNPNBC Consultant and Manpower Services anytime for acting driver bookings, taxi dispatch, or branch assistance.
                            </p>

                            <div className="flex flex-col sm:flex-row gap-3 pt-1 justify-center lg:justify-start">
                                <a
                                    href="tel:8884547768"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0B192C] hover:bg-[#1E3E62] text-white px-7 py-3.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all shadow-md"
                                >
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                                    </svg>
                                    Call 8884547768
                                </a>
                                <a
                                    href="https://wa.me/918884555776"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-7 py-3.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all shadow-md"
                                >
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                                    </svg>
                                    WhatsApp Support
                                </a>
                            </div>
                        </div>

                        {/* Right Column: Neat Light Toll-Free Card */}
                        <div className="flex-1 w-full max-w-xl">
                            <div className="bg-[#F8FBFF] border border-sky-200/80 rounded-2xl p-5 sm:p-6 text-left shadow-xs">
                                <div className="mb-4 pb-3 border-b border-sky-100">
                                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B192C]">
                                        24/7 Toll-Free Support Helpline
                                    </span>
                                </div>

                                <div className="divide-y divide-sky-100">
                                    {TOLL_FREE_NUMBERS.map((item) => (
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
                        </div>
                    </div>
                </section>

                {/* Head Office & Branch Helplines */}
                <section className="bg-gray-50 px-4 sm:px-6 md:px-12 py-8 sm:py-10 md:py-12 border-b border-gray-100">
                    <div className="max-w-6xl mx-auto">
                        <div className="mb-6">
                            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#0B192C]">
                                Head Office &amp; Branch Helplines
                            </h2>
                            <p className="text-sm text-gray-600 mt-1.5">
                                Visit our head office or call the branch nearest to you.
                            </p>
                        </div>

                        {/* Head Office Card */}
                        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/90 shadow-2xs mb-5 sm:mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="space-y-1.5">
                                <span className="inline-block text-[10px] font-bold uppercase tracking-[0.16em] bg-sky-50 text-sky-800 border border-sky-200/70 px-3 py-1 rounded-full">
                                    Registered Head Office
                                </span>
                                <h3 className="text-lg sm:text-xl font-bold text-[#0B192C]">
                                    SNPNBC Consultant and Manpower Services
                                </h3>
                                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                                    No.21/A, Kengeri Main Road, Near Manthri Alpine Apartment, Channasandra, Bengaluru - 560098
                                </p>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
                                <a
                                    href="tel:8884547768"
                                    className="bg-[#0B192C] hover:bg-[#1E3E62] text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-lg text-center transition-colors"
                                >
                                    Call 8884547768
                                </a>
                                <a
                                    href="tel:8884557768"
                                    className="bg-gray-100 hover:bg-gray-200 text-[#0B192C] text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-lg text-center transition-colors"
                                >
                                    Call 8884557768
                                </a>
                            </div>
                        </div>

                        {/* Branch Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                            {BRANCHES.map((branch) => (
                                <div
                                    key={branch.name}
                                    className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/90 shadow-2xs flex flex-col justify-between gap-4"
                                >
                                    <div>
                                        <div className="text-xs font-bold uppercase tracking-wider text-sky-700 mb-1.5">
                                            {branch.name}
                                        </div>
                                        <a
                                            href={`tel:${branch.tel || branch.number}`}
                                            className="text-xl sm:text-2xl font-extrabold tracking-wide text-[#0B192C] hover:text-sky-700 transition-colors"
                                        >
                                            {branch.display}
                                        </a>
                                        <p className="text-xs text-gray-500 mt-1">{branch.type}</p>
                                    </div>
                                    <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                                        <a
                                            href={`tel:${branch.tel || branch.number}`}
                                            className="flex-1 text-center bg-[#0B192C] hover:bg-[#1E3E62] text-white text-xs font-bold uppercase tracking-wider py-2.5 rounded-lg transition-colors"
                                        >
                                            Call
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => handleCopy(branch.number)}
                                            className="px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                                        >
                                            {copiedNumber === branch.number ? 'Copied' : 'Copy'}
                                        </button>
                                        {branch.whatsapp && (
                                            <a
                                                href={branch.whatsapp}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors"
                                            >
                                                WA
                                            </a>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Portals, Services & Policies */}
                <section className="bg-white px-4 sm:px-6 md:px-12 py-8 sm:py-10 md:py-12">
                    <div className="max-w-6xl mx-auto">
                        <div className="mb-6">
                            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#0B192C]">
                                Portals, Services &amp; Policies
                            </h2>
                            <p className="text-sm text-gray-600 mt-1.5">
                                Quick access to customer booking, driver onboarding, and policy pages.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="bg-[#FAFAFA] rounded-2xl p-6 border border-gray-200/80 flex flex-col justify-between gap-4">
                                <div>
                                    <h3 className="text-lg font-bold text-[#0B192C] mb-2">Customer &amp; Trip Support</h3>
                                    <p className="text-sm text-gray-600 leading-relaxed">
                                        Book an acting driver, check trip status, or request taxi dispatch.
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-4">
                                    <button onClick={goToCustomerLogin} className="text-xs font-extrabold uppercase tracking-wider text-sky-700 hover:text-[#0B192C] cursor-pointer">
                                        Customer Login →
                                    </button>
                                    <button onClick={() => navigate('/taxi-service')} className="text-xs font-extrabold uppercase tracking-wider text-sky-700 hover:text-[#0B192C] cursor-pointer">
                                        Taxi Service →
                                    </button>
                                </div>
                            </div>

                            <div className="bg-[#FAFAFA] rounded-2xl p-6 border border-gray-200/80 flex flex-col justify-between gap-4">
                                <div>
                                    <h3 className="text-lg font-bold text-[#0B192C] mb-2">Driver Partner Support</h3>
                                    <p className="text-sm text-gray-600 leading-relaxed">
                                        Access the driver partner portal or submit a new driver application online.
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-4">
                                    <button onClick={goToDriverLogin} className="text-xs font-extrabold uppercase tracking-wider text-sky-700 hover:text-[#0B192C] cursor-pointer">
                                        Partner Portal →
                                    </button>
                                    <a href="https://snpnbc.luisant.in/" target="_blank" rel="noopener noreferrer" className="text-xs font-extrabold uppercase tracking-wider text-sky-700 hover:text-[#0B192C]">
                                        Driver Application →
                                    </a>
                                </div>
                            </div>

                            <div className="bg-[#FAFAFA] rounded-2xl p-6 border border-gray-200/80 flex flex-col justify-between gap-4">
                                <div>
                                    <h3 className="text-lg font-bold text-[#0B192C] mb-2">Policies &amp; Compliance</h3>
                                    <p className="text-sm text-gray-600 leading-relaxed">
                                        Review our privacy practices, WhatsApp consent, and terms of service.
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-4">
                                    <a href="/privacy" className="text-xs font-extrabold uppercase tracking-wider text-sky-700 hover:text-[#0B192C]">
                                        Privacy Policy →
                                    </a>
                                    <a href="/terms" className="text-xs font-extrabold uppercase tracking-wider text-sky-700 hover:text-[#0B192C]">
                                        Terms &amp; Conditions →
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="bg-[#0B192C] text-white px-4 sm:px-6 md:px-12 pt-8 pb-6 border-t border-white/10">
                <div className="max-w-6xl mx-auto">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 pb-6 border-b border-white/10">
                        <div>
                            <img src="/snp-logo-2-light.png" alt="MAKE CALL SNP" className="h-8 sm:h-9 w-auto object-contain mb-3" />
                            <div className="text-sm font-bold mb-1">SNPNBC Consultant and Manpower Services</div>
                            <p className="text-xs text-gray-400 leading-relaxed">
                                No.21/A, Kengeri Main Road, Near Manthri Alpine Apartment, Channasandra, Bengaluru - 560098
                            </p>
                        </div>
                        <div className="flex items-center gap-4">
                            <a href="https://www.facebook.com/share/18P8cPUbxU/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white transition-colors" aria-label="Facebook">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                            </a>
                            <a href="https://www.instagram.com/snp_tours_and_travels?hvrq=MTNtMjk2anMzbXpwOA%3D%3D&utm_source=qr" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white transition-colors" aria-label="Instagram">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" /></svg>
                            </a>
                            <a href="https://wa.me/918884555776" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white transition-colors" aria-label="WhatsApp">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
                            </a>
                            <a href="https://www.youtube.com/@snpck7383" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white transition-colors" aria-label="YouTube">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" /></svg>
                            </a>
                            <a href="https://x.com/snpnbc?s=21" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white transition-colors" aria-label="X">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z" /></svg>
                            </a>
                            <a href="https://www.linkedin.com/in/snpnbc-consultant-and-manpower-services-god-8591883b4?utm_source=share_via&utm_content=profile&utm_medium=member_ios" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white transition-colors" aria-label="LinkedIn">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                            </a>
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

export default SupportPage;
