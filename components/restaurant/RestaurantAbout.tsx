"use client";

import { Business } from "@prisma/client";
import React from "react";
import {
  MapPin,
  Phone,
  Mail,
  Sparkles,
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
}: RestaurantAboutProps) => {
  return (
    <section
      id="about"
      className="py-20 bg-background relative overflow-hidden"
    >
      {/* Background Decoration */}
      <div className="absolute top-0 left-1/4 w-72 h-72 bg-primary/5 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-primary/5 rounded-full blur-3xl"></div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-16">
          <div className="inline-flex items-center space-x-3 mb-6">
            <div className="p-3 bg-primary rounded-xl shadow-soft">
              <Sparkles className="h-6 w-6 text-primary-foreground" />
            </div>
            <span className="text-primary font-semibold text-lg">
              About Us
            </span>
          </div>
          <h2 className="text-5xl font-bold text-foreground mb-6">
            About <span className="text-primary">{business.name || "Our Restaurant"}</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            {business.description ||
              "We are passionate about serving delicious food made with the finest ingredients. Our commitment to quality and exceptional service has made us a favorite dining destination in the community."}
          </p>
        </div>

        {/* Simple Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          <div className="text-center p-8 bg-card rounded-lg shadow-soft border border-border">
            <div className="text-4xl font-bold text-primary mb-2">
              {yearsExperience}+
            </div>
            <div className="text-muted-foreground">Years of Excellence</div>
          </div>
          <div className="text-center p-8 bg-card rounded-lg shadow-soft border border-border">
            <div className="text-4xl font-bold text-primary mb-2">
              {menuItems}+
            </div>
            <div className="text-muted-foreground">Menu Items</div>
          </div>
          <div className="text-center p-8 bg-card rounded-lg shadow-soft border border-border">
            <div className="text-4xl font-bold text-primary mb-2">
              {happyCustomers}+
            </div>
            <div className="text-muted-foreground">Happy Customers</div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {business.phone && (
            <div className="flex items-center space-x-4 p-6 bg-card rounded-lg shadow-soft border border-border">
              <div className="p-3 bg-primary/10 rounded-xl">
                <Phone className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Phone</p>
                <p className="font-semibold text-foreground">{business.phone}</p>
              </div>
            </div>
          )}

          {business.address && (
            <div className="flex items-center space-x-4 p-6 bg-card rounded-lg shadow-soft border border-border">
              <div className="p-3 bg-[hsl(var(--chart-3))]/10 rounded-xl">
                <MapPin className="h-6 w-6 text-[hsl(var(--chart-3))]" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Address</p>
                <p className="font-semibold text-foreground">
                  {business.address}
                </p>
              </div>
            </div>
          )}

          {business.email && (
            <div className="flex items-center space-x-4 p-6 bg-card rounded-lg shadow-soft border border-border">
              <div className="p-3 bg-[hsl(var(--chart-2))]/10 rounded-xl">
                <Mail className="h-6 w-6 text-[hsl(var(--chart-2))]" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-semibold text-foreground">{business.email}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default RestaurantAbout;
