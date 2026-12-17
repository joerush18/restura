import { authMiddleware } from "@clerk/nextjs";

export default authMiddleware({
  publicRoutes: [
    "/",
    "/restaurant/:path*",
    "/api/orders",
    "/api/stripe/webhook",
    "/api/deals/quote",
    "/api/club/:path*",
    "/api/bookings",
    "/api/reviews",
    "/api/tables",
    "/api/categories",
    "/api/table-status",
    "/api/table-status/:path*",
    "/api/cron/emails",
    "/api/email/unsubscribe",
  ],
  ignoredRoutes: ["/api/webhooks/:path*", "/_next/:path*", "/favicon.ico"],
});

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
