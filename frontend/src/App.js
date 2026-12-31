import React from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ChatBot from "./components/ChatBot";
import Home from "./pages/Home";
import Destinations from "./pages/Destinations";
import DestinationDetail from "./pages/DestinationDetail";
import Marketplace from "./pages/Marketplace";
import ProductDetail from "./pages/ProductDetail";
import Checkout from "./pages/Checkout";
import Itinerary from "./pages/Itinerary";
import ItineraryPlanView from "./pages/ItineraryPlanView";
import SavedItineraries from "./pages/SavedItineraries";
import About from "./pages/About";
import Contact from "./pages/Contact";
import DashboardRouter from "./pages/DashboardRouter";
import TouristDashboard from "./pages/TouristDashboard";
import VendorDashboard from "./pages/VendorDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import InfoPage from "./pages/InfoPage";

function Layout({ children }) {
	const location = useLocation();
	const pathname = location.pathname;
	const isDashboardRoute = pathname.startsWith("/dashboard");
	// Site navbar only on public pages + tourist/vendor dashboards (not admin).
	const showSiteNavbar =
		!isDashboardRoute ||
		pathname === "/dashboard/tourist" ||
		pathname === "/dashboard/vendor";

	return (
		<>
			{showSiteNavbar && <Navbar />}
			{children}
			{!isDashboardRoute && <Footer />}
			{!isDashboardRoute && <ChatBot />}
		</>
	);
}

function App() {
	return (
		<Router>
			<Layout>
				<Routes>
					<Route path="/" element={<Home />} />
					<Route path="/destinations/:id" element={<DestinationDetail />} />
					<Route path="/destinations" element={<Destinations />} />
					<Route path="/marketplace/checkout" element={<Checkout />} />
					<Route path="/marketplace/:id" element={<ProductDetail />} />
					<Route path="/marketplace" element={<Marketplace />} />
					<Route path="/itinerary/plan/:id" element={<ItineraryPlanView />} />
					<Route path="/itinerary/saved" element={<SavedItineraries />} />
					<Route path="/itinerary" element={<Itinerary />} />
					<Route path="/about" element={<About />} />
					<Route path="/contact" element={<Contact />} />

					{/* Dashboard Routes */}
					<Route path="/dashboard" element={<DashboardRouter />} />
					<Route path="/dashboard/tourist" element={<TouristDashboard />} />
					<Route path="/dashboard/vendor" element={<VendorDashboard />} />
					<Route path="/dashboard/admin" element={<AdminDashboard />} />

					{/* Auth Routes */}
					<Route path="/login" element={<Login />} />
					<Route path="/signup" element={<Signup />} />
					<Route path="/privacy" element={<InfoPage />} />
					<Route path="/terms" element={<InfoPage />} />
					<Route path="/sitemap" element={<InfoPage />} />
					<Route path="*" element={<InfoPage />} />
				</Routes>
			</Layout>
		</Router>
	);
}

export default App;
