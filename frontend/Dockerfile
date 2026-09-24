FROM node:20-alpine

WORKDIR /app

# Copy package definition files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy project files
COPY . .

# Expose Vite dev port
EXPOSE 5173

# Run Vite dev server with host binding
CMD ["npm", "run", "dev"]
