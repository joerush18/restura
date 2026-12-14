"use client";

import { Business } from "@prisma/client";
import React, { useState } from "react";
import { Button } from "@restura/components/ui/button";
import { Badge } from "@restura/components/ui/badge";
import {
  ShoppingCart,
  Plus,
  Minus,
  Star,
  Clock,
  Sparkles,
  Heart,
} from "lucide-react";
import { useCart } from "./CartProvider";
import CartModal from "./CartModal";

interface RestaurantMenuProps {
  business: Business & {
    categories: Array<{
      id: string;
      title: string;
      description: string;
      menues: Array<{
        id: string;
        title: string;
        description: string;
        price: string;
        image?: string;
        preparationTime?: number;
        isAvailable?: boolean;
      }>;
    }>;
  };
}

const RestaurantMenu = ({ business }: RestaurantMenuProps) => {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const { cart, addToCart, updateQuantity, getTotal } = useCart();

  const allCategories = business.categories || [];
  const allMenuItems = allCategories.flatMap((category) =>
    category.menues.map((item) => ({ ...item, category: category.title }))
  );

  const filteredItems =
    selectedCategory === "all"
      ? allMenuItems
      : allCategories.find((cat) => cat.title === selectedCategory)?.menues ||
        [];

  const toggleFavorite = (itemId: string) => {
    const newFavorites = new Set(favorites);
    if (newFavorites.has(itemId)) {
      newFavorites.delete(itemId);
    } else {
      newFavorites.add(itemId);
    }
    setFavorites(newFavorites);
  };

  return (
    <section
      id="menu"
      className="py-20 bg-background"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Enhanced Section Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center space-x-2 mb-4">
            <Sparkles className="h-6 w-6 text-primary" />
            <span className="text-primary font-semibold">Our Menu</span>
          </div>
          <h2 className="text-5xl font-bold text-foreground mb-6">
            Delicious Dishes
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Discover our carefully crafted dishes prepared with fresh
            ingredients and authentic flavors. Each dish tells a story of
            passion and culinary excellence.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-12">
          {/* Enhanced Menu Content */}
          <div className="flex-1">
            {/* Enhanced Category Filter */}
            <div className="flex flex-wrap gap-3 mb-12">
              <Button
                variant={selectedCategory === "all" ? "default" : "outline"}
                size="lg"
                onClick={() => setSelectedCategory("all")}
                className={`rounded-full px-6 py-3 font-semibold transition-all duration-300 ${
                  selectedCategory === "all"
                    ? "bg-primary text-primary-foreground shadow-soft"
                    : "hover:bg-primary/10 hover:border-primary/30"
                }`}
              >
                All Items
              </Button>
              {allCategories.map((category) => (
                <Button
                  key={category.id}
                  variant={
                    selectedCategory === category.title ? "default" : "outline"
                  }
                  size="lg"
                  onClick={() => setSelectedCategory(category.title)}
                  className={`rounded-full px-6 py-3 font-semibold transition-all duration-300 ${
                    selectedCategory === category.title
                      ? "bg-primary text-primary-foreground shadow-soft"
                      : "hover:bg-primary/10 hover:border-primary/30"
                  }`}
                >
                  {category.title}
                </Button>
              ))}
            </div>

            {/* Enhanced Menu Items Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {filteredItems.map((item, index) => (
                <div
                  key={item.id}
                  className="group bg-card rounded-lg shadow-soft hover:shadow-elevated transition-all duration-500 overflow-hidden transform hover:-translate-y-2 border border-border"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  {/* Enhanced Item Image */}
                  {item.image && (
                    <div className="relative h-64 overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      {/* Image Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                      {/* Favorite Button */}
                      <button
                        onClick={() => toggleFavorite(item.id)}
                        className="absolute top-4 right-4 p-2 bg-card/90 backdrop-blur-sm rounded-full shadow-soft hover:bg-card transition-all duration-300"
                      >
                        <Heart
                          className={`h-5 w-5 ${
                            favorites.has(item.id)
                              ? "fill-destructive text-destructive"
                              : "text-muted-foreground"
                          }`}
                        />
                      </button>

                      {/* Preparation Time Badge */}
                      {item.preparationTime && (
                        <div className="absolute bottom-4 left-4 bg-card/90 backdrop-blur-sm px-3 py-1 rounded-full shadow-soft">
                          <div className="flex items-center space-x-1 text-sm font-medium text-foreground/80">
                            <Clock className="h-4 w-4" />
                            <span>{item.preparationTime} min</span>
                          </div>
                        </div>
                      )}

                      {/* Availability Badge */}
                      {item.isAvailable === false && (
                        <div className="absolute top-4 left-4 bg-destructive text-destructive-foreground px-3 py-1 rounded-full text-sm font-medium">
                          Unavailable
                        </div>
                      )}
                    </div>
                  )}

                  {/* Enhanced Item Content */}
                  <div className="p-8">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors duration-300">
                        {item.title}
                      </h3>
                      <span className="text-2xl font-bold text-primary">
                        ${item.price}
                      </span>
                    </div>

                    <p className="text-muted-foreground mb-6 leading-relaxed">
                      {item.description}
                    </p>

                    {/* Enhanced Rating */}
                    <div className="flex items-center space-x-2 mb-6">
                      <div className="flex items-center space-x-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className="h-4 w-4 fill-amber-400 text-amber-400"
                          />
                        ))}
                      </div>
                      <span className="text-sm text-muted-foreground font-medium">
                        4.5
                      </span>
                      <span className="text-sm text-muted-foreground/70">
                        (24 reviews)
                      </span>
                    </div>

                    {/* Enhanced Add to Cart Button */}
                    <Button
                      onClick={() => addToCart(item)}
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 rounded-xl shadow-soft transform hover:scale-105 transition-all duration-300"
                      disabled={item.isAvailable === false}
                    >
                      <ShoppingCart className="h-5 w-5 mr-2" />
                      {item.isAvailable === false
                        ? "Unavailable"
                        : "Add to Cart"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {filteredItems.length === 0 && (
              <div className="text-center py-16">
                <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
                  <Sparkles className="h-12 w-12 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground text-xl font-medium">
                  No items found in this category.
                </p>
                <p className="text-muted-foreground/70 mt-2">
                  Try selecting a different category or check back later.
                </p>
              </div>
            )}
          </div>

          {/* Enhanced Cart Sidebar */}
          <div className="lg:w-96">
            <div className="bg-card rounded-lg shadow-elevated p-8 sticky top-24 border border-border">
              <div className="flex items-center space-x-3 mb-6">
                <ShoppingCart className="h-6 w-6 text-primary" />
                <h3 className="text-2xl font-bold text-foreground">Your Order</h3>
                {cart.length > 0 && (
                  <Badge className="bg-primary text-primary-foreground">
                    {cart.length} {cart.length === 1 ? "item" : "items"}
                  </Badge>
                )}
              </div>

              {cart.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <ShoppingCart className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground font-medium">
                    Your cart is empty
                  </p>
                  <p className="text-muted-foreground/70 text-sm mt-1">
                    Add some delicious items to get started
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-4 bg-muted rounded-xl border border-border"
                    >
                      <div className="flex-1">
                        <p className="font-semibold text-foreground">
                          {item.name}
                        </p>
                        <p className="text-sm text-muted-foreground">${item.price}</p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          className="rounded-full w-8 h-8 p-0"
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center font-semibold text-foreground">
                          {item.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                          className="rounded-full w-8 h-8 p-0"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  <div className="border-t border-border pt-6">
                    <div className="flex justify-between items-center mb-6">
                      <span className="text-lg font-semibold text-foreground">
                        Total:
                      </span>
                      <span className="text-2xl font-bold text-primary">
                        ${getTotal().toFixed(2)}
                      </span>
                    </div>

                    <CartModal
                      business={business}
                      trigger={
                        <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 rounded-xl shadow-soft transform hover:scale-105 transition-all duration-300">
                          <ShoppingCart className="h-5 w-5 mr-2" />
                          Checkout
                        </Button>
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default RestaurantMenu;
