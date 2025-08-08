# Virinchi V1 - AI-Enabled Equipment Research & CAD Platform

## 🎯 **Project Overview**
An AI-powered web application for planners, engineers, and architects to conduct deep equipment research, generate detailed reports, and create 2D CAD drawings with automated layout generation capabilities.

## 🚀 **Current Status: Backend Foundation Complete**

### ✅ **Completed Features**
- **Project Architecture & Planning** - Complete system design and development roadmap
- **Backend Infrastructure** - Node.js + Express + TypeScript server setup
- **Database Models** - MongoDB schemas for Users, Equipment, and Reports
- **Authentication System** - JWT-based auth with role-based access control
- **AI Integration** - Google AI (Gemini) service for equipment research
- **API Endpoints** - RESTful APIs for all core functionality
- **Validation & Error Handling** - Comprehensive input validation and error management
- **Logging & Security** - Winston logging, rate limiting, CORS, and security headers

### 🔧 **Core Components Built**
1. **User Management** - Registration, login, profile management with roles (planner/engineer/architect/admin)
2. **Equipment Research** - AI-powered equipment search and data extraction
3. **Report Generation** - Template-based reports with AI content generation
4. **CAD Integration** - 2D CAD specification generation framework
5. **Database Operations** - Equipment library with advanced search and filtering

### 🛠️ **Technology Stack**
- **Backend**: Node.js, Express, TypeScript, MongoDB, Mongoose
- **AI Integration**: Google AI API (Gemini Pro)
- **Authentication**: JWT with bcrypt password hashing
- **Validation**: Express-validator with custom middleware
- **Security**: Helmet, CORS, rate limiting
- **Logging**: Winston with multiple transport levels

### 📁 **Project Structure**
```
virinchi_v1/
├── backend/                 # Node.js API server
│   ├── src/
│   │   ├── controllers/     # API request handlers
│   │   ├── models/          # MongoDB data models
│   │   ├── routes/          # API route definitions
│   │   ├── services/        # Business logic & AI integration
│   │   ├── middleware/      # Authentication, validation, errors
│   │   └── utils/           # Helper functions & logging
│   ├── package.json
│   └── tsconfig.json
├── frontend/                # React application (planned)
├── shared/                  # Shared types and utilities
├── docs/                    # Documentation
├── ARCHITECTURE.md          # System architecture details
├── DEVELOPMENT_PLAN.md      # Development roadmap
└── README.md
```

### 🔑 **API Endpoints Available**
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile
- `GET /api/equipment/search` - AI-powered equipment search
- `GET /api/equipment/:id` - Get equipment details
- `POST /api/equipment` - Create equipment entry
- `GET /api/reports` - Get user reports
- `POST /api/reports` - Create new report
- `GET /api/reports/templates` - Get report templates

### 📋 **Next Steps**
1. **Frontend Development** - React application with TypeScript
2. **AI Enhancement** - Improve equipment research accuracy
3. **CAD Implementation** - 2D drawing generation and viewer
4. **PDF Generation** - Report export functionality
5. **File Upload** - Equipment images and documents
6. **Testing** - Unit and integration tests
7. **Deployment** - Docker containerization and cloud deployment

### 🚦 **Getting Started**

#### Prerequisites
- Node.js 18+
- MongoDB (local or cloud)
- Google AI API key

#### Installation
1. Clone the repository
2. Navigate to backend directory: `cd backend`
3. Install dependencies: `npm install`
4. Copy environment variables: `cp ../.env.example ../.env`
5. Update `.env` with your database and API keys
6. Start development server: `npm run dev`

#### Environment Variables
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/virinchi_v1
JWT_SECRET=your_jwt_secret_here
GOOGLE_AI_API_KEY=your_google_ai_api_key
```

### 🧪 **Testing the API**
Use tools like Postman or curl to test the API endpoints:

```bash
# Register a new user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"password123","role":"engineer"}'

# Search for equipment
curl -X GET "http://localhost:5000/api/equipment/search?query=industrial pumps" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 📚 **Documentation**
- [System Architecture](./ARCHITECTURE.md) - Detailed system design
- [Development Plan](./DEVELOPMENT_PLAN.md) - Implementation roadmap

### 👥 **User Roles**
- **Planner** - Basic equipment research and report viewing
- **Engineer** - Equipment research, report creation, and basic CAD access
- **Architect** - Full access including equipment management and advanced CAD
- **Admin** - User management and system administration

### 🔮 **Future Features**
- Advanced CAD drawing tools
- Automatic layout generation
- Equipment cost analysis
- Supplier integration
- Mobile application
- Collaborative features
- Advanced analytics

---

**Status**: Backend development complete ✅ | Frontend development pending 🔄

**Last Updated**: August 9, 2025