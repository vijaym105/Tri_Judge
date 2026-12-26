import express from 'express'
import cors from 'cors'
import runGraph from './ai/graph.ai.js'

const app = express()

// Any localhost / 127.0.0.1 port is allowed in dev (Vite moves to 5174+ if 5173 is busy).
// For a deployed frontend, set CLIENT_ORIGIN="https://your-site.com" (comma-separated for several).
const localOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
const extraOrigins = (process.env.CLIENT_ORIGIN ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)

app.use(express.json())
app.use(cors({
    origin: (origin, callback) => {
        const ok = !origin || localOrigin.test(origin) || extraOrigins.includes(origin)
        callback(null, ok)
    },
    methods: ['GET', 'POST'],
}))

// Cheap health check. (This route used to run the whole 3-model graph on every hit.)
app.get('/', (_req, res) => {
    res.json({ ok: true })
})

app.post('/invoke', async (req, res) => {
    const input = typeof req.body?.input === 'string' ? req.body.input.trim() : ''

    if (!input) {
        res.status(400).json({ success: false, message: 'Please provide a non-empty "input" string.' })
        return
    }

    try {
        const result = await runGraph(input)
        res.status(200).json({
            message: 'Graph executed successfully',
            success: true,
            result,
        })
    } catch (err) {
        console.error('Graph execution failed:', err)
        const detail = err instanceof Error ? err.message : 'Unknown error'
        res.status(500).json({
            success: false,
            message: `A model call failed: ${detail}`,
        })
    }
})

export default app
