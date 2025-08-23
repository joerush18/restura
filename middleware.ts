import { authMiddleware } from "@clerk/nextjs";

export default authMiddleware({
  publicRoutes: [
    "/",
    "/restaurant/:path*",
    "/api/orders",
    "/api/bookings",
    "/api/reviews",
    "/api/availabilities",
    "/api/tables",
    "/api/categories",
    "/api/table-status",
    "/api/table-status/:path*",
  ],
  ignoredRoutes: ["/api/webhooks/:path*", "/_next/:path*", "/favicon.ico"],
});

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
