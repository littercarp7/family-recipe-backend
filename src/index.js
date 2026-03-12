require('dotenv').config();
const fastify = require('fastify')({ logger: true });
const cors = require('@fastify/cors');
const multipart = require('@fastify/multipart');
const { Pool } = require('pg');

// 数据库连接池
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'recipe',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'family_recipe',
});

// 注册插件
fastify.register(cors, {
  origin: true, // 开发环境允许所有来源
});

fastify.register(multipart, {
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

// 健康检查
fastify.get('/api/health', async (request, reply) => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// 注册路由
fastify.register(require('./routes/recipes'), { prefix: '/api/recipes' });
fastify.register(require('./routes/ai'), { prefix: '/api/ai' });

// 启动服务
const start = async () => {
  try {
    const port = process.env.PORT || 3000;
    const host = process.env.HOST || '0.0.0.0';
    await fastify.listen({ port, host });
    console.log(`🚀 服务启动成功: http://${host}:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();