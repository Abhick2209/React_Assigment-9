import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import './App.css';
import {
  BookOpen,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  ArrowLeft,
  Loader2,
  AlertCircle,
  FileText,
  Image as ImageIcon,
  Video,
  Calendar,
  User,
  X,
  RefreshCw
} from 'lucide-react';

const API_URL = 'https://react-assigment-9.onrender.com';
const MAX_WORDS = 1000;

const CATEGORIES = [
  'Web Development',
  'UI/UX Design',
  'Technology',
  'Programming',
  'Lifestyle',
  'Tutorial'
];

// Helper: Count words accurately
const countWords = (text) => {
  if (!text || !text.trim()) return 0;
  return text.trim().split(/\s+/).length;
};

// Helper: Convert YouTube/Vimeo links to embeddable URLs or detect direct video files
const getEmbedVideo = (url) => {
  if (!url || !url.trim()) return null;
  const cleanUrl = url.trim();

  // YouTube watch or short link
  const ytMatch = cleanUrl.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    return { type: 'iframe', src: `https://www.youtube.com/embed/${ytMatch[1]}` };
  }

  // Vimeo link
  const vimeoMatch = cleanUrl.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch && vimeoMatch[1]) {
    return { type: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }

  // Direct MP4 / WebM video URL
  return { type: 'video', src: cleanUrl };
};

