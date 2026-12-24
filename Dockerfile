FROM node:24-bookworm-slim AS frontend-build
WORKDIR /build/Frontend
COPY Frontend/package.json Frontend/package-lock.json ./
RUN npm ci
COPY Frontend/ ./
RUN npm run build

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV FRONTEND_DIST_PATH=/app/Frontend/dist
WORKDIR /app/Backend

COPY Backend/package.json Backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node Backend/src ./src
COPY --chown=node:node Backend/scripts ./scripts
COPY --chown=node:node Backend/migrations ./migrations
COPY --chown=node:node --from=frontend-build /build/Frontend/dist /app/Frontend/dist

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/server.js"]
