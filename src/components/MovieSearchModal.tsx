import React, { useState } from 'react';
import { X, Search } from 'lucide-react';
import { searchMovies, TMDBMovie } from '../lib/api';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelectMovie: (tmdbId: number, title: string, posterPath: string | null) => void;
}

export const MovieSearchModal: React.FC<Props> = ({ isOpen, onClose, onSelectMovie }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TMDBMovie[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    setIsSearching(true);
    const movies = await searchMovies(query);
    setResults(movies);
    setIsSearching(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <X size={24} />
        </button>
        
        <form onSubmit={handleSearch} style={{ position: 'relative' }}>
          <input
            type="text"
            className="search-input"
            placeholder="영화 제목을 검색하세요 (TMDB)..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            autoFocus
          />
          <button type="submit" style={{ position: 'absolute', right: '15px', top: '20px', background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer' }}>
            <Search size={24} />
          </button>
        </form>

        <div className="search-results">
          {isSearching ? (
            <div style={{ textAlign: 'center', color: 'var(--gold)' }}>검색 중...</div>
          ) : results.length > 0 ? (
            results.map(movie => (
              <div 
                key={movie.id} 
                className="search-result-item"
                onClick={() => onSelectMovie(movie.id, movie.title, movie.poster_path)}
              >
                {movie.poster_path ? (
                  <img src={`https://image.tmdb.org/t/p/w200${movie.poster_path}`} alt={movie.title} className="search-result-poster" />
                ) : (
                  <div className="search-result-poster" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#333', fontSize: '0.8rem', textAlign: 'center' }}>No Image</div>
                )}
                <div className="search-result-info">
                  <h3>{movie.title}</h3>
                  <p>{movie.release_date ? movie.release_date.split('-')[0] : 'N/A'}</p>
                </div>
              </div>
            ))
          ) : (
             query && <div style={{ textAlign: 'center', color: '#888' }}>검색 결과가 없습니다.</div>
          )}
        </div>
      </div>
    </div>
  );
};
