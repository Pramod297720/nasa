'use client';

import React, { useState } from 'react';
import { toast } from 'react-toastify';
import {
  Headset,
  Mail,
  Phone,
  MessageSquare,
  AlertCircle,
  ThumbsUp,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import ProductDetailHeader from '@/components/product/ProductDetailHeader';
import Footer from '@/components/layout/Footer';

function HelpSupportPage() {
  const [formData, setFormData] = useState({
    message: "",
    email: "",
    phoneNumber: "",
    contactNumber: "",
    type: "support",
    name: "",
    subject: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  const contactTypes = [
    {
      value: "support",
      label: "General Support",
      icon: Headset,
      description: "Need help with our products or services?",
      color: "text-blue-500",
    },
    {
      value: "technical",
      label: "Technical Issue",
      icon: AlertCircle,
      description: "Experiencing technical problems?",
      color: "text-red-500",
    },
    {
      value: "feedback",
      label: "Feedback",
      icon: ThumbsUp,
      description: "Share your thoughts and suggestions",
      color: "text-green-500",
    },
    {
      value: "complaint",
      label: "Complaint",
      icon: AlertTriangle,
      description: "Have a concern or complaint?",
      color: "text-orange-500",
    },
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error for this field when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const errors = {};
    
    if (!formData.name.trim()) {
      errors.name = "Name is required";
    }
    
    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = "Please enter a valid email address";
    }
    
    if (!formData.subject.trim()) {
      errors.subject = "Subject is required";
    }
    
    if (!formData.message.trim()) {
      errors.message = "Message is required";
    }
    
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // TODO: Implement actual API call
      // const response = await contactAdminService.submitSupportRequest(formData);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success("Your support request has been submitted successfully!");
      setIsSubmitted(true);
      setFormData({
        message: "",
        email: "",
        phoneNumber: "",
        contactNumber: "",
        type: "support",
        name: "",
        subject: "",
      });
    } catch (error) {
      toast.error("Failed to submit support request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setIsSubmitted(false);
    setFormErrors({});
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gray-50">
        <ProductDetailHeader />
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-2xl mx-auto text-center">
            <div className="bg-white rounded-lg shadow-lg p-8">
              <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Thank You for Contacting Us!
              </h2>
              <p className="text-gray-600 mb-6">
                We have received your support request and will get back to you within 24 hours.
              </p>
              <button
                onClick={resetForm}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Submit Another Request
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ProductDetailHeader />

      {/* Hero Section */}
      <section className="border-b border-slate-800 bg-slate-900 py-10 text-white sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="mb-2 text-sm font-bold uppercase tracking-[0.18em] text-amber-400">Customer care</p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Help & Support</h1>
            <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
              Tell us what you need. Our team will review your request and get back to you as soon as possible.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Options */}
      <section className="py-8 sm:py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div>
            <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">What can we help with?</h2>
            <p className="mt-1 text-sm text-slate-600">Choose a topic before sending your message.</p>
            
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {contactTypes.map((type) => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.value}
                    onClick={() => setFormData(prev => ({ ...prev, type: type.value }))}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      formData.type === type.value
                        ? 'border-amber-500 bg-amber-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-amber-300 hover:shadow-sm'
                    }`}
                  >
                    <Icon className={`mb-3 h-6 w-6 ${type.color}`} />
                    <h3 className="font-bold text-slate-900">{type.label}</h3>
                    <p className="mt-1 text-sm leading-5 text-slate-600">{type.description}</p>
                  </button>
                );
              })}
            </div>

            {/* Contact Form */}
            <div className="mt-8 grid gap-6 lg:grid-cols-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3 sm:p-7">
                <h3 className="text-xl font-bold text-slate-950">Send a message</h3>
                <p className="mt-1 text-sm text-slate-600">Fields marked with * are required.</p>
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Contact Type
                    </label>
                    <select
                      name="type"
                      value={formData.type}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                    >
                      {contactTypes.map(type => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name *
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className={`w-full rounded-lg border bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:ring-4 focus:ring-amber-100 ${
                        formErrors.name ? 'border-red-500 focus:border-red-500' : 'border-slate-300 focus:border-amber-500'
                      }`}
                      placeholder="Your full name"
                    />
                    {formErrors.name && (
                      <p className="mt-1 text-sm text-red-500">{formErrors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={`w-full rounded-lg border bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:ring-4 focus:ring-amber-100 ${
                        formErrors.email ? 'border-red-500 focus:border-red-500' : 'border-slate-300 focus:border-amber-500'
                      }`}
                      placeholder="your.email@example.com"
                    />
                    {formErrors.email && (
                      <p className="mt-1 text-sm text-red-500">{formErrors.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      name="phoneNumber"
                      value={formData.phoneNumber}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                      placeholder="+977 98XXXXXXXX"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Subject *
                    </label>
                    <input
                      type="text"
                      name="subject"
                      value={formData.subject}
                      onChange={handleInputChange}
                      className={`w-full rounded-lg border bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:ring-4 focus:ring-amber-100 ${
                        formErrors.subject ? 'border-red-500 focus:border-red-500' : 'border-slate-300 focus:border-amber-500'
                      }`}
                      placeholder="Brief description of your issue"
                    />
                    {formErrors.subject && (
                      <p className="mt-1 text-sm text-red-500">{formErrors.subject}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Message *
                    </label>
                    <textarea
                      name="message"
                      value={formData.message}
                      onChange={handleInputChange}
                      rows={5}
                      className={`w-full rounded-lg border bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:ring-4 focus:ring-amber-100 ${
                        formErrors.message ? 'border-red-500 focus:border-red-500' : 'border-slate-300 focus:border-amber-500'
                      }`}
                      placeholder="Please describe your issue in detail..."
                    />
                    {formErrors.message && (
                      <p className="mt-1 text-sm text-red-500">{formErrors.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full rounded-lg bg-amber-600 py-3 font-bold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting ? 'Submitting...' : 'Send Message'}
                  </button>
                </form>
              </div>

              {/* Contact Information */}
              <div className="lg:col-span-2">
                <h3 className="text-xl font-bold text-slate-950">Other ways to reach us</h3>
                <p className="mt-1 text-sm text-slate-600">Choose the option that suits you best.</p>
                
                <div className="mt-5 space-y-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center mb-4">
                      <Phone className="w-6 h-6 text-blue-600 mr-3" />
                      <h4 className="font-semibold">Phone Support</h4>
                    </div>
                    <p className="text-gray-600 mb-2">Call us for immediate assistance</p>
                    <p className="font-medium">+977-01-1234567</p>
                    <p className="text-sm text-gray-500">Mon-Sat: 9:00 AM - 6:00 PM</p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center mb-4">
                      <Mail className="w-6 h-6 text-blue-600 mr-3" />
                      <h4 className="font-semibold">Email Support</h4>
                    </div>
                    <p className="text-gray-600 mb-2">Send us an email anytime</p>
                    <p className="font-medium">support@Nasa nepal.com</p>
                    <p className="text-sm text-gray-500">We respond within 24 hours</p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center mb-4">
                      <MessageSquare className="w-6 h-6 text-blue-600 mr-3" />
                      <h4 className="font-semibold">Live Chat</h4>
                    </div>
                    <p className="text-gray-600 mb-2">Chat with our support team</p>
                    <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
                      Start Chat
                    </button>
                    <p className="text-sm text-gray-500 mt-2">Available: Mon-Sat, 9:00 AM - 6:00 PM</p>
                  </div>
                </div>

                {/* FAQ Link */}
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-5">
                  <h4 className="font-semibold mb-2">Looking for quick answers?</h4>
                  <p className="text-gray-600 mb-4">
                    Check out our FAQ section for common questions and answers.
                  </p>
                  <a
                    href="/faqs"
                    className="inline-flex items-center text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Visit FAQ Page
                    <svg className="w-4 h-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </a>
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

export default HelpSupportPage;
