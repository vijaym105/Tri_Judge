import dotenv from 'dotenv';

dotenv.config();

// Env var names are case-sensitive on Linux/macOS, so accept the common spellings.
const env = (...names: string[]) => {
    for (const name of names) {
        if (process.env[name]) return process.env[name] as string
    }
    return ''
}

const config = {
    Google_API_KEY: env('GOOGLE_API_KEY', 'Google_API_KEY'),
    Groq_API_KEY: env('GROQ_API_KEY', 'Groq_API_KEY'),
    COHERE_API_KEY: env('COHERE_API_KEY', 'Cohere_API_KEY'),
}

export default config;
