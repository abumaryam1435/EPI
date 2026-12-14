
import React from 'react';
import Modal from './Modal';

interface MobileInstallModalProps {
  onClose: () => void;
}

const MobileInstallModal: React.FC<MobileInstallModalProps> = ({ onClose }) => {
  return (
    <Modal title="Install App on Your Mobile Device" onClose={onClose}>
      <div className="space-y-6 text-gray-800 text-base leading-relaxed dark:text-gray-200">
        <p>This is a Progressive Web App (PWA), which means you can install it on your home screen to work just like any other app, even without an internet connection.</p>

        <div className="p-4 bg-gray-50 border-l-4 border-gray-400 dark:bg-gray-700 dark:border-gray-600">
          <h4 className="text-xl font-semibold text-gray-800 mb-3 flex items-center dark:text-gray-100">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M7 21h10a2 2 0 002-2V5a2 0 00-2-2H7a2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
            For Android Users (Chrome Browser)
          </h4>
          <ol className="list-decimal pl-6 space-y-2 text-gray-900 mt-2 dark:text-gray-200">
            <li>Open the app in the Google Chrome browser.</li>
            <li>Tap the menu button (three vertical dots <span className="font-bold">⋮</span>) in the top corner.</li>
            <li>Select the <span className="font-bold text-green-700 dark:text-green-300">"Install app"</span> or <span className="font-bold text-green-700 dark:text-green-300">"Add to Home screen"</span> option.</li>
            <li>Follow the instructions to confirm. The app icon will appear on your home screen.</li>
          </ol>
        </div>

        <div className="p-4 bg-gray-50 border-l-4 border-gray-400 dark:bg-gray-700 dark:border-gray-600">
          <h4 className="text-xl font-semibold text-gray-800 mb-3 flex items-center dark:text-gray-100">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M7 21h10a2 2 0 002-2V5a2 0 00-2-2H7a2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
            For iPhone Users (Safari Browser)
          </h4>
          <ol className="list-decimal pl-6 space-y-2 text-gray-900 mt-2 dark:text-gray-200">
            <li>Open the app in the Safari browser.</li>
            <li>Tap the Share button (the square icon with an arrow pointing up <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 inline-block" viewBox="0 0 20 20" fill="currentColor"><path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" /></svg>) in the bottom bar.</li>
            <li>Scroll down and select the <span className="font-bold text-blue-700 dark:text-blue-400">"Add to Home Screen"</span> option.</li>
            <li>Confirm the name, then tap "Add". The app icon will appear on your home screen.</li>
          </ol>
        </div>
      </div>
    </Modal>
  );
};

export default MobileInstallModal;
