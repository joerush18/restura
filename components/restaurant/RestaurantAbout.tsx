"use client";

import { Business } from "@prisma/client";
import React from "react";
import {
  Clock,
  MapPin,
  Phone,
  Mail,
  Star,
  Users,
  Award,
  Sparkles,
  Heart,
  ChefHat,
  Leaf,
} from "lucide-react";

interface RestaurantAboutProps {
  business: Business & {
    availabilities: any[];
  };
  happyCustomers: number;
  menuItems: number;
  yearsExperience: number;
  averageRating: number;
  totalReviews: number;
}

const RestaurantAbout = ({
  business,
  happyCustomers,
  menuItems,
  yearsExperience,
  averageRating,
  totalReviews,
}: RestaurantAboutProps) => {
  return (
    <section
      id="about"
      className="py-20 bg-gradient-to-br from-white via-gray-50 to-white relative overflow-hidden"
    >
      {/* Background Decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-green-50/30 via-transparent to-emerald-50/30"></div>
      <div className="absolute top-0 left-1/4 w-72 h-72 bg-gradient-to-br from-green-200/20 to-emerald-200 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-gradient-to-br from-emerald-200 to-green-200 rounded-full blur-3xl"></div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-16">
          <div className="inline-flex items-center space-x-3 mb-6">
            <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl shadow-lg">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <span className="text-green-600 font-semibold text-lg">
              About Us
            </span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            About{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-500">
              {business.name || "Our Restaurant"}
            </span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            {business.description ||
              "We are passionate about serving delicious food made with the finest ingredients. Our commitment to quality and exceptional service has made us a favorite dining destination in the community."}
          </p>
        </div>

        {/* Simple Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          <div className="text-center p-8 bg-white rounded-2xl shadow-lg border border-gray-100">
            <div className="text-4xl font-bold text-green-600 mb-2">
              {yearsExperience}+
            </div>
            <div className="text-gray-600">Years of Excellence</div>
          </div>
          <div className="text-center p-8 bg-white rounded-2xl shadow-lg border border-gray-100">
            <div className="text-4xl font-bold text-green-600 mb-2">
              {menuItems}+
            </div>
            <div className="text-gray-600">Menu Items</div>
          </div>
          <div className="text-center p-8 bg-white rounded-2xl shadow-lg border border-gray-100">
            <div className="text-4xl font-bold text-green-600 mb-2">
              {happyCustomers}+
            </div>
            <div className="text-gray-600">Happy Customers</div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {business.phone && (
            <div className="flex items-center space-x-4 p-6 bg-white rounded-2xl shadow-lg border border-gray-100">
              <div className="p-3 bg-blue-100 rounded-xl">
                <Phone className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Phone</p>
                <p className="font-semibold text-gray-900">{business.phone}</p>
              </div>
            </div>
          )}

          {business.address && (
            <div className="flex items-center space-x-4 p-6 bg-white rounded-2xl shadow-lg border border-gray-100">
              <div className="p-3 bg-green-100 rounded-xl">
                <MapPin className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Address</p>
                <p className="font-semibold text-gray-900">
                  {business.address}
                </p>
              </div>
            </div>
          )}

          {business.email && (
            <div className="flex items-center space-x-4 p-6 bg-white rounded-2xl shadow-lg border border-gray-100">
              <div className="p-3 bg-purple-100 rounded-xl">
                <Mail className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="font-semibold text-gray-900">{business.email}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default RestaurantAbout;
