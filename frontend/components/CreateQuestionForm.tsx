'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import MarkdownEditor from './MarkdownEditor';
import ImageUpload from './ImageUpload';
import LoadingSpinner from './LoadingSpinner';

export default function CreateQuestionForm() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    tags: '',
    images: [] as string[]
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.title.length < 10) {
      toast.error('Title must be at least 10 characters long');
      return;
    }

    if (formData.content.length < 20) {
      toast.error('Question content must be at least 20 characters long');
      return;
    }

    setLoading(true);
    try {
      const tagsArray = formData.tags
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);

      // Use fetch API directly since createQuestion needs to support images
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/questions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: formData.title,
          content: formData.content,
          tags: tagsArray,
          images: formData.images
        })
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Question submitted! Waiting for admin approval.');
        router.push('/dashboard');
      } else {
        throw new Error(data.error?.message || data.message || 'Failed to create question');
      }
    } catch (error: any) {
      console.error('Create question error:', error);
      toast.error(error.message || 'Failed to create question');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUploaded = (url: string) => {
    setFormData(prev => ({
      ...prev,
      images: [...prev.images, url]
    }));
  };

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Title */}
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-2">
          Question Title *
        </label>
        <input
          type="text"
          id="title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="e.g., How do I center a div in CSS?"
          className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
          maxLength={200}
          disabled={loading}
        />
        <p className="mt-1 text-xs text-gray-500">
          {formData.title.length}/200 characters
        </p>
      </div>

      {/* Content with Markdown Editor */}
      <div>
        <MarkdownEditor
          label="Question Details *"
          value={formData.content}
          onChange={(value) => setFormData({ ...formData, content: value })}
          placeholder="Describe your question in detail... (Markdown supported)"
          minHeight="300px"
        />
        <p className="mt-1 text-xs text-gray-500">
          {formData.content.length} characters (minimum 20)
        </p>
      </div>

      {/* Image Upload */}
      <div>
        <ImageUpload
          label="Add Images (Optional)"
          type="content"
          onImageUploaded={handleImageUploaded}
        />
        
        {/* Display uploaded images */}
        {formData.images.length > 0 && (
          <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4">
            {formData.images.map((img, index) => (
              <div key={index} className="relative group">
                <img
                  src={img}
                  alt={`Upload ${index + 1}`}
                  className="w-full h-32 object-cover rounded-lg border-2 border-gray-700"
                />
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tags */}
      <div>
        <label htmlFor="tags" className="block text-sm font-medium text-gray-300 mb-2">
          Tags
        </label>
        <input
          type="text"
          id="tags"
          value={formData.tags}
          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
          placeholder="javascript, react, css (comma-separated)"
          className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={loading}
        />
        <p className="mt-1 text-xs text-gray-500">
          Add relevant tags to help others find your question
        </p>
      </div>

      {/* Submit Button */}
      <div className="flex gap-4">
        <button
          type="submit"
          disabled={loading}
          className={`flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors ${
            loading ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <LoadingSpinner size="sm" />
              <span>Submitting...</span>
            </span>
          ) : (
            'Post Question'
          )}
        </button>
        
        <button
          type="button"
          onClick={() => router.back()}
          disabled={loading}
          className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
        >
          Cancel
        </button>
      </div>

      {/* Guidelines */}
      <div className="bg-blue-900/20 border border-blue-800/30 rounded-lg p-4">
        <h4 className="font-semibold text-blue-400 mb-2">💡 Tips for asking a good question:</h4>
        <ul className="text-sm text-gray-400 space-y-1 list-disc list-inside">
          <li>Make your title specific and descriptive</li>
          <li>Provide context and explain what you've tried</li>
          <li>Include relevant code snippets or error messages</li>
          <li>Use markdown for better formatting</li>
          <li>Add appropriate tags</li>
        </ul>
      </div>
    </form>
  );
}
