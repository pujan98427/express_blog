// Automated database migration script
// This will add the required columns for binary image storage
require('dotenv').config();
const pool = require('../db');

async function migrate() {
  try {
    console.log('Starting database migration...\n');
    
    // Check if columns already exist
    const [columns] = await pool.query('DESCRIBE posts');
    const columnNames = columns.map(col => col.Field);
    
    if (columnNames.includes('image_data') && columnNames.includes('image_mime_type')) {
      console.log('✅ Migration already completed! Columns exist.');
      process.exit(0);
    }
    
    console.log('Adding image_data and image_mime_type columns...\n');
    
    // Add image_data column
    if (!columnNames.includes('image_data')) {
      await pool.query(`
        ALTER TABLE posts 
        ADD COLUMN image_data LONGBLOB NULL AFTER category
      `);
      console.log('✅ Added image_data column (LONGBLOB)');
    } else {
      console.log('⏭️  image_data column already exists');
    }
    
    // Add image_mime_type column
    if (!columnNames.includes('image_mime_type')) {
      await pool.query(`
        ALTER TABLE posts 
        ADD COLUMN image_mime_type VARCHAR(100) NULL AFTER image_data
      `);
      console.log('✅ Added image_mime_type column (VARCHAR(100))');
    } else {
      console.log('⏭️  image_mime_type column already exists');
    }
    
    // Verify migration
    console.log('\n--- Verification ---');
    const [newColumns] = await pool.query('DESCRIBE posts');
    console.log('\nCurrent posts table structure:');
    newColumns.forEach(col => {
      console.log(`  - ${col.Field} (${col.Type})`);
    });
    
    const hasImageData = newColumns.some(col => col.Field === 'image_data');
    const hasImageMimeType = newColumns.some(col => col.Field === 'image_mime_type');
    
    if (hasImageData && hasImageMimeType) {
      console.log('\n✅ Migration completed successfully!');
      console.log('   Your database is now ready for binary image storage.');
    } else {
      console.log('\n❌ Migration incomplete. Please check the errors above.');
      process.exit(1);
    }
    
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Migration failed:', err.message);
    console.error('\nFull error:', err);
    console.log('\n💡 Alternative: Run the SQL manually in phpMyAdmin:');
    console.log(`
ALTER TABLE posts 
ADD COLUMN image_data LONGBLOB NULL AFTER category,
ADD COLUMN image_mime_type VARCHAR(100) NULL AFTER image_data;
    `);
    process.exit(1);
  }
}

migrate();


