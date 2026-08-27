'use client';

import React, { useState, useEffect , Suspense} from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import authService from '@/lib/services/authService';
import ProductDetailHeader from '@/components/product/ProductDetailHeader';
import Footer from '@/components/layout/Footer';
import { Mail, CheckCircle, XCircle, RefreshCw } from 'lucide-react';

 function EmailVerificationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(null);
  const [email, setEmail] = useState('');
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (token) {
      verifyEmail(token);
    }
  }, [token]);

  const verifyEmail = async (verificationToken) => {
    setIsVerifying(true);
    try {
      const response = await authService.verifyEmailToken(verificationToken);
      setIsVerified(true);
      toast.success('Email verified successfully! You can now log in.');
      setTimeout(() => {
        router.push('/login');
      }, 3000);
    } catch (error) {
      setIsVerified(false);
      const errorMessage = error.response?.data?.error?.message || 'Email verification failed.';
      toast.error(errorMessage);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendVerification = async (e) => {
    e.preventDefault();
    
    if (!email.trim()) {
      toast.error('Please enter your email address');
      return;
    }

    setIsResending(true);
    try {
      await authService.resendVerificationEmail(email);
      toast.success('Verification email sent! Please check your inbox.');
    } catch (error) {
      const errorMessage = error.response?.data?.error?.message || 'Failed to resend verification email.';
      toast.error(errorMessage);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <ProductDetailHeader />

      <div className="flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Mail className="w-10 h-10 text-white" />
              </div>

              {isVerifying && (
                <>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">
                    Verifying Your Email...
                  </h2>
                  <div className="flex justify-center mb-6">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                  <p className="text-gray-600">
                    Please wait while we verify your email address.
                  </p>
                </>
              )}

              {!isVerifying && isVerified === true && (
                <>
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">
                    Email Verified Successfully!
                  </h2>
                  <p className="text-gray-600 mb-6">
                    Your email has been verified. You can now log in to your account.
                  </p>
                  <button
                    onClick={() => router.push('/login')}
                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all duration-200"
                  >
                    Go to Login
                  </button>
                </>
              )}

              {!isVerifying && isVerified === false && (
                <>
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <XCircle className="w-8 h-8 text-red-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">
                    Verification Failed
                  </h2>
                  <p className="text-gray-600 mb-6">
                    The verification link is invalid or has expired. Please request a new verification email.
                  </p>
                  
                  <form onSubmit={handleResendVerification} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter your email address"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isResending}
                      className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center"
                    >
                      {isResending ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Sending...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2" />
                          Resend Verification Email
                        </>
                      )}
                    </button>
                  </form>
                </>
              )}

              {!token && !isVerifying && (
                <>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">
                    Check Your Email
                  </h2>
                  <p className="text-gray-600 mb-6">
                    We've sent a verification email to your registered email address. 
                    Please check your inbox and click the verification link to complete your registration.
                  </p>
                  
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                    <h3 className="font-medium text-blue-900 mb-2">Next Steps:</h3>
                    <ul className="text-sm text-blue-700 space-y-1">
                      <li>• Check your email inbox</li>
                      <li>• Look for the verification email from Nasa Nepal</li>
                      <li>• Click the verification link in the email</li>
                      <li>• If you don't see it, check your spam folder</li>
                    </ul>
                  </div>

                  <form onSubmit={handleResendVerification} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Didn't receive the email?
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter your email address"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isResending}
                      className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center"
                    >
                      {isResending ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Sending...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2" />
                          Resend Verification Email
                        </>
                      )}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
export default function Page() {
  return (
    <Suspense fallback={<div>Loading verify email page...</div>}>
      <EmailVerificationPage />
    </Suspense>
  );
}
