// routes/posts.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const pool = require('../db');

// Helper function to sanitize slug (clean and format)
function sanitizeSlug(slug) {
  return slug
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters (keep only letters, numbers, spaces, hyphens)
    .replace(/[\s_-]+/g, '-')  // Replace spaces, underscores, multiple hyphens with single hyphen
    .replace(/^-+|-+$/g, '');  // Remove leading and trailing hyphens
}

async function checkSlugUnique(slug, excludeId = null) {
  try {
    let query = 'SELECT id FROM posts WHERE slug = ?';
    let params = [slug];
    
    if (excludeId) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    
    const [rows] = await pool.query(query, params);
    return rows.length === 0; // Returns true if slug is unique (no rows found)
  } catch (err) {
    console.error('Error checking slug uniqueness:', err);
    throw err;
  }
}

// Configure multer to store file in memory as buffer (for binary storage)
// memoryStorage() stores files in memory as Buffer objects instead of saving to disk
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// POST /posts — create new post (multipart/form-data)
// Stores image as binary (BLOB) in database
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { title, category, slug } = req.body;
    
    // Sanitize slug only if it exists (to avoid errors)
    const sanitizedSlug = slug ? sanitizeSlug(slug) : '';
    
    // Validate each field and collect specific errors
    const errors = {};
    if (!title || title.trim() === '') {
      errors.title = 'Title is required';
    }
    if (!category || category.trim() === '') {
      errors.category = 'Category is required';
    }
    if (!slug || slug.trim() === '') {
      errors.slug = 'Slug is required';
    } else if (sanitizedSlug === '') {
      // If slug becomes empty after sanitization, it's invalid
      errors.slug = 'Slug contains only invalid characters';
    } else {
      // Validate slug format (only lowercase letters, numbers, and hyphens)
      const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
      if (!slugRegex.test(sanitizedSlug)) {
        errors.slug = 'Slug can only contain lowercase letters, numbers, and hyphens';
      }
    }
    
    if (!req.file) {
      errors.image = 'Image is required';
    }
    
    // If there are validation errors, return them
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ 
        error: 'Validation failed',
        errors: errors
      });
    }

    const isUnique = await checkSlugUnique(sanitizedSlug);
    if (!isUnique) {
      return res.status(400).json({
        error: 'Validation failed',
        errors: {
          slug: 'This slug is already taken. Please choose a different one.'
        }
      });
    }
    // req.file.buffer contains the binary image data
    // We store this directly in the database as BLOB
    const imageBuffer = req.file.buffer;
    const imageMimeType = req.file.mimetype; // e.g., 'image/jpeg', 'image/png'

    // Insert post with binary image data
    const [result] = await pool.query(
      'INSERT INTO posts (title, slug, category, image_data, image_mime_type) VALUES (?, ?, ?, ?, ?)',
      [title, sanitizedSlug, category, imageBuffer, imageMimeType]
    );

    const insertedId = result.insertId;
    
    // Return post data (without image binary to keep response small)
    // Use GET /posts/:id/image to retrieve the image
    const [rows] = await pool.query(
      'SELECT id, title, slug, category, image_mime_type, created_at FROM posts WHERE id = ?',
      [insertedId]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('Error creating post:', err);
    
    // Handle duplicate slug error (MySQL error code 1062)
    if (err.code === 'ER_DUP_ENTRY' && err.message.includes('slug')) {
      return res.status(400).json({
        error: 'Validation failed',
        errors: {
          slug: 'This slug is already taken. Please choose a different one.'
        }
      });
    }
    // In development, show detailed error; in production, show generic message
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Server error' 
      : err.message || 'Server error';
    res.status(500).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV !== 'production' ? err.message : undefined
    });
  }
});

// GET /posts/categories — get all unique categories
router.get('/categories', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT DISTINCT category FROM posts WHERE category IS NOT NULL AND category != "" ORDER BY category ASC'
    );
    const categories = rows.map(row => row.category);
    res.json({ categories });
  } catch (err) {
    console.error('Error fetching categories:', err);
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Server error' 
      : err.message || 'Server error';
    res.status(500).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV !== 'production' ? err.message : undefined
    });
  }
});

