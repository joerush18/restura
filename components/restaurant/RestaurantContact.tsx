"use client";

import { Business } from "@prisma/client";
import React, { useState } from "react";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Textarea } from "@restura/components/ui/textarea";
import {
  Send,
  MessageSquare,
  Sparkles,
  Facebook,
  Instagram,
  Twitter,
  Linkedin,
  Heart,
  Star,
  Utensils,
} from "lucide-react";

interface RestaurantContactProps {
  business: Business & {
    availabilities: any[];
    SocialAccount: any;
  };
}

const RestaurantContact = ({ business }: RestaurantContactProps) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle form submission
    // Form data would be sent to backend here
    // Reset form
    setFormData({ name: "", email: "", phone: "", message: "" });
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <section
      id="contact"
      className="py-20 bg-gradient-to-br from-gray-50 via-white to-gray-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Enhanced Section Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center space-x-2 mb-4">
            <Sparkles className="h-6 w-6 text-primary" />
            <span className="text-primary font-semibold">Contact Us</span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6 bg-gradient-to-r from-gray-900 via-primary to-gray-900 bg-clip-text text-transparent">
            Get in Touch
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Get in touch with us for reservations, questions, or feedback.
            We&apos;d love to hear from you and make your dining experience
            exceptional!
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Cute Animated Art Section */}
          <div className="relative">
            <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-3xl p-12 h-full flex items-center justify-center overflow-hidden">
              {/* Main Illustration Container */}
              <div className="relative w-full h-96 flex items-center justify-center">
                {/* Floating Utensils */}
                <div
                  className="absolute top-8 left-8 animate-bounce"
                  style={{ animationDelay: "0s" }}
                >
                  <div className="p-3 bg-white/80 backdrop-blur-sm rounded-full shadow-lg">
                    <Utensils className="h-6 w-6 text-primary" />
                  </div>
                </div>

                <div
                  className="absolute top-16 right-12 animate-bounce"
                  style={{ animationDelay: "0.5s" }}
                >
                  <div className="p-3 bg-white/80 backdrop-blur-sm rounded-full shadow-lg">
                    <Heart className="h-6 w-6 text-red-400" />
                  </div>
                </div>

                <div
                  className="absolute bottom-20 left-16 animate-bounce"
                  style={{ animationDelay: "1s" }}
                >
                  <div className="p-3 bg-white/80 backdrop-blur-sm rounded-full shadow-lg">
                    <Star className="h-6 w-6 text-yellow-400" />
                  </div>
                </div>

                <div
                  className="absolute bottom-12 right-8 animate-bounce"
                  style={{ animationDelay: "1.5s" }}
                >
                  <div className="p-3 bg-white/80 backdrop-blur-sm rounded-full shadow-lg">
                    <Sparkles className="h-6 w-6 text-purple-400" />
                  </div>
                </div>

                {/* Central Message Bubble */}
                <div className="relative bg-white/90 backdrop-blur-sm rounded-3xl p-8 shadow-2xl border border-white/50 transform hover:scale-105 transition-all duration-500">
                  <div className="text-center space-y-4">
                    <div className="mx-auto w-16 h-16 bg-gradient-to-br from-primary to-primary/80 rounded-full flex items-center justify-center shadow-lg">
                      <MessageSquare className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900">
                      Let&apos;s Chat!
                    </h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      We&apos;re here to make your dining experience perfect.
                      Drop us a message and we&apos;ll get back to you with
                      love! 💕
                    </p>
                  </div>
                </div>

                {/* Floating Food Icons */}
                <div
                  className="absolute top-4 left-1/4 animate-pulse"
                  style={{ animationDelay: "0.3s" }}
                >
                  <div className="w-4 h-4 bg-orange-400 rounded-full shadow-lg"></div>
                </div>

                <div
                  className="absolute top-12 right-1/3 animate-pulse"
                  style={{ animationDelay: "0.7s" }}
                >
                  <div className="w-3 h-3 bg-green-400 rounded-full shadow-lg"></div>
                </div>

                <div
                  className="absolute bottom-8 left-1/3 animate-pulse"
                  style={{ animationDelay: "1.2s" }}
                >
                  <div className="w-5 h-5 bg-red-400 rounded-full shadow-lg"></div>
                </div>

                <div
                  className="absolute bottom-16 right-1/4 animate-pulse"
                  style={{ animationDelay: "0.9s" }}
                >
                  <div className="w-3 h-3 bg-yellow-400 rounded-full shadow-lg"></div>
                </div>

                {/* Decorative Elements */}
                <div className="absolute top-0 left-0 w-full h-full">
                  <div className="absolute top-8 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-primary/30 rounded-full animate-ping"></div>
                  <div
                    className="absolute bottom-8 right-1/4 w-1 h-1 bg-primary/40 rounded-full animate-ping"
                    style={{ animationDelay: "0.5s" }}
                  ></div>
                  <div
                    className="absolute top-1/2 left-8 w-1.5 h-1.5 bg-primary/30 rounded-full animate-ping"
                    style={{ animationDelay: "1s" }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Enhanced Social Media */}
            {business.SocialAccount && (
              <div className="mt-8 text-center">
                <h3 className="text-xl font-bold text-gray-900 mb-4">
                  Follow Our Journey
                </h3>
                <div className="flex justify-center space-x-4">
                  {business.SocialAccount.facebook && (
                    <a
                      href={business.SocialAccount.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group p-3 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform hover:scale-110 shadow-lg"
                    >
                      <Facebook className="h-5 w-5" />
                    </a>
                  )}

                  {business.SocialAccount.instagram && (
                    <a
                      href={business.SocialAccount.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group p-3 bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500 text-white rounded-xl hover:from-purple-600 hover:via-pink-600 hover:to-orange-600 transition-all duration-300 transform hover:scale-110 shadow-lg"
                    >
                      <Instagram className="h-5 w-5" />
                    </a>
                  )}

                  {business.SocialAccount.twitter && (
                    <a
                      href={business.SocialAccount.twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group p-3 bg-gradient-to-br from-blue-400 to-blue-500 text-white rounded-xl hover:from-blue-500 hover:to-blue-600 transition-all duration-300 transform hover:scale-110 shadow-lg"
                    >
                      <Twitter className="h-5 w-5" />
                    </a>
                  )}

                  {business.SocialAccount.linkedin && (
                    <a
                      href={business.SocialAccount.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group p-3 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-300 transform hover:scale-110 shadow-lg"
                    >
                      <Linkedin className="h-5 w-5" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Enhanced Contact Form */}
          <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100">
            <div className="flex items-center space-x-4 mb-8">
              <div className="p-3 bg-gradient-to-br from-primary to-primary/80 rounded-xl shadow-lg">
                <MessageSquare className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">
                  Send us a Message
                </h3>
                <p className="text-gray-600 mt-1">
                  We&apos;ll get back to you as soon as possible
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="name"
                    className="block text-sm font-semibold text-gray-700 mb-3"
                  >
                    Full Name
                  </label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Enter your full name"
                    className="rounded-xl border-gray-200 focus:border-primary focus:ring-primary/20 transition-all duration-300"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-gray-700 mb-3"
                  >
                    Email Address
                  </label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="your@email.com"
                    className="rounded-xl border-gray-200 focus:border-primary focus:ring-primary/20 transition-all duration-300"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-semibold text-gray-700 mb-3"
                >
                  Phone Number (Optional)
                </label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                  className="rounded-xl border-gray-200 focus:border-primary focus:ring-primary/20 transition-all duration-300"
                />
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="block text-sm font-semibold text-gray-700 mb-3"
                >
                  Message
                </label>
                <Textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  placeholder="Tell us about your inquiry, reservation request, or feedback..."
                  rows={5}
                  className="rounded-xl border-gray-200 focus:border-primary focus:ring-primary/20 transition-all duration-300 resize-none"
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold py-4 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-300"
              >
                <Send className="h-5 w-5 mr-3" />
                Send Message
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default RestaurantContact;
