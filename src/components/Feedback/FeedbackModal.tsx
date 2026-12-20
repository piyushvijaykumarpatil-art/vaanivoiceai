import React, { useState } from 'react';
import { X, Star, Heart, Send, Check, Share2, Copy, Sparkles, MessageSquare } from 'lucide-react';
import { submitUserFeedback } from '../../services/apiService';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  publicShareUrl?: string;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  publicShareUrl,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [category, setCategory] = useState<'voice_quality' | 'latency' | 'knowledge' | 'design' | 'general'>('general');
  const [comments, setComments] = useState('');
  const [userName, setUserName] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;

  const currentUrl = publicShareUrl || 'https://farmer-ent-able-myself.trycloudflare.com';

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitUserFeedback({
      rating,
      category,
      comments,
      userName: userName.trim() || 'Anonymous Tester',
    });
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-lg bg-[#0c101a] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-teal-400" />
            <h2 className="text-lg font-bold text-white tracking-tight">Share & Leave Feedback</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Shareable Link Box */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-500/10 via-cyan-500/10 to-transparent border border-teal-500/30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Share Website Link
              </span>
              <span className="text-[10px] text-slate-400">Share with friends for feedback</span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <input
                type="text"
                readOnly
                value={currentUrl}
                className="w-full bg-slate-950/80 text-xs text-teal-200 px-3 py-2 rounded-xl border border-slate-800 select-all font-mono"
              />
              <button
                onClick={handleCopyLink}
                className="px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-teal-500/20 transition-all flex-shrink-0"
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          {/* Feedback Form */}
          {submitted ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-emerald-500/40 text-center animate-fade-in">
              <Heart className="w-10 h-10 text-emerald-400 mx-auto mb-3 animate-bounce" />
              <h3 className="text-base font-bold text-white">Thank You for Your Feedback!</h3>
              <p className="text-xs text-slate-400 mt-1">
                Your rating and review will help make Vaani smarter and more natural.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Rate Your Voice Experience
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 focus:outline-none transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          (hoverRating || rating) >= star
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-700'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-semibold text-slate-400 ml-2">
                    {rating === 5 ? 'Exceptional! 🌟' : rating === 4 ? 'Great 👍' : rating === 3 ? 'Good 🙂' : 'Needs work 🔧'}
                  </span>
                </div>
              </div>

              {/* Category Pills */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Feedback Topic
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'general', label: 'Overall Experience' },
                    { id: 'voice_quality', label: 'Voice Tone & Gender' },
                    { id: 'knowledge', label: 'Knowledge & Accuracy' },
                    { id: 'latency', label: 'Response Speed' },
                    { id: 'design', label: 'UI & Design' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id as any)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        category === cat.id
                          ? 'bg-teal-500/20 text-teal-300 border-teal-500/50'
                          : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reviewer Name */}
              <div>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Your Name (Optional)"
                  className="w-full bg-slate-950 text-xs text-slate-100 p-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-teal-400"
                />
              </div>

              {/* Comments */}
              <div>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="What did you love or what can we improve in the voice, knowledge, or conversation?"
                  className="w-full bg-slate-950 text-xs text-slate-100 p-3 rounded-xl border border-slate-800 focus:outline-none focus:border-teal-400 h-24 resize-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!comments.trim()}
                  className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shadow-lg shadow-teal-500/20 disabled:opacity-40 flex items-center gap-1.5 transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Feedback</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
