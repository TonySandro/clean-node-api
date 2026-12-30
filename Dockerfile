# --ignore-scripts: skips husky's "prepare", which is absent with --omit=dev.
# bcrypt 6 still loads because it ships prebuilt binaries.

FROM node:24 AS deps
WORKDIR /usr/src/clean-node-api
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

# Used by Docker-compose.yml, which mounts ./src: saving a file restarts the server.
FROM deps AS dev
USER node
EXPOSE 5050 9222
CMD ["node_modules/.bin/nodemon", "-L", "--watch", "src", "--ext", "ts", "--exec", "node --inspect=0.0.0.0:9222 -r sucrase/register", "src/main/server.ts"]

FROM deps AS build
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Default target: docker build -t clean-node-api .
FROM node:24 AS production
ENV NODE_ENV=production
WORKDIR /usr/src/clean-node-api
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY --from=build /usr/src/clean-node-api/dist ./dist
USER node
EXPOSE 5050
CMD ["node", "dist/main/server.js"]
