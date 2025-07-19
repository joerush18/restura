// Test script to create a test order and demonstrate real-time functionality
// Run this script to test the real-time order updates

const createTestOrder = async () => {
  try {
    const response = await fetch("http://localhost:3000/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        businessId: "your-business-id-here", // Replace with actual business ID
        orderType: "DELIVERY",
        customerName: "Test Customer",
        customerEmail: "test@example.com",
        customerPhone: "+1234567890",
        deliveryAddress: "123 Test Street, Test City",
        deliveryInstructions: "Ring doorbell twice",
        items: [
          {
            menuId: "your-menu-id-here", // Replace with actual menu ID
            quantity: 2,
            price: 12.99,
          },
          {
            menuId: "your-menu-id-here", // Replace with actual menu ID
            quantity: 1,
            price: 8.99,
          },
        ],
      }),
    });

    const result = await response.json();

    if (result.success) {
      console.log("✅ Test order created successfully!");
      console.log("Order Number:", result.order.orderNumber);
      console.log("Total:", result.order.total);
      console.log("Status:", result.order.status);
      console.log("\n📱 Check your dashboard - you should see:");
      console.log("1. A toast notification for the new order");
      console.log("2. The notification bell with a badge");
      console.log("3. The order appearing in the orders table");
      console.log("4. Updated statistics in the cards");
    } else {
      console.log("❌ Failed to create test order:", result.error);
    }
  } catch (error) {
    console.error("❌ Error creating test order:", error);
  }
};

// Instructions for using this script:
console.log("🚀 Real-time Order Updates Test");
console.log("================================");
console.log("");
console.log("To test the real-time functionality:");
console.log("1. Make sure your app is running on http://localhost:3000");
console.log("2. Open the orders page in your dashboard");
console.log(
  "3. Replace the businessId and menuId in this script with real values"
);
console.log("4. Run this script: node test-order.js");
console.log("5. Watch for real-time updates in your dashboard!");
console.log("");
console.log("Features you should see:");
console.log("✅ Toast notification for new order");
console.log("✅ Notification bell with badge");
console.log("✅ Order appears in table immediately");
console.log("✅ Statistics update in real-time");
console.log("✅ Polling continues every 5 seconds");
console.log("");

// Uncomment the line below to run the test
// createTestOrder();
