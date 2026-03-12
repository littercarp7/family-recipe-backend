require('dotenv').config();
const fastify = require('fastify')({ logger: true });
const cors = require('@fastify/cors');
const multipart = require('@fastify/multipart');
const swagger = require('@fastify/swagger');
const swaggerUi = require('@fastify/swagger-ui');

// Swagger 配置
fastify.register(swagger, {
  openapi: {
    openapi: '3.0.0',
    info: {
      title: '家庭菜谱 API',
      description: '记录每一道家常菜，让做饭不再纠结',
      version: '1.0.0',
      contact: {
        name: '龙竹',
        email: 'littercarp7@gmail.com'
      }
    },
    servers: [
      { url: 'https://ck.xlj1024.cn', description: '生产环境' },
      { url: 'http://localhost:3000', description: '开发环境' }
    ],
    tags: [
      { name: 'recipes', description: '菜谱相关接口' },
      { name: 'ai', description: 'AI 功能接口' }
    ]
  }
});

fastify.register(swaggerUi, {
  routePrefix: '/doc',
  uiConfig: {
    docExpansion: 'list',
    deepLinking: true
  },
  staticCSP: true
});

// 注册插件
fastify.register(cors, { origin: true });
fastify.register(multipart, { limits: { fileSize: 10 * 1024 * 1024 } });

// 健康检查
fastify.get('/api/health', {
  schema: {
    description: '健康检查接口',
    tags: ['system'],
    response: {
      200: {
        type: 'object',
        properties: {
          status: { type: 'string' },
          timestamp: { type: 'string' }
        }
      }
    }
  }
}, async (request, reply) => {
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
    console.log(`📖 API 文档: http://${host}:${port}/doc`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();