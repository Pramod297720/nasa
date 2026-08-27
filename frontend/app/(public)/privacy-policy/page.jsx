'use client';

import React from 'react';
import ProductDetailHeader from '@/components/product/ProductDetailHeader';
import Footer from '@/components/layout/Footer';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <ProductDetailHeader />

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>
            <p className="text-xl text-blue-100">
              Your privacy is important to us. Learn how we collect, use, and protect your information.
            </p>
          </div>
        </div>
      </section>

      {/* Privacy Policy Content */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="rounded-lg bg-white p-8 text-gray-800 shadow-lg">
              <div className="prose prose-lg max-w-none text-gray-800">
                <h2 className="text-2xl font-bold mb-4">Introduction</h2>
                <p className="mb-6">
                  At Nasa Nepal, we are committed to protecting your privacy and ensuring the security of your personal information. 
                  This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our 
                  website and services.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">Information We Collect</h2>
                
                <h3 className="text-xl font-semibold mb-3 mt-6">Personal Information</h3>
                <p className="mb-4">
                  When you register an account, make a purchase, or contact us, we may collect:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Name and contact information (email, phone number, address)</li>
                  <li>Account credentials (username, password)</li>
                  <li>Payment information (processed securely through third-party payment gateways)</li>
                  <li>Shipping and billing addresses</li>
                  <li>Order history and preferences</li>
                </ul>

                <h3 className="text-xl font-semibold mb-3 mt-6">Automatically Collected Information</h3>
                <p className="mb-4">
                  We automatically collect certain information when you use our website:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>IP address and device information</li>
                  <li>Browser type and operating system</li>
                  <li>Pages visited and time spent on our site</li>
                  <li>Cookies and similar tracking technologies</li>
                  <li>Referral source and search terms</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4 mt-8">How We Use Your Information</h2>
                <p className="mb-4">We use your information to:</p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Provide and maintain our services</li>
                  <li>Process transactions and send order confirmations</li>
                  <li>Communicate with you about your orders and account</li>
                  <li>Personalize your shopping experience</li>
                  <li>Send promotional emails (with your consent)</li>
                  <li>Improve our website and services</li>
                  <li>Prevent fraud and ensure security</li>
                  <li>Comply with legal obligations</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4 mt-8">Information Sharing</h2>
                <p className="mb-4">
                  We do not sell, trade, or otherwise transfer your personal information to third parties, except:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>To trusted third-party service providers who assist in operating our website</li>
                  <li>Payment processors for transaction processing</li>
                  <li>Shipping partners for order fulfillment</li>
                  <li>When required by law or to protect our rights</li>
                  <li>In connection with a business transfer or merger</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4 mt-8">Data Security</h2>
                <p className="mb-6">
                  We implement appropriate technical and organizational measures to protect your personal information 
                  against unauthorized access, alteration, disclosure, or destruction. These include:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>SSL encryption for data transmission</li>
                  <li>Secure payment processing through PCI-compliant gateways</li>
                  <li>Regular security audits and updates</li>
                  <li>Restricted access to personal data</li>
                  <li>Employee training on data protection</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4 mt-8">Cookies and Tracking</h2>
                <p className="mb-4">
                  We use cookies and similar technologies to enhance your experience:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><strong>Essential Cookies:</strong> Required for basic website functionality</li>
                  <li><strong>Performance Cookies:</strong> Help us understand how you use our site</li>
                  <li><strong>Functional Cookies:</strong> Remember your preferences</li>
                  <li><strong>Marketing Cookies:</strong> Show relevant advertisements (with consent)</li>
                </ul>
                <p className="mb-6">
                  You can control cookies through your browser settings, but disabling certain cookies may affect website functionality.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">Your Rights</h2>
                <p className="mb-4">You have the right to:</p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Access your personal information</li>
                  <li>Correct inaccurate information</li>
                  <li>Request deletion of your personal information</li>
                  <li>Object to processing of your information</li>
                  <li>Request data portability</li>
                  <li>Withdraw consent where processing is based on consent</li>
                </ul>
                <p className="mb-6">
                  To exercise these rights, please contact us using the information provided below.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">Data Retention</h2>
                <p className="mb-6">
                  We retain your personal information only as long as necessary to fulfill the purposes for which it was 
                  collected, unless required or permitted by law to retain it longer. Retention periods may vary based on 
                  the type of information and legal requirements.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">Children&apos;s Privacy</h2>
                <p className="mb-6">
                  Our services are not intended for children under 13 years of age. We do not knowingly collect 
                  personal information from children under 13. If you believe we have collected such information, 
                  please contact us immediately.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">International Data Transfers</h2>
                <p className="mb-6">
                  Your information may be transferred to and processed in countries other than your own. We ensure 
                  appropriate safeguards are in place to protect your information in accordance with applicable data 
                  protection laws.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">Changes to This Policy</h2>
                <p className="mb-6">
                  We may update this Privacy Policy from time to time. We will notify you of any changes by posting 
                  the new policy on this page and updating the &quot;Last Updated&quot; date. Your continued use of our services 
                  after such changes constitutes acceptance of the updated policy.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">Contact Information</h2>
                <p className="mb-4">
                  If you have any questions about this Privacy Policy or our data practices, please contact us:
                </p>
                <div className="mb-6 rounded-lg bg-gray-50 p-4 text-gray-800">
                  <p className="mb-2"><strong>Email:</strong> privacy@Nasa nepal.com</p>
                  <p className="mb-2"><strong>Phone:</strong> +977 980-5688009</p>
                  <p className="mb-2"><strong>Address:</strong> Kathmandu, Nepal</p>
                  <p><strong>Website:</strong> www.Nasa nepal.com</p>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg mt-8">
                  <p className="text-sm text-gray-600">
                    <strong>Last Updated:</strong> {new Date().toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
