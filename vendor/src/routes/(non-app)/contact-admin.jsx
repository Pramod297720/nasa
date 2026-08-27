import { createFileRoute } from "@tanstack/react-router";
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import contactAdminService from "@/services/contactAdminService";
import { toast } from "react-toastify";
import {
  Mail,
  Phone,
  MessageCircle,
  Bug,
  ThumbsUp,
  HelpCircle,
} from "lucide-react";

export const Route = createFileRoute("/(non-app)/contact-admin")({
  component: RouteComponent,
});

function RouteComponent() {
  const [formData, setFormData] = useState({
    message: "",
    email: "",
    phoneNumber: "",
    contactNumber: "",
    type: "support",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const contactTypes = [
    {
      value: "support",
      label: "Support",
      icon: HelpCircle,
      color: "bg-blue-500",
    },
    {
      value: "bug report",
      label: "Bug Report",
      icon: Bug,
      color: "bg-red-500",
    },
    {
      value: "feedback",
      label: "Feedback",
      icon: ThumbsUp,
      color: "bg-green-500",
    },
    {
      value: "other",
      label: "Other",
      icon: MessageCircle,
      color: "bg-gray-500",
    },
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleTypeSelect = (type) => {
    setFormData((prev) => ({
      ...prev,
      type,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic validation
    if (!formData.message.trim()) {
      toast.error("Please enter a message");
      return;
    }

    if (!formData.email.trim()) {
      toast.error("Please enter your email");
      return;
    }

    if (!formData.phoneNumber.trim() && !formData.contactNumber.trim()) {
      toast.error("Please provide at least one contact number");
      return;
    }

    setIsSubmitting(true);

    try {
      await contactAdminService.createContactAdmin({
        message: formData.message.trim(),
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        contactNumber: formData.contactNumber.trim(),
        type: formData.type,
      });

      toast.success(
        "Your message has been sent successfully! We will get back to you soon."
      );

      // Reset form
      setFormData({
        message: "",
        email: "",
        phoneNumber: "",
        contactNumber: "",
        type: "support",
      });
    } catch (error) {
      toast.error("Failed to send message. Please try again.");
      console.error("Contact admin submission error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Contact Admin
          </h1>
          <p className="text-gray-600">
            Have a question, found a bug, or want to share feedback? We're here
            to help!
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Contact Form */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <MessageCircle className="w-5 h-5" />
                  <span>Send us a message</span>
                </CardTitle>
                <CardDescription>
                  Fill out the form below and we'll respond as soon as possible.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Contact Type Selection */}
                  <div className="space-y-3">
                    <Label className="text-base font-medium">
                      What can we help you with?
                    </Label>
                    <div className="grid grid-cols-2 gap-3">
                      {contactTypes.map((type) => {
                        const IconComponent = type.icon;
                        return (
                          <button
                            key={type.value}
                            type="button"
                            onClick={() => handleTypeSelect(type.value)}
                            className={`p-4 border-2 rounded-lg transition-all ${
                              formData.type === type.value
                                ? "border-blue-500 bg-blue-50"
                                : "border-gray-200 hover:border-gray-300"
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              <div
                                className={`p-2 rounded-full ${type.color} text-white`}
                              >
                                <IconComponent className="w-4 h-4" />
                              </div>
                              <span className="font-medium">{type.label}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Message */}
                  <div className="space-y-2">
                    <Label htmlFor="message">Message *</Label>
                    <Textarea
                      id="message"
                      name="message"
                      value={formData.message}
                      onChange={handleInputChange}
                      placeholder="Please describe your question, issue, or feedback in detail..."
                      rows={6}
                      required
                      className="resize-none"
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="your.email@example.com"
                      required
                    />
                  </div>

                  {/* Contact Numbers */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phoneNumber">Phone Number</Label>
                      <Input
                        id="phoneNumber"
                        name="phoneNumber"
                        type="tel"
                        value={formData.phoneNumber}
                        onChange={handleInputChange}
                        placeholder="+977 98XXXXXXXX"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contactNumber">Alternative Contact</Label>
                      <Input
                        id="contactNumber"
                        name="contactNumber"
                        type="tel"
                        value={formData.contactNumber}
                        onChange={handleInputChange}
                        placeholder="+977 98XXXXXXXX"
                      />
                    </div>
                  </div>

                  <p className="text-sm text-gray-500">
                    * Please provide at least one contact number
                  </p>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-12 text-lg font-medium"
                  >
                    {isSubmitting ? "Sending..." : "Send Message"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Contact Information */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
                <CardDescription>Other ways to reach us</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-3">
                  <Mail className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="font-medium">Email</p>
                    <p className="text-sm text-gray-600">
                      support@Nasa nepal.com
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="font-medium">Phone</p>
                    <p className="text-sm text-gray-600">+977 1-XXXXXXX</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Response Time</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Support Requests</span>
                  <Badge variant="outline">24-48 hours</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Bug Reports</span>
                  <Badge variant="outline">12-24 hours</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Feedback</span>
                  <Badge variant="outline">2-3 days</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">General Inquiries</span>
                  <Badge variant="outline">24-48 hours</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
