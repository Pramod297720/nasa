'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  FaShoppingBag,
  FaShieldAlt,
  FaHeadset,
  FaRocket,
  FaUsers,
  FaHandshake,
} from 'react-icons/fa';
import ProductDetailHeader from '@/components/product/ProductDetailHeader';
import Footer from '@/components/layout/Footer';

const teamMembers = [
  {
    name: "Ishwar Bandu Aryal",
    role: "Founder & CEO",
    image: "/assets/founder & chairman.jpg",
    bio: "Visionary entrepreneur with over 15 years of experience in e-commerce and retail business development. Leading Nasa Nepal with a mission to revolutionize digital commerce in Nepal.",
  },
  {
    name: "Bidusha Basnet",
    role: "General Manager",
    image: "/assets/General Manager.jpg",
    bio: "Operations expert with a passion for customer satisfaction and business growth strategies. Specializes in process optimization and team leadership.",
  },
  {
    name: "Asim Kafle",
    role: "Chief Technology Officer",
    image: "/assets/cto.jpg",
    bio: "Technology visionary with expertise in building scalable e-commerce platforms. Driving innovation and technical excellence at Nasa Nepal.",
  },
];

const values = [
  {
    title: "Customer First",
    description: "We prioritize our customers in every decision we make.",
    icon: <FaUsers className="w-8 h-8 text-blue-600" />,
  },
  {
    title: "Integrity",
    description: "We conduct our business with honesty and transparency.",
    icon: <FaShieldAlt className="w-8 h-8 text-green-600" />,
  },
  {
    title: "Innovation",
    description: "We embrace change and continuously improve our services.",
    icon: <FaRocket className="w-8 h-8 text-purple-600" />,
  },
  {
    title: "Partnership",
    description:
      "We build strong relationships with our partners and suppliers.",
    icon: <FaHandshake className="w-8 h-8 text-orange-500" />,
  },
];

// Animation components
const FadeIn = ({ children, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.6, delay }}
  >
    {children}
  </motion.div>
);

const SlideIn = ({ children, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, x: -20 }}
    whileInView={{ opacity: 1, x: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.6, delay }}
  >
    {children}
  </motion.div>
);

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <ProductDetailHeader />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-r from-blue-700 via-blue-800 to-blue-900 text-white py-28 md:py-36 overflow-hidden">
        <div className="relative container mx-auto px-4 md:px-6">
          <div className="max-w-5xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <span className="inline-block px-4 py-2 mb-4 text-sm font-semibold text-blue-100 bg-blue-600 bg-opacity-50 rounded-full backdrop-blur-sm">
                Welcome to Nasa Nepal
              </span>
              <motion.h1
                className="text-4xl md:text-6xl lg:text-7xl font-extrabold mb-6 leading-tight"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3 }}
              >
                Building the Future of{" "}
                <span className="text-yellow-300">E-commerce</span> in Nepal
              </motion.h1>
              <motion.p
                className="text-xl md:text-2xl text-blue-100 max-w-3xl mx-auto leading-relaxed"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
              >
                Empowering businesses and customers through innovative digital
                solutions and exceptional service
              </motion.p>
              <motion.div
                className="mt-10 flex flex-col sm:flex-row justify-center gap-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.7 }}
              >
                <Link
                  href="/products"
                  className="px-8 py-4 bg-yellow-500 hover:bg-yellow-600 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300"
                >
                  Explore Our Products
                </Link>
                <Link
                  href="/help-support"
                  className="px-8 py-4 bg-transparent border-2 border-white text-black hover:bg-green-500 hover:text-white font-semibold rounded-lg transition-all duration-300"
                >
                  Contact Us
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-gray-50 to-transparent"></div>
      </section>

      {/* Our Story */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-4xl mx-auto">
            <FadeIn>
              <h2 className="text-3xl font-bold text-center mb-12">
                Our Story
              </h2>
              <div className="prose prose-lg text-gray-700">
                <p className="mb-4">
                  Founded in 2020, Nasa Nepal began with a simple mission: to
                  revolutionize the way Nepalese businesses and consumers
                  connect in the digital space. What started as a small online
                  marketplace has grown into one of Nepal's leading e-commerce
                  platforms, serving thousands of customers across the country.
                </p>
                <p>
                  Our journey has been fueled by a commitment to quality,
                  innovation, and exceptional customer service. We've built a
                  platform that not only makes shopping convenient but also
                  supports local businesses and entrepreneurs in reaching wider
                  audiences.
                </p>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
            <FadeIn>
              <div className="bg-white p-8 rounded-lg shadow-md">
                <div className="w-16 h-1 bg-blue-600 mb-4"></div>
                <h3 className="text-2xl font-bold mb-4">Our Mission</h3>
                <p className="text-gray-700">
                  To provide a seamless, secure, and enjoyable online shopping
                  experience while empowering Nepalese businesses to thrive in
                  the digital economy through our innovative e-commerce
                  platform.
                </p>
              </div>
            </FadeIn>
            <FadeIn delay={0.2}>
              <div className="bg-white p-8 rounded-lg shadow-md">
                <div className="w-16 h-1 bg-green-600 mb-4"></div>
                <h3 className="text-2xl font-bold mb-4">Our Vision</h3>
                <p className="text-gray-700">
                  To be Nepal's most trusted and preferred e-commerce
                  destination, known for exceptional service, diverse product
                  offerings, and commitment to customer satisfaction.
                </p>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-4xl mx-auto text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Our Core Values</h2>
            <p className="text-gray-600">
              The principles that guide everything we do
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => (
              <SlideIn key={index} delay={index * 0.1}>
                <div className="bg-gray-50 p-6 rounded-lg text-center hover:shadow-lg transition-shadow">
                  <div className="w-16 h-16 mx-auto bg-white rounded-full flex items-center justify-center shadow-md mb-4">
                    {value.icon}
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{value.title}</h3>
                  <p className="text-gray-600">{value.description}</p>
                </div>
              </SlideIn>
            ))}
          </div>
        </div>
      </section>

      {/* Meet the Team */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-4xl mx-auto text-center mb-16">
            <FadeIn>
              <span className="inline-block mb-3 text-blue-600 font-semibold">
                OUR LEADERSHIP
              </span>
              <h2 className="text-4xl font-bold mb-4 text-gray-900">
                Meet Our Executive Team
              </h2>
              <div className="w-20 h-1 bg-blue-600 mx-auto mb-6"></div>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                A team of passionate individuals driving innovation and
                excellence in Nepal's e-commerce landscape
              </p>
            </FadeIn>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10 max-w-6xl mx-auto">
            {teamMembers.map((member, index) => (
              <motion.div
                key={index}
                className="group"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <div className="bg-white rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 h-full flex flex-col">
                  <div className="relative h-80 overflow-hidden">
                    <img
                      src={member.image}
                      alt={member.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-6">
                      <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                        <p className="text-white text-sm leading-relaxed">
                          {member.bio}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 text-center">
                    <h3 className="text-xl font-bold text-gray-900 mb-1">
                      {member.name}
                    </h3>
                    <p className="text-blue-600 font-medium">{member.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
