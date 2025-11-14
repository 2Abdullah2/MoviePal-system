export type Database = {
  public: {
    Tables: {
      movies: {
        Row: {
          movie_id: number
          movie_title: string
          overview: string | null
          poster_path: string | null
          release_date: string | null
          original_language: string | null
          popularity: number | null
          vote_average: number | null
          vote_count: number | null
          positive_affect: number | null
          negative_affect: number | null
        }
        Insert: {
          movie_id?: number
          movie_title: string
          overview?: string | null
          poster_path?: string | null
          release_date?: string | null
          original_language?: string | null
          popularity?: number | null
          vote_average?: number | null
          vote_count?: number | null
          positive_affect?: number | null
          negative_affect?: number | null
        }
        Update: {
          movie_id?: number
          movie_title?: string
          overview?: string | null
          poster_path?: string | null
          release_date?: string | null
          original_language?: string | null
          popularity?: number | null
          vote_average?: number | null
          vote_count?: number | null
          positive_affect?: number | null
          negative_affect?: number | null
        }
      }
      users: {
        Row: {
          user_id: string
          username: string
          email: string
          password: string
          full_name: string | null
          is_admin: boolean
          profile_image_path: string | null
          join_date: string
          last_login: string | null
        }
        Insert: {
          user_id?: string
          username: string
          email: string
          password: string
          full_name?: string | null
          is_admin?: boolean
          profile_image_path?: string | null
          join_date?: string
          last_login?: string | null
        }
        Update: {
          user_id?: string
          username?: string
          email?: string
          password?: string
          full_name?: string | null
          is_admin?: boolean
          profile_image_path?: string | null
          join_date?: string
          last_login?: string | null
        }
      }
      genres: {
        Row: {
          genre_id: number
          genre_name: string
        }
        Insert: {
          genre_id?: number
          genre_name: string
        }
        Update: {
          genre_id?: number
          genre_name?: string
        }
      }
      movie_genres: {
        Row: {
          movie_id: number
          genre_id: number
        }
        Insert: {
          movie_id: number
          genre_id: number
        }
        Update: {
          movie_id?: number
          genre_id?: number
        }
      }
      actors: {
        Row: {
          actor_id: number
          actor_name: string
        }
        Insert: {
          actor_id?: number
          actor_name: string
        }
        Update: {
          actor_id?: number
          actor_name?: string
        }
      }
      movie_actors: {
        Row: {
          movie_id: number
          actor_id: number
        }
        Insert: {
          movie_id: number
          actor_id: number
        }
        Update: {
          movie_id?: number
          actor_id?: number
        }
      }
      directors: {
        Row: {
          director_id: number
          director_name: string
        }
        Insert: {
          director_id?: number
          director_name: string
        }
        Update: {
          director_id?: number
          director_name?: string
        }
      }
      movie_directors: {
        Row: {
          movie_id: number
          director_id: number
        }
        Insert: {
          movie_id: number
          director_id: number
        }
        Update: {
          movie_id?: number
          director_id?: number
        }
      }
      keywords: {
        Row: {
          keyword_id: number
          keyword_name: string
        }
        Insert: {
          keyword_id?: number
          keyword_name: string
        }
        Update: {
          keyword_id?: number
          keyword_name?: string
        }
      }
      movie_keywords: {
        Row: {
          movie_id: number
          keyword_id: number
        }
        Insert: {
          movie_id: number
          keyword_id: number
        }
        Update: {
          movie_id?: number
          keyword_id?: number
        }
      }
      ratings: {
        Row: {
          rating_id: number
          user_id: string
          movie_id: number
          rating: number
          date_rated: string
        }
        Insert: {
          rating_id?: number
          user_id: string
          movie_id: number
          rating: number
          date_rated?: string
        }
        Update: {
          rating_id?: number
          user_id?: string
          movie_id?: number
          rating?: number
          date_rated?: string
        }
      }
      favorites: {
        Row: {
          favorite_id: number
          user_id: string
          movie_id: number
          date_added: string
        }
        Insert: {
          favorite_id?: number
          user_id: string
          movie_id: number
          date_added?: string
        }
        Update: {
          favorite_id?: number
          user_id?: string
          movie_id?: number
          date_added?: string
        }
      }
      watchlist: {
        Row: {
          watchlist_id: number
          user_id: string
          movie_id: number
          date_added: string
        }
        Insert: {
          watchlist_id?: number
          user_id: string
          movie_id: number
          date_added?: string
        }
        Update: {
          watchlist_id?: number
          user_id?: string
          movie_id?: number
          date_added?: string
        }
      }
      movie_requests: {
        Row: {
          request_id: number
          user_id: string | null
          movie_title: string
          director: string | null
          release_year: string | null
          actors: string | null
          description: string | null
          additional_info: string | null
          status: "pending" | "approved" | "rejected"
          request_date: string
        }
        Insert: {
          request_id?: number
          user_id?: string | null
          movie_title: string
          director?: string | null
          release_year?: string | null
          actors?: string | null
          description?: string | null
          additional_info?: string | null
          status?: "pending" | "approved" | "rejected"
          request_date?: string
        }
        Update: {
          request_id?: number
          user_id?: string | null
          movie_title?: string
          director?: string | null
          release_year?: string | null
          actors?: string | null
          description?: string | null
          additional_info?: string | null
          status?: "pending" | "approved" | "rejected"
          request_date?: string
        }
      }
      user_stats: {
        Row: {
          user_id: string
          movies_watched: number
          movies_in_favorites: number
          movies_in_watchlist: number
          last_updated: string
        }
        Insert: {
          user_id: string
          movies_watched?: number
          movies_in_favorites?: number
          movies_in_watchlist?: number
          last_updated?: string
        }
        Update: {
          user_id?: string
          movies_watched?: number
          movies_in_favorites?: number
          movies_in_watchlist?: number
          last_updated?: string
        }
      }
      user_moods: {
        Row: {
          mood_id: number
          user_id: string
          positive_score: number
          negative_score: number
          positive_details: any | null
          negative_details: any | null
          created_at: string
        }
        Insert: {
          mood_id?: number
          user_id: string
          positive_score: number
          negative_score: number
          positive_details?: any | null
          negative_details?: any | null
          created_at?: string
        }
        Update: {
          mood_id?: number
          user_id?: string
          positive_score?: number
          negative_score?: number
          positive_details?: any | null
          negative_details?: any | null
          created_at?: string
        }
      }
      mood_feedback: {
        Row: {
          feedback_id: number
          user_id: string
          movie_id: number
          positive_affect: number
          negative_affect: number
          feedback_date: string
          status: "pending" | "approved" | "rejected"
          admin_notes: string | null
        }
        Insert: {
          feedback_id?: number
          user_id: string
          movie_id: number
          positive_affect: number
          negative_affect: number
          feedback_date?: string
          status?: "pending" | "approved" | "rejected"
          admin_notes?: string | null
        }
        Update: {
          feedback_id?: number
          user_id?: string
          movie_id?: number
          positive_affect?: number
          negative_affect?: number
          feedback_date?: string
          status?: "pending" | "approved" | "rejected"
          admin_notes?: string | null
        }
      }
    }
  }
}
