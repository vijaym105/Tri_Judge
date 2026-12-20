import dotenv from 'dotenv';

dotenv.config();


const config = {
    Google_API_KEY: process.env.GOOGLE_API_KEY || '',
    Groq_API_KEY: process.env.Groq_API_KEY || '',
    COHERE_API_KEY: process.env.COHERE_API_KEY || '',
}


export default config;