// GET /posts — list all posts (without image binary data)
router.get('/', async (req, res) => {
  try {

    let page = parseInt(req.query.page) || 1;
    let limit = parseInt(req.query.limit) || 10;
    const category = req.query.category; // Optional category filter

    if(page < 1) page = 1;
    if(limit < 1) limit = 10;

    const offset = (page - 1) * limit; 

    // Build query with optional category filter
    let countQuery = 'SELECT COUNT(*) as total FROM posts';
    let dataQuery = 'SELECT id, title, slug, category, image_mime_type, created_at FROM posts';
    const queryParams = [];
    
    if (category && category !== 'all' && category.trim() !== '') {
      countQuery += ' WHERE category = ?';
      dataQuery += ' WHERE category = ?';
      queryParams.push(category);
    }
    
    dataQuery += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [countResult] = await pool.query(countQuery, category && category !== 'all' && category.trim() !== '' ? [category] : []);
    const totalPosts = countResult[0].total;
    const totalPages = Math.ceil(totalPosts / limit);
    
    // Don't select image_data to keep response size small
    const [rows] = await pool.query(dataQuery, queryParams);
    
    res.json({
      data:rows,
      pagination:{
        currentPage:page,
        totalPages: totalPages,
        totalPosts: totalPosts,
        limit:limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      }
    });
  } catch (err) {
    console.error('Error fetching posts:', err);
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Server error' 
      : err.message || 'Server error';
    res.status(500).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV !== 'production' ? err.message : undefined
    });
  }
});

// GET /posts/slug/:slug — get post by slug (must be before /:id route)
router.get('/slug/:slug', async (req, res) => {
  try {
    const slug = req.params.slug;
    
    const [rows] = await pool.query(
      'SELECT id, title, slug, category, image_data, image_mime_type, created_at FROM posts WHERE slug = ?',
      [slug]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const post = rows[0];
    
    // Convert binary image to base64 for JSON response
    if (post.image_data) {
      post.image_base64 = post.image_data.toString('base64');
      post.image_url = `data:${post.image_mime_type};base64,${post.image_base64}`;
    }
    
    // Remove binary data from response (keep it small)
    delete post.image_data;
    
    res.json(post);
  } catch (err) {
    console.error('Error fetching post by slug:', err);
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Server error' 
      : err.message || 'Server error';
    res.status(500).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV !== 'production' ? err.message : undefined
    });
  }
});

// GET /posts/:id/image — retrieve image binary data for a specific post
router.get('/:id/image', async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    
    const [rows] = await pool.query(
      'SELECT image_data, image_mime_type FROM posts WHERE id = ?',
      [postId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const imageData = rows[0].image_data;
    const mimeType = rows[0].image_mime_type || 'image/jpeg';

    if (!imageData) {
      return res.status(404).json({ error: 'Image not found' });
    }

    // Set appropriate headers for image response
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', imageData.length);
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
    
    // Send binary image data
    res.send(imageData);
  } catch (err) {
    console.error('Error fetching image:', err);
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Server error' 
      : err.message || 'Server error';
    res.status(500).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV !== 'production' ? err.message : undefined
    });
  }
});

