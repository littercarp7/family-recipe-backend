-- 家庭菜谱数据库初始化脚本

-- 菜谱表
CREATE TABLE IF NOT EXISTS recipes (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  ingredients JSONB,          -- [{ name: '土豆', amount: '2个', unit: '个' }]
  steps JSONB,                -- [{ step: 1, content: '...', image: '...' }]
  images TEXT[],              -- 图片 URL 数组
  tags TEXT[],                -- ['家常菜', '快手菜', '宴客菜']
  cooking_time INTEGER,       -- 分钟
  difficulty VARCHAR(20),     -- 简单/中等/困难
  rating DECIMAL(2,1),        -- 平均评分
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 烹饪记录表（每次做这道菜的记录）
CREATE TABLE IF NOT EXISTS cooking_records (
  id SERIAL PRIMARY KEY,
  recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
  cooked_at TIMESTAMP DEFAULT NOW(),
  rating INTEGER,             -- 1-5 星
  notes TEXT,                 -- 这次做的笔记
  improvements TEXT,          -- 这次发现的不足
  images TEXT[],              -- 这次做的图片
  created_at TIMESTAMP DEFAULT NOW()
);

-- 食材库存表（可选：记录家里有什么食材）
CREATE TABLE IF NOT EXISTS ingredients_stock (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  quantity DECIMAL(10,2),
  unit VARCHAR(20),
  expiry_date DATE,
  added_at TIMESTAMP DEFAULT NOW()
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_recipes_tags ON recipes USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_recipes_name ON recipes(name);
CREATE INDEX IF NOT EXISTS idx_cooking_records_recipe_id ON cooking_records(recipe_id);
CREATE INDEX IF NOT EXISTS idx_cooking_records_cooked_at ON cooking_records(cooked_at DESC);

-- 触发器：更新 updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER recipes_updated_at
BEFORE UPDATE ON recipes
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

-- 插入示例数据
INSERT INTO recipes (name, description, ingredients, steps, tags, cooking_time, difficulty, rating) VALUES
('番茄炒蛋', '经典家常菜，简单美味',
  '[{"name": "番茄", "amount": "2", "unit": "个"}, {"name": "鸡蛋", "amount": "3", "unit": "个"}, {"name": "盐", "amount": "适量", "unit": ""}]',
  '[{"step": 1, "content": "番茄切块，鸡蛋打散"}, {"step": 2, "content": "热油炒鸡蛋，盛出"}, {"step": 3, "content": "炒番茄出汁，加入鸡蛋翻炒"}, {"step": 4, "content": "调味出锅"}]',
  ARRAY['家常菜', '快手菜', '素菜'],
  15, '简单', 4.5
),
('红烧肉', '肥而不腻，入口即化',
  '[{"name": "五花肉", "amount": "500", "unit": "g"}, {"name": "冰糖", "amount": "30", "unit": "g"}, {"name": "生抽", "amount": "2", "unit": "勺"}, {"name": "老抽", "amount": "1", "unit": "勺"}]',
  '[{"step": 1, "content": "五花肉切块，焯水去腥"}, {"step": 2, "content": "炒糖色至焦糖色"}, {"step": 3, "content": "放入肉块翻炒上色"}, {"step": 4, "content": "加调料和水，小火炖40分钟"}, {"step": 5, "content": "大火收汁"}]',
  ARRAY['家常菜', '硬菜', '宴客菜'],
  60, '中等', 4.8
);

COMMENT ON TABLE recipes IS '菜谱表';
COMMENT ON TABLE cooking_records IS '烹饪记录表，记录每次做菜的体验';
COMMENT ON TABLE ingredients_stock IS '食材库存表';