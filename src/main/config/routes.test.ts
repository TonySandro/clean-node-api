import express, { Express, json } from 'express'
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
    afterEach(() => {
        jest.restoreAllMocks()
    })

    test('Should have the routes ready as soon as setup returns', async () => {
        await request(makeApp()).post('/api/signup').send({}).expect(400)
        await request(makeApp()).post('/api/login').send({}).expect(400)
    })

    test('Should not depend on the current working directory', async () => {
        jest.spyOn(process, 'cwd').mockReturnValue(tmpdir())
        await request(makeApp()).post('/api/login').send({}).expect(400)
    })
})
