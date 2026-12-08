# Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus
FROM node:22-bookworm-slim
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.18.0 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
RUN CI=1 pnpm install --frozen-lockfile
RUN pnpm exec playwright install --with-deps chromium && apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-noto-core && rm -rf /var/lib/apt/lists/*
COPY . .
RUN pnpm build
ENV NODE_ENV=production
ENV PORT=3000
ENV DEMO_MODE=true
EXPOSE 3000
CMD ["node", "dist/index.js"]
