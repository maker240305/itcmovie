import { supabase } from './supabase';

const TMDB_API_KEY = '312be2c633a27bab61acfddc21381a2b';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export interface TMDBMovie {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
}

export interface Movie {
  id: string; // UUID from supabase
  tmdb_id: number;
  title: string;
  poster_url: string;
  created_at: string;
}

export interface Review {
  id: string; // UUID
  movie_id: string; // UUID of movie in supabase
  nickname: string;
  rating: number;
  comment: string;
  created_at: string;
}

export async function searchMovies(query: string): Promise<TMDBMovie[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  // Build query variations to improve Korean search tolerance
  const noSpaces = trimmed.replace(/\s+/g, '');
  const normalized = trimmed.replace(/\s+/g, ' '); // collapse multiple spaces
  const queries: string[] = [normalized];

  // Always try the no-spaces version
  if (noSpaces !== normalized) queries.push(noSpaces);

  // If user typed without spaces, try splitting into character groupings
  if (noSpaces.length >= 3 && !trimmed.includes(' ')) {
    // Space between every char: "왕과사는남자" → "왕 과 사 는 남 자"
    if (noSpaces.length <= 10) {
      queries.push(noSpaces.split('').join(' '));
    }
    // Groups of 2: "왕과사는남자" → "왕과 사는 남자"
    const chars = noSpaces.split('');
    const paired: string[] = [];
    for (let i = 0; i < chars.length; i += 2) {
      paired.push(i + 1 < chars.length ? chars[i] + chars[i + 1] : chars[i]);
    }
    queries.push(paired.join(' '));
    // Groups of 3: "왕과사는남자" → "왕과사 는남자"
    const tripled: string[] = [];
    for (let i = 0; i < chars.length; i += 3) {
      tripled.push(chars.slice(i, i + 3).join(''));
    }
    queries.push(tripled.join(' '));
  }

  // Detect excessive spacing (most words are single characters)
  const words = normalized.split(' ');
  const singleCharWords = words.filter(w => w.length === 1).length;
  if (words.length >= 3 && singleCharWords / words.length > 0.5) {
    const chars = noSpaces.split('');
    const paired: string[] = [];
    for (let i = 0; i < chars.length; i += 2) {
      paired.push(i + 1 < chars.length ? chars[i] + chars[i + 1] : chars[i]);
    }
    queries.push(paired.join(' '));
    const tripled: string[] = [];
    for (let i = 0; i < chars.length; i += 3) {
      tripled.push(chars.slice(i, i + 3).join(''));
    }
    queries.push(tripled.join(' '));
  }

  // Deduplicate queries
  const uniqueQueries = [...new Set(queries)];

  try {
    const allResults: TMDBMovie[] = [];
    const seenIds = new Set<number>();

    for (const q of uniqueQueries) {
      const res = await fetch(`${TMDB_BASE_URL}/search/movie?query=${encodeURIComponent(q)}&api_key=${TMDB_API_KEY}&language=ko-KR`);
      if (!res.ok) continue;
      const data = await res.json();
      for (const movie of (data.results || [])) {
        if (!seenIds.has(movie.id)) {
          seenIds.add(movie.id);
          allResults.push(movie);
        }
      }
    }
    return allResults;
  } catch (err) {
    console.error('Error searching movies:', err);
    return [];
  }
}

export async function addMovie(tmdbId: number, title: string, posterPath: string | null): Promise<Movie | null> {
  const posterUrl = posterPath ? `https://image.tmdb.org/t/p/w500${posterPath}` : '';
  
  // First check if movie already exists in DB
  const { data: existing } = await supabase
    .from('movies')
    .select('*')
    .eq('tmdb_id', tmdbId)
    .single();
    
  if (existing) return existing;

  const { data, error } = await supabase
    .from('movies')
    .insert([{ tmdb_id: tmdbId, title, poster_url: posterUrl }])
    .select()
    .single();

  if (error) {
    console.error('Error adding movie:', error);
    return null;
  }
  return data;
}

export async function getMovies(): Promise<Movie[]> {
  const { data, error } = await supabase
    .from('movies')
    .select('*')
    .order('created_at', { ascending: true });
    
  if (error) {
    console.error('Error fetching movies:', error);
    return [];
  }
  return data || [];
}

export async function getReviews(movieId: string): Promise<Review[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('movie_id', movieId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching reviews:', error);
    return [];
  }
  return data || [];
}

export async function addReview(movieId: string, nickname: string, rating: number, comment: string): Promise<Review | null> {
  const { data, error } = await supabase
    .from('reviews')
    .insert([{ movie_id: movieId, nickname, rating, comment }])
    .select()
    .single();

  if (error) {
    console.error('Error adding review:', error);
    return null;
  }
  return data;
}

export async function deleteMovie(movieId: string): Promise<boolean> {
  const { error } = await supabase
    .from('movies')
    .delete()
    .eq('id', movieId)
    .select();

  if (error) {
    console.error('Error deleting movie:', error);
    return false;
  }
  return true;
}

export async function updateReview(reviewId: string, nickname: string, rating: number, comment: string): Promise<Review | null> {
  const { data, error } = await supabase
    .from('reviews')
    .update({ nickname, rating, comment })
    .eq('id', reviewId)
    .select()
    .single();

  if (error) {
    console.error('Error updating review:', error);
    return null;
  }
  return data;
}

export async function deleteReview(reviewId: string): Promise<boolean> {
  const { error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', reviewId)
    .select();

  if (error) {
    console.error('Error deleting review:', error);
    return false;
  }
  return true;
}
