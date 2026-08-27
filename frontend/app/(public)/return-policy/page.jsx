'use client';

import React from 'react';
import ProductDetailHeader from '@/components/product/ProductDetailHeader';
import Footer from '@/components/layout/Footer';

export default function ReturnPolicyPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <ProductDetailHeader />

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-green-600 to-teal-700 text-white py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl font-bold mb-4">Return Policy</h1>
            <p className="text-xl text-green-100">
              Our hassle-free return policy ensures your satisfaction with every purchase.
            </p>
          </div>
        </div>
      </section>

      {/* Return Policy Content */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="rounded-lg bg-white p-5 text-black opacity-100 shadow-lg sm:p-8">
              <div className="prose prose-lg max-w-none text-black [&_h2]:text-black [&_h3]:text-black [&_h4]:text-black [&_li]:text-black/90 [&_p]:text-black/90">
                <h2 className="text-2xl font-bold mb-4">Our Return Policy</h2>
                <p className="mb-6">
                  At Nasa Nepal, we want you to be completely satisfied with your purchase. If you're not happy 
                  with your order, we're here to help. This return policy outlines the conditions and procedures 
                  for returning products.
                </p>

                <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-6">
                  <p className="font-semibold text-green-800">
                    <strong>30-Day Return Window:</strong> Most items can be returned within 30 days of delivery.
                  </p>
                </div>

                <h2 className="text-2xl font-bold mb-4 mt-8">Eligibility for Returns</h2>
                
                <h3 className="text-xl font-semibold mb-3 mt-6">Items That Can Be Returned</h3>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>New, unused items in original packaging</li>
                  <li>Items with all tags and labels intact</li>
                  <li>Products with original receipts or order confirmation</li>
                  <li>Items damaged during shipping (notify us within 48 hours)</li>
                  <li>Wrong items delivered (notify us within 7 days)</li>
                </ul>

                <h3 className="text-xl font-semibold mb-3 mt-6">Items That Cannot Be Returned</h3>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Used or worn items</li>
                  <li>Items without original packaging or tags</li>
                  <li>Perishable goods (food, flowers, etc.)</li>
                  <li>Customized or personalized items</li>
                  <li>Intimate apparel and underwear</li>
                  <li>Digital downloads and software</li>
                  <li>Gift cards and vouchers</li>
                  <li>Items marked as "Final Sale" or "Non-returnable"</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4 mt-8">Return Process</h2>
                
                <h3 className="text-xl font-semibold mb-3 mt-6">Step 1: Initiate Return</h3>
                <p className="mb-4">
                  Contact our customer service team within the return period:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Email: returns@Nasa nepal.com</li>
                  <li>Phone: +977 980-5688009</li>
                  <li>Live Chat: Available on our website</li>
                </ul>

                <h3 className="text-xl font-semibold mb-3 mt-6">Step 2: Provide Information</h3>
                <p className="mb-4">Please provide:</p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Order number and date of purchase</li>
                  <li>Reason for return</li>
                  <li>Photos if item is damaged or defective</li>
                  <li>Preferred resolution (refund or exchange)</li>
                </ul>

                <h3 className="text-xl font-semibold mb-3 mt-6">Step 3: Receive Return Authorization</h3>
                <p className="mb-6">
                  Once approved, we'll send you a return authorization number and shipping instructions. 
                  Do not return items without authorization.
                </p>

                <h3 className="text-xl font-semibold mb-3 mt-6">Step 4: Ship the Item</h3>
                <p className="mb-4">
                  Pack the item securely in its original packaging and ship it to the provided address. 
                  We recommend using a trackable shipping service.
                </p>

                <h3 className="text-xl font-semibold mb-3 mt-6">Step 5: Receive Refund or Exchange</h3>
                <p className="mb-6">
                  Once we receive and inspect the returned item, we'll process your refund or exchange 
                  within 5-7 business days.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">Refund Options</h2>
                
                <h3 className="text-xl font-semibold mb-3 mt-6">Refund Methods</h3>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><strong>Original Payment Method:</strong> Refund to your original payment method</li>
                  <li><strong>Store Credit:</strong> Receive store credit for future purchases</li>
                  <li><strong>Exchange:</strong> Exchange for a different item or size</li>
                </ul>

                <h3 className="text-xl font-semibold mb-3 mt-6">Refund Timeline</h3>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Processing time: 5-7 business days after receipt</li>
                  <li>Credit card refunds: 5-10 business days to appear on statement</li>
                  <li>Digital wallet refunds: 3-5 business days</li>
                  <li>Bank transfers: 7-10 business days</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4 mt-8">Return Shipping Costs</h2>
                
                <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mb-6">
                  <p className="font-semibold text-yellow-800">
                    <strong>Important:</strong> Return shipping costs are the customer's responsibility unless 
                    the item is damaged, defective, or the wrong item was sent.
                  </p>
                </div>

                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li><strong>Customer Returns:</strong> Customer pays return shipping</li>
                  <li><strong>Our Error:</strong> We cover return shipping costs</li>
                  <li><strong>Damaged Items:</strong> We cover return shipping costs</li>
                  <li><strong>Free Return Shipping:</strong> Available on select items (marked in product description)</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4 mt-8">Exchange Policy</h2>
                <p className="mb-4">
                  Exchanges are subject to availability and must be requested within the 30-day return window. 
                  Price differences will be handled as follows:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>If new item costs more: Pay the difference</li>
                  <li>If new item costs less: Receive store credit or refund</li>
                  <li>Exchange shipping: Customer pays shipping for exchanged item</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4 mt-8">Damaged or Defective Items</h2>
                <p className="mb-4">
                  If you receive a damaged or defective item:
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>Notify us within 48 hours of delivery</li>
                  <li>Provide photos of the damage/defect</li>
                  <li>Choose between replacement or full refund</li>
                  <li>We'll cover all shipping costs for damaged/defective items</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4 mt-8">Special Circumstances</h2>
                
                <h3 className="text-xl font-semibold mb-3 mt-6">Holiday Returns</h3>
                <p className="mb-4">
                  Extended return periods may be available during holiday seasons. Check our website for 
                  current holiday return policies.
                </p>

                <h3 className="text-xl font-semibold mb-3 mt-6">International Returns</h3>
                <p className="mb-6">
                  International returns may have different policies and additional shipping costs. 
                  Please contact customer service for specific instructions.
                </p>

                <h2 className="text-2xl font-bold mb-4 mt-8">Frequently Asked Questions</h2>
                
                <div className="space-y-6">
                  <div>
                    <h4 className="font-semibold mb-2">Can I return an item without the original packaging?</h4>
                    <p className="text-gray-600">
                      Generally, no. Items must be returned in their original packaging with all tags and labels intact.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-2">How long does it take to process a return?</h4>
                    <p className="text-gray-600">
                      Once we receive your return, it takes 5-7 business days to process. Refunds may take additional 
                      time to appear in your account.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-2">Can I return an item purchased on sale?</h4>
                    <p className="text-gray-600">
                      Yes, sale items can be returned unless marked as "Final Sale." Final sale items cannot be returned.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-2">What if I lost my receipt?</h4>
                    <p className="text-gray-600">
                      We can look up your order using your email address or phone number. However, having the original 
                      receipt or order confirmation makes the process faster.
                    </p>
                  </div>
                </div>

                <h2 className="text-2xl font-bold mb-4 mt-8">Contact Information</h2>
                <p className="mb-4">
                  For any questions about our return policy or to initiate a return:
                </p>
                <div className="bg-gray-50 p-4 rounded-lg mb-6">
                  <p className="mb-2"><strong>Email:</strong> returns@Nasa nepal.com</p>
                  <p className="mb-2"><strong>Phone:</strong> +977-01-1234567</p>
                  <p className="mb-2"><strong>Hours:</strong> Monday-Saturday, 9:00 AM - 6:00 PM</p>
                  <p><strong>Address:</strong> Kathmandu, Nepal</p>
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
