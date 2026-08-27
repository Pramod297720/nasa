'use client';

import React, { useState } from 'react';
import AuthModal from '@/components/auth/AuthModal';
import ProductDetailHeader from '@/components/product/ProductDetailHeader';
import Footer from '@/components/layout/Footer';

export default function ForgotPasswordPage() {
  const [isModalOpen, setIsModalOpen] = useState(true);

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <ProductDetailHeader />
      
      <div className="flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Reset Password
            </h1>
            <p className="text-lg text-gray-600">
              Enter your email to reset your password
            </p>
          </div>
        </div>
      </div>

      <AuthModal 
        isOpen={isModalOpen} 
        onClose={handleCloseModal} 
        initialView="forgot-password" 
      />

      <Footer />
    </div>
  );
}
