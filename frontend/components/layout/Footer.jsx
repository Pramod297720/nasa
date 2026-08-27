'use client';

import Link from 'next/link';
import React from 'react';
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaEnvelope,
  FaArrowRight,
  FaPaperPlane,
  FaShieldAlt,
  FaHeadset,
  FaStore,
} from 'react-icons/fa';

// Logo component for Nasa Nepal
const Logo = () => (
  <div className="flex items-center space-x-2">
    <span className="text-xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
      Nasa Nepal
    </span>
  </div>
);

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gradient-to-b from-gray-900 to-gray-800 text-white relative w-full pb-6 font-['Inter']">
      {/* Decorative elements */}
      <div className="absolute inset-0 overflow-hidden opacity-10 pointer-events-none">
        <div className="absolute -top-1/2 -right-1/2 w-full h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full mix-blend-overlay filter blur-3xl"></div>
      </div>
      
      {/* Newsletter Section */}
      <div 
        className="bg-gradient-to-r from-blue-600 to-purple-600 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden"
      >
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
              Stay Updated with Nasa Nepal
            </h2>
            <p className="mt-3 max-w-2xl mx-auto text-blue-100 text-lg">
              Subscribe to our newsletter for the latest products, exclusive offers, and updates.
            </p>
            <form className="mt-8 sm:flex justify-center max-w-xl mx-auto">
              <div className="flex-1 min-w-0">
                <label htmlFor="email" className="sr-only">Email address</label>
                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  className="block w-full px-5 py-3 text-base text-gray-900 placeholder-gray-500 rounded-md border-0 focus:ring-2 focus:ring-offset-2 focus:ring-offset-blue-700 focus:ring-white focus:outline-none bg-white"
                />
              </div>
              <div className="mt-3 sm:mt-0 sm:ml-3">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center px-5 py-3 border border-transparent text-base font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-red-700 focus:ring-white transition-colors duration-200"
                >
                  Subscribe <FaPaperPlane className="ml-2" />
                </button>
              </div>
            </form>
            <p className="mt-3 text-sm text-blue-100">
              We care about your data. Read our{' '}
              <Link href="/privacy-policy" className="text-white font-medium underline hover:no-underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="relative max-w-7xl mx-auto pt-0 pb-1 sm:py-2 px-4 sm:px-6 lg:px-8">
        <div 
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6"
        >
          {/* Brand & About */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-1">
            <Logo />
            <p className="text-gray-300 text-sm leading-relaxed">
              Your trusted one-stop destination for all your shopping needs in Nepal. 
              We bring you quality products with exceptional service.
            </p>
            <div className="flex space-x-4 pt-2">
              {[
                { icon: FaFacebookF, label: 'Facebook', url: '#' },
                { icon: FaInstagram, label: 'Instagram', url: '#' },
                { icon: FaLinkedinIn, label: 'LinkedIn', url: '#' },
              ].map((social) => (
                <a
                  key={social.label}
                  href={social.url}
                  aria-label={social.label}
                  className="text-gray-400 hover:text-white transition-colors duration-300"
                >
                  <social.icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white text-lg font-semibold mb-4 flex items-center">
              <span className="w-1 h-5 bg-blue-500 mr-2 rounded-full"></span>
              Quick Links
            </h3>
            <ul className="space-y-2">
              {[
                { name: 'Home', path: '/' },
                { name: 'Products', path: '/products' },
                { name: 'Second Hand Products', path: '/second-hand-products' },
                { name: 'Services', path: '/services' },
                { name: 'About Us', path: '/about' },
                { name: 'Help & Support', path: '/help-support' },
              ].map((link) => (
                <li 
                  key={link.name}
                >
                  <Link
                    href={link.path}
                    className="text-gray-400 hover:text-white flex items-center transition-colors duration-300 group"
                  >
                    <FaArrowRight className="mr-2 text-xs opacity-0 group-hover:opacity-100 transform -translate-x-2 group-hover:translate-x-0 transition-all duration-300" />
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h3 className="text-white text-lg font-semibold mb-4 flex items-center">
              <span className="w-1 h-5 bg-blue-500 mr-2 rounded-full"></span>
              Customer Service
            </h3>
            <ul className="space-y-2">
              {[
                { name: 'Contact Admin', path: '/contact-admin', icon: FaHeadset },
                { name: 'Privacy Policy', path: '/privacy-policy', icon: FaShieldAlt },
                { name: 'Return Policy', path: '/return-policy', icon: FaStore },
                { name: 'Terms & Conditions', path: '/terms', icon: FaShieldAlt },
                { name: 'FAQs', path: '/faqs', icon: FaHeadset },
              ].map((item) => (
                <li 
                  key={item.name}
                >
                  <Link
                    href={item.path}
                    className="text-gray-400 hover:text-white flex items-center transition-colors duration-300 group"
                  >
                    <item.icon className="w-4 h-4 mr-2 text-blue-400" />
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-white text-lg font-semibold mb-4 flex items-center">
              <span className="w-1 h-5 bg-blue-500 mr-2 rounded-full"></span>
              Contact Info
            </h3>
            <ul className="space-y-4">
              {[
                {
                  icon: FaMapMarkerAlt,
                  text: 'Pokhara, Gandaki, Nepal',
                  link: 'https://maps.google.com',
                  isLink: true,
                },
                {
                  icon: FaPhoneAlt,
                  text: '+977 980-5688009',
                  link: 'tel:+9779805688009',
                  isLink: true,
                },
                {
                  icon: FaEnvelope,
                  text: 'info@Nasa nepal.com',
                  link: 'mailto:info@Nasa nepal.com',
                  isLink: true,
                },
              ].map((item, index) => (
                <li 
                  key={index}
                  className="flex items-start"
                >
                  <span className="text-blue-400 mt-1 mr-3">
                    <item.icon className="w-4 h-4" />
                  </span>
                  {item.isLink ? (
                    <a 
                      href={item.link} 
                      className="text-gray-400 hover:text-white transition-colors duration-300"
                    >
                      {item.text}
                    </a>
                  ) : (
                    <span className="text-gray-400">{item.text}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div 
        className="bg-gray-900 border-t border-gray-800 py-2 w-full relative z-10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 text-sm">
              © {currentYear} Nasa Nepal. All rights reserved.
            </p>
            <div className="mt-2 md:mt-0">
              <p className="text-gray-500 text-sm">
                Developed by:{" "}
                  Pramod Adhikari
              </p>
            </div>
          </div>
        </div>
      </div>
      {/* Bottom spacing for mobile */}
      <div className="h-8 md:hidden"></div>
    </footer>
  );
};

export default Footer;
