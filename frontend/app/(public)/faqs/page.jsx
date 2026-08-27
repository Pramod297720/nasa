'use client';

import React, { useState } from 'react';
import ProductDetailHeader from '@/components/product/ProductDetailHeader';
import Footer from '@/components/layout/Footer';

export default function FAQsPage() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [expandedItems, setExpandedItems] = useState(new Set());

  const categories = [
    { id: 'all', name: 'All Categories', icon: '📚' },
    { id: 'general', name: 'General', icon: '🌟' },
    { id: 'orders', name: 'Orders', icon: '📦' },
    { id: 'payments', name: 'Payments', icon: '💳' },
    { id: 'shipping', name: 'Shipping', icon: '🚚' },
    { id: 'returns', name: 'Returns', icon: '🔄' },
    { id: 'account', name: 'Account', icon: '👤' },
  ];

  const faqs = [
    {
      id: 1,
      category: 'general',
      question: 'What is Nasa Nepal?',
      answer: 'Nasa Nepal is Nepal\'s leading e-commerce platform that connects buyers and sellers across the country. We offer a wide range of products from electronics to fashion, home goods, and more, all with secure payment options and reliable delivery services.'
    },
    {
      id: 2,
      category: 'general',
      question: 'How do I create an account?',
      answer: 'Creating an account is easy! Click on the "Sign Up" button at the top of our website, fill in your details including name, email, and password, and verify your email address. You can also sign up using your Google or Facebook account for faster registration.'
    },
    {
      id: 3,
      category: 'orders',
      question: 'How do I place an order?',
      answer: 'Browse our products, select the items you want, add them to your cart, proceed to checkout, enter your shipping details, choose a payment method, and confirm your order. You\'ll receive an order confirmation email with all the details.'
    },
    {
      id: 4,
      category: 'orders',
      question: 'Can I cancel or modify my order?',
      answer: 'Yes, you can cancel or modify your order within 2 hours of placing it. After that, the order enters our processing phase and cannot be changed. To cancel, go to "My Orders" in your account and select the order you want to cancel.'
    },
    {
      id: 5,
      category: 'orders',
      question: 'How do I track my order?',
      answer: 'Once your order is shipped, you\'ll receive a tracking number via email. You can use this number on our website or the courier\'s website to track your package. You can also check order status in your account under "My Orders".'
    },
    {
      id: 6,
      category: 'payments',
      question: 'What payment methods do you accept?',
      answer: 'We accept various payment methods including credit/debit cards (Visa, Mastercard), digital wallets (eSewa, Khalti, IME Pay), bank transfers, and cash on delivery (COD) for eligible orders.'
    },
    {
      id: 7,
      category: 'payments',
      question: 'Is my payment information secure?',
      answer: 'Absolutely! We use industry-standard SSL encryption to protect your payment information. All transactions are processed through secure payment gateways that comply with PCI DSS standards. We never store your card details on our servers.'
    },
    {
      id: 8,
      category: 'payments',
      question: 'Can I pay in installments?',
      answer: 'Yes, we offer EMI (Equated Monthly Installment) options on select products and credit cards. Look for the EMI badge on product pages or check with our customer service for available installment plans.'
    },
    {
      id: 9,
      category: 'shipping',
      question: 'What are your delivery areas?',
      answer: 'We deliver across all major cities and towns in Nepal. Standard delivery covers Kathmandu Valley, Pokhara, Biratnagar, Birgunj, and other major urban areas. For remote locations, delivery times may vary.'
    },
    {
      id: 10,
      category: 'shipping',
      question: 'How long does delivery take?',
      answer: 'Delivery times vary by location: Kathmandu Valley (1-2 days), Major Cities (2-4 days), Other Areas (3-7 days). Express delivery options are available for urgent orders at additional cost.'
    },
    {
      id: 11,
      category: 'shipping',
      question: 'How much does shipping cost?',
      answer: 'Shipping costs depend on your location and order value. We offer free shipping on orders above Rs. 1000 within Kathmandu Valley and Rs. 2000 for other areas. Standard shipping rates start from Rs. 50-200 depending on the destination.'
    },
    {
      id: 12,
      category: 'returns',
      question: 'What is your return policy?',
      answer: 'We offer a 30-day return policy for most items. Products must be unused, in original packaging, with all tags attached. Some items like perishables, intimate apparel, and customized products cannot be returned. Please check our detailed Return Policy for more information.'
    },
    {
      id: 13,
      category: 'returns',
      question: 'How do I initiate a return?',
      answer: 'To initiate a return, go to "My Orders" in your account, select the order, click on "Return Item," and follow the instructions. You can also contact our customer service at returns@Nasa nepal.com or call +977-01-1234567.'
    },
    {
      id: 14,
      category: 'returns',
      question: 'When will I receive my refund?',
      answer: 'Once we receive and inspect your returned item, refunds are processed within 5-7 business days. The time it takes to appear in your account depends on your payment method: credit cards (5-10 days), digital wallets (3-5 days), bank transfers (7-10 days).'
    },
    {
      id: 15,
      category: 'account',
      question: 'How do I reset my password?',
      answer: 'Click on "Forgot Password" on the login page, enter your registered email address, and we\'ll send you a password reset link. Follow the instructions in the email to create a new password. If you don\'t receive the email, check your spam folder.'
    },
    {
      id: 16,
      category: 'account',
      question: 'Can I change my email address?',
      answer: 'Yes, you can update your email address in your account settings. Go to "My Profile," click on "Edit Profile," update your email address, and save the changes. You\'ll need to verify the new email address.'
    },
    {
      id: 17,
      category: 'account',
      question: 'How do I delete my account?',
      answer: 'To delete your account, contact our customer service at support@Nasa nepal.com with your account details. Please note that account deletion is permanent and cannot be undone. We\'ll process your request within 48 hours.'
    },
    {
      id: 18,
      category: 'general',
      question: 'Do you have a mobile app?',
      answer: 'Yes! Nasa Nepal mobile apps are available for both Android and iOS devices. Download our app from Google Play Store or Apple App Store for exclusive app-only deals and a better shopping experience.'
    },
    {
      id: 19,
      category: 'general',
      question: 'How can I contact customer support?',
      answer: 'You can reach our customer support team through multiple channels: Email (support@Nasa nepal.com), Phone (+977-01-1234567), Live Chat (available on our website), or Social Media (Facebook, Instagram, Twitter). Our support team is available Monday-Saturday, 9 AM to 6 PM.'
    },
    {
      id: 20,
      category: 'general',
      question: 'Do you offer gift wrapping services?',
      answer: 'Yes, we offer gift wrapping services for a small additional fee. You can select gift wrapping during checkout and add a personalized message. Gift-wrapped items are beautifully packaged and perfect for special occasions.'
    }
  ];

  const toggleExpanded = (id) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedItems(newExpanded);
  };

  const filteredFAQs = activeCategory === 'all' 
    ? faqs 
    : faqs.filter(faq => faq.category === activeCategory);

  return (
    <div className="min-h-screen bg-gray-50">
      <ProductDetailHeader />

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-teal-600 to-cyan-700 text-white py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl font-bold mb-4">Frequently Asked Questions</h1>
            <p className="text-xl text-teal-100">
              Find answers to common questions about our services
            </p>
          </div>
        </div>
      </section>

      {/* Search and Categories */}
      <section className="py-12 bg-white border-b">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            {/* Search Bar */}
            <div className="mb-8">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search FAQs..."
                  className="w-full px-4 py-3 pl-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
                <svg className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>

            {/* Category Tabs */}
            <div className="flex flex-wrap gap-2 justify-center">
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setActiveCategory(category.id)}
                  className={`px-4 py-2 rounded-full font-medium transition-colors ${
                    activeCategory === category.id
                      ? 'bg-teal-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <span className="mr-2">{category.icon}</span>
                  {category.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            {filteredFAQs.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No FAQs Found</h3>
                <p className="text-gray-600">Try selecting a different category or search for something else.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredFAQs.map((faq) => (
                  <div key={faq.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                    <button
                      onClick={() => toggleExpanded(faq.id)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
                    >
                      <h3 className="text-lg font-medium text-gray-900">{faq.question}</h3>
                      <svg
                        className={`w-5 h-5 text-gray-500 transform transition-transform ${
                          expandedItems.has(faq.id) ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {expandedItems.has(faq.id) && (
                      <div className="px-6 pb-4">
                        <div className="prose prose-sm max-w-none">
                          <p className="text-gray-600 leading-relaxed">{faq.answer}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Contact Support */}
      <section className="py-16 bg-gray-100">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-4">Still Have Questions?</h2>
            <p className="text-xl text-gray-600 mb-8">
              Can't find the answer you're looking for? Our customer support team is here to help.
            </p>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="font-semibold mb-2">Email Support</h3>
                <p className="text-gray-600 mb-4">support@Nasa nepal.com</p>
                <p className="text-sm text-gray-500">Response within 24 hours</p>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </div>
                <h3 className="font-semibold mb-2">Phone Support</h3>
                <p className="text-gray-600 mb-4">+977-01-1234567</p>
                <p className="text-sm text-gray-500">Mon-Sat: 9 AM - 6 PM</p>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <h3 className="font-semibold mb-2">Live Chat</h3>
                <p className="text-gray-600 mb-4">Available on website</p>
                <p className="text-sm text-gray-500">Mon-Sat: 9 AM - 6 PM</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
