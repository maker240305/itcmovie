import React, { useState, useEffect, useRef } from 'react';
import { MovieFrame } from './MovieFrame';
import { MovieSearchModal } from './MovieSearchModal';
import { getMovies, addMovie, deleteMovie, Movie } from '../lib/api';

export const Lobby: React.FC = () => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Ref for the lobby container to scroll right on new item addition
  const lobbyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadLobby();
  }, []);

  const loadLobby = async () => {
    setIsLoading(true);
    const data = await getMovies();
    setMovies(data);
    setIsLoading(false);
  };

  const handleSelectMovie = async (tmdbId: number, title: string, posterPath: string | null) => {
    setIsModalOpen(false);
    
    // Check if it already exists
    if (movies.some(m => m.tmdb_id === tmdbId)) {
        alert('이미 아카이브에 등록된 영화입니다.');
        return;
    }
    
    // Optimistic or waiting is fine. We wait for DB insert.
    const newMovie = await addMovie(tmdbId, title, posterPath);
    if (newMovie) {
      setMovies(prev => [...prev, newMovie]);
      
      // Auto scroll right after a short delay so DOM updates
      setTimeout(() => {
        if (lobbyRef.current) {
          lobbyRef.current.scrollTo({
            left: lobbyRef.current.scrollWidth,
            behavior: 'smooth'
          });
        }
      }, 300);
    }
  };

  const handleDeleteMovie = async (movieId: string) => {
    const success = await deleteMovie(movieId);
    if (success) {
      setMovies(prev => prev.filter(m => m.id !== movieId));
    } else {
      alert('영화 삭제에 실패했습니다.');
    }
  };

  return (
    <div className="app-container">
      <div className="wall-bg"></div>
      
      <div className="wainscoting-bottom">
        {[...Array(6)].map((_, i) => (
          <div key={`panel-${i}`} className="wainscoting-panel"></div>
        ))}
      </div>

      <header className="cinema-header">
        <span className="serif-font">영화동아리 아카이브</span>
      </header>

      {isLoading ? (
        <div style={{ textAlign: 'center', marginTop: '10vh', fontSize: '1.5rem', color: 'var(--gold)' }}>
          필름을 영사하는 중...
        </div>
      ) : (
        <div 
          className="lobby-container" 
          ref={lobbyRef}
        >
          {movies.map(movie => (
            <MovieFrame 
              key={movie.id} 
              movie={movie} 
              onDeleteClick={handleDeleteMovie}
            />
          ))}
          
          {/* Always show the exact number of empty frames needed to fill up to a multiple of 4, but at least 1 empty frame for adding */}
          {[...Array(Math.max(1, 4 - (movies.length % 4)))].map((_, i) => (
            <MovieFrame key={`empty-${i}`} onAddClick={i === 0 ? () => setIsModalOpen(true) : undefined} isEmptyPlaceholder={i !== 0} />
          ))}
        </div>
      )}

      <MovieSearchModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSelectMovie={handleSelectMovie}
      />
    </div>
  );
};
