import { useState } from 'react';
import { useVideo } from '../../context/VideoContext';

const UploadForm = ({ onUploadStart, onProgress, onComplete, onError }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    tags: ''
  });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const { uploadVideo } = useVideo();

  const MAX_FILE_SIZE = parseInt(import.meta.env.VITE_MAX_FILE_SIZE) || 524288000; // 500MB

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    
    if (!selectedFile) return;

    // Validate file type
    const validTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'];
    if (!validTypes.includes(selectedFile.type)) {
      setError('Invalid file type. Please upload MP4, WebM, MOV, or MKV files.');
      setFile(null);
      return;
    }

    // Validate file size
    if (selectedFile.size > MAX_FILE_SIZE) {
      setError(`File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit.`);
      setFile(null);
      return;
    }

    setError('');
    setFile(selectedFile);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      setError('Please select a video file');
      return;
    }

    // Prepare form data
    const uploadFormData = new FormData();
    uploadFormData.append('video', file);
    uploadFormData.append('title', formData.title);
    uploadFormData.append('description', formData.description);
    
    if (formData.tags) {
      const tagsArray = formData.tags.split(',').map(tag => tag.trim());
      uploadFormData.append('tags', JSON.stringify(tagsArray));
    }

    onUploadStart();

    const result = await uploadVideo(uploadFormData, onProgress);

    if (result.success) {
      onComplete(result.video);
    } else {
      setError(result.error);
      onError();
    }
  };

  return (
    <div className="card">
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* File Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Video File *
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-400 transition-colors">
            <input
              type="file"
              accept="video/*"
              onChange={handleFileChange}
              className="hidden"
              id="video-upload"
            />
            <label htmlFor="video-upload" className="cursor-pointer">
              <div className="text-6xl mb-4">📁</div>
              {file ? (
                <div>
                  <p className="text-lg font-medium text-gray-900">{file.name}</p>
                  <p className="text-sm text-gray-600">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="text-sm text-red-600 hover:text-red-700 mt-2"
                  >
                    Remove file
                  </button>
                </div>
              ) : (
                <div>
                  <p className="text-lg font-medium text-gray-900 mb-1">
                    Click to upload or drag and drop
                  </p>
                  <p className="text-sm text-gray-600">
                    MP4, WebM, MOV, or MKV (max {MAX_FILE_SIZE / 1024 / 1024}MB)
                  </p>
                </div>
              )}
            </label>
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Title *
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="input-field"
            required
            maxLength={200}
            placeholder="Enter video title"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="input-field"
            rows={4}
            maxLength={2000}
            placeholder="Enter video description (optional)"
          />
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Tags
          </label>
          <input
            type="text"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            className="input-field"
            placeholder="e.g. tutorial, programming, react (comma-separated)"
          />
          <p className="text-xs text-gray-500 mt-1">
            Separate tags with commas
          </p>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={!file}
          className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Upload Video
        </button>
      </form>
    </div>
  );
};

export default UploadForm;
