
import React, { useState } from 'react';
import { User } from '../types';
import { CartIcon, UserIcon, AILogo } from './Icon';

interface HeaderProps {
    currentUser: User | null;
    users: User[];
    onSwitchUser: (user: User) => void;
    cartItemCount: number;
}

const Header: React.FC<HeaderProps> = ({ currentUser, users, onSwitchUser, cartItemCount }) => {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    
    const handleUserSelect = (userId: string) => {
        const user = users.find(u => u.id === userId);
        if(user) {
            onSwitchUser(user);
        }
        setIsDropdownOpen(false);
    };

    return (
        <header className="bg-white dark:bg-gray-800 shadow-md sticky top-0 z-10">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center gap-3">
                        <AILogo />
                        <h1 className="text-xl font-bold text-gray-800 dark:text-white hidden sm:block">AI Recommender</h1>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <button 
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                className="flex items-center gap-2 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                            >
                                <UserIcon />
                                <span className="font-medium text-gray-700 dark:text-gray-200">{currentUser?.name}</span>
                            </button>
                            {isDropdownOpen && (
                                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-700 rounded-md shadow-lg py-1 z-20">
                                    {users.map(user => (
                                        <a
                                            key={user.id}
                                            href="#"
                                            onClick={(e) => { e.preventDefault(); handleUserSelect(user.id); }}
                                            className={`block px-4 py-2 text-sm ${currentUser?.id === user.id ? 'bg-indigo-500 text-white' : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600'}`}
                                        >
                                            {user.name}
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="relative p-2">
                             <CartIcon />
                            {cartItemCount > 0 && (
                                <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 bg-red-600 rounded-full transform translate-x-1/2 -translate-y-1/2">
                                    {cartItemCount}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