// PUT /posts/slug/:slug — update post by slug
router.put('/slug/:slug', upload.single('image'), async (req, res) => {
  try {
    const { title, category, slug: newSlug } = req.body;
    const currentSlug = req.params.slug;
    
    // Get current post to find its ID
    const [currentPost] = await pool.query(
      'SELECT id FROM posts WHERE slug = ?',
      [currentSlug]
    );

    if (currentPost.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const postId = currentPost[0].id;

    // Sanitize new slug if provided
    const sanitizedSlug = newSlug ? sanitizeSlug(newSlug) : currentSlug;
    
    // Validate fields
    const errors = {};
    if (!title || title.trim() === '') {
      errors.title = 'Title is required';
    }
    if (!category || category.trim() === '') {
      errors.category = 'Category is required';
    }
    if (!sanitizedSlug || sanitizedSlug.trim() === '') {
      errors.slug = 'Slug is required';
    } else {
      const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
      if (!slugRegex.test(sanitizedSlug)) {
        errors.slug = 'Slug can only contain lowercase letters, numbers, and hyphens';
      }
    }
    
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ 
        error: 'Validation failed',
        errors: errors
      });
    }

    // Check if new slug is unique (excluding current post)
    if (sanitizedSlug !== currentSlug) {
      const isUnique = await checkSlugUnique(sanitizedSlug, postId);
      if (!isUnique) {
        return res.status(400).json({
          error: 'Validation failed',
          errors: {
            slug: 'This slug is already taken. Please choose a different one.'
          }
        });
      }
    }

    // Prepare update query
    let updateQuery = 'UPDATE posts SET title = ?, slug = ?, category = ?';
    let updateParams = [title, sanitizedSlug, category];

    // If new image is provided, update it
    if (req.file) {
      const imageBuffer = req.file.buffer;
      const imageMimeType = req.file.mimetype;
      updateQuery += ', image_data = ?, image_mime_type = ?';
      updateParams.push(imageBuffer, imageMimeType);
    }

    updateQuery += ' WHERE id = ?';
    updateParams.push(postId);

    await pool.query(updateQuery, updateParams);
    
    // Return updated post data
    const [rows] = await pool.query(
      'SELECT id, title, slug, category, image_data, image_mime_type, created_at FROM posts WHERE id = ?',
      [postId]
    );

    const post = rows[0];
    
    // Convert binary image to base64 for JSON response
    if (post.image_data) {
      post.image_base64 = post.image_data.toString('base64');
      post.image_url = `data:${post.image_mime_type};base64,${post.image_base64}`;
    }
    
    delete post.image_data;
    
    res.json(post);
  } catch (err) {
    console.error('Error updating post:', err);
    
    if (err.code === 'ER_DUP_ENTRY' && err.message.includes('slug')) {
      return res.status(400).json({
        error: 'Validation failed',
        errors: {
          slug: 'This slug is already taken. Please choose a different one.'
        }
      });
    }
    
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Server error' 
      : err.message || 'Server error';
    res.status(500).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV !== 'production' ? err.message : undefined
    });
  }
});

// DELETE /posts/:id — delete a post by ID
router.delete('/:id', async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    
    // Validate that ID is a valid number
    if (isNaN(postId)) {
      return res.status(400).json({ error: 'Invalid post ID' });
    }
    
    // Check if post exists
    const [existingPost] = await pool.query(
      'SELECT id FROM posts WHERE id = ?',
      [postId]
    );

    if (existingPost.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Delete the post
    await pool.query('DELETE FROM posts WHERE id = ?', [postId]);
    
    // Return success status (204 No Content is standard for DELETE)
    res.status(204).send();
  } catch (err) {
    console.error('Error deleting post:', err);
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Server error' 
      : err.message || 'Server error';
    res.status(500).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV !== 'production' ? err.message : undefined
    });
  }
});

// GET /posts/:id — get single post with image as base64 (for convenience)
router.get('/:id', async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    
    const [rows] = await pool.query(
      'SELECT id, title, slug, category, image_data, image_mime_type, created_at FROM posts WHERE id = ?',
      [postId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const post = rows[0];
    
    // Convert binary image to base64 for JSON response
    if (post.image_data) {
      post.image_base64 = post.image_data.toString('base64');
      post.image_url = `data:${post.image_mime_type};base64,${post.image_base64}`;
    }
    
    // Remove binary data from response (keep it small)
    delete post.image_data;
    
    res.json(post);
  } catch (err) {
    console.error('Error fetching post:', err);
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Server error' 
      : err.message || 'Server error';
    res.status(500).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV !== 'production' ? err.message : undefined
    });
  }
});

module.exports = router;
