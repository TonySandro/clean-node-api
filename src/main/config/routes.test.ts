import express, { Express, json, Router } from 'express'
import { tmpdir } from 'os'
import request from 'supertest'
import setupRoutes from './routes'

const makeApp = (): Express => {
    const app = express()
    app.use(json())
    setupRoutes(app)
    return app
}

describe('Routes Config', () => {
    // The first setup compiles every route file, which can take longer than the
    // default 5 s when the Jest cache is empty (new clone, CI).
    beforeAll(() => {
        makeApp()
    }, 60000)

    afterEach(() => {
        jest.restoreAllMocks()
    })

    test('Should have the routes ready as soon as setup returns', () => {
        const app = express()
        const useSpy = jest.spyOn(app, 'use')
        setupRoutes(app)
        // No await before this check: a request would give async loading time to finish.
        const router = useSpy.mock.calls[0][1] as unknown as Router
        const paths = router.stack.map(layer => layer.route?.path)
        expect(paths).toEqual(expect.arrayContaining(['/signup', '/login']))
    })

    test('Should serve the routes under /api', async () => {
        await request(makeApp()).post('/api/signup').send({}).expect(400)
        await request(makeApp()).post('/api/login').send({}).expect(400)
    })

    test('Should not depend on the current working directory', async () => {
        jest.spyOn(process, 'cwd').mockReturnValue(tmpdir())
        await request(makeApp()).post('/api/login').send({}).expect(400)
    })
})
