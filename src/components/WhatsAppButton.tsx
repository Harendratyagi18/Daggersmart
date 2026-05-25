// import { MessageCircle } from "lucide-react";

const WhatsAppButton = () => {
  const companyPhone = import.meta.env.VITE_COMPANY_PHONE || '+911800123456';

  const handleWhatsAppClick = () => {
    window.open(`https://wa.me/${companyPhone}`, "_blank");
  };

  const WhatsAppIcon = (
    <svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="h-12 w-12">
      <circle cx="256" cy="256" r="256" fill="#25D366" />
      <path fill="#FFFFFF" d="M256 96c-88.4 0-160 71.6-160 160 0 28.3 7.4 55.6 21.4 79.7L96 416l83.1-21.8c23.3 12.7 49.6 19.4 76.9 19.4 88.4 0 160-71.6 160-160S344.4 96 256 96z" />
      <path fill="#25D366" d="M328.7 292.2c-4.2-2.1-24.9-12.3-28.8-13.7-3.9-1.4-6.7-2.1-9.6 2.1-2.8 4.2-11 13.7-13.5 16.5-2.5 2.8-4.9 3.2-9.1 1.1-4.2-2.1-17.7-6.5-33.8-20.7-12.5-11.1-20.9-24.7-23.4-28.9-2.5-4.2-.3-6.5 1.9-8.6 2-1.9 4.2-4.9 6.3-7.4 2.1-2.5 2.8-4.2 4.2-7 1.4-2.8.7-5.3-.3-7.4-1.1-2.1-9.6-23.1-13.2-31.7-3.5-8.4-7.1-7.3-9.6-7.4-2.5-.1-5.3-.1-8.1-.1-2.8 0-7.4 1.1-11.2 5.3-3.9 4.2-14.7 14.4-14.7 35.1 0 20.7 15.1 40.7 17.2 43.5 2.1 2.8 29.7 45.4 72.1 63.6 10.1 4.3 18 6.9 24.1 8.8 10.1 3.2 19.3 2.7 26.6 1.6 8.1-1.2 24.9-10.2 28.4-20 3.5-9.8 3.5-18.2 2.5-20-.9-1.7-3.8-2.7-8-4.8z" />
    </svg>
  );

  return (
    <button onClick={handleWhatsAppClick} aria-label="Chat on WhatsApp"
      className="fixed bottom-6 right-6 z-50 bg-[#25D366] hover:bg-[#20BD5C] text-white p-1 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110 animate-fade-in"
    >
      {/* <MessageCircle className="h-6 w-6" /> */}
      <span>{WhatsAppIcon}</span>
    </button>
  );
};

export default WhatsAppButton;
