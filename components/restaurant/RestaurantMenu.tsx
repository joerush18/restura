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
import OrderModal from "./OrderModal";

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
  const [cart, setCart] = useState<
    Array<{ id: string; name: string; price: number; quantity: number }>
  >([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const allCategories = business.categories || [];
  const allMenuItems = allCategories.flatMap((category) =>
    category.menues.map((item) => ({ ...item, category: category.title }))
  );

  const filteredItems =
    selectedCategory === "all"
      ? allMenuItems
      : allCategories.find((cat) => cat.title === selectedCategory)?.menues ||
        [];

  const addToCart = (item: any) => {
    const existingItem = cart.find((cartItem) => cartItem.id === item.id);

    if (existingItem) {
      setCart(
        cart.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        )
      );
    } else {
      setCart([
        ...cart,
        {
          id: item.id,
          name: item.title,
          price: parseFloat(item.price),
          quantity: 1,
        },
      ]);
    }
  };

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter((item) => item.id !== itemId));
  };

  const updateQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }

    setCart(
      cart.map((item) =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const getTotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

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
      className="py-20 bg-gradient-to-br from-gray-50 via-white to-gray-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Enhanced Section Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center space-x-2 mb-4">
            <Sparkles className="h-6 w-6 text-primary" />
            <span className="text-primary font-semibold">Our Menu</span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6 bg-gradient-to-r from-gray-900 via-primary to-gray-900 bg-clip-text text-transparent">
            Delicious Dishes
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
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
                    ? "bg-gradient-to-r from-primary to-primary/80 text-white shadow-lg"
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
                      ? "bg-gradient-to-r from-primary to-primary/80 text-white shadow-lg"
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
                  className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden transform hover:-translate-y-2 border border-gray-100"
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
                        className="absolute top-4 right-4 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-all duration-300"
                      >
                        <Heart
                          className={`h-5 w-5 ${
                            favorites.has(item.id)
                              ? "fill-red-500 text-red-500"
                              : "text-gray-600"
                          }`}
                        />
                      </button>

                      {/* Preparation Time Badge */}
                      {item.preparationTime && (
                        <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full shadow-lg">
                          <div className="flex items-center space-x-1 text-sm font-medium text-gray-700">
                            <Clock className="h-4 w-4" />
                            <span>{item.preparationTime} min</span>
                          </div>
                        </div>
                      )}

                      {/* Availability Badge */}
                      {item.isAvailable === false && (
                        <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                          Unavailable
                        </div>
                      )}
                    </div>
                  )}

                  {/* Enhanced Item Content */}
                  <div className="p-8">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-2xl font-bold text-gray-900 group-hover:text-primary transition-colors duration-300">
                        {item.title}
                      </h3>
                      <span className="text-2xl font-bold text-primary">
                        ${item.price}
                      </span>
                    </div>

                    <p className="text-gray-600 mb-6 leading-relaxed">
                      {item.description}
                    </p>

                    {/* Enhanced Rating */}
                    <div className="flex items-center space-x-2 mb-6">
                      <div className="flex items-center space-x-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className="h-4 w-4 fill-yellow-400 text-yellow-400"
                          />
                        ))}
                      </div>
                      <span className="text-sm text-gray-500 font-medium">
                        4.5
                      </span>
                      <span className="text-sm text-gray-400">
                        (24 reviews)
                      </span>
                    </div>

                    {/* Enhanced Add to Cart Button */}
                    <Button
                      onClick={() => addToCart(item)}
                      className="w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold py-3 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-300"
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
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Sparkles className="h-12 w-12 text-gray-400" />
                </div>
                <p className="text-gray-500 text-xl font-medium">
                  No items found in this category.
                </p>
                <p className="text-gray-400 mt-2">
                  Try selecting a different category or check back later.
                </p>
              </div>
            )}
          </div>

          {/* Enhanced Cart Sidebar */}
          <div className="lg:w-96">
            <div className="bg-white rounded-2xl shadow-xl p-8 sticky top-24 border border-gray-100">
              <div className="flex items-center space-x-3 mb-6">
                <ShoppingCart className="h-6 w-6 text-primary" />
                <h3 className="text-2xl font-bold text-gray-900">Your Order</h3>
                {cart.length > 0 && (
                  <Badge className="bg-primary text-white">
                    {cart.length} {cart.length === 1 ? "item" : "items"}
                  </Badge>
                )}
              </div>

              {cart.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ShoppingCart className="h-8 w-8 text-gray-400" />
                  </div>
                  <p className="text-gray-500 font-medium">
                    Your cart is empty
                  </p>
                  <p className="text-gray-400 text-sm mt-1">
                    Add some delicious items to get started
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-100"
                    >
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">
                          {item.name}
                        </p>
                        <p className="text-sm text-gray-600">${item.price}</p>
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
                        <span className="w-8 text-center font-semibold text-gray-900">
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

                  <div className="border-t border-gray-200 pt-6">
                    <div className="flex justify-between items-center mb-6">
                      <span className="text-lg font-semibold text-gray-900">
                        Total:
                      </span>
                      <span className="text-2xl font-bold text-primary">
                        ${getTotal().toFixed(2)}
                      </span>
                    </div>

                    <OrderModal
                      business={business}
                      cart={cart}
                      onUpdateCart={setCart}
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
