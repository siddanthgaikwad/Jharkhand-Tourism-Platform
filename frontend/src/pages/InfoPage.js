import React from "react";
import { Link, useLocation } from "react-router-dom";

const PAGES = {
  "/privacy": {
    title: "Privacy Policy",
    body: [
      "This is a portfolio demo seeded with sample data. Do not enter real personal, payment or booking details.",
      "Accounts you create for the demo store the name, email and role you provide so login, dashboards and orders can work. Passwords are hashed by the backend and are never shown in the UI.",
      "Sample destinations, handicrafts, orders, itineraries, feedback and reviews are demo content, not real businesses or bookings.",
    ],
  },
  "/terms": {
    title: "Terms of Service",
    body: [
      "This site is a demonstration project, not an official Jharkhand Tourism booking service. Listings, prices, availability and orders shown here are sample data and create no real reservation or payment obligation.",
      "The itinerary planner and chatbot use rule-based/template fallbacks on the live demo (Gemini/Groq keys are not configured), so suggestions may be incomplete — verify travel details from official sources before travelling.",
      "Use the demo respectfully: do not upload unlawful content or attempt to disrupt the service.",
    ],
  },
};

const LINKS = [
  ["/", "Home"], ["/destinations", "Destinations"], ["/marketplace", "Marketplace"],
  ["/itinerary", "Plan Your Trip"], ["/itinerary/saved", "Saved Itineraries"],
  ["/about", "About Us"], ["/contact", "Contact"], ["/login", "Login"],
  ["/signup", "Sign Up"], ["/dashboard", "Dashboard"],
  ["/privacy", "Privacy Policy"], ["/terms", "Terms of Service"],
];

export default function InfoPage() {
  const { pathname } = useLocation();
  if (pathname === "/sitemap") {
    return (
      <main className="container mx-auto px-4 py-16 max-w-3xl">
        <h1 className="text-3xl font-bold mb-6">Sitemap</h1>
        <ul className="space-y-2">
          {LINKS.map(([to, label]) => (
            <li key={to}><Link className="text-orange-600 hover:underline" to={to}>{label}</Link></li>
          ))}
        </ul>
      </main>
    );
  }
  const page = PAGES[pathname] || PAGES["/privacy"];
  return (
    <main className="container mx-auto px-4 py-16 max-w-3xl">
      <h1 className="text-3xl font-bold mb-6">{page.title}</h1>
      {page.body.map((para) => <p key={para} className="mb-4 text-gray-700">{para}</p>)}
      <Link className="text-orange-600 hover:underline" to="/">Back to home</Link>
    </main>
  );
}
