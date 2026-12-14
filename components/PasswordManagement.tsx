import React, { useContext, useState } from 'react';
import { AppContext } from '../App';
import { UserRole, User } from '../types';
import Modal from './Modal';
import { isSmartMatch } from '../utils/searchUtils';

const PasswordManagement: React.FC = () => {
    const context = useContext(AppContext);
    if (!context) return null;

    const { users, updateInstitution, immunizationPassword, setImmunizationPassword } = context;
    const [searchTerm, setSearchTerm] = useState('');
    const [confirmationModal, setConfirmationModal] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        onConfirm: () => void;
    }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

    const institutions = users.filter(u => u.role === UserRole.INSTITUTION);
    const filteredInstitutions = institutions.filter(i => isSmartMatch(i.name, searchTerm));

    const handleResetInstitutionPin = (institution: User) => {
        setConfirmationModal({
            isOpen: true,
            title: 'Reset PIN Confirmation',
            message: `Are you sure you want to reset the PIN for "${institution.name}" to the default "123"?`,
            onConfirm: () => {
                updateInstitution({
                    ...institution,
                    pin: '123',
                    updatedAt: Date.now()
                });
                setConfirmationModal({ isOpen: false, title: '', message: '', onConfirm: () => {} });
            }
        });
    };

    const handleResetImmunizationPassword = () => {
        setConfirmationModal({
            isOpen: true,
            title: 'Reset Password Confirmation',
            message: 'Are you sure you want to reset the Immunization Dept password to "123"?',
            onConfirm: () => {
                setImmunizationPassword('123');
                setConfirmationModal({ isOpen: false, title: '', message: '', onConfirm: () => {} });
            }
        });
    };

    return (
        <div className="space-y-8 animate-fade-in">
            {confirmationModal.isOpen && (
                <Modal title={confirmationModal.title} onClose={() => setConfirmationModal({ ...confirmationModal, isOpen: false })} hideDefaultCloseButton={true}>
                    <p className="py-4 text-lg font-bold text-gray-800 dark:text-gray-200 text-center">{confirmationModal.message}</p>
                    <div className="flex justify-center gap-3 pt-4 border-t dark:border-gray-700">
                        <button onClick={() => setConfirmationModal({ ...confirmationModal, isOpen: false })} className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-300">Cancel</button>
                        <button onClick={confirmationModal.onConfirm} className="px-6 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 shadow-md">Confirm Reset</button>
                    </div>
                </Modal>
            )}

            <div className="bg-white p-6 rounded-2xl shadow-lg dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
                <h3 className="text-xl font-bold text-green-900 dark:text-green-300 mb-4 border-b pb-2 dark:border-gray-700">Immunization Dept. Access</h3>
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                    <div>
                        <p className="font-bold text-gray-700 dark:text-gray-200">Current Access Password:</p>
                        <p className="font-mono text-xl text-green-700 dark:text-green-400 font-bold tracking-wider">{immunizationPassword}</p>
                    </div>
                    <button 
                        onClick={handleResetImmunizationPassword}
                        className="px-4 py-2 bg-blue-100 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-200 font-bold transition-colors dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800"
                    >
                        Reset to "123"
                    </button>
                </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-lg dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
                <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
                    <h3 className="text-xl font-bold text-green-900 dark:text-green-300">Manage Institution PINs</h3>
                    <input 
                        type="text" 
                        placeholder="Search institution..." 
                        value={searchTerm} 
                        onChange={(e) => setSearchTerm(e.target.value)} 
                        className="input-style w-full sm:w-64 py-2 text-sm" 
                    />
                </div>

                <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-green-100 dark:bg-gray-700">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider dark:text-gray-200">Institution Name</th>
                                <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider dark:text-gray-200">Willayat</th>
                                <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider dark:text-gray-200">Current PIN</th>
                                <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider dark:text-gray-200">Action</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                            {filteredInstitutions.map((inst, idx) => (
                                <tr key={inst.id} className={idx % 2 === 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-900/50'}>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm font-bold text-gray-900 dark:text-white">{inst.name}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-center text-gray-500 dark:text-gray-400">{inst.state || '—'}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-center">
                                        <span className="px-3 py-1 inline-flex text-sm leading-5 font-bold rounded-lg bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 font-mono">
                                            {inst.pin || '123'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-center text-sm font-medium">
                                        <button 
                                            onClick={() => handleResetInstitutionPin(inst)}
                                            className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 px-4 py-1.5 rounded-lg border border-red-200 transition-colors dark:text-red-400 dark:bg-red-900/30 dark:border-red-800 dark:hover:bg-red-900/50 font-bold"
                                        >
                                            Reset
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default PasswordManagement;