import React from 'react';
import { useNavigate } from 'react-router-dom';

interface PublicFooterProps {
    onDriverPartner?: () => void;
}

const PublicFooter: React.FC<PublicFooterProps> = ({ onDriverPartner }) => {
    const navigate = useNavigate();
    const goToDriverLogin = onDriverPartner || (() => navigate('/driver/login'));

    return (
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
                                    <a href="tel:8884547768" className="hover:text-cyan-300 transition-colors">8884547768</a>
                                    <span className="mx-1.5 text-sky-400/60">/</span>
                                    <a href="tel:8884557768" className="hover:text-cyan-300 transition-colors">8884557768</a>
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
    );
};

export default PublicFooter;