export default function App() {
  // Data & API Status States
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Navigation View: 'list' | 'view' | 'form'
  const [activeView, setActiveView] = useState('list');
  const [selectedBlog, setSelectedBlog] = useState(null);
  const [editingBlog, setEditingBlog] = useState(null);

  // Search & Delete Confirmation
  const [searchKeyword, setSearchKeyword] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // Form States
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState('');

  // READ: Fetch all blogs from JSON Server using Axios
  const fetchBlogs = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(API_URL);
      // Sort newest first
      const sorted = [...response.data].reverse();
      setBlogs(sorted);
    } catch (err) {
      console.error('Error fetching blogs:', err);
      setError(
        'Failed to load blogs from the server. Please make sure JSON Server is running on http://localhost:5000.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, []);

  // Word count calculation
  const currentWordCount = useMemo(() => countWords(content), [content]);
  const isOverWordLimit = currentWordCount > MAX_WORDS;

  // Enforce 1000-word ceiling on typing/pasting
  const handleContentChange = (e) => {
    const newText = e.target.value;
    const words = countWords(newText);

    if (words <= MAX_WORDS) {
      setContent(newText);
      if (formError.includes('1000 words')) setFormError('');
    } else {
      // Trim excess words to strictly enforce the 1000-word limit
      const trimmed = newText.trim().split(/\s+/).slice(0, MAX_WORDS).join(' ');
      setContent(trimmed);
      setFormError(`Maximum limit of ${MAX_WORDS} words reached.`);
    }
  };

  // Open Add Form
  const handleOpenAdd = () => {
    setEditingBlog(null);
    setTitle('');
    setAuthor('');
    setCategory(CATEGORIES[0]);
    setImageUrl('');
    setVideoUrl('');
    setContent('');
    setFormError('');
    setActiveView('form');
  };

  // Open Edit Form
  const handleOpenEdit = (blog) => {
    setEditingBlog(blog);
    setTitle(blog.title);
    setAuthor(blog.author);
    setCategory(blog.category || CATEGORIES[0]);
    setImageUrl(blog.imageUrl || '');
    setVideoUrl(blog.videoUrl || '');
    setContent(blog.content);
    setFormError('');
    setActiveView('form');
  };

  // Open Single Blog View
  const handleViewBlog = (blog) => {
    setSelectedBlog(blog);
    setActiveView('view');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // CREATE or UPDATE Blog via Axios
  const handleSaveBlog = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) return setFormError('Blog title is required.');
    if (!author.trim()) return setFormError('Author name is required.');
    if (!content.trim()) return setFormError('Blog content cannot be empty.');
    if (countWords(content) > MAX_WORDS) {
      return setFormError(`Blog content cannot exceed ${MAX_WORDS} words.`);
    }

    const payload = {
      title: title.trim(),
      author: author.trim(),
      category,
      imageUrl: imageUrl.trim(),
      videoUrl: videoUrl.trim(),
      content: content.trim(),
      createdAt: editingBlog
        ? editingBlog.createdAt
        : new Date().toISOString().split('T')[0]
    };

    setSubmitting(true);
    try {
      if (editingBlog) {
        // UPDATE (PUT)
        const response = await axios.put(`${API_URL}/${editingBlog.id}`, {
          ...payload,
          id: editingBlog.id
        });
        setBlogs((prev) =>
          prev.map((b) => (b.id === editingBlog.id ? response.data : b))
        );
        setSelectedBlog(response.data);
      } else {
        // CREATE (POST)
        const response = await axios.post(API_URL, payload);
        setBlogs((prev) => [response.data, ...prev]);
      }
      setActiveView('list');
    } catch (err) {
      console.error('Save error:', err);
      setFormError('Failed to save blog post. Check that JSON Server is running.');
    } finally {
      setSubmitting(false);
    }
  };

  // DELETE Blog via Axios
  const handleDeleteBlog = async (id) => {
    try {
      await axios.delete(`${API_URL}/${id}`);
      setBlogs((prev) => prev.filter((b) => b.id !== id));
      setDeleteConfirmId(null);
      if (selectedBlog && selectedBlog.id === id) {
        setSelectedBlog(null);
        setActiveView('list');
      }
    } catch (err) {
      console.error('Delete error:', err);
      setError('Failed to delete the blog post. Please try again.');
    }
  };

  // SEARCH: Filter blogs by keyword across title, content, author, and category
  const filteredBlogs = useMemo(() => {
    const q = searchKeyword.trim().toLowerCase();
    if (!q) return blogs;

    return blogs.filter(
      (blog) =>
        blog.title.toLowerCase().includes(q) ||
        blog.content.toLowerCase().includes(q) ||
        blog.author.toLowerCase().includes(q) ||
        (blog.category && blog.category.toLowerCase().includes(q))
    );
  }, [blogs, searchKeyword]);

  return (
    <div className="app-wrapper">
      {/* Top Header */}
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand" onClick={() => setActiveView('list')}>
            <div className="brand-badge">
              <BookOpen size={20} />
            </div>
            <div>
              <h1 className="brand-title">DevPress Blog</h1>
              <p className="brand-sub">React CRUD + Axios + JSON Server</p>
            </div>
          </div>

          <div className="nav-actions">
            {activeView !== 'list' && (
              <button className="btn-secondary" onClick={() => setActiveView('list')}>
                <ArrowLeft size={15} />
                <span>All Blogs</span>
              </button>
            )}
            <button className="btn-primary" onClick={handleOpenAdd}>
              <Plus size={16} />
              <span>Write Blog</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {/* VIEW 1: BLOG LIST & SEARCH */}
        {activeView === 'list' && (
          <>
            <div className="toolbar">
              <div className="search-box">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search blogs by keyword, title, author, or category..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                />
                {searchKeyword && (
                  <button
                    className="clear-search"
                    onClick={() => setSearchKeyword('')}
                    title="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className="stats-pill">
                Showing <strong>{filteredBlogs.length}</strong> of{' '}
                <strong>{blogs.length}</strong> {blogs.length === 1 ? 'post' : 'posts'}
              </div>
            </div>

            {/* Loading Indicator */}
            {loading && (
              <div className="status-box">
                <Loader2 size={36} className="spinner" />
                <h3 className="status-title">Fetching Blog Posts...</h3>
                <p className="status-desc">
                  Connecting to JSON Server REST API via Axios.
                </p>
              </div>
            )}

            {/* API Error Message */}
            {!loading && error && (
              <div className="status-box error">
                <AlertCircle size={36} style={{ margin: '0 auto' }} />
                <h3 className="status-title">API Connection Error</h3>
                <p className="status-desc">{error}</p>
                <button className="btn-primary" onClick={fetchBlogs}>
                  <RefreshCw size={15} />
                  <span>Retry Connection</span>
                </button>
              </div>
            )}

            {/* Empty State Message (No blogs in DB or no search matches) */}
            {!loading && !error && filteredBlogs.length === 0 && (
              <div className="status-box">
                <FileText size={38} color="#94a3b8" style={{ margin: '0 auto' }} />
                <h3 className="status-title">
                  {blogs.length === 0
                    ? 'No Blogs Available Yet'
                    : `No Blogs Found for "${searchKeyword}"`}
                </h3>
                <p className="status-desc">
                  {blogs.length === 0
                    ? 'Your blog collection is currently empty. Create your first post to get started!'
                    : 'Try searching with a different keyword or clear your search filter.'}
                </p>
                {blogs.length === 0 ? (
                  <button className="btn-primary" onClick={handleOpenAdd}>
                    <Plus size={16} />
                    <span>Create First Blog</span>
                  </button>
                ) : (
                  <button className="btn-secondary" onClick={() => setSearchKeyword('')}>
                    Clear Search
                  </button>
                )}
              </div>
            )}

            {/* Blog Cards Grid */}
            {!loading && !error && filteredBlogs.length > 0 && (
              <div className="blog-grid">
                {filteredBlogs.map((blog) => (
                  <article key={blog.id} className="blog-card">
                    <div
                      className="card-media"
                      onClick={() => handleViewBlog(blog)}
                      style={{ cursor: 'pointer' }}
                    >
                      {blog.imageUrl ? (
                        <img
                          src={blog.imageUrl}
                          alt={blog.title}
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="card-placeholder">
                          <BookOpen size={36} />
                        </div>
                      )}

                      <div className="media-badges">
                        {blog.imageUrl && (
                          <span className="media-tag">
                            <ImageIcon size={11} /> Image
                          </span>
                        )}
                        {blog.videoUrl && (
                          <span className="media-tag">
                            <Video size={11} /> Video
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="card-body">
                      <div className="card-meta">
                        <span className="category-pill">{blog.category || 'General'}</span>
                        <span>{countWords(blog.content)} words</span>
                      </div>

                      <h2 className="card-title" onClick={() => handleViewBlog(blog)}>
                        {blog.title}
                      </h2>

                      <p className="card-excerpt">{blog.content}</p>

                      <div className="card-footer">
                        <div className="author-info">
                          By <strong>{blog.author}</strong> • {blog.createdAt}
                        </div>

                        {deleteConfirmId === blog.id ? (
                          <div className="card-actions">
                            <button
                              className="confirm-del-btn"
                              onClick={() => handleDeleteBlog(blog.id)}
                            >
                              Delete
                            </button>
                            <button
                              className="cancel-del-btn"
                              onClick={() => setDeleteConfirmId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="card-actions">
                            <button
                              className="icon-btn view"
                              onClick={() => handleViewBlog(blog)}
                              title="View Blog"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              className="icon-btn edit"
                              onClick={() => handleOpenEdit(blog)}
                              title="Edit Blog"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              className="icon-btn delete"
                              onClick={() => setDeleteConfirmId(blog.id)}
                              title="Delete Blog"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* VIEW 2: ADD / EDIT BLOG FORM */}
        {activeView === 'form' && (
          <div className="form-card">
            <div className="form-header">
              <div>
                <h2 style={{ fontSize: '20px', fontWeight: 700 }}>
                  {editingBlog ? 'Edit Blog Post' : 'Create New Blog Post'}
                </h2>
                <p style={{ fontSize: '13px', color: '#64748b' }}>
                  Supports text, cover images, and embedded videos (Max {MAX_WORDS} words)
                </p>
              </div>
              <button className="btn-secondary" onClick={() => setActiveView('list')}>
                Cancel
              </button>
            </div>

            <form onSubmit={handleSaveBlog} className="form-grid">
              <div>
                <label className="field-label">Blog Title *</label>
                <input
                  type="text"
                  className="text-input"
                  placeholder="Enter a compelling headline..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="form-row-2">
                <div>
                  <label className="field-label">Author Name *</label>
                  <input
                    type="text"
                    className="text-input"
                    placeholder="e.g., Rohan Verma"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                  />
                </div>

                <div>
                  <label className="field-label">Category</label>
                  <select
                    className="select-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row-2">
                <div>
                  <label className="field-label">
                    <span>Cover Image URL (Optional)</span>
                    <ImageIcon size={14} color="#64748b" />
                  </label>
                  <input
                    type="url"
                    className="text-input"
                    placeholder="https://example.com/photo.jpg"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                  />
                </div>

                <div>
                  <label className="field-label">
                    <span>Video URL - YouTube / Vimeo / MP4 (Optional)</span>
                    <Video size={14} color="#64748b" />
                  </label>
                  <input
                    type="url"
                    className="text-input"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <div className="field-label">
                  <span>Blog Content *</span>
                  <span
                    className={`word-counter ${
                      isOverWordLimit
                        ? 'exceeded'
                        : currentWordCount >= 900
                        ? 'warning'
                        : ''
                    }`}
                  >
                    {currentWordCount} / {MAX_WORDS} words
                  </span>
                </div>
                <textarea
                  className="textarea-input"
                  placeholder="Write your article here (maximum 1000 words)..."
                  value={content}
                  onChange={handleContentChange}
                />
              </div>

              {formError && <div className="alert-error">{formError}</div>}

              <div className="form-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setActiveView('list')}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting
                    ? 'Saving...'
                    : editingBlog
                    ? 'Update Blog'
                    : 'Publish Blog'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* VIEW 3: SINGLE BLOG DETAIL VIEW */}
        {activeView === 'view' && selectedBlog && (
          <article className="article-card">
            <div className="article-top-bar">
              <button className="btn-secondary" onClick={() => setActiveView('list')}>
                <ArrowLeft size={15} />
                <span>Back to All Blogs</span>
              </button>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="btn-secondary"
                  onClick={() => handleOpenEdit(selectedBlog)}
                >
                  <Pencil size={14} />
                  <span>Edit</span>
                </button>
                <button
                  className="btn-secondary"
                  style={{ color: '#e11d48', borderColor: '#fecdd3' }}
                  onClick={() => handleDeleteBlog(selectedBlog.id)}
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>
            </div>

            <span className="category-pill">{selectedBlog.category || 'General'}</span>
            <h1 className="article-title">{selectedBlog.title}</h1>

            <div className="article-meta">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <User size={14} /> {selectedBlog.author}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Calendar size={14} /> {selectedBlog.createdAt}
              </span>
              <span>{countWords(selectedBlog.content)} words</span>
            </div>

            {selectedBlog.imageUrl && (
              <img
                src={selectedBlog.imageUrl}
                alt={selectedBlog.title}
                className="article-hero-img"
              />
            )}

            <div className="article-body">{selectedBlog.content}</div>

            {selectedBlog.videoUrl && (() => {
              const video = getEmbedVideo(selectedBlog.videoUrl);
              if (!video) return null;
              return (
                <div className="video-container">
                  {video.type === 'iframe' ? (
                    <iframe
                      src={video.src}
                      title={selectedBlog.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video src={video.src} controls />
                  )}
                </div>
              );
            })()}
          </article>
        )}
      </main>
    </div>
  );
}