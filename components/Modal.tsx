
import React from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  hideDefaultCloseButton?: boolean; // New prop to hide the default close button
}

const Modal: React.FC<ModalProps> = ({ title, onClose, children, hideDefaultCloseButton = false }) => {
  return (
    <div 
      className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4" 
      aria-modal="true" 
      role="dialog"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 md:p-8 w-11/12 max-w-lg text-left max-h-[90vh] overflow-y-auto" 
        dir="ltr"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center border-b pb-3 mb-4 dark:border-gray-700">
          <h3 className="text-2xl font-bold text-green-800 dark:text-green-300">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800 transition-colors dark:text-gray-400 dark:hover:text-gray-200"
            aria-label="Close"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="text-gray-700 dark:text-gray-200">
          {children}
        </div>
        {!hideDefaultCloseButton && (
            <div className="flex justify-end mt-6 pt-4 border-t dark:border-gray-700">
                <button
                    onClick={onClose}
                    className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
                >
                    Close
                </button>
            </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
