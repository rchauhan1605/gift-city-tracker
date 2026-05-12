// components/MicroToast.js
import { useState, useEffect } from 'react';

export default function MicroToast() {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const handleToast = (e) => {
      const { message } = e.detail;
      setToast(message);
      
      const timer = setTimeout(() => {
        setToast(null);
      }, 2000);

      return () => clearTimeout(timer);
    };

    window.addEventListener('gcf-toast', handleToast);
    return () => window.removeEventListener('gcf-toast', handleToast);
  }, []);

  if (!toast) return null;

  return (
    <div 
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[20000] px-6 py-3 rounded-full shadow-2xl font-bold flex items-center gap-3 whitespace-nowrap"
      style={{ 
        backgroundColor: '#C5A059', 
        color: '#060E1F',
        animation: 'gcfToastIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) both'
      }}
    >
      <span>{toast}</span>
      <style>{`
        @keyframes gcfToastIn {
          0% { opacity: 0; transform: translate(-50%, 20px); }
          100% { opacity: 1; transform: translate(-50%, 0); }
        }
      `}</style>
    </div>
  );
}
