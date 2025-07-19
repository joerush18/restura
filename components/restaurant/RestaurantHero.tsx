"use client";

import { Business } from "@prisma/client";
import React, { useState, useEffect } from "react";
import { Button } from "@restura/components/ui/button";
import {
  Star,
  Clock,
  MapPin,
  Phone,
  ShoppingCart,
  Calendar,
  Sparkles,
  Heart,
} from "lucide-react";
import BookingModal from "./BookingModal";

interface RestaurantHeroProps {
  business: Business & {
    availabilities: any[];
  };
  happyCustomers: number;
  menuItems: number;
  yearsExperience: number;
  averageRating: number;
  totalReviews: number;
}

const RestaurantHero = ({
  business,
  happyCustomers,
  menuItems,
  yearsExperience,
  averageRating,
  totalReviews,
}: RestaurantHeroProps) => {
  const [isVisible, setIsVisible] = useState(false);

  // Get today's availability
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todayAvailability = business.availabilities?.find(
    (availability: any) =>
      availability.day.toLowerCase() === today.toLowerCase()
  );

  useEffect(() => {
    setIsVisible(true);
  }, []);

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Minimal Background */}
      <div className="absolute inset-0">
        {/* Primary Background */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: business.logo
              ? `url(${business.logo})`
              : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          }}
        >
          {/* Clean Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-black/80 via-black/60 to-black/80"></div>
        </div>

        {/* Subtle Particles */}
        <div className="absolute inset-0">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-white/15 rounded-full animate-pulse"
              style={{
                left: `${15 + Math.random() * 70}%`,
                top: `${15 + Math.random() * 70}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${4 + Math.random() * 2}s`,
              }}
            />
          ))}
        </div>

        {/* Minimal Floating Elements */}
        <div className="absolute top-20 left-10 opacity-15 animate-bounce">
          <Sparkles className="h-5 w-5 text-white" />
        </div>
        <div
          className="absolute bottom-20 right-10 opacity-15 animate-bounce"
          style={{ animationDelay: "1.5s" }}
        >
          <Star className="h-4 w-4 text-yellow-400" />
        </div>
      </div>

      {/* Clean Content */}
      <div className="relative z-10 text-center text-white max-w-5xl mx-auto px-4 py-12">
        <div
          className={`space-y-8 transition-all duration-1000 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
          }`}
        >
          {/* Minimal Restaurant Logo */}
          {business.logo && (
            <div className="flex justify-center mb-8">
              <div className="relative group">
                <div className="absolute inset-0 bg-white/10 rounded-full blur-lg animate-pulse"></div>
                <img
                  src={business.logo}
                  alt={business.name || "Restaurant"}
                  className="relative h-24 w-24 rounded-full object-cover border-2 border-white/20 shadow-lg backdrop-blur-sm transform group-hover:scale-105 transition-all duration-300"
                />
              </div>
            </div>
          )}

          {/* Clean Restaurant Name */}
          <div className="space-y-4">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-4 bg-gradient-to-r from-white to-gray-200 bg-clip-text text-transparent">
              {business.name || "Restaurant Name"}
            </h1>

            {/* Minimal Restaurant Type */}
            <div className="inline-flex items-center px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full border border-white/20">
              <Sparkles className="h-4 w-4 mr-2 text-yellow-400" />
              <p className="text-white font-medium">
                {business.type || "Restaurant"}
              </p>
            </div>
          </div>

          {/* Clean Description */}
          {business.description && (
            <div className="max-w-2xl mx-auto mt-6">
              <p className="text-lg text-gray-200 leading-relaxed">
                {business.description}
              </p>
            </div>
          )}

          {/* Minimal Quick Info */}
          <div className="flex flex-wrap justify-center items-center gap-3 text-sm mt-6">
            {business.phone && (
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-sm px-3 py-2 rounded-full">
                <Phone className="h-4 w-4 text-yellow-400" />
                <span className="text-white">{business.phone}</span>
              </div>
            )}
            {business.address && (
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-sm px-3 py-2 rounded-full">
                <MapPin className="h-4 w-4 text-yellow-400" />
                <span className="text-white max-w-40 truncate">
                  {business.address}
                </span>
              </div>
            )}
            {todayAvailability && (
              <div className="flex items-center space-x-2 bg-green-500/20 backdrop-blur-sm px-3 py-2 rounded-full">
                <Clock className="h-4 w-4 text-green-400" />
                <span className="text-green-100">
                  Open {todayAvailability.start} - {todayAvailability.end}
                </span>
              </div>
            )}
          </div>

          {/* Clean Rating */}
          <div className="flex items-center justify-center space-x-2 mt-6">
            <div className="flex items-center space-x-1">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${
                    i < Math.round(averageRating)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-yellow-200"
                  }`}
                />
              ))}
            </div>
            <span className="text-lg font-semibold text-white ml-2">
              {averageRating.toFixed(1)}
            </span>
            <span className="text-gray-300 text-sm">
              ({totalReviews} reviews)
            </span>
          </div>

          {/* Minimal Stats */}
          <div className="flex justify-center space-x-8 mt-8">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">
                {happyCustomers}
              </div>
              <div className="text-gray-300 text-xs">Happy Customers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{menuItems}</div>
              <div className="text-gray-300 text-xs">Menu Items</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">
                {yearsExperience}+
              </div>
              <div className="text-gray-300 text-xs">Years Experience</div>
            </div>
          </div>

          {/* Unified Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
            <Button
              size="lg"
              className="bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white font-semibold px-8 py-3 text-base rounded-full shadow-lg transform hover:scale-105 transition-all duration-300"
            >
              <ShoppingCart className="h-5 w-5 mr-2" />
              Order Now
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="bg-white/10 backdrop-blur-sm border-white/30 text-white hover:bg-white/20 font-semibold px-8 py-3 text-base rounded-full shadow-lg transform hover:scale-105 transition-all duration-300"
            >
              <Calendar className="h-5 w-5 mr-2" />
              Book Table
            </Button>
          </div>
        </div>
      </div>

      {/* Minimal Floating Action */}
      <div className="absolute top-6 right-6 z-20">
        <Button
          size="sm"
          className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-full p-2 hover:bg-white/20 transition-all duration-300"
        >
          <Heart className="h-4 w-4 text-white" />
        </Button>
      </div>
    </section>
  );
};

export default RestaurantHero;
