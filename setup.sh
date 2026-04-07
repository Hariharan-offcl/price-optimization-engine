#!/bin/bash

# Price Optimization Engine - Quick Setup Script
# Run this script to set up and start all services

echo "🚀 Setting up Price Optimization Engine..."

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js 18+ first.${NC}"
    exit 1
fi

# Check if Python is installed
if ! command -v python &> /dev/null && ! command -v python3 &> /dev/null; then
    echo -e "${RED}❌ Python is not installed. Please install Python 3.9+ first.${NC}"
    exit 1
fi

PYTHON_CMD=$(command -v python3 || command -v python)
echo -e "${GREEN}✓ Found Python: $PYTHON_CMD${NC}"

# Function to setup and start ML service
setup_ml_service() {
    echo -e "${YELLOW}📦 Setting up ML Service...${NC}"
    cd ml-service

    # Create virtual environment if it doesn't exist
    if [ ! -d "venv" ]; then
        echo "Creating Python virtual environment..."
        $PYTHON_CMD -m venv venv
    fi

    # Activate virtual environment
    if [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "win32" ]]; then
        source venv/Scripts/activate
    else
        source venv/bin/activate
    fi

    # Install dependencies
    echo "Installing Python dependencies..."
    pip install -q -r requirements.txt

    echo -e "${GREEN}✓ ML Service ready${NC}"
    cd ..
}

# Function to setup Backend
setup_backend() {
    echo -e "${YELLOW}📦 Setting up Backend...${NC}"
    cd backend

    if [ ! -d "node_modules" ]; then
        echo "Installing Node.js dependencies..."
        npm install
    else
        echo "Node modules already installed"
    fi

    echo -e "${GREEN}✓ Backend ready${NC}"
    cd ..
}

# Function to setup Frontend
setup_frontend() {
    echo -e "${YELLOW}📦 Setting up Frontend...${NC}"
    cd web-ui

    if [ ! -d "node_modules" ]; then
        echo "Installing Node.js dependencies..."
        npm install
    else
        echo "Node modules already installed"
    fi

    echo -e "${GREEN}✓ Frontend ready${NC}"
    cd ..
}

# Setup all services
setup_ml_service
setup_backend
setup_frontend

echo ""
echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo "To start the services, open 3 terminal windows and run:"
echo ""
echo -e "${YELLOW}Terminal 1 - ML Service:${NC}"
echo "  cd ml-service"
if [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "win32" ]]; then
    echo "  venv\\Scripts\\activate"
else
    echo "  source venv/bin/activate"
fi
echo "  uvicorn main:app --reload --port 8000"
echo ""
echo -e "${YELLOW}Terminal 2 - Backend:${NC}"
echo "  cd backend"
echo "  node server.js"
echo ""
echo -e "${YELLOW}Terminal 3 - Frontend:${NC}"
echo "  cd web-ui"
echo "  npm run dev"
echo ""
echo -e "${GREEN}Then open http://localhost:5173 in your browser${NC}"
echo ""
echo "Optional: Get a free FRED API key for real economic data:"
echo "  https://fred.stlouisfed.org/docs/api/api_key.html"
