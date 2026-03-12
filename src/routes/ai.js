const { getMany } = require('../models/db');

// 阿里百炼 API 调用
async function callDashscopeAPI(messages, model = 'glm-5') {
  const response = await fetch(`${process.env.DASHSCOPE_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.DASHSCOPE_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 2000,
    }),
  });

  if (!response.ok) {
    throw new Error(`API 调用失败: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

module.exports = async function (fastify, opts) {
  // 今日推荐
  fastify.get('/recommend', async (request, reply) => {
    const recipes = await getMany('SELECT name, tags, cooking_time, difficulty, rating FROM recipes LIMIT 20');

    if (recipes.length === 0) {
      return { recommendation: '还没有菜谱，快去添加吧！' };
    }

    const prompt = `你是一个家庭烹饪顾问。根据用户的菜谱历史，推荐一道今天适合做的菜。

用户菜谱列表：
${JSON.stringify(recipes, null, 2)}

请推荐一道菜，并简要说明推荐理由（考虑季节、口味变化、营养均衡等因素）。回复格式：
菜名：xxx
理由：xxx`;

    try {
      const recommendation = await callDashscopeAPI([
        { role: 'user', content: prompt }
      ]);
      return { recommendation };
    } catch (error) {
      console.error('AI 推荐失败:', error);
      return { recommendation: '随机选一个吧！让命运决定今天吃什么 🎲' };
    }
  });

  // 食材搭配建议
  fastify.post('/ingredient-match', async (request, reply) => {
    const { ingredients } = request.body;

    if (!ingredients || ingredients.length === 0) {
      return { suggestions: '请提供食材列表' };
    }

    const prompt = `用户家里有以下食材：${ingredients.join('、')}

请推荐 2-3 道可以用这些食材做的家常菜。回复格式：
1. 菜名：xxx
   需要额外食材：xxx
   简要做法：xxx

2. 菜名：xxx
   ...`;

    try {
      const suggestions = await callDashscopeAPI([
        { role: 'user', content: prompt }
      ]);
      return { suggestions };
    } catch (error) {
      console.error('食材搭配建议失败:', error);
      return { suggestions: '暂时无法提供建议，请稍后再试' };
    }
  });

  // 做菜建议（根据历史记录的不足）
  fastify.post('/cooking-tips', async (request, reply) => {
    const { recipe_id } = request.body;

    const records = await getMany(
      `SELECT cr.notes, cr.improvements, cr.rating, r.name
       FROM cooking_records cr
       JOIN recipes r ON cr.recipe_id = r.id
       WHERE cr.recipe_id = $1
       ORDER BY cr.cooked_at DESC
       LIMIT 5`,
      [recipe_id]
    );

    if (records.length === 0) {
      return { tips: '还没有做菜记录，做一次再来看看建议吧！' };
    }

    const prompt = `用户做"${records[0].name}"这道菜的历史记录：

${records.map((r, i) => `
第${i + 1}次：
评分：${r.rating}/5
笔记：${r.notes || '无'}
不足：${r.improvements || '无'}
`).join('\n')}

请根据这些记录，给出下次做这道菜的改进建议。回复要简洁实用。`;

    try {
      const tips = await callDashscopeAPI([
        { role: 'user', content: prompt }
      ]);
      return { tips };
    } catch (error) {
      console.error('做菜建议失败:', error);
      return { tips: '暂时无法提供建议，请稍后再试' };
    }
  });

  // 新菜灵感
  fastify.post('/new-ideas', async (request, reply) => {
    const { preference, exclude } = request.body;

    const existingRecipes = await getMany('SELECT name, tags FROM recipes');

    const prompt = `用户想要尝试新菜谱。

口味偏好：${preference || '家常菜'}
已有的菜谱：${existingRecipes.map(r => r.name).join('、')}
不想做的：${exclude || '无'}

请推荐 3 道新菜谱，每道包含：
1. 菜名
2. 主要食材
3. 口味特点
4. 难度（简单/中等/困难）`;

    try {
      const ideas = await callDashscopeAPI([
        { role: 'user', content: prompt }
      ]);
      return { ideas };
    } catch (error) {
      console.error('新菜灵感失败:', error);
      return { ideas: '暂时无法提供灵感，请稍后再试' };
    }
  });
};