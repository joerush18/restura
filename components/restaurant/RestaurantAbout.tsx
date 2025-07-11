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
}

const RestaurantAbout = ({ business }: RestaurantAboutProps) => {
  return (
    <section
      id="about"
      className="py-20 bg-gradient-to-br from-white via-gray-50 to-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Enhanced Content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center space-x-2 mb-4">
                <Sparkles className="h-6 w-6 text-primary" />
                <span className="text-primary font-semibold">About Us</span>
              </div>
              <h2 className="text-5xl font-bold text-gray-900 bg-gradient-to-r from-gray-900 via-primary to-gray-900 bg-clip-text text-transparent">
                About {business.name || "Our Restaurant"}
              </h2>
            </div>

            <p className="text-xl text-gray-600 leading-relaxed">
              {business.description ||
                "We are passionate about serving delicious food made with the finest ingredients. Our commitment to quality and exceptional service has made us a favorite dining destination in the community."}
            </p>

            {/* Enhanced Key Features */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12">
              <div className="group p-6 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl shadow-lg">
                    <Star className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">
                      Quality Food
                    </h4>
                    <p className="text-gray-600">Fresh ingredients daily</p>
                  </div>
                </div>
              </div>

              <div className="group p-6 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-gradient-to-br from-blue-400 to-purple-500 rounded-xl shadow-lg">
                    <Users className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">
                      Family Friendly
                    </h4>
                    <p className="text-gray-600">Perfect for all ages</p>
                  </div>
                </div>
              </div>

              <div className="group p-6 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-gradient-to-br from-green-400 to-emerald-500 rounded-xl shadow-lg">
                    <Award className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">
                      Award Winning
                    </h4>
                    <p className="text-gray-600">Recognized excellence</p>
                  </div>
                </div>
              </div>

              <div className="group p-6 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-gradient-to-br from-red-400 to-pink-500 rounded-xl shadow-lg">
                    <Clock className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">
                      Convenient Hours
                    </h4>
                    <p className="text-gray-600">Open when you need us</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Enhanced Contact Information */}
            <div className="space-y-4 mt-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">
                Get in Touch
              </h3>
              <div className="space-y-4">
                {business.phone && (
                  <div className="flex items-center space-x-4 p-4 bg-white rounded-xl shadow-md border border-gray-100">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Phone className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Phone</p>
                      <p className="font-semibold text-gray-900">
                        {business.phone}
                      </p>
                    </div>
                  </div>
                )}

                {business.address && (
                  <div className="flex items-center space-x-4 p-4 bg-white rounded-xl shadow-md border border-gray-100">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <MapPin className="h-5 w-5 text-green-600" />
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
                  <div className="flex items-center space-x-4 p-4 bg-white rounded-xl shadow-md border border-gray-100">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Mail className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Email</p>
                      <p className="font-semibold text-gray-900">
                        {business.email}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Enhanced Image Section */}
          <div className="relative">
            {business.logo ? (
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/40 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
                <img
                  src={business.logo}
                  alt={business.name || "Restaurant"}
                  className="relative w-full h-96 object-cover rounded-3xl shadow-2xl transform group-hover:scale-105 transition-all duration-500"
                />
              </div>
            ) : (
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/40 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
                <div className="relative w-full h-96 bg-gradient-to-br from-primary/20 to-primary/40 rounded-3xl shadow-2xl flex items-center justify-center transform group-hover:scale-105 transition-all duration-500">
                  <div className="text-center">
                    <div className="text-8xl mb-6">🍽️</div>
                    <h3 className="text-2xl font-bold text-gray-700">
                      {business.name || "Restaurant"}
                    </h3>
                  </div>
                </div>
              </div>
            )}

            {/* Enhanced Floating Stats */}
            <div className="absolute -bottom-8 -left-8 bg-white rounded-2xl shadow-xl p-6 border border-gray-100 transform hover:scale-105 transition-all duration-300">
              <div className="text-center">
                <div className="text-3xl font-bold text-primary mb-1">4.8</div>
                <div className="text-sm text-gray-600 font-medium">
                  Average Rating
                </div>
                <div className="flex items-center justify-center mt-2">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className="h-4 w-4 fill-yellow-400 text-yellow-400"
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="absolute -top-8 -right-8 bg-white rounded-2xl shadow-xl p-6 border border-gray-100 transform hover:scale-105 transition-all duration-300">
              <div className="text-center">
                <div className="text-3xl font-bold text-primary mb-1">500+</div>
                <div className="text-sm text-gray-600 font-medium">
                  Happy Customers
                </div>
                <div className="flex items-center justify-center mt-2">
                  <Heart className="h-4 w-4 fill-red-500 text-red-500" />
                </div>
              </div>
            </div>

            {/* Additional Floating Element */}
            <div className="absolute top-1/2 -left-4 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full p-3 shadow-lg transform hover:scale-110 transition-all duration-300">
              <ChefHat className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        {/* Enhanced Opening Hours */}
        {business.availabilities && business.availabilities.length > 0 && (
          <div className="mt-20">
            <div className="text-center mb-12">
              <div className="inline-flex items-center space-x-2 mb-4">
                <Clock className="h-6 w-6 text-primary" />
                <span className="text-primary font-semibold">
                  Opening Hours
                </span>
              </div>
              <h3 className="text-4xl font-bold text-gray-900 mb-4">
                When We&apos;re Open
              </h3>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                Visit us during our convenient hours and experience our
                exceptional service
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {business.availabilities.map(
                (availability: any, index: number) => (
                  <div
                    key={index}
                    className="bg-white rounded-2xl p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 transform hover:-translate-y-1"
                  >
                    <div className="w-12 h-12 bg-gradient-to-br from-primary to-primary/80 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <Clock className="h-6 w-6 text-white" />
                    </div>
                    <h4 className="font-bold text-gray-900 mb-2 text-lg">
                      {availability.day}
                    </h4>
                    <p className="text-gray-600 font-medium">
                      {availability.start} - {availability.end}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default RestaurantAbout;
