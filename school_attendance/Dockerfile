# Production image: build with Node, serve the static files with Nginx.
#   docker build --build-arg VITE_API_BASE_URL=https://api.example.com/api/v1 -t school-erp-web .
#   docker run -p 8080:80 school-erp-web
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY . .
ARG VITE_API_BASE_URL=/api/v1
ARG VITE_APP_NAME="School ERP"
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL VITE_APP_NAME=$VITE_APP_NAME
RUN npm run build

FROM nginx:1.27-alpine
COPY deploy/nginx.docker.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
