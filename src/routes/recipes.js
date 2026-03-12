const { query, getOne, getMany } = require('../models/db');

module.exports = async function (fastify, opts) {
  // 获取菜谱列表
  fastify.get('/', async (request, reply) => {
    const { page = 1, limit = 10, tag, search } = request.query;
    const offset = (page - 1) * limit;

    let sql = 'SELECT * FROM recipes WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (tag) {
      sql += ` AND $${paramIndex} = ANY(tags)`;
      params.push(tag);
      paramIndex++;
    }

    if (search) {
      sql += ` AND (name ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const recipes = await getMany(sql, params);

    // 获取总数
    let countSql = 'SELECT COUNT(*) FROM recipes WHERE 1=1';
    const countParams = [];
    let countParamIndex = 1;

    if (tag) {
      countSql += ` AND $${countParamIndex} = ANY(tags)`;
      countParams.push(tag);
      countParamIndex++;
    }

    if (search) {
      countSql += ` AND (name ILIKE $${countParamIndex} OR description ILIKE $${countParamIndex})`;
      countParams.push(`%${search}%`);
    }

    const countResult = await getOne(countSql, countParams);
    const total = parseInt(countResult.count);

    return {
      data: recipes,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

  // 获取单个菜谱
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params;

    const recipe = await getOne('SELECT * FROM recipes WHERE id = $1', [id]);

    if (!recipe) {
      reply.code(404);
      return { error: '菜谱不存在' };
    }

    // 获取烹饪记录
    const cookingRecords = await getMany(
      'SELECT * FROM cooking_records WHERE recipe_id = $1 ORDER BY cooked_at DESC',
      [id]
    );

    return {
      ...recipe,
      cooking_records: cookingRecords,
    };
  });

  // 创建菜谱
  fastify.post('/', async (request, reply) => {
    const {
      name,
      description,
      ingredients,
      steps,
      images,
      tags,
      cooking_time,
      difficulty,
    } = request.body;

    const result = await query(
      `INSERT INTO recipes (name, description, ingredients, steps, images, tags, cooking_time, difficulty)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [name, description, JSON.stringify(ingredients), JSON.stringify(steps), images || [], tags || [], cooking_time, difficulty]
    );

    reply.code(201);
    return result.rows[0];
  });

  // 更新菜谱
  fastify.put('/:id', async (request, reply) => {
    const { id } = request.params;
    const {
      name,
      description,
      ingredients,
      steps,
      images,
      tags,
      cooking_time,
      difficulty,
    } = request.body;

    const result = await query(
      `UPDATE recipes
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           ingredients = COALESCE($3, ingredients),
           steps = COALESCE($4, steps),
           images = COALESCE($5, images),
           tags = COALESCE($6, tags),
           cooking_time = COALESCE($7, cooking_time),
           difficulty = COALESCE($8, difficulty),
           updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
      [name, description, ingredients ? JSON.stringify(ingredients) : null, steps ? JSON.stringify(steps) : null, images, tags, cooking_time, difficulty, id]
    );

    if (result.rowCount === 0) {
      reply.code(404);
      return { error: '菜谱不存在' };
    }

    return result.rows[0];
  });

  // 删除菜谱
  fastify.delete('/:id', async (request, reply) => {
    const { id } = request.params;

    const result = await query('DELETE FROM recipes WHERE id = $1 RETURNING id', [id]);

    if (result.rowCount === 0) {
      reply.code(404);
      return { error: '菜谱不存在' };
    }

    return { message: '删除成功', id };
  });

  // 添加烹饪记录（做了一次这道菜）
  fastify.post('/:id/cooking-records', async (request, reply) => {
    const { id } = request.params;
    const { rating, notes, improvements, images } = request.body;

    // 检查菜谱是否存在
    const recipe = await getOne('SELECT id FROM recipes WHERE id = $1', [id]);
    if (!recipe) {
      reply.code(404);
      return { error: '菜谱不存在' };
    }

    const result = await query(
      `INSERT INTO cooking_records (recipe_id, rating, notes, improvements, images)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [id, rating, notes, improvements, images || []]
    );

    reply.code(201);
    return result.rows[0];
  });

  // 随机获取一个菜谱
  fastify.get('/random', async (request, reply) => {
    const recipe = await getOne('SELECT * FROM recipes ORDER BY RANDOM() LIMIT 1');
    return recipe || { message: '还没有菜谱，快去添加吧！' };
  });
};