const express = require("express");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const app = express();

const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
	fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use("/uploads", express.static(uploadsDir));

// Middleware
app.use(helmet());
// FRONTEND_URL may be a comma-separated allowlist for extra origins.
const allowedOrigins=[...(process.env.FRONTEND_URL||"").split(",").map((s)=>s.trim()),"https://jharkhandgo.vercel.app","http://localhost:3000"].filter(Boolean);
app.use(cors({origin:(origin,cb)=>cb(null,!origin||allowedOrigins.includes(origin)),credentials:true}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// Rate limiting
const limiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	max: 300, // limit each IP to 300 requests per windowMs
	standardHeaders: true,
	legacyHeaders: false,
});
app.use("/api/", limiter);

app.get("/",(req,res)=>res.json({success:true,message:"Jharkhand Tourism API"}));
app.get("/api/health",(req,res)=>res.json({status:"OK",message:"Jharkhand Tourism API is running",db:mongoose.connection.readyState===1?"connected":"not-connected"}));
app.use("/api",async(req,res,next)=>{try{await connectDb();next();}catch(err){res.status(503).json({success:false,message:"Database connection unavailable"});}});
// Routes
app.use("/api/destinations", require("./routes/destinations"));
app.use("/api/site-settings", require("./routes/siteSettings"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/marketplace", require("./routes/marketplace"));
app.use("/api/itinerary", require("./routes/itinerary"));
app.use("/api/chatbot", require("./routes/chatbot"));
app.use("/api/feedback", require("./routes/feedback"));
app.use("/api/contact", require("./routes/contact"));
app.use("/api/analytics", require("./routes/analytics"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/vendor", require("./routes/vendor"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/reviews", require("./routes/reviews"));

// Error handling middleware
app.use((err, req, res, next) => {
	console.error(err.stack);
	res.status(err.status || 500).json({
		success: false,
		message: process.env.NODE_ENV === "production" && (err.status || 500) >= 500 ? "Internal Server Error" : err.message || "Internal Server Error",
		...(process.env.NODE_ENV === "development" && { stack: err.stack }),
	});
});

// 404 handler
app.use((req, res) => {
	res.status(404).json({
		success: false,
		message: "Route not found",
	});
});

let dbPromise;
async function connectDb(){
 if(mongoose.connection.readyState===1)return;
 if(!process.env.MONGODB_URI)throw new Error("MONGODB_URI is not configured");
 if(!dbPromise)dbPromise=mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000}).catch((err)=>{dbPromise=undefined;throw err;});
 await dbPromise;
}
if(!process.env.VERCEL){
 const PORT=process.env.PORT||5000;
 if(!process.env.JWT_SECRET)console.warn("Warning: JWT_SECRET is not set; auth routes will fail until it is configured.");
 app.listen(PORT,()=>console.log(`Server running on port ${PORT}`));
 connectDb().catch(err=>console.error(`Database connection failed: ${err.message}`));
}
module.exports = app;
