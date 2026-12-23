FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir -p /data /keys && chown node:node /data /keys
COPY package.json server.ts ./
COPY backend/ backend/
COPY frontend/ frontend/
COPY game/ game/
COPY config/skills/ config/skills/
USER node
ENV NODE_ENV=production BIND_ADDRESS=0.0.0.0 PORT=3786 DATA_FILE=/data/stories.db NIGHT_KEY_FILE=/keys/master.key
EXPOSE 3786
HEALTHCHECK --interval=10s --timeout=4s --start-period=5s --retries=5 CMD ["node","-e","fetch('http://127.0.0.1:3786/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "server.ts"]
