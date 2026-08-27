'use client';

import React from 'react';
import ProductDetailHeader from '@/components/product/ProductDetailHeader';
import Footer from '@/components/layout/Footer';

export default function TermsAndConditionsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <ProductDetailHeader />

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-purple-600 to-indigo-700 text-white py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl font-bold mb-4">Terms & Conditions</h1>
            <p className="text-xl text-purple-100">
              Please read these terms and conditions carefully before using our services.
            </p>
          </div>
        </div>
      </section>

      {/* Terms & Conditions Content */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="rounded-lg bg-white p-5 text-black opacity-100 shadow-lg sm:p-8">
              <div className="prose prose-lg max-w-none text-black opacity-100 [&_h2]:text-black [&_h3]:text-black [&_h4]:text-black [&_li]:text-black/90 [&_p]:text-black/90">
                <h2 className="text-2xl font-bold mb-4">Terms & Conditions</h2>
                <p className="mb-6">
                  Welcome to Nasa Nepal. These Terms & Conditions govern your use of our website, 
                  services, and products. By accessing or using Nasa Nepal, you agree to be bound 
                  by these terms.
                </p>

                <div className="bg-purple-50 border-l-4 border-purple-500 p-4 mb-6">
                  <p className="font-semibold text-purple-800">
                    <strong>Last Updated:</strong> {new Date().toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                </div>

                <h2 className="text-2xl font-bold mb-4 mt-8">1. Acceptance of Terms</h2>
                <p className="mb-6">
                  By accessing and using Nasa Nepal, you accept and agree to be bound by the terms 
                  and provision of this agreement. If you do not agree to abide by the above, please 
                  do not use this service.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">2. User Accounts</h2>
                
                <h3 className="text-xl font-semibold mb-3 mt-6">2.1 Account Registration</h3>
                <p className="mb-4">
                  To access certain features of our website, you must register for an account. When you 
                  register, you agree to:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Provide accurate, current, and complete information</li>
                  <li>Maintain and update your account information</li>
                  <li>Keep your password secure and confidential</li>
                  <li>Accept responsibility for all activities under your account</li>
                  <li>Notify us immediately of any unauthorized use</li>
                </ul>

                <h3 className="text-xl font-semibold mb-3 mt-6">2.2 Account Termination</h3>
                <p className="mb-6">
                  We reserve the right to suspend or terminate your account at our sole discretion, 
                  without notice, for conduct that we believe violates these terms or is harmful 
                  to other users, us, or third parties, or for any other reason.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">3. Products and Services</h2>
                
                <h3 className="text-xl font-semibold mb-3 mt-6">3.1 Product Information</h3>
                <p className="mb-4">
                  We strive to be as accurate as possible in the descriptions of our products. However, 
                  we do not warrant that product descriptions, colors, information, or other content 
                  of the website are accurate, complete, reliable, current, or error-free.
                </p>

                <h3 className="text-xl font-semibold mb-3 mt-6">3.2 Pricing</h3>
                <p className="mb-4">
                  All prices are displayed in Nepalese Rupees (NPR) and are inclusive of applicable taxes 
                  unless otherwise stated. We reserve the right to modify prices at any time without 
                  prior notice.
                </p>

                <h3 className="text-xl font-semibold mb-3 mt-6">3.3 Product Availability</h3>
                <p className="mb-6">
                  Product availability is not guaranteed. We reserve the right to discontinue any 
                  products at any time. If an order is placed for a product that is out of stock, 
                  we will notify you and provide options including cancellation or substitution.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">4. Orders and Payment</h2>
                
                <h3 className="text-xl font-semibold mb-3 mt-6">4.1 Order Acceptance</h3>
                <p className="mb-4">
                  Your receipt of an electronic order confirmation does not signify our acceptance 
                  of your order. We reserve the right at any time after receipt of your order to 
                  accept or decline your order for any reason.
                </p>

                <h3 className="text-xl font-semibold mb-3 mt-6">4.2 Payment Methods</h3>
                <p className="mb-4">
                  We accept various payment methods including credit/debit cards, digital wallets, 
                  and cash on delivery. All payment information is encrypted and processed securely 
                  through third-party payment gateways.
                </p>

                <h3 className="text-xl font-semibold mb-3 mt-6">4.3 Billing and Payment</h3>
                <p className="mb-6">
                  You agree to provide current, complete, and accurate purchase and account 
                  information for all purchases made at our store. You agree to promptly update 
                  your account and other information, including your email address and credit card 
                    numbers and expiration dates, so that we can complete your transactions and 
                    contact you as needed.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">5. Shipping and Delivery</h2>
                
                <h3 className="text-xl font-semibold mb-3 mt-6">5.1 Shipping</h3>
                <p className="mb-4">
                  We ship to addresses within Nepal. Shipping times and costs vary based on your 
                  location and the shipping method selected. Estimated delivery times are not 
                  guaranteed.
                </p>

                <h3 className="text-xl font-semibold mb-3 mt-6">5.2 Risk of Loss</h3>
                <p className="mb-6">
                  All items purchased from Nasa Nepal are made pursuant to a shipment contract. 
                  This means that the risk of loss and title for such items pass to you upon our 
                  delivery to the shipping carrier.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">6. Returns and Refunds</h2>
                <p className="mb-4">
                  Please refer to our Return Policy for detailed information about returns, exchanges, 
                  and refunds. By placing an order, you acknowledge and agree to our return policy.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">7. Intellectual Property</h2>
                
                <h3 className="text-xl font-semibold mb-3 mt-6">7.1 Website Content</h3>
                <p className="mb-4">
                  The content of the Nasa Nepal website, including but not limited to text, graphics, 
                  images, logos, icons, and software, is the property of Nasa Nepal or its content 
                  suppliers and is protected by international copyright laws.
                </p>

                <h3 className="text-xl font-semibold mb-3 mt-6">7.2 Limited License</h3>
                <p className="mb-6">
                  We grant you a limited, non-exclusive, non-transferable, and revocable license 
                  to access and use our website strictly in accordance with these terms for the 
                  purpose of shopping for personal items.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">8. User Conduct</h2>
                <p className="mb-4">You agree not to:</p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Use the website for any illegal or unauthorized purpose</li>
                  <li>Modify, copy, distribute, transmit, display, perform, reproduce, publish, 
                    license, create derivative works from, transfer, or sell any information</li>
                  <li>Use any robot, spider, scraper, or other automated means to access the website</li>
                  <li>Attempt to gain unauthorized access to any portion of the website</li>
                  <li>Interfere with or disrupt the website or servers</li>
                  <li>Post or transmit any content that is unlawful, harmful, threatening, abusive, 
                    harassing, defamatory, vulgar, obscene, or otherwise objectionable</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4 mt-8">9. Privacy</h2>
                <p className="mb-6">
                  Your privacy is important to us. Please review our Privacy Policy, which also 
                  governs your use of the website, to understand our practices.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">10. Disclaimer of Warranties</h2>
                <p className="mb-6">
                  The website and its contents are provided on an "as is" and "as available" basis. 
                  We make no representations or warranties of any kind, express or implied, as to the 
                  operation of the website or the information, content, materials, or products 
                  included on this website.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">11. Limitation of Liability</h2>
                <p className="mb-6">
                  In no event shall Nasa Nepal, our directors, employees, partners, agents, 
                  suppliers, or affiliates be liable for any indirect, incidental, special, 
                  consequential, or punitive damages, including without limitation, loss of profits, 
                  data, use, goodwill, or other intangible losses, resulting from your use of the 
                  website.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">12. Indemnification</h2>
                <p className="mb-6">
                  You agree to indemnify, defend, and hold harmless Nasa Nepal and our parent, 
                  subsidiaries, affiliates, partners, officers, directors, agents, contractors, 
                  licensors, service providers, subcontractors, suppliers, interns, and employees, 
                  from any claim or demand, including reasonable attorneys' fees, made by any 
                  third-party due to or arising out of your breach of these Terms or the documents 
                  they incorporate by reference.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">13. Governing Law</h2>
                <p className="mb-6">
                  These terms and any separate agreements whereby we provide you services shall be 
                  governed by and construed in accordance with the laws of Nepal.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">14. Changes to Terms</h2>
                <p className="mb-6">
                  We reserve the right, at our sole discretion, to update, change or replace any 
                  part of these Terms by posting updates and changes to our website. It is your 
                  responsibility to check our website periodically for changes.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">15. Contact Information</h2>
                <p className="mb-4">
                  Questions about the Terms & Conditions should be sent to us at:
                </p>
                <div className="bg-gray-50 p-4 rounded-lg mb-6">
                  <p className="mb-2"><strong>Email:</strong> legal@Nasa nepal.com</p>
                  <p className="mb-2"><strong>Phone:</strong> +977-01-1234567</p>
                  <p className="mb-2"><strong>Address:</strong> Kathmandu, Nepal</p>
                  <p><strong>Website:</strong> www.Nasa nepal.com</p>
                </div>

                <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mt-8">
                  <p className="font-semibold text-yellow-800">
                    <strong>Important Notice:</strong> By using Nasa Nepal, you acknowledge that you have 
                    read, understood, and agree to be bound by these Terms & Conditions.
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
