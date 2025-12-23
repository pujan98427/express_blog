// backend/scripts/migrate-add-slug.js
// Migration: Add slug column to posts table
require('dotenv').config();
const pool = require('../db');

async function migrate() {
  try {
    console.log('Starting migration: Adding slug column to posts table...\n');
    
    // Step 1: Check if column already exists
    const [columns] = await pool.query('DESCRIBE posts');
    const columnNames = columns.map(col => col.Field);
    
    if (columnNames.includes('slug')) {
      console.log('✅ Migration already completed! slug column exists.');
      process.exit(0);
    }
    
    console.log('Adding slug column...\n');
    
    // Step 2: Add slug column
    // VARCHAR(255) - enough for most slugs
    // UNIQUE - ensures no duplicate slugs
    // NULL initially - existing posts won't have slugs yet
    // AFTER title - places it right after title column (logical order)
    await pool.query(`
      ALTER TABLE posts 
      ADD COLUMN slug VARCHAR(255) NULL UNIQUE AFTER title
    `);
    console.log('✅ Added slug column (VARCHAR(255), UNIQUE)');
    
    // Step 3: Generate slugs for existing posts (if any)
    // This is important! Existing posts need slugs too
    const [existingPosts] = await pool.query(
      'SELECT id, title FROM posts WHERE slug IS NULL'
    );
    
    if (existingPosts.length > 0) {
      console.log(`\nGenerating slugs for ${existingPosts.length} existing posts...`);
      
      // Simple slug generation function
      function generateSlug(title) {
        return title
          .toLowerCase()
          .trim()
          .replace(/[^\w\s-]/g, '') // Remove special characters
          .replace(/[\s_-]+/g, '-')  // Replace spaces/underscores with hyphens
          .replace(/^-+|-+$/g, '');  // Remove leading/trailing hyphens
      }
      
      // Update each post with a slug
      for (const post of existingPosts) {
        let baseSlug = generateSlug(post.title);
        let slug = baseSlug;
        let counter = 1;
        
        // Handle duplicate slugs (if two posts have same title)
        while (true) {
          const [existing] = await pool.query(
            'SELECT id FROM posts WHERE slug = ? AND id != ?',
            [slug, post.id]
          );
          
          if (existing.length === 0) {
            break; // Slug is unique, use it
          }
          
          // Slug exists, append number
          slug = `${baseSlug}-${counter}`;
          counter++;
        }
        
        await pool.query(
          'UPDATE posts SET slug = ? WHERE id = ?',
          [slug, post.id]
        );
        
        console.log(`  ✓ Generated slug for post #${post.id}: "${slug}"`);
      }
      
      console.log('\n✅ All existing posts now have slugs!');
    } else {
      console.log('\n⏭️  No existing posts to update.');
    }
    
    // Step 4: Verify migration
    console.log('\n--- Verification ---');
    const [newColumns] = await pool.query('DESCRIBE posts');
    console.log('\nCurrent posts table structure:');
    newColumns.forEach(col => {
      const unique = col.Key === 'UNI' ? ' (UNIQUE)' : '';
      console.log(`  - ${col.Field} (${col.Type})${unique}`);
    });
    
    const slugColumn = newColumns.find(col => col.Field === 'slug');
    
    if (slugColumn) {
      console.log('\n✅ Migration completed successfully!');
      console.log('   Your database now has a slug column.');
      console.log('   Next steps:');
      console.log('   1. Update backend/routes/posts.js to generate slugs on new posts');
      console.log('   2. Update frontend to use slugs in URLs');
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
ADD COLUMN slug VARCHAR(255) NULL UNIQUE AFTER title;
    `);
    process.exit(1);
  }
}

migrate();

