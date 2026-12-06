FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

FROM deps AS lint
RUN npm run lint

FROM deps AS build
ARG VITE_SITE_URL=http://localhost:8088
ARG VITE_CONTACT_EMAIL=hello@example.com
ARG VITE_MEALDB_API_KEY=1
ENV VITE_SITE_URL=$VITE_SITE_URL VITE_CONTACT_EMAIL=$VITE_CONTACT_EMAIL VITE_MEALDB_API_KEY=$VITE_MEALDB_API_KEY
RUN npm run build

FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
