# Jharkhand Tourism Platform

Welcome to the Jharkhand Tourism Platform! This project is a full-stack MERN (MongoDB, Express, React, Node.js) application designed to promote and manage tourism in Jharkhand. 

## Live Demo
- Frontend: https://jharkhand-tourism-frontend-seven.vercel.app
- Backend API: https://jharkhand-tourism-backend.vercel.app/api/health
- Deployed free on Vercel with MongoDB Atlas. Seeded with sample data: 18 destinations, 7 handicrafts, 5 homestays, 3 events, 19 users, 16 orders, 9 itineraries, feedback, reviews and vendor notifications to demonstrate admin, vendor and tourist flows.

## Project Structure

The repository is divided into two main parts:
- `backend/`: Contains the Express.js server, MongoDB models, routes, and controllers.
- `frontend/`: Contains the React application built with TailwindCSS.

## Prerequisites

Before running the project, make sure you have the following installed:
- [Node.js](https://nodejs.org/) (v16+ recommended)
- [MongoDB](https://www.mongodb.com/try/download/community) (running locally or a MongoDB Atlas URI)

## Getting Started

### 1. Clone the repository
Ensure you have the project files locally.

### 2. Backend Setup
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   Ensure there is a `.env` file in the `backend` directory. You can use the provided `.env.example` as a reference. At a minimum, ensure the following is configured:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/jharkhand_tourism
   JWT_SECRET=your_jwt_secret_key_here
   ```
4. Start the backend server:
   ```bash
   npm start
   # or for development mode:
   npm run dev
   ```

### 3. Frontend Setup
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   Ensure there is a `.env` file in the `frontend` directory with the following content (if not already present):
   ```env
   REACT_APP_API_URL=http://localhost:5000
   ```
4. Start the frontend development server:
   ```bash
   npm start
   ```

## Features
- **MERN Stack**: MongoDB, Express, React, Node.js.
- **TailwindCSS**: Modern UI styling in the frontend.
- **Authentication**: JWT-based secure user authentication.
- **AI Integrations**: Includes setup for Gemini/OpenAI API configurations for dynamic features.

## Contributing
Feel free to open issues or submit pull requests with improvements.

## License
MIT License
