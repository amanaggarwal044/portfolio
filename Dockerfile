# Build the static site. This stage runs on the build machine's own architecture.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app
COPY package.json ./
COPY scripts ./scripts
COPY src ./src
RUN npm run build

# Serve it. This stage only copies files, so it can be built for x86 or ARM instances.
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=2s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
