// Check if database schema has the required columns for binary image storage
require('dotenv').config();
const pool = require('../db');

async function checkSchema() {
  try {
    console.log('Checking database schema...\n');
    
    // Get table structure
    const [columns] = await pool.query('DESCRIBE posts');
    
    console.log('Current posts table columns:');
    columns.forEach(col => {
      console.log(`  - ${col.Field} (${col.Type})`);
    });
    
    // Check for required columns
    const columnNames = columns.map(col => col.Field);
    const hasImageData = columnNames.includes('image_data');
    const hasImageMimeType = columnNames.includes('image_mime_type');
    
    console.log('\n--- Schema Check Results ---');
    
    if (hasImageData && hasImageMimeType) {
      console.log('✅ Schema is correct! image_data and image_mime_type columns exist.');
      console.log('   Your database is ready for binary image storage.');
    } else {
      console.log('❌ Schema is missing required columns!');
      if (!hasImageData) {
        console.log('   Missing: image_data (LONGBLOB)');
      }
      if (!hasImageMimeType) {
        console.log('   Missing: image_mime_type (VARCHAR(100))');
      }
      console.log('\n📋 Run this SQL to fix it:');
      console.log(`
ALTER TABLE posts 
ADD COLUMN image_data LONGBLOB NULL AFTER category,
ADD COLUMN image_mime_type VARCHAR(100) NULL AFTER image_data;
      `);
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Error checking schema:', err.message);
    process.exit(1);
  }
}

checkSchema();


