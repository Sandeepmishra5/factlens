"use client";

import Link from "next/link";
import { useState } from "react";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/solid";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="bg-gray-900 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex-shrink-0">
            <Link href="/" className="text-2xl font-bold text-blue-400">
              FactLens
            </Link>
          </div>

          {/* Desktop links */}
          <div className="hidden sm:flex space-x-8">
            <Link href="/" className="text-gray-300 hover:text-blue-400 px-3 py-2 font-medium transition-colors">
              Home
            </Link>
            <Link href="/how-it-works" className="text-gray-300 hover:text-blue-400 px-3 py-2 font-medium transition-colors">
              How It Works
            </Link>
            <Link
              href="/analyze"
              className="bg-blue-600 text-white px-4 py-2 rounded-md font-medium hover:bg-blue-700 transition-colors"
            >
              Analyze Content
            </Link>
          </div>

          {/* Mobile burger */}
          <div className="sm:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white"
              aria-label="Menu"
            >
              {isOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <div className="sm:hidden bg-gray-800 border-t border-gray-700 px-4 py-2 space-y-1">
          <Link href="/" className="block text-gray-300 hover:text-blue-400 py-2 font-medium">Home</Link>
          <Link href="/how-it-works" className="block text-gray-300 hover:text-blue-400 py-2 font-medium">How It Works</Link>
          <Link href="/analyze" className="block text-blue-400 hover:text-blue-300 py-2 font-medium">Analyze Content</Link>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
