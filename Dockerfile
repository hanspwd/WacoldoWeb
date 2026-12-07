FROM node:22-alpine AS wacoldo-web-builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_ENABLE_MICROSERVICES=true
ARG VITE_API_GATEWAY_URL=http://localhost:18080/api/v1
ARG VITE_API_TIMEOUT_MS=8000

ENV VITE_ENABLE_MICROSERVICES=${VITE_ENABLE_MICROSERVICES}
ENV VITE_API_GATEWAY_URL=${VITE_API_GATEWAY_URL}
ENV VITE_API_TIMEOUT_MS=${VITE_API_TIMEOUT_MS}

RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=wacoldo-web-builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
