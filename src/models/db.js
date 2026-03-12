const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'recipe',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'family_recipe',
});

// 查询方法
const query = async (text, params) => {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;
  console.log('Executed query', { text: text.substring(0, 50), duration, rows: result.rowCount });
  return result;
};

// 获取单行
const getOne = async (text, params) => {
  const result = await query(text, params);
  return result.rows[0];
};

// 获取多行
const getMany = async (text, params) => {
  const result = await query(text, params);
  return result.rows;
};

module.exports = {
  pool,
  query,
  getOne,
  getMany,
};