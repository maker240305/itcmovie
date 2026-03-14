import React, { useState, useEffect } from 'react';
import { Plus, Star, Trash2 } from 'lucide-react';
import { Movie, Review, getReviews, addReview, updateReview, deleteReview } from '../lib/api';

interface Props {
  movie?: Movie;
  onAddClick?: () => void;
  onDeleteClick?: (movieId: string) => void;
  isEmptyPlaceholder?: boolean;
}

export const MovieFrame: React.FC<Props> = ({ movie, onAddClick, onDeleteClick, isEmptyPlaceholder }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  
  // Review form state
  const [nickname, setNickname] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFormExpanded, setIsFormExpanded] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);

  useEffect(() => {
    if (movie) {
      loadReviews();
    }
  }, [movie]);

  const loadReviews = async () => {
    if (!movie) return;
    const data = await getReviews(movie.id);
    setReviews(data);
  };

  const handleCardClick = (e: React.MouseEvent | React.PointerEvent) => {
    if (!movie) return;
    const target = e.target as HTMLElement;
    if (target.closest('.flip-card-back') && !target.classList.contains('flip-card-back') && !target.classList.contains('reviews-list')) {
       return;
    }
    setIsFlipped(!isFlipped);
  };

  const resetForm = () => {
    setEditingReviewId(null);
    setNickname('');
    setRating(5);
    setComment('');
  };

  const handleReviewClick = (e: React.MouseEvent, review: Review) => {
    e.stopPropagation();
    setEditingReviewId(review.id);
    setNickname(review.nickname);
    setRating(review.rating);
    setComment(review.comment);
    setIsFormExpanded(true);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movie || !nickname.trim() || !comment.trim()) return;
    
    setIsSubmitting(true);
    if (editingReviewId) {
      const updated = await updateReview(editingReviewId, nickname, rating, comment);
      if (updated) {
        setReviews(prev => prev.map(r => r.id === editingReviewId ? updated : r));
        resetForm();
      }
    } else {
      const newReview = await addReview(movie.id, nickname, rating, comment);
      if (newReview) {
        setReviews(prev => [newReview, ...prev]);
        resetForm();
      }
    }
    setIsSubmitting(false);
  };

  const handleDeleteReview = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!editingReviewId) return;
    
    setIsSubmitting(true);
    const success = await deleteReview(editingReviewId);
    if (success) {
      setReviews(prev => prev.filter(r => r.id !== editingReviewId));
      resetForm();
    }
    setIsSubmitting(false);
  };

  return (
    <div className={`frame-wrapper ${movie ? 'has-poster' : ''} ${isFlipped ? 'flipped' : ''}`}>
      {/* Picture Light overhead */}
      <div className="picture-light"></div>
      <div className="picture-light-arm"></div>
      <div className={`light-beam ${movie ? 'active-light' : ''}`}></div>

      <div className="flip-card-inner">
        {/* Front */}
        <div className="flip-card-front" onClick={movie ? handleCardClick : undefined}>
          {movie ? (
            <img src={movie.poster_url} alt={movie.title} className="poster-img" />
          ) : isEmptyPlaceholder ? (
            <div style={{ width: '80px', height: '80px', borderRadius: '50%', border: '2px dashed var(--wainscot-border)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}></div>
          ) : (
            <button className="add-button" onClick={onAddClick}>
              <Plus size={44} />
            </button>
          )}
        </div>

        {/* Back */}
        {movie && (
          <div className="flip-card-back" onClick={handleCardClick}>
            <div style={{ position: 'relative' }}>
              <div className="back-title">{movie.title}</div>
              {onDeleteClick && (
                <button 
                  onPointerDown={(e) => { 
                    e.preventDefault(); 
                    e.stopPropagation(); 
                    onDeleteClick(movie.id); 
                  }}
                  style={{ position: 'absolute', top: '-10px', right: '0', background: 'none', border: 'none', color: '#888', cursor: 'pointer', transition: 'color 0.3s', zIndex: 10 }}
                  onMouseEnter={(e) => e.currentTarget.style.color = '#ff4a4a'}
                  onMouseLeave={(e) => e.currentTarget.style.color = '#888'}
                  title="영화 기록 삭제"
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
            
            <div className="reviews-list">
              {reviews.length === 0 ? (
                <div style={{color: '#888', textAlign: 'center', marginTop: '2rem'}}>
                  첫 리뷰를 남겨주세요.
                </div>
              ) : (
                reviews.map(r => (
                  <div 
                    key={r.id} 
                    className="review-item" 
                    onClick={(e) => handleReviewClick(e, r)}
                    style={{ cursor: 'pointer', border: editingReviewId === r.id ? '1px solid var(--gold)' : 'none' }}
                    title="클릭하여 수정 또는 삭제"
                  >
                    <div className="review-header">
                      <span className="review-nickname">{r.nickname}</span>
                      <span className="star-rating">
                        {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                      </span>
                    </div>
                    <div className="review-comment">{r.comment}</div>
                  </div>
                ))
              )}
            </div>

            <form className="review-form" onSubmit={handleSubmitReview}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); setIsFormExpanded(!isFormExpanded); if(isFormExpanded) resetForm(); }}>
                <h4>{editingReviewId ? '리뷰 수정' : '리뷰 작성'}</h4>
                <span style={{ color: 'var(--gold)', fontSize: '1.2rem', lineHeight: '1' }}>
                  {isFormExpanded ? '−' : '+'}
                </span>
              </div>
              
              {isFormExpanded && (
                <>
                  <div className="input-row" style={{ flexWrap: 'wrap' }}>
                <input 
                  type="text" 
                  className="review-input nickname-input" 
                  placeholder="닉네임 (최대 10자)"
                  value={nickname}
                  onChange={e => setNickname(e.target.value)}
                  maxLength={10}
                  required
                />
                <div className="star-select">
                  {[1,2,3,4,5].map(star => (
                    <Star 
                      key={star}
                      size={20}
                      fill={star <= rating ? "var(--gold)" : "none"}
                      color={star <= rating ? "var(--gold)" : "#555"}
                      onClick={() => setRating(star)}
                    />
                  ))}
                </div>
              </div>
              <textarea 
                className="review-input" 
                placeholder="어떤 영화였나요?"
                value={comment}
                onChange={e => setComment(e.target.value)}
                rows={2}
                required
              />
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    {editingReviewId && (
                      <button 
                        type="button" 
                        onClick={handleDeleteReview} 
                        disabled={isSubmitting}
                        style={{ padding: '0.8rem', background: '#333', color: '#ff4a4a', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        삭제
                      </button>
                    )}
                    {editingReviewId && (
                      <button 
                        type="button" 
                        onClick={(e) => { e.stopPropagation(); resetForm(); }} 
                        disabled={isSubmitting}
                        style={{ padding: '0.8rem', background: '#333', color: '#ddd', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        취소
                      </button>
                    )}
                    <button type="submit" className="submit-btn" disabled={isSubmitting} style={{ flex: 1 }}>
                      {isSubmitting ? '진행 중...' : (editingReviewId ? '수정하기' : '저장하기')}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
