FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# 生产镜像
FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY --from=builder /app/dist ./dist

# 创建数据目录和上传目录
RUN mkdir -p data uploads

EXPOSE 3000
CMD ["node", "dist/app.js"]
