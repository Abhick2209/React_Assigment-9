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

const API_URL = 'https://react-assignment-9.onrender.com/blogs';
const STORAGE_KEY = 'devpress_blogs_fallback_v1';
const MAX_WORDS = 1000;

const CATEGORIES = [
  'Web Development',
  'UI/UX Design',
  'Technology',
  'Programming',
  'Lifestyle',
  'Tutorial'
];

const INITIAL_BLOGS = [
  {
    id: '1',
    title: 'Getting Started with REST APIs and Axios in React',
    author: 'Abhick Banerjee',
    category: 'Web Development',
    createdAt: '2026-12-01',
    imageUrl:
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1000&q=80',
    videoUrl: '',
    content:
      'Modern single-page applications rely heavily on asynchronous communication with backend servers. Using Axios in React simplifies HTTP requests with automatic JSON parsing, clean error handling, and interceptors.\n\nIn a standard CRUD workflow, GET retrieves resources, POST creates new records, PUT or PATCH updates existing entries, and DELETE removes them permanently from the database. Pairing React state management with Axios ensures your user interface stays synchronized with server data while displaying helpful loading indicators and error alerts whenever network interruptions occur.'
  },
  {
    id: '2',
    title: 'Designing Clean User Interfaces for Content Platforms',
    author: 'Priya Nair',
    category: 'UI/UX Design',
    createdAt: '2026-12-02',
    imageUrl:
      'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1000&q=80',
    videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    content:
      'Readable typography, generous whitespace, and clear visual hierarchy form the backbone of any editorial platform. Readers scan headlines and cover images first before committing to long-form paragraphs.\n\nBy enforcing sensible content boundaries—such as a 1000-word ceiling—writers stay focused on clarity while readers enjoy concise, impactful articles enriched with supporting images and embedded videos.'
  }
];

const getLocalBlogs = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error('Failed to read localStorage:', e);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_BLOGS));
  return INITIAL_BLOGS;
};

const saveLocalBlogs = (list) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    console.error('Failed to save localStorage:', e);
  }
};

const countWords = (text) => {
  if (!text || !text.trim()) return 0;
  return text.trim().split(/\s+/).length;
};

const getEmbedVideo = (url) => {
  if (!url || !url.trim()) return null;
  const cleanUrl = url.trim();

  const ytMatch = cleanUrl.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    return { type: 'iframe', src: `https://www.youtube.com/embed/${ytMatch[1]}` };
  }

  const vimeoMatch = cleanUrl.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch && vimeoMatch[1]) {
    return { type: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }

  return { type: 'video', src: cleanUrl };
};

export default function App() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [activeView, setActiveView] = useState('list');
  const [selectedBlog, setSelectedBlog] = useState(null);
  const [editingBlog, setEditingBlog] = useState(null);

  const [searchKeyword, setSearchKeyword] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState('');

  // READ: Fetch from Render REST API via Axios (with automatic fallback if Render is sleeping)
  const fetchBlogs = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(API_URL, { timeout: 8000 });
      if (Array.isArray(response.data)) {
        const sorted = [...response.data].reverse();
        setBlogs(sorted);
        saveLocalBlogs(sorted);
      } else {
        throw new Error('Unexpected API response format');
      }
    } catch (err) {
      console.warn('Render API unavailable or waking up, using local cache:', err.message);
      const fallback = getLocalBlogs();
      setBlogs(fallback);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, []);

  const currentWordCount = useMemo(() => countWords(content), [content]);
  const isOverWordLimit = currentWordCount > MAX_WORDS;

  const handleContentChange = (e) => {
    const newText = e.target.value;
    const words = countWords(newText);

    if (words <= MAX_WORDS) {
      setContent(newText);
      if (formError.includes('1000 words')) setFormError('');
    } else {
      const trimmed = newText.trim().split(/\s+/).slice(0, MAX_WORDS).join(' ');
      setContent(trimmed);
      setFormError(`Maximum limit of ${MAX_WORDS} words reached.`);
    }
  };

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

  const handleViewBlog = (blog) => {
    setSelectedBlog(blog);
    setActiveView('view');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // CREATE or UPDATE Blog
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
        let updatedItem = { ...payload, id: editingBlog.id };
        try {
          const response = await axios.put(`${API_URL}/${editingBlog.id}`, updatedItem, {
            timeout: 8000
          });
          updatedItem = response.data;
        } catch {
          // Persist locally if API is sleeping
        }
        const updatedList = blogs.map((b) => (b.id === editingBlog.id ? updatedItem : b));
        setBlogs(updatedList);
        saveLocalBlogs(updatedList);
        setSelectedBlog(updatedItem);
      } else {
        let createdItem = { ...payload, id: Date.now().toString() };
        try {
          const response = await axios.post(API_URL, payload, { timeout: 8000 });
          createdItem = response.data;
        } catch {
          // Persist locally if API is sleeping
        }
        const updatedList = [createdItem, ...blogs];
        setBlogs(updatedList);
        saveLocalBlogs(updatedList);
      }
      setActiveView('list');
    } finally {
      setSubmitting(false);
    }
  };

  // DELETE Blog
  const handleDeleteBlog = async (id) => {
    try {
      await axios.delete(`${API_URL}/${id}`, { timeout: 8000 });
    } catch {
      // Delete locally if API is sleeping
    }
    const updatedList = blogs.filter((b) => b.id !== id);
    setBlogs(updatedList);
    saveLocalBlogs(updatedList);
    setDeleteConfirmId(null);
    if (selectedBlog && selectedBlog.id === id) {
      setSelectedBlog(null);
      setActiveView('list');
    }
  };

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
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand" onClick={() => setActiveView('list')}>
            <div className="brand-badge">
              <BookOpen size={20} />
            </div>
            <div>
              <h1 className="brand-title">DevPress Blog</h1>
              <p className="brand-sub">React CRUD + Axios + REST API</p>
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
                Showing <strong>{filteredBlogs.length